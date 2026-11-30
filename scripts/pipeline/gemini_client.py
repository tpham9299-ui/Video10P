# -*- coding: utf-8 -*-
"""Bo goi Gemini REST API xoay vong nhieu API key va parse JSON an toan."""

from __future__ import annotations

import base64
import http.client
import json
import mimetypes
import os
import re
import socket
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any, Callable

MAC_DINH_MODEL = "gemini-flash-latest"
# Chuoi model van ban DUNG CHUNG cho ca goi thuong lan Google Search Grounding (ghi de bang GEMINI_TEXT_MODELS).
MAC_DINH_TEXT_MODELS: tuple[str, ...] = (
    "gemini-flash-latest",
    "gemini-flash-lite-latest",
    "gemini-pro-latest",
)
MAC_DINH_FALLBACK_MODELS = MAC_DINH_TEXT_MODELS
# Cac model van ban da bi Google go (tra HTTP 404) -> luon loc khoi moi danh sach (env, fallback, ListModels).
# So khop CHINH XAC ten, khong anh huong model anh rieng nhu gemini-2.5-flash-image.
MODEL_VAN_BAN_DA_GO: frozenset[str] = frozenset({"gemini-2.5-flash", "gemini-2.5-flash-lite"})
# 429 = quota theo KEY -> xoay het key; 503/504 = qua tai theo MODEL -> chi thu toi da 3 luot roi doi model.
SO_VONG_TOI_DA_MAC_DINH = 3
SO_LUOT_QUA_TAI_TOI_DA_MOI_MODEL = 3
# Gian cach giua cac luot 503/504 tren CUNG model: bac tang dan nhe 4s -> 10s (thay cho 2.5s co dinh)
LICH_NGHI_QUA_TAI_GIAY: tuple[float, ...] = (4.0, 10.0)
THOI_GIAN_NGHI_QUA_TAI_GIAY = LICH_NGHI_QUA_TAI_GIAY[0]
# Khi TOAN BO model deu that bai vi loi tam thoi 5xx -> nghi 20s roi hoi phuc DUNG 1 vong cho model uu tien
THOI_GIAN_NGHI_HOI_PHUC_GIAY = 20.0
THOI_GIAN_NGHI_DOI_KEY_GIAY = 1.0
THOI_GIAN_NGHI_CHUYEN_MODEL_429_GIAY = 2.0
# Model dinh 429 sach key hoac 503/504 lien tiep -> tam nghi 15 phut trong phien chay
THOI_GIAN_TAM_NGHI_MODEL_GIAY = 15 * 60.0
# Tran cung maxOutputTokens cho MOI lenh goi (ke ca thu lai JSON): khong bao gio cham 32768/65536
# de tranh 504 read timeout va giam tai server. Lan dau goi 4096-8192, lan thu lai toi da 12288.
TRAN_MAX_OUTPUT_TOKENS = 12288
MAX_OUTPUT_TOKENS_THU_LAI_TOI_THIEU = 8192
# Timeout HTTP: 45s cho tra cuu/san chu de (<= 4096 token), 90s cho buoc bien kich (> 4096 token)
TIMEOUT_TRA_CUU_GIAY = 45
TIMEOUT_BIEN_KICH_GIAY = 90
NGUONG_TOKEN_BIEN_KICH_DAI = 4096
GEMINI_ENDPOINT_TEMPLATE = (
    "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
)
GEMINI_MODELS_LIST_URL = "https://generativelanguage.googleapis.com/v1beta/models"
MA_LOI_XOAY_KEY = {429, 500, 502, 503, 504}
MA_LOI_QUA_TAI_SERVER = {500, 502, 503, 504}
TU_KHOA_LOAI_BO_MODEL = (
    "transcribe",
    "computer-use",
    "robotics",
    "nano-banana",
    "neon",
    "image",
    "imagen",
    "veo",
    "tts",
    "audio",
    "embedding",
    "aqa",
    "learnlm",
    "exp",
)


class GeminiError(RuntimeError):
    """Loi chung khi goi Gemini API."""


class GeminiQuotaError(GeminiError):
    """Loi het quota / rate limit tren tat ca cac API key."""


NHANH_VAN_BAN = "text"
NHANH_GROUNDING = "grounding"
CAC_NHANH_GOI: tuple[str, ...] = (NHANH_VAN_BAN, NHANH_GROUNDING)


def _chuan_hoa_nhanh(nhanh: str | None) -> str:
    return NHANH_GROUNDING if str(nhanh or "").strip().lower() == NHANH_GROUNDING else NHANH_VAN_BAN


class TrangThaiModelPhien:
    """Circuit breaker model trong 1 phien chay (1 tien trinh Python), TACH RIENG theo nhanh goi.

    - Model tra HTTP 404 / sai ten -> loai VINH VIEN khoi phien (moi nhanh, vi model khong ton tai).
    - Model dinh 429 sach key hoac 503/504 lien tiep -> TAM NGHI (mac dinh 15 phut) theo khoa
      `(model, nhanh)` voi nhanh = "text" (van ban thuong) hoac "grounding" (tool google_search).
    - Khoa nhanh "grounding" CHI chan Google Search Grounding, TUYET DOI KHONG chan cung model o
      nhanh "text" (quota Grounding tach rieng voi quota sinh van ban thuong).
    - Khoa nhanh "text" ap dung cho ca 2 nhanh (model khong sinh duoc van ban thi cung khong grounding duoc).
    """

    def __init__(
        self,
        thoi_gian_tam_nghi_giay: float = THOI_GIAN_TAM_NGHI_MODEL_GIAY,
        dong_ho: Callable[[], float] | None = None,
    ) -> None:
        self.thoi_gian_tam_nghi_giay = max(0.0, float(thoi_gian_tam_nghi_giay))
        self._dong_ho = dong_ho or time.monotonic
        self.models_loai_vinh_vien: set[str] = set()
        self._tam_nghi_den: dict[tuple[str, str], float] = {}
        # Ly do theo khoa (model, nhanh) cho tam nghi; ly do loai vinh vien luu theo ten model
        self.ly_do: dict[Any, str] = {}

    def dat_lai(self) -> None:
        self.models_loai_vinh_vien.clear()
        self._tam_nghi_den.clear()
        self.ly_do.clear()

    def loai_vinh_vien(self, model: str, ly_do: str = "") -> None:
        m = _chuan_hoa_ten_model(model)
        if not m:
            return
        self.models_loai_vinh_vien.add(m)
        for nh in CAC_NHANH_GOI:
            self._tam_nghi_den.pop((m, nh), None)
        self.ly_do[m] = ly_do or "HTTP 404"

    def tam_nghi(
        self,
        model: str,
        ly_do: str = "",
        so_giay: float | None = None,
        nhanh: str = NHANH_VAN_BAN,
    ) -> None:
        m = _chuan_hoa_ten_model(model)
        if not m or m in self.models_loai_vinh_vien:
            return
        nh = _chuan_hoa_nhanh(nhanh)
        thoi_luong = self.thoi_gian_tam_nghi_giay if so_giay is None else max(0.0, float(so_giay))
        self._tam_nghi_den[(m, nh)] = self._dong_ho() + thoi_luong
        self.ly_do[(m, nh)] = ly_do or "tam nghi"

    def ghi_nhan_thanh_cong(self, model: str, nhanh: str = NHANH_VAN_BAN) -> None:
        m = _chuan_hoa_ten_model(model)
        nh = _chuan_hoa_nhanh(nhanh)
        self._tam_nghi_den.pop((m, nh), None)
        # Grounding thanh cong chung to model sinh van ban binh thuong -> go luon khoa nhanh text
        if nh == NHANH_GROUNDING:
            self._tam_nghi_den.pop((m, NHANH_VAN_BAN), None)

    def bi_loai(self, model: str) -> bool:
        return _chuan_hoa_ten_model(model) in self.models_loai_vinh_vien

    def _con_lai_khoa(self, khoa: tuple[str, str]) -> float:
        den = self._tam_nghi_den.get(khoa)
        if den is None:
            return 0.0
        con_lai = den - self._dong_ho()
        if con_lai <= 0:
            self._tam_nghi_den.pop(khoa, None)
            return 0.0
        return con_lai

    def con_tam_nghi_giay(self, model: str, nhanh: str = NHANH_VAN_BAN) -> float:
        m = _chuan_hoa_ten_model(model)
        nh = _chuan_hoa_nhanh(nhanh)
        con_lai = self._con_lai_khoa((m, NHANH_VAN_BAN))
        if nh == NHANH_GROUNDING:
            con_lai = max(con_lai, self._con_lai_khoa((m, NHANH_GROUNDING)))
        return con_lai

    def ly_do_tam_nghi(self, model: str, nhanh: str = NHANH_VAN_BAN) -> str:
        m = _chuan_hoa_ten_model(model)
        nh = _chuan_hoa_nhanh(nhanh)
        if nh == NHANH_GROUNDING and self._con_lai_khoa((m, NHANH_GROUNDING)) > 0:
            return f"grounding: {self.ly_do.get((m, NHANH_GROUNDING), 'tam nghi')}"
        return self.ly_do.get((m, NHANH_VAN_BAN), "tam nghi")

    def dang_tam_nghi(self, model: str, nhanh: str = NHANH_VAN_BAN) -> bool:
        return self.con_tam_nghi_giay(model, nhanh) > 0

    def kha_dung(self, model: str, nhanh: str = NHANH_VAN_BAN) -> bool:
        return not self.bi_loai(model) and not self.dang_tam_nghi(model, nhanh)


# Trang thai dung chung cho moi GeminiClient tao trong cung tien trinh (san chu de -> nghien cuu -> bien kich)
TRANG_THAI_MODEL_PHIEN = TrangThaiModelPhien()


def dat_lai_trang_thai_model_phien() -> None:
    """Xoa bo nho circuit breaker cua phien (dung cho test hoac khi bat dau tap moi)."""
    TRANG_THAI_MODEL_PHIEN.dat_lai()


def la_model_van_ban_da_go(ten: str) -> bool:
    return _chuan_hoa_ten_model(ten).lower() in MODEL_VAN_BAN_DA_GO


def tai_env(duong_dan_env: Path | str | None = None) -> dict[str, str]:
    """Doc file .env don gian bang thu vien chuan (khong can python-dotenv)."""
    ket_qua: dict[str, str] = {}
    if duong_dan_env is None:
        duong_dan_env = Path(__file__).resolve().parents[2] / ".env"
    else:
        duong_dan_env = Path(duong_dan_env)

    if not duong_dan_env.exists():
        return ket_qua

    for dong in duong_dan_env.read_text(encoding="utf-8").splitlines():
        sach = dong.strip()
        if not sach or sach.startswith("#") or "=" not in sach:
            continue
        khoa, gia_tri = sach.split("=", 1)
        khoa = khoa.strip()
        gia_tri = gia_tri.strip()
        if len(gia_tri) >= 2 and (
            (gia_tri[0] == '"' and gia_tri[-1] == '"')
            or (gia_tri[0] == "'" and gia_tri[-1] == "'")
        ):
            gia_tri = gia_tri[1:-1]
        if khoa:
            ket_qua[khoa] = gia_tri
    return ket_qua


def _chuan_hoa_ten_model(ten: str) -> str:
    sach = ten.strip()
    if sach.startswith("models/"):
        sach = sach[len("models/") :]
    return sach.strip()


def _tach_danh_sach_khong_trung(raw: str, chuan_hoa: Callable[[str], str] | None = None) -> list[str]:
    ket_qua: list[str] = []
    for item in raw.split(","):
        gt = chuan_hoa(item) if chuan_hoa else item.strip()
        if gt and gt not in ket_qua:
            ket_qua.append(gt)
    return ket_qua


THU_TU_KEY_HOP_LE: tuple[str, ...] = ("forward", "reverse")


def sap_xep_thu_tu_key(keys: list[str], thu_tu: str | None = "") -> list[str]:
    """
    Dao chieu danh sach API key khi GEMINI_KEY_ORDER=reverse: workflow Video10P bat dau tu key CUOI,
    tranh dung truc dien cung key dau voi repo Video-AI dung chung bo GEMINI_API_KEYS.
    Gia tri khac (rong / forward / sai) giu nguyen thu tu goc.
    """
    sach = str(thu_tu or "").strip().lower()
    if sach in ("reverse", "nguoc", "dao_nguoc"):
        return list(reversed(keys))
    return list(keys)


def lay_cau_hinh_gemini(
    duong_dan_env: Path | str | None = None,
    env_override: dict[str, str] | None = None,
) -> tuple[list[str], str]:
    """Lay danh sach GEMINI_API_KEYS (fallback GEMINI_API_KEY) va GEMINI_MODEL."""
    tu_file = tai_env(duong_dan_env)
    nguon: dict[str, str] = {}
    nguon.update(tu_file)
    for k in (
        "GEMINI_API_KEYS",
        "GEMINI_API_KEY",
        "GEMINI_MODEL",
        "GEMINI_FALLBACK_MODELS",
        "GEMINI_TEXT_MODELS",
        "GEMINI_KEY_ORDER",
    ):
        if os.environ.get(k):
            nguon[k] = os.environ[k]
    if env_override:
        nguon.update(env_override)

    raw_keys = nguon.get("GEMINI_API_KEYS", "").strip()
    if not raw_keys:
        raw_keys = nguon.get("GEMINI_API_KEY", "").strip()

    keys = sap_xep_thu_tu_key(_tach_danh_sach_khong_trung(raw_keys), nguon.get("GEMINI_KEY_ORDER", ""))
    model = _chuan_hoa_ten_model(nguon.get("GEMINI_MODEL", "")) or MAC_DINH_MODEL
    if la_model_van_ban_da_go(model):
        print(f"[Gemini] GEMINI_MODEL='{model}' da bi go (HTTP 404) -> dung '{MAC_DINH_MODEL}'.")
        model = MAC_DINH_MODEL
    return keys, model


def lay_fallback_models(
    duong_dan_env: Path | str | None = None,
    env_override: dict[str, str] | None = None,
) -> list[str]:
    """Lay chuoi model van ban dung chung (uu tien GEMINI_TEXT_MODELS, sau do GEMINI_FALLBACK_MODELS).

    Chuoi nay dung chung cho ca goi van ban thuong lan Google Search Grounding; model da bi go
    (gemini-2.5-flash, gemini-2.5-flash-lite) luon bi loc bo ke ca khi con sot trong bien moi truong.
    """
    tu_file = tai_env(duong_dan_env)
    nguon: dict[str, str] = {}
    nguon.update(tu_file)
    for k in ("GEMINI_TEXT_MODELS", "GEMINI_FALLBACK_MODELS"):
        if os.environ.get(k):
            nguon[k] = os.environ[k]
    if env_override:
        nguon.update(env_override)

    raw = nguon.get("GEMINI_TEXT_MODELS", "").strip() or nguon.get("GEMINI_FALLBACK_MODELS", "").strip()
    models = _tach_danh_sach_khong_trung(raw, chuan_hoa=_chuan_hoa_ten_model) if raw else []
    models = loc_model_van_ban_da_go(models)
    return models or list(MAC_DINH_TEXT_MODELS)


def loc_model_van_ban_da_go(models: list[str] | tuple[str, ...]) -> list[str]:
    """Bo cac model van ban da bi go (HTTP 404) va ten trung lap, giu nguyen thu tu uu tien."""
    ket_qua: list[str] = []
    for m in models:
        ten = _chuan_hoa_ten_model(m)
        if ten and not la_model_van_ban_da_go(ten) and ten not in ket_qua:
            ket_qua.append(ten)
    return ket_qua


def lam_sach_json(van_ban: str) -> str:
    """Bo boc markdown ```json ... ``` va trich phan JSON sach nhat."""
    s = van_ban.strip()
    if not s:
        return s

    # Boc markdown fenced block neu co
    khop_fence = re.search(r"```(?:json|JSON)?\s*\n?(.*?)```", s, flags=re.DOTALL)
    if khop_fence:
        s = khop_fence.group(1).strip()

    # Neu van con van ban thua truoc/sau, tim cap ngoac ngoai cung {...} hoac [...]
    vi_tri_obj = s.find("{")
    vi_tri_arr = s.find("[")
    bat_dau = -1
    ket_thuc_ky_tu = ""

    if vi_tri_obj != -1 and (vi_tri_arr == -1 or vi_tri_obj < vi_tri_arr):
        bat_dau = vi_tri_obj
        ket_thuc_ky_tu = "}"
    elif vi_tri_arr != -1:
        bat_dau = vi_tri_arr
        ket_thuc_ky_tu = "]"

    if bat_dau != -1:
        cuoi = s.rfind(ket_thuc_ky_tu)
        if cuoi > bat_dau:
            s = s[bat_dau : cuoi + 1]

    # Loai bo trailing comma pho bien truoc } hoac ]
    s = re.sub(r",\s*([}\]])", r"\1", s)
    return s.strip()


def _bo_fence_markdown_cat_do(van_ban: str) -> str:
    """Bo boc ```json o dau (ke ca khi phan hoi bi cat cut, khong co ``` dong) va cat tu ngoac mo dau tien."""
    s = van_ban.strip().lstrip("\ufeff")
    khop_fence = re.search(r"```(?:json|JSON)?\s*\n?(.*?)```", s, flags=re.DOTALL)
    if khop_fence:
        s = khop_fence.group(1).strip()
    elif s.startswith("```"):
        s = re.sub(r"^```(?:json|JSON)?\s*\n?", "", s)
    vi_tri = [p for p in (s.find("{"), s.find("[")) if p != -1]
    return s[min(vi_tri):] if vi_tri else s


def va_json_cat_do(van_ban: str) -> str | None:
    """Va JSON bi cat cut giua chung (het token / dut ket noi) ma KHONG can goi lai API.

    Quet tuan tu (ton trong chuoi & ky tu thoat), ghi nho diem cat an toan cuoi cung (ngay truoc dau
    phay ngoai chuoi hoac ngay sau 1 phan tu {..}/[..] dong tron ven), roi cat tai do va dong lai toan bo
    ngoac con mo. Tra ve None neu khong the va (vd chua co phan tu tron ven nao).
    """
    s = _bo_fence_markdown_cat_do(van_ban)
    if not s or s[0] not in "{[":
        return None
    ngan_xep: list[str] = []
    trong_chuoi = False
    thoat = False
    diem_cat: tuple[int, list[str]] | None = None
    for i, ch in enumerate(s):
        if trong_chuoi:
            if thoat:
                thoat = False
            elif ch == "\\":
                thoat = True
            elif ch == '"':
                trong_chuoi = False
            continue
        if ch == '"':
            trong_chuoi = True
        elif ch in "{[":
            ngan_xep.append("}" if ch == "{" else "]")
        elif ch in "}]":
            if not ngan_xep or ngan_xep[-1] != ch:
                return None
            ngan_xep.pop()
            if not ngan_xep:
                # JSON goc da dong tron ven -> khong can va, chi cat phan thua phia sau
                return s[: i + 1]
            diem_cat = (i + 1, list(ngan_xep))
        elif ch == ",":
            diem_cat = (i, list(ngan_xep))
    if diem_cat is None:
        return None
    vi_tri, ngoac_mo = diem_cat
    than = re.sub(r",\s*$", "", s[:vi_tri].rstrip())
    return than + "".join(reversed(ngoac_mo))


def parse_json_an_toan(van_ban: str) -> Any:
    """Parse chuoi JSON sau khi lam sach markdown, sua ky tu dieu khien nhe va va JSON bi cat cut."""
    sach = lam_sach_json(van_ban)
    try:
        return json.loads(sach)
    except json.JSONDecodeError as loi_goc:
        # Thu them mot luot bo BOM va ky tu control bat hop le trong chuoi
        sach2 = sach.lstrip("\ufeff")
        sach2 = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", " ", sach2)
        try:
            return json.loads(sach2)
        except json.JSONDecodeError:
            pass
        # Luot cuoi: va JSON cat do tu van ban GOC (truoc khi lam_sach_json cat theo rfind) de giu toi da phan tu
        goc = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", " ", van_ban)
        da_va = va_json_cat_do(goc)
        if da_va:
            try:
                ket_qua = json.loads(re.sub(r",\s*([}\]])", r"\1", da_va))
            except json.JSONDecodeError:
                raise loi_goc
            print(
                f"[Gemini] Da va JSON bi cat cut ({len(van_ban)} -> {len(da_va)} ky tu) "
                "ma khong can goi lai API."
            )
            return ket_qua
        raise loi_goc


def tinh_max_output_tokens_thu_lai(gioi_han_hien_tai: int) -> int:
    """maxOutputTokens cho lan thu lai JSON: tang nhe x1.5 (toi thieu 8192), khoa tran TRAN_MAX_OUTPUT_TOKENS."""
    de_xuat = max(int(int(gioi_han_hien_tai) * 1.5), MAX_OUTPUT_TOKENS_THU_LAI_TOI_THIEU)
    return min(TRAN_MAX_OUTPUT_TOKENS, de_xuat)


def _la_loi_het_quota_429(status_code: int | None, body_text: str) -> bool:
    if status_code == 429:
        return True
    thap = body_text.lower()
    return any(
        tk in thap
        for tk in ("resource_exhausted", "quota", "rate limit", "too many requests")
    )


def _la_loi_quota_hoac_tam_thoi(status_code: int | None, body_text: str) -> bool:
    if status_code in MA_LOI_XOAY_KEY:
        return True
    if _la_loi_het_quota_429(status_code, body_text):
        return True
    thap = body_text.lower()
    return any(tk in thap for tk in ("overloaded", "unavailable"))


def _la_loi_model_khong_hop_le(status_code: int | None, body_text: str) -> bool:
    """Nhan dien loi 404 (model bi go/khong ton tai) hoac 400 do sai ten model."""
    if status_code == 404:
        return True
    if status_code == 400:
        thap = body_text.lower()
        if "model" in thap and any(
            tk in thap
            for tk in (
                "not found",
                "invalid",
                "not supported",
                "unsupported",
                "unknown",
                "does not exist",
                "unexpected",
                "unrecognized",
                "deprecated",
                "retired",
            )
        ):
            return True
    return False


def _khoa_xep_hang_model(ten: str) -> tuple[Any, ...]:
    """Xep hang uu tien model: gemini-flash-latest -> cac ban flash moi nhat -> cac ban con lai."""
    thap = ten.lower()
    if thap == "gemini-flash-latest":
        return (0, 0, 0, 0, 0, 0, (), thap)

    la_gemini = thap.startswith("gemini")
    co_flash = "flash" in thap
    co_lite = "lite" in thap
    co_pro = "pro" in thap
    la_exp_hoac_preview = any(tk in thap for tk in ("exp", "preview", "experimental"))
    co_latest = "latest" in thap

    khop_ver = re.search(r"gemini-(\d+)(?:\.(\d+))?", thap)
    major = int(khop_ver.group(1)) if khop_ver else 0
    minor = int(khop_ver.group(2)) if (khop_ver and khop_ver.group(2)) else 0

    phan_sau = re.sub(r"^gemini-\d+(?:\.\d+)?", "", thap)
    so_phu = tuple(int(x) for x in re.findall(r"(?<=-)\d+(?=-|$)", phan_sau))

    if la_gemini and co_flash and not co_lite:
        nhom = 1
    elif la_gemini and co_flash and co_lite:
        nhom = 2
    elif co_flash:
        nhom = 3
    elif thap == "gemini-pro-latest":
        nhom = 4
    elif la_gemini and co_pro:
        nhom = 5
    elif la_gemini:
        nhom = 6
    else:
        nhom = 7

    la_alias_latest_khong_so = 1 if (co_latest and major == 0) else 0

    return (
        nhom,
        -la_alias_latest_khong_so,
        -major,
        -minor,
        1 if la_exp_hoac_preview else 0,
        0 if (co_latest or not so_phu) else 1,
        tuple(-n for n in so_phu),
        thap,
    )


def loc_va_xep_hang_models(danh_sach_models: list[dict[str, Any]]) -> list[str]:
    """Loc cac model sinh van ban Gemini chuan (generateContent), loai bo toan bo model chuyen biet/khong phu hop."""
    hop_le: list[str] = []
    for item in danh_sach_models:
        if not isinstance(item, dict):
            continue
        methods = item.get("supportedGenerationMethods") or []
        if not isinstance(methods, list) or "generateContent" not in methods:
            continue
        raw_name = item.get("name")
        if not isinstance(raw_name, str):
            continue
        ten = _chuan_hoa_ten_model(raw_name)
        if not ten:
            continue
        thap = ten.lower()
        if any(tk in thap for tk in TU_KHOA_LOAI_BO_MODEL):
            continue
        if la_model_van_ban_da_go(ten):
            continue
        # Chi giu lai cac dong model van ban Gemini chuan (flash / pro)
        if not thap.startswith("gemini-") or not ("flash" in thap or "pro" in thap):
            continue
        if ten not in hop_le:
            hop_le.append(ten)

    hop_le.sort(key=_khoa_xep_hang_model)
    return hop_le


class GeminiClient:
    """Client goi Gemini co xoay vong API key, tu do/doi model an toan, backoff va thu lai JSON."""

    def __init__(
        self,
        api_keys: list[str] | None = None,
        model: str | None = None,
        fallback_models: list[str] | tuple[str, ...] | None = None,
        duong_dan_env: Path | str | None = None,
        timeout_giay: int | None = None,
        nghi_doi_key_giay: float = THOI_GIAN_NGHI_DOI_KEY_GIAY,
        nghi_chuyen_model_429_giay: float = THOI_GIAN_NGHI_CHUYEN_MODEL_429_GIAY,
        so_vong_toi_da: int = SO_VONG_TOI_DA_MAC_DINH,
        so_luot_qua_tai_toi_da: int = SO_LUOT_QUA_TAI_TOI_DA_MOI_MODEL,
        nghi_qua_tai_giay: float | list[float] | tuple[float, ...] | None = None,
        nghi_hoi_phuc_giay: float = THOI_GIAN_NGHI_HOI_PHUC_GIAY,
        http_caller: Callable[[str, dict[str, Any], str, int], tuple[int, str]] | None = None,
        http_get_caller: Callable[[str, int], tuple[int, str]] | None = None,
        sleep_fn: Callable[[float], None] | None = None,
        trang_thai_phien: TrangThaiModelPhien | None = None,
    ) -> None:
        env_keys, env_model = lay_cau_hinh_gemini(duong_dan_env=duong_dan_env)
        self.api_keys = list(api_keys) if api_keys is not None else env_keys
        self.model = _chuan_hoa_ten_model(model) if model else env_model
        if la_model_van_ban_da_go(self.model):
            self.model = MAC_DINH_MODEL
        if fallback_models is not None:
            self.fallback_models = loc_model_van_ban_da_go(list(fallback_models)) or list(MAC_DINH_TEXT_MODELS)
        else:
            self.fallback_models = lay_fallback_models(duong_dan_env=duong_dan_env)

        # None = tu chon theo do dai dau ra (45s tra cuu / 90s bien kich dai)
        self.timeout_giay = int(timeout_giay) if timeout_giay else None
        self.nghi_doi_key_giay = max(0.0, float(nghi_doi_key_giay))
        self.nghi_chuyen_model_429_giay = max(0.0, float(nghi_chuyen_model_429_giay))
        self.so_vong_toi_da = max(1, int(so_vong_toi_da))
        self.so_luot_qua_tai_toi_da = max(1, int(so_luot_qua_tai_toi_da))
        # None -> lich bac tang dan (4s, 10s); so don -> gian cach co dinh (giu tuong thich test/cau hinh cu)
        if nghi_qua_tai_giay is None:
            lich = list(LICH_NGHI_QUA_TAI_GIAY)
        elif isinstance(nghi_qua_tai_giay, (list, tuple)):
            lich = [max(0.0, float(x)) for x in nghi_qua_tai_giay] or list(LICH_NGHI_QUA_TAI_GIAY)
        else:
            lich = [max(0.0, float(nghi_qua_tai_giay))]
        self.lich_nghi_qua_tai_giay: list[float] = lich
        self.nghi_qua_tai_giay = lich[0]
        self.nghi_hoi_phuc_giay = max(0.0, float(nghi_hoi_phuc_giay))
        self._chi_so_key = 0
        self._http_caller = http_caller or self._goi_http_mac_dinh
        self._http_get_caller = http_get_caller or self._goi_http_get_mac_dinh
        self._sleep = sleep_fn or time.sleep
        # Client that dung chung circuit breaker toan tien trinh; client gia lap HTTP (test) co trang thai rieng
        if trang_thai_phien is not None:
            self.trang_thai_phien = trang_thai_phien
        elif http_caller is None:
            self.trang_thai_phien = TRANG_THAI_MODEL_PHIEN
        else:
            self.trang_thai_phien = TrangThaiModelPhien()
        self._models_da_do: list[str] = []
        self._google_search_het_quota = False
        self.nguon_tham_khao_gan_nhat: list[dict[str, str]] = []
        self.truy_van_web_gan_nhat: list[str] = []

        if not self.api_keys:
            raise GeminiError(
                "Chua cau hinh GEMINI_API_KEYS hoac GEMINI_API_KEY trong .env / bien moi truong."
            )

    @property
    def chi_so_key_hien_tai(self) -> int:
        return self._chi_so_key

    @property
    def _models_khong_kha_dung(self) -> set[str]:
        """Tap model bi loai vinh vien trong phien (404/sai ten) — dung chung qua circuit breaker."""
        return self.trang_thai_phien.models_loai_vinh_vien

    def _chon_timeout(self, max_output_tokens: int, timeout_giay: int | None = None) -> int:
        if timeout_giay:
            return int(timeout_giay)
        if self.timeout_giay:
            return self.timeout_giay
        return TIMEOUT_BIEN_KICH_GIAY if int(max_output_tokens) > NGUONG_TOKEN_BIEN_KICH_DAI else TIMEOUT_TRA_CUU_GIAY

    def _thoi_gian_nghi_qua_tai(self, so_luot_qua_tai: int) -> float:
        """Gian cach truoc luot thu thu (so_luot_qua_tai + 1): bac tang dan 4s -> 10s, giu bac cuoi neu vuot lich."""
        lich = self.lich_nghi_qua_tai_giay
        return lich[min(max(0, so_luot_qua_tai - 1), len(lich) - 1)]

    def _xoay_key(self) -> None:
        self._chi_so_key = (self._chi_so_key + 1) % len(self.api_keys)

    @staticmethod
    def _goi_http_mac_dinh(
        url: str,
        payload: dict[str, Any],
        api_key: str,
        timeout_giay: int,
    ) -> tuple[int, str]:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=data,
            headers={
                "Content-Type": "application/json; charset=utf-8",
                "x-goog-api-key": api_key,
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout_giay) as resp:
                return resp.getcode(), resp.read().decode("utf-8", errors="replace")
        except urllib.error.HTTPError as err:
            body = ""
            try:
                body = err.read().decode("utf-8", errors="replace")
            except Exception:
                body = str(err)
            return err.code, body
        except urllib.error.URLError as err:
            return 503, f"URLError: {err.reason}"
        except (TimeoutError, socket.timeout, http.client.HTTPException, OSError) as err:
            return 504, f"Timeout/NetworkError: {err}"

    @staticmethod
    def _goi_http_get_mac_dinh(url: str, timeout_giay: int) -> tuple[int, str]:
        req = urllib.request.Request(url, method="GET")
        try:
            with urllib.request.urlopen(req, timeout=timeout_giay) as resp:
                return resp.getcode(), resp.read().decode("utf-8", errors="replace")
        except urllib.error.HTTPError as err:
            body = ""
            try:
                body = err.read().decode("utf-8", errors="replace")
            except Exception:
                body = str(err)
            return err.code, body
        except urllib.error.URLError as err:
            return 503, f"URLError: {err.reason}"
        except (TimeoutError, socket.timeout, http.client.HTTPException, OSError) as err:
            return 504, f"Timeout/NetworkError: {err}"

    def tu_do_model_kha_dung(
        self,
        loai_tru: set[str] | None = None,
        buoc_tai_lai: bool = False,
    ) -> str | None:
        """Goi GET /v1beta/models?key=... de loc model generateContent hop le va ghi nho cho phien."""
        bo_qua = set(self._models_khong_kha_dung)
        if loai_tru:
            bo_qua.update(_chuan_hoa_ten_model(m) for m in loai_tru if m)

        if buoc_tai_lai or not self._models_da_do:
            so_key = len(self.api_keys)
            danh_sach_moi: list[str] = []
            for offset in range(so_key):
                chi_so = (self._chi_so_key + offset) % so_key
                key = self.api_keys[chi_so]
                query = urllib.parse.urlencode({"key": key})
                url = f"{GEMINI_MODELS_LIST_URL}?{query}"
                status, body = self._http_get_caller(url, self.timeout_giay or TIMEOUT_TRA_CUU_GIAY)
                if status == 200:
                    try:
                        du_lieu = json.loads(body)
                        raw_models = du_lieu.get("models") if isinstance(du_lieu, dict) else []
                        if isinstance(raw_models, list):
                            danh_sach_moi = loc_va_xep_hang_models(raw_models)
                    except (json.JSONDecodeError, ValueError):
                        danh_sach_moi = []
                    if danh_sach_moi:
                        self._models_da_do = danh_sach_moi
                        break

        for ung_vien in self._models_da_do:
            if ung_vien not in bo_qua:
                model_cu = self.model
                self.model = ung_vien
                if ung_vien not in self.fallback_models:
                    self.fallback_models.insert(0, ung_vien)
                if model_cu != ung_vien:
                    print(
                        f"[Gemini] Da tu do va chuyen model: '{model_cu}' -> '{ung_vien}'."
                    )
                return ung_vien
        return None

    def _tao_hang_doi_model(self, nhanh: str = NHANH_VAN_BAN) -> list[str]:
        """Thu tu model se thu: model hien tai -> fallback -> model da do.

        Model bi loai vinh vien (404) va model da go bi bo han. Model dang tam nghi (429 sach key /
        503-504 lien tiep) O DUNG NHANH `nhanh` bi day xuong CUOI hang doi lam phuong an chot, de cac
        buoc sau nhay thang sang model dang hoat dong tot. Khoa nhanh "grounding" khong anh huong
        hang doi nhanh "text".
        """
        nhanh = _chuan_hoa_nhanh(nhanh)
        kha_dung: list[str] = []
        tam_nghi: list[tuple[float, str]] = []
        da_xet: set[str] = set()

        def _them(ten: str) -> None:
            m = _chuan_hoa_ten_model(ten)
            if not m or m in da_xet:
                return
            da_xet.add(m)
            if la_model_van_ban_da_go(m) or self.trang_thai_phien.bi_loai(m):
                return
            con_lai = self.trang_thai_phien.con_tam_nghi_giay(m, nhanh)
            if con_lai > 0:
                tam_nghi.append((con_lai, m))
            else:
                kha_dung.append(m)

        _them(self.model)
        # Giu nguyen thu tu uu tien trong fallback_models (dam bao gemini-pro-latest luon nam cuoi cung)
        for m in self.fallback_models:
            _them(m)
        for m in self._models_da_do:
            _them(m)

        if tam_nghi:
            tam_nghi.sort(key=lambda x: x[0])
            mo_ta = ", ".join(
                f"'{m}' ({self.trang_thai_phien.ly_do_tam_nghi(m, nhanh)}, con {con:.0f}s)" for con, m in tam_nghi
            )
            print(
                f"[Gemini] Circuit breaker [{nhanh}]: tam bo qua {mo_ta} -> uu tien model dang hoat dong tot."
            )

        hang_doi = kha_dung + [m for _, m in tam_nghi]
        if not hang_doi:
            hang_doi.append(MAC_DINH_MODEL if la_model_van_ban_da_go(self.model) else self.model)
        return hang_doi

    @staticmethod
    def _trich_van_ban_tu_phan_hoi(body: str) -> str:
        du_lieu = json.loads(body)
        candidates = du_lieu.get("candidates") or []
        if not candidates:
            raise GeminiError(f"Gemini tra ve khong co candidates: {body[:300]}")
        cand = candidates[0]
        parts = cand.get("content", {}).get("parts") or []
        doan: list[str] = []
        for p in parts:
            if not isinstance(p, dict):
                continue
            # Bo qua phan suy luan noi bo (thought=True) cua cac model Gemini thinking de khong lam hong JSON
            if p.get("thought") is True:
                continue
            if isinstance(p.get("text"), str):
                doan.append(p["text"])
        ket_qua = "\n".join(doan).strip()
        if not ket_qua:
            ly_do = cand.get("finishReason") or "UNKNOWN"
            raise GeminiError(
                f"Gemini tra ve noi dung rong (finishReason={ly_do}): {body[:300]}"
            )
        return ket_qua

    @staticmethod
    def _trich_nguon_tu_phan_hoi(body: str) -> tuple[list[dict[str, str]], list[str]]:
        """Trich danh sach nguon tham khao va truy van web tu groundingMetadata/groundingChunks."""
        try:
            du_lieu = json.loads(body)
        except (json.JSONDecodeError, ValueError):
            return [], []

        candidates = du_lieu.get("candidates") or []
        if not candidates or not isinstance(candidates[0], dict):
            return [], []

        cand = candidates[0]
        meta = cand.get("groundingMetadata")
        if not isinstance(meta, dict):
            meta = du_lieu.get("groundingMetadata")
        if not isinstance(meta, dict):
            return [], []

        nguon: list[dict[str, str]] = []
        da_co_url: set[str] = set()

        def _them_nguon(url_raw: Any, tieu_de_raw: Any = "") -> None:
            url = str(url_raw or "").strip()
            if not url or url in da_co_url:
                return
            da_co_url.add(url)
            tieu_de = str(tieu_de_raw or "").strip() or url
            nguon.append({"tieuDe": tieu_de, "url": url})

        chunks = meta.get("groundingChunks") or []
        if isinstance(chunks, list):
            for ch in chunks:
                if not isinstance(ch, dict):
                    continue
                web = ch.get("web")
                if isinstance(web, dict):
                    _them_nguon(web.get("uri") or web.get("url"), web.get("title"))
                ctx = ch.get("retrievedContext")
                if isinstance(ctx, dict):
                    _them_nguon(ctx.get("uri") or ctx.get("url"), ctx.get("title"))

        attributions = meta.get("groundingAttributions") or []
        if isinstance(attributions, list):
            for attr in attributions:
                if not isinstance(attr, dict):
                    continue
                web = attr.get("web")
                if isinstance(web, dict):
                    _them_nguon(web.get("uri") or web.get("url"), web.get("title"))

        raw_queries = meta.get("webSearchQueries") or []
        truy_van = [
            str(q).strip()
            for q in raw_queries
            if isinstance(q, str) and q.strip()
        ] if isinstance(raw_queries, list) else []

        return nguon, truy_van

    @staticmethod
    def _la_loi_khong_ho_tro_tool_tim_kiem(status_code: int | None, body_text: str) -> bool:
        if status_code != 400:
            return False
        thap = body_text.lower()
        return any(
            tk in thap
            for tk in ("google_search", "search grounding", "grounding", "tools are not supported")
        )

    @staticmethod
    def _la_loi_khong_ho_tro_mime_json(body_text: str) -> bool:
        thap = body_text.lower()
        return ("responsemimetype" in thap or "response_mime_type" in thap or "mime" in thap) and any(
            tk in thap for tk in ("not supported", "unsupported", "invalid", "not available", "unknown")
        )

    def _goi_generate_content(
        self,
        parts: list[dict[str, Any]],
        system_instruction: str | None = None,
        nhiet_do: float = 0.75,
        yeu_cau_json: bool = False,
        max_output_tokens: int = 8192,
        so_vong_toi_da: int | None = None,
        bat_tim_kiem_web: bool = False,
        tra_ve_nguon: bool = False,
        cho_phep_ha_cap_khong_tim_kiem: bool = True,
        timeout_giay: int | None = None,
        _hang_doi_ep: list[str] | None = None,
        _la_vong_hoi_phuc: bool = False,
    ) -> str | tuple[str, list[dict[str, str]]]:
        """Loi goi chung Gemini generateContent (text hoac da phuong thuc kem anh inlineData), xoay key & fallback model.

        - 429 (quota theo KEY): xoay lan luot tung key; khi tat ca key deu 429 -> tam nghi model O DUNG NHANH
          (text / grounding) & doi model ngay. 429 o nhanh Grounding KHONG khoa model o nhanh van ban thuong.
        - 500/502/503/504 (qua tai theo MODEL): chi thu toi da `so_luot_qua_tai_toi_da` (3) luot, gian cach bac
          tang dan (4s, 10s), roi tam nghi model & doi sang model du phong.
        - Neu TOAN BO model deu that bai va co loi tam thoi 5xx (nhanh van ban): nghi 20s roi hoi phuc DUNG 1 vong
          cho model van ban uu tien truoc khi nem loi.
        - 404 / sai ten model: loai vinh vien khoi phien chay.
        - maxOutputTokens luon bi khoa tran `TRAN_MAX_OUTPUT_TOKENS` (12288).
        """
        if bat_tim_kiem_web and cho_phep_ha_cap_khong_tim_kiem and self._google_search_het_quota:
            bat_tim_kiem_web = False
        nhanh = NHANH_GROUNDING if bat_tim_kiem_web else NHANH_VAN_BAN
        max_output_tokens = max(256, min(TRAN_MAX_OUTPUT_TOKENS, int(max_output_tokens)))
        model_ban_dau = self.model
        so_vong = max(1, int(self.so_vong_toi_da if so_vong_toi_da is None else so_vong_toi_da))
        timeout = self._chon_timeout(max_output_tokens, timeout_giay)
        generation_config: dict[str, Any] = {
            "temperature": nhiet_do,
            "maxOutputTokens": max_output_tokens,
        }
        # Khi bat Google Search Grounding, mot so model khong cho ket hop responseMimeType=application/json
        if yeu_cau_json and not bat_tim_kiem_web:
            generation_config["responseMimeType"] = "application/json"

        payload: dict[str, Any] = {
            "contents": [{"role": "user", "parts": parts}],
            "generationConfig": generation_config,
        }
        if bat_tim_kiem_web:
            payload["tools"] = [{"google_search": {}}]
        if system_instruction:
            payload["systemInstruction"] = {
                "parts": [{"text": system_instruction}]
            }

        so_key = len(self.api_keys)
        # Tran tren an toan cho 1 model (chu yeu khi xen ke 429 va loi tam thoi khac)
        tong_luot_thu_moi_model = max(so_key * so_vong, self.so_luot_qua_tai_toi_da)
        hang_doi_model = list(_hang_doi_ep) if _hang_doi_ep else self._tao_hang_doi_model(nhanh)
        models_da_thu: set[str] = set()
        thu_tu_models_da_thu: list[str] = []
        models_loi_qua_tai: list[str] = []
        da_tu_do_trong_luot = False
        co_loi_quota = False
        loi_cuoi = ""

        def _con_fallback() -> list[str]:
            return [
                m
                for m in hang_doi_model
                if m not in models_da_thu and not self.trang_thai_phien.bi_loai(m)
            ]

        while hang_doi_model:
            model_hien_tai = hang_doi_model.pop(0)
            if model_hien_tai in models_da_thu:
                continue
            models_da_thu.add(model_hien_tai)
            thu_tu_models_da_thu.append(model_hien_tai)

            url = GEMINI_ENDPOINT_TEMPLATE.format(model=model_hien_tai)
            keys_bi_429: set[int] = set()
            so_luot_qua_tai = 0
            chuyen_model = False
            ly_do_bo_model = ""

            for _luot in range(tong_luot_thu_moi_model):
                key = self.api_keys[self._chi_so_key]
                key_an = f"...{key[-4:]}" if len(key) >= 4 else "***"
                status, body = self._http_caller(url, payload, key, timeout)

                if status == 200:
                    self.model = model_hien_tai
                    self.trang_thai_phien.ghi_nhan_thanh_cong(model_hien_tai, nhanh)
                    if _la_vong_hoi_phuc:
                        print(f"[Gemini] Vong hoi phuc thanh cong voi model '{model_hien_tai}'.")
                    van_ban = self._trich_van_ban_tu_phan_hoi(body)
                    nguon, truy_van = self._trich_nguon_tu_phan_hoi(body)
                    self.nguon_tham_khao_gan_nhat = nguon
                    self.truy_van_web_gan_nhat = truy_van
                    if tra_ve_nguon:
                        return van_ban, nguon
                    return van_ban

                loi_cuoi = (
                    f"HTTP {status} (model {model_hien_tai}, key #{self._chi_so_key + 1} {key_an}): "
                    f"{body[:240]}"
                )

                # Model khong ho tro responseMimeType=application/json -> bo truong nay va thu lai NGAY cung model
                if (
                    status == 400
                    and "responseMimeType" in generation_config
                    and self._la_loi_khong_ho_tro_mime_json(body)
                ):
                    generation_config.pop("responseMimeType", None)
                    print(
                        f"[Gemini] Model '{model_hien_tai}' khong ho tro responseMimeType=application/json "
                        "-> bo truong nay, giu lam sach/va JSON phia client va thu lai."
                    )
                    continue

                if bat_tim_kiem_web and self._la_loi_khong_ho_tro_tool_tim_kiem(status, body):
                    con_fallback = _con_fallback()
                    if con_fallback:
                        print(
                            f"[Gemini] Model '{model_hien_tai}' khong ho tro google_search. "
                            f"Chuyen sang model du phong '{con_fallback[0]}'..."
                        )
                        hang_doi_model = con_fallback
                        chuyen_model = True
                        break

                if _la_loi_model_khong_hop_le(status, body):
                    self.trang_thai_phien.loai_vinh_vien(model_hien_tai, f"HTTP {status}")
                    con_fallback = _con_fallback()
                    if con_fallback:
                        model_ke_tiep = con_fallback[0]
                        print(
                            f"[Gemini] Model '{model_hien_tai}' khong ton tai/khong hop le (HTTP {status}) "
                            f"-> loai vinh vien khoi phien. Chuyen sang model van ban chuan '{model_ke_tiep}'..."
                        )
                        self.model = model_ke_tiep
                        hang_doi_model = con_fallback
                        chuyen_model = True
                        break

                    print(
                        f"[Gemini] Model '{model_hien_tai}' khong ton tai/khong hop le (HTTP {status}). "
                        "Dang tu do model van ban chuan kha dung..."
                    )
                    model_tu_do = self.tu_do_model_kha_dung(
                        loai_tru=self._models_khong_kha_dung | models_da_thu,
                        buoc_tai_lai=not da_tu_do_trong_luot,
                    )
                    da_tu_do_trong_luot = True

                    if model_tu_do and model_tu_do not in models_da_thu:
                        hang_doi_model = [model_tu_do]
                        for m_do in self._models_da_do:
                            if (
                                m_do != model_tu_do
                                and m_do not in hang_doi_model
                                and m_do not in models_da_thu
                                and not self.trang_thai_phien.bi_loai(m_do)
                            ):
                                hang_doi_model.append(m_do)
                        chuyen_model = True
                        break

                    raise GeminiError(f"Loi khong the thu lai tu Gemini: {loi_cuoi}")

                if not _la_loi_quota_hoac_tam_thoi(status, body):
                    raise GeminiError(f"Loi khong the thu lai tu Gemini: {loi_cuoi}")

                co_loi_quota = True
                if _la_loi_het_quota_429(status, body):
                    # 429 = quota theo KEY -> xoay sang key ke tiep
                    keys_bi_429.add(self._chi_so_key)
                    self._xoay_key()
                    if len(keys_bi_429) >= so_key:
                        ly_do_bo_model = f"429 sach {so_key} key"
                        self.trang_thai_phien.tam_nghi(model_hien_tai, ly_do_bo_model, nhanh=nhanh)
                        con_fallback = _con_fallback()
                        if con_fallback:
                            model_ke_tiep = con_fallback[0]
                            print(
                                f"[Gemini] Model '{model_hien_tai}' het quota (429) tren tat ca {so_key} API key "
                                f"-> tam nghi nhanh [{nhanh}] "
                                f"{self.trang_thai_phien.thoi_gian_tam_nghi_giay / 60:.0f} phut. "
                                f"Cho {self.nghi_chuyen_model_429_giay:.1f}s roi chuyen ngay sang model du phong "
                                f"'{model_ke_tiep}'..."
                            )
                            self._sleep(self.nghi_chuyen_model_429_giay)
                            self.model = model_ke_tiep
                            hang_doi_model = con_fallback
                            chuyen_model = True
                        break
                    print(
                        f"[Gemini] Gap loi rate limit/quota ({status}) o model '{model_hien_tai}', "
                        f"xoay sang key #{self._chi_so_key + 1}/{so_key}, cho {self.nghi_doi_key_giay:.1f}s..."
                    )
                    self._sleep(self.nghi_doi_key_giay)
                    continue

                # 500/502/503/504 / overloaded = qua tai theo MODEL -> chi thu gon vai luot roi doi model
                so_luot_qua_tai += 1
                self._xoay_key()
                if so_luot_qua_tai >= self.so_luot_qua_tai_toi_da:
                    ly_do_bo_model = f"qua tai {status} x{so_luot_qua_tai}"
                    self.trang_thai_phien.tam_nghi(model_hien_tai, ly_do_bo_model, nhanh=nhanh)
                    if model_hien_tai not in models_loi_qua_tai:
                        models_loi_qua_tai.append(model_hien_tai)
                    break
                nghi = self._thoi_gian_nghi_qua_tai(so_luot_qua_tai)
                print(
                    f"[Gemini] Model '{model_hien_tai}' qua tai server ({status}) luot "
                    f"{so_luot_qua_tai}/{self.so_luot_qua_tai_toi_da}, thu lai sau {nghi:.1f}s "
                    f"(key #{self._chi_so_key + 1}/{so_key})..."
                )
                self._sleep(nghi)

            if not chuyen_model:
                con_fallback = _con_fallback()
                if con_fallback:
                    model_ke_tiep = con_fallback[0]
                    print(
                        f"[Gemini] Model '{model_hien_tai}' that bai ({ly_do_bo_model or 'het luot thu'}) "
                        f"-> chuyen NGAY sang model du phong '{model_ke_tiep}'..."
                    )
                    self.model = model_ke_tiep
                    hang_doi_model = con_fallback

        if co_loi_quota:
            if bat_tim_kiem_web and cho_phep_ha_cap_khong_tim_kiem:
                self._google_search_het_quota = True
                print(
                    "[Gemini] Google Search Grounding gap loi quota/qua tai (429/503) tren tat ca key/model. "
                    f"Tu dong ha cap goi lai model '{model_ban_dau}' khong dung tool google_search..."
                )
                self.model = model_ban_dau
                return self._goi_generate_content(
                    parts=parts,
                    system_instruction=system_instruction,
                    nhiet_do=nhiet_do,
                    yeu_cau_json=yeu_cau_json,
                    max_output_tokens=max_output_tokens,
                    so_vong_toi_da=so_vong,
                    bat_tim_kiem_web=False,
                    tra_ve_nguon=tra_ve_nguon,
                    cho_phep_ha_cap_khong_tim_kiem=False,
                    timeout_giay=timeout_giay,
                )
            # Vong hoi phuc nhe: moi model deu da that bai va co loi tam thoi 5xx -> nghi 20s, thu lai DUNG 1 vong
            # cho model van ban uu tien nhat da dinh 5xx (khong ap dung cho nhanh Grounding vi da co ha cap rieng)
            if not bat_tim_kiem_web and not _la_vong_hoi_phuc and models_loi_qua_tai:
                model_uu_tien = models_loi_qua_tai[0]
                print(
                    f"[Gemini] Toan bo model ({' -> '.join(thu_tu_models_da_thu)}) deu that bai vi loi tam thoi. "
                    f"Nghi {self.nghi_hoi_phuc_giay:.0f}s roi thu hoi phuc 1 vong cho model uu tien "
                    f"'{model_uu_tien}' truoc khi bao hong..."
                )
                self._sleep(self.nghi_hoi_phuc_giay)
                return self._goi_generate_content(
                    parts=parts,
                    system_instruction=system_instruction,
                    nhiet_do=nhiet_do,
                    yeu_cau_json=yeu_cau_json,
                    max_output_tokens=max_output_tokens,
                    so_vong_toi_da=so_vong,
                    bat_tim_kiem_web=False,
                    tra_ve_nguon=tra_ve_nguon,
                    cho_phep_ha_cap_khong_tim_kiem=False,
                    timeout_giay=timeout_giay,
                    _hang_doi_ep=[model_uu_tien],
                    _la_vong_hoi_phuc=True,
                )
            raise GeminiQuotaError(
                f"Tat ca {so_key} API key Gemini va cac model ({' -> '.join(thu_tu_models_da_thu)}) "
                f"deu gap loi quota/tam thoi. Loi cuoi: {loi_cuoi}"
            )
        raise GeminiError(f"Khong the goi Gemini API. Loi cuoi: {loi_cuoi}")

    def tao_van_ban(
        self,
        prompt: str,
        system_instruction: str | None = None,
        nhiet_do: float = 0.75,
        yeu_cau_json: bool = False,
        max_output_tokens: int = 8192,
        so_vong_toi_da: int | None = None,
        bat_tim_kiem_web: bool = False,
        tra_ve_nguon: bool = False,
        cho_phep_ha_cap_khong_tim_kiem: bool = True,
        timeout_giay: int | None = None,
    ) -> str | tuple[str, list[dict[str, str]]]:
        """Goi Gemini API, tu dong xoay key, tu do model khi 404/400, chuyen fallback khi 429 va ho tro Google Search Grounding."""
        return self._goi_generate_content(
            parts=[{"text": prompt}],
            system_instruction=system_instruction,
            nhiet_do=nhiet_do,
            yeu_cau_json=yeu_cau_json,
            max_output_tokens=max_output_tokens,
            so_vong_toi_da=so_vong_toi_da,
            bat_tim_kiem_web=bat_tim_kiem_web,
            tra_ve_nguon=tra_ve_nguon,
            cho_phep_ha_cap_khong_tim_kiem=cho_phep_ha_cap_khong_tim_kiem,
            timeout_giay=timeout_giay,
        )

    @staticmethod
    def _tao_parts_anh_inline(
        duong_dan_anh: Path | str | list[Path | str],
        mime_type: str | None = None,
    ) -> list[dict[str, Any]]:
        """Doc 1 hoac nhieu file anh PNG/JPEG sang danh sach parts inlineData base64 cho Gemini Vision."""
        ds_path = (
            [Path(p) for p in duong_dan_anh]
            if isinstance(duong_dan_anh, (list, tuple))
            else [Path(duong_dan_anh)]
        )
        if not ds_path:
            raise ValueError("Can truyen it nhat 1 duong dan anh cho Gemini Vision.")
        parts_anh: list[dict[str, Any]] = []
        for p in ds_path:
            if not p.exists():
                raise FileNotFoundError(f"Khong tim thay file anh cho Gemini Vision: {p}")
            du_lieu_bytes = p.read_bytes()
            if not du_lieu_bytes:
                raise ValueError(f"File anh rong: {p}")
            mt = mime_type
            if not mt:
                doan_mime, _ = mimetypes.guess_type(str(p))
                mt = doan_mime if (doan_mime and doan_mime.startswith("image/")) else "image/png"
            b64 = base64.b64encode(du_lieu_bytes).decode("ascii")
            parts_anh.append(
                {
                    "inlineData": {
                        "mimeType": mt,
                        "data": b64,
                    }
                }
            )
        return parts_anh

    def tao_van_ban_voi_anh(
        self,
        prompt: str,
        duong_dan_anh: Path | str | list[Path | str],
        mime_type: str | None = None,
        system_instruction: str | None = None,
        nhiet_do: float = 0.3,
        yeu_cau_json: bool = False,
        max_output_tokens: int = 8192,
        so_vong_toi_da: int | None = None,
    ) -> str:
        """Goi Gemini Vision voi 1 hoac nhieu anh (base64 inlineData), dung chung co che xoay key & fallback model."""
        parts = [{"text": prompt}] + self._tao_parts_anh_inline(duong_dan_anh, mime_type=mime_type)
        kq = self._goi_generate_content(
            parts=parts,
            system_instruction=system_instruction,
            nhiet_do=nhiet_do,
            yeu_cau_json=yeu_cau_json,
            max_output_tokens=max_output_tokens,
            so_vong_toi_da=so_vong_toi_da,
            bat_tim_kiem_web=False,
            tra_ve_nguon=False,
        )
        assert isinstance(kq, str)
        return kq

    def tao_json_voi_anh(
        self,
        prompt: str,
        duong_dan_anh: Path | str | list[Path | str],
        mime_type: str | None = None,
        system_instruction: str | None = None,
        nhiet_do: float = 0.25,
        max_output_tokens: int = 8192,
        so_lan_thu_lai_json: int = 2,
    ) -> Any:
        """Goi Gemini Vision yeu cau tra ve JSON hop le (co lam sach markdown va thu lai khi loi cu phap)."""
        prompt_hien_tai = prompt
        loi_gan_nhat: Exception | None = None
        gioi_han_token = max(1024, min(TRAN_MAX_OUTPUT_TOKENS, int(max_output_tokens)))

        for lan in range(so_lan_thu_lai_json + 1):
            try:
                raw = self.tao_van_ban_voi_anh(
                    prompt=prompt_hien_tai,
                    duong_dan_anh=duong_dan_anh,
                    mime_type=mime_type,
                    system_instruction=system_instruction,
                    nhiet_do=nhiet_do if lan == 0 else max(0.1, nhiet_do - 0.1 * lan),
                    yeu_cau_json=True,
                    max_output_tokens=gioi_han_token,
                )
                return parse_json_an_toan(raw)
            except (json.JSONDecodeError, ValueError, GeminiError) as err:
                if isinstance(err, GeminiQuotaError):
                    raise
                if isinstance(err, GeminiError) and "noi dung rong" not in str(err).lower():
                    raise
                loi_gan_nhat = err
                if lan < so_lan_thu_lai_json:
                    gioi_han_token = tinh_max_output_tokens_thu_lai(gioi_han_token)
                    prompt_hien_tai = (
                        f"{prompt}\n\n"
                        f"LUU Y BAT BUOC: Lan tra loi truoc bi loi JSON ({err}). "
                        "Hay tra ve DUY NHAT 1 doi tuong JSON hop le 100%, khong boc markdown."
                    )

        raise GeminiError(
            f"Khong the parse JSON hop le tu Gemini Vision sau {so_lan_thu_lai_json + 1} lan: {loi_gan_nhat}"
        )

    def tao_json(
        self,
        prompt: str,
        system_instruction: str | None = None,
        nhiet_do: float = 0.7,
        max_output_tokens: int = 8192,
        so_lan_thu_lai_json: int = 2,
        bat_tim_kiem_web: bool = False,
        tra_ve_nguon: bool = False,
        timeout_giay: int | None = None,
    ) -> Any:
        """Goi Gemini yeu cau tra ve JSON (responseMimeType=application/json), tu lam sach & va JSON cat do,
        thu lai toi da 2 lan voi maxOutputTokens tang NHE va bi khoa tran 12288 (khong bao gio 32768/65536)."""
        prompt_hien_tai = prompt
        loi_gan_nhat: Exception | None = None
        nguon_gop: list[dict[str, str]] = []
        url_da_co: set[str] = set()
        gioi_han_token = max(1024, min(TRAN_MAX_OUTPUT_TOKENS, int(max_output_tokens)))

        for lan in range(so_lan_thu_lai_json + 1):
            try:
                ket_qua_raw = self.tao_van_ban(
                    prompt=prompt_hien_tai,
                    system_instruction=system_instruction,
                    nhiet_do=nhiet_do if lan == 0 else max(0.2, nhiet_do - 0.25 * lan),
                    yeu_cau_json=True,
                    max_output_tokens=gioi_han_token,
                    bat_tim_kiem_web=bat_tim_kiem_web,
                    tra_ve_nguon=True,
                    timeout_giay=timeout_giay,
                )
                assert isinstance(ket_qua_raw, tuple)
                raw, nguon_lan = ket_qua_raw
                for item in nguon_lan:
                    u = item.get("url", "")
                    if u and u not in url_da_co:
                        url_da_co.add(u)
                        nguon_gop.append(item)

                parsed = parse_json_an_toan(raw)
                self.nguon_tham_khao_gan_nhat = nguon_gop
                if tra_ve_nguon:
                    return parsed, nguon_gop
                return parsed
            except (json.JSONDecodeError, ValueError, GeminiError) as err:
                if isinstance(err, GeminiQuotaError):
                    raise
                if isinstance(err, GeminiError) and "noi dung rong" not in str(err).lower():
                    raise
                loi_gan_nhat = err
                if lan < so_lan_thu_lai_json:
                    gioi_han_token = tinh_max_output_tokens_thu_lai(gioi_han_token)
                    print(
                        f"[Gemini] JSON loi cu phap / rong (lan {lan + 1}/{so_lan_thu_lai_json}), "
                        f"dang thu lai voi maxOutputTokens={gioi_han_token}..."
                    )
                    prompt_hien_tai = (
                        f"{prompt}\n\n"
                        "LUU Y BAT BUOC: Lan tra loi truoc bi loi cu phap JSON hoac het token "
                        f"({err}). Hay tra ve DUY NHAT 1 doi tuong JSON hop le 100%, ngan gon dung cau truc, "
                        "khong kem giai thich, khong boc markdown, thoat ky tu \\\\ dung chuan (dac biet trong cong thuc LaTeX)."
                    )

        raise GeminiError(
            f"Khong the parse JSON hop le sau {so_lan_thu_lai_json + 1} lan goi Gemini: {loi_gan_nhat}"
        )
