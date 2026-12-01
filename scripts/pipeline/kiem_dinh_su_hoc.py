# -*- coding: utf-8 -*-
"""Anime v4.2: Ho so ngoai hinh lich su + Cong Kiem Dinh Su Hoc & Toan Hoc truoc buoc sinh anh/TTS.

Gom 3 phan (chi dung Python stdlib, luong text cua gemini_client.py):
1. Chuan hoa du lieu nghien cuu: `hoSoNgoaiHinhLichSu` (moi nhan vat that), `boiCanhThoiDai`
   (the ky / quoc gia / kien truc / anh sang dung thoi dai) va `danhSachSuKienXacMinh` (moc nam, dia diem,
   dinh ly/cong thuc kem nguon Google Search Grounding).
2. Lop kiem dinh TAT DINH (khong can mang): doi chieu moc nam (namMoc / mocDiaDiem / mocThoiGian / bao co)
   voi tap nam da xac minh, cong thuc LaTeX lech nho so voi cong thuc da xac minh, so hoc thuan so,
   logic tuoi nhan vat, nhan vat khong co trong tu lieu va do vat sai thoi dai trong mo ta.
3. Mot luot AI duy nhat (Checkpoint `checkpoint_kiem_dinh.json`) doi chieu 4 truc va tra ve ban va JSON
   ap thang vao kich ban. API qua tai / mat mang -> chi ghi canh bao, KHONG lam sap tap.

Bao cao: du_lieu/<slug>/bao_cao_kiem_dinh_su_hoc.json
"""

from __future__ import annotations

import argparse
import ast
import copy
import datetime
import difflib
import hashlib
import json
import operator
import re
import sys
import unicodedata
from pathlib import Path
from typing import Any

GOC_DU_AN = Path(__file__).resolve().parents[2]
if str(GOC_DU_AN) not in sys.path:
    sys.path.insert(0, str(GOC_DU_AN))

PHIEN_BAN_KIEM_DINH = "v4.2"
TEN_CHECKPOINT_KIEM_DINH = "checkpoint_kiem_dinh.json"
TEN_BAO_CAO_KIEM_DINH = "bao_cao_kiem_dinh_su_hoc.json"

KHOA_HO_SO = "hoSoNgoaiHinhLichSu"
KHOA_THOI_DAI = "boiCanhThoiDai"
KHOA_SU_KIEN = "danhSachSuKienXacMinh"

TRUC_THOI_GIAN = "moc_thoi_gian_tuoi_tac"
TRUC_TOAN_HOC = "chinh_xac_toan_hoc"
TRUC_SU_KIEN = "su_kien_vai_tro"
TRUC_TAO_HINH = "tao_hinh_boi_canh"
CAC_TRUC_KIEM_DINH: tuple[str, ...] = (TRUC_THOI_GIAN, TRUC_TOAN_HOC, TRUC_SU_KIEN, TRUC_TAO_HINH)

# Luat cam chung cho MOI nhan vat lich su (chong bien nha toan hoc thanh nhan vat shonen dai tra)
DIEU_CAM_CHUNG_EN: tuple[str, ...] = (
    "generic spiky or gravity-defying anime hair",
    "unnatural neon or rainbow hair colors",
    "generic teenage anime protagonist face",
    "fantasy armor, ninja gear or fantasy costumes",
)
# Them cho nhan vat / boi canh truoc the ky 20
DIEU_CAM_TRUOC_THE_KY_20_EN: tuple[str, ...] = (
    "hoodies",
    "zippers",
    "t-shirts with prints",
    "sneakers",
    "jeans",
    "modern plastic or thin-metal rectangular eyeglasses",
    "digital wristwatches",
    "smartphones or headphones",
)
VAT_CAM_BOI_CANH_TRUOC_THE_KY_20_EN: tuple[str, ...] = (
    "fluorescent tube lights",
    "electric light bulbs",
    "electric wires and power poles",
    "plastic boards or plastic furniture",
    "whiteboards",
    "computers or screens",
    "cars or asphalt roads",
    "modern signage",
)
VAT_CAM_BOI_CANH_CO_DAI_EN: tuple[str, ...] = (
    "printed books",
    "glass-pane windows",
    "mechanical clocks",
    "gunpowder weapons",
)
# Tu khoa nhan dien do vat hien dai trong mo ta (bo dau, chu thuong)
TU_KHOA_HIEN_DAI: tuple[str, ...] = (
    "hoodie", "zipper", "khoa keo", "ao hoodie", "sneaker", "giay the thao", "jeans", "quan bo",
    "smartphone", "dien thoai", "headphone", "tai nghe", "laptop", "may tinh xach tay",
    "fluorescent", "den huynh quang", "neon", "day dien", "power line", "electric wire",
    "plastic", "nhua", "whiteboard", "bang trang", "computer screen", "man hinh",
)

TRUONG_DUOC_VA: frozenset[str] = frozenset(
    {
        "phuDe", "loiThoai", "loiDocTts", "noiDung", "latex", "nhan", "namMoc", "tieuDeNho", "mocDiaDiem",
        "nam", "moTa", "ngayPhatHanh", "tieuDeBao", "tieuDePhu", "congThucMinhHoa", "phuDeHoi",
        "moTaNgoaiHinh", "moTaTiengAnh", "suKien", "nhanAnhMinhHoa",
    }
)
SO_MUC_GUI_AI_TOI_DA = 420
DO_DAI_GIA_TRI_GUI_AI = 320
NGUONG_TRUNG_KHOP_SU_KIEN = 0.34
SO_KY_TU_LECH_CONG_THUC_TOI_DA = 2


# ---------------------------------------------------------------------------
# Tien ich chuoi
# ---------------------------------------------------------------------------

def bo_dau(van_ban: Any) -> str:
    chuoi = str(van_ban or "").replace("đ", "d").replace("Đ", "D")
    chuoi = unicodedata.normalize("NFD", chuoi)
    return "".join(c for c in chuoi if unicodedata.category(c) != "Mn").lower()


_TU_BO_QUA_TEN = {"the", "von", "van", "der", "de", "la", "le", "du", "di", "da", "ibn", "bin", "al", "nha", "toan", "hoc"}


def _token_ten(van_ban: Any) -> set[str]:
    return {t for t in re.findall(r"[a-z0-9]+", bo_dau(van_ban)) if len(t) >= 3 and t not in _TU_BO_QUA_TEN}


def _token_noi_dung(van_ban: Any) -> set[str]:
    return {t for t in re.findall(r"[a-z]+", bo_dau(van_ban)) if len(t) >= 3}


def _chuoi(gia_tri: Any, gioi_han: int = 400) -> str:
    if isinstance(gia_tri, (list, tuple)):
        gia_tri = "; ".join(str(x).strip() for x in gia_tri if str(x).strip())
    chuoi = re.sub(r"\s+", " ", str(gia_tri or "")).strip()
    return chuoi[:gioi_han].rstrip()


_MAU_NAM = re.compile(r"(?<![\d.,/^_])(\d{3,4})(?![\d.,])")


def trich_nam(van_ban: Any, chi_4_chu_so: bool = False) -> list[int]:
    """Trich cac so co dang nam (3-4 chu so, 300..2100) tu chuoi; chi_4_chu_so=True -> bo nam 3 chu so."""
    ket_qua: list[int] = []
    for m in _MAU_NAM.finditer(str(van_ban or "")):
        so = m.group(1)
        if chi_4_chu_so and len(so) != 4:
            continue
        nam = int(so)
        if 300 <= nam <= 2100:
            ket_qua.append(nam)
    return ket_qua


def uoc_luong_the_ky(*nguon: Any) -> int | None:
    """Uoc luong the ky (19 = the ky 19) tu chuoi tu do; TCN/BC -> 0 (co dai). Khong xac dinh -> None."""
    gop = " ".join(_chuoi(x, 600) for x in nguon if x)
    khong_dau = bo_dau(gop)
    if re.search(r"\b(tcn|truoc cong nguyen|bc|bce)\b", khong_dau) or "ancient" in khong_dau or "co dai" in khong_dau:
        return 0
    m = re.search(r"(?:the ky|century)\s*(\d{1,2})|(\d{1,2})\s*(?:st|nd|rd|th)\s*century", khong_dau)
    if m:
        return int(m.group(1) or m.group(2))
    m_la_ma = re.search(r"the ky\s+([ivxl]+)\b", khong_dau)
    if m_la_ma:
        bang = {"i": 1, "v": 5, "x": 10, "l": 50}
        so = 0
        ky = m_la_ma.group(1)
        for i, c in enumerate(ky):
            gt = bang[c]
            so += -gt if i + 1 < len(ky) and bang[ky[i + 1]] > gt else gt
        if 1 <= so <= 21:
            return so
    nam = trich_nam(gop)
    if nam:
        return min(nam) // 100 + 1
    return None


def _gop_duy_nhat(*nhom: Any, gioi_han: int = 14) -> list[str]:
    ket_qua: list[str] = []
    da_co: set[str] = set()
    for ds in nhom:
        if isinstance(ds, str):
            ds = [x for x in re.split(r"[;\n]", ds)]
        for x in ds or []:
            s = _chuoi(x, 120)
            k = bo_dau(s)
            if s and k not in da_co:
                da_co.add(k)
                ket_qua.append(s)
    return ket_qua[:gioi_han]


# ---------------------------------------------------------------------------
# 1. Chuan hoa ho so ngoai hinh / boi canh thoi dai / su kien xac minh
# ---------------------------------------------------------------------------

def chuan_hoa_ho_so_ngoai_hinh(
    raw: Any,
    ten_mac_dinh: str = "",
    nien_dai: str = "",
) -> dict[str, Any] | None:
    """Chuan hoa hoSoNgoaiHinhLichSu cua 1 nhan vat that; thieu ten -> None."""
    hs = raw if isinstance(raw, dict) else {}
    ten_raw = hs.get("tenChinhXac")
    if isinstance(ten_raw, dict):
        ten_qt = _chuoi(ten_raw.get("quocTe") or ten_raw.get("en") or ten_raw.get("goc"), 120)
        ten_vi = _chuoi(ten_raw.get("tiengViet") or ten_raw.get("vi"), 120)
    else:
        ten_qt = _chuoi(ten_raw, 120)
        ten_vi = ""
    ten_qt = ten_qt or _chuoi(ten_mac_dinh, 120)
    if not ten_qt:
        return None
    ten_vi = ten_vi or ten_qt

    quoc_tich = _chuoi(hs.get("quocTichSacToc"), 160)
    do_tuoi = _chuoi(hs.get("doTuoiTrongTap"), 120)
    guong_mat = _chuoi(hs.get("dacDiemGuongMatThat"), 420)
    trang_phuc = _chuoi(hs.get("trangPhucChuanThoiDai"), 420)
    the_ky = uoc_luong_the_ky(quoc_tich, trang_phuc, nien_dai)
    cam_them: tuple[str, ...] = DIEU_CAM_CHUNG_EN
    if the_ky is not None and the_ky < 20:
        cam_them = cam_them + DIEU_CAM_TRUOC_THE_KY_20_EN
    dieu_cam = _gop_duy_nhat(hs.get("dieuCamSaiThoiDai") or [], cam_them, gioi_han=16)

    ket_qua: dict[str, Any] = {
        "tenChinhXac": {"quocTe": ten_qt, "tiengViet": ten_vi},
        "quocTichSacToc": quoc_tich,
        "doTuoiTrongTap": do_tuoi,
        "dacDiemGuongMatThat": guong_mat,
        "trangPhucChuanThoiDai": trang_phuc,
        "dieuCamSaiThoiDai": dieu_cam,
    }
    if the_ky is not None:
        ket_qua["theKy"] = the_ky
    return ket_qua


def chuan_hoa_boi_canh_thoi_dai(raw: Any, nien_dai_goi_y: str = "") -> dict[str, Any]:
    """Chuan hoa boiCanhThoiDai (the ky, quoc gia, kien truc, anh sang dung thoi dai, vat cam hien dai)."""
    bc = raw if isinstance(raw, dict) else {}
    the_ky_txt = _chuoi(bc.get("theKy") or bc.get("thoiDai"), 120)
    quoc_gia = _chuoi(bc.get("quocGia") or bc.get("diaDiem"), 160)
    kien_truc = _chuoi(bc.get("kienTrucDacTrung") or bc.get("kienTruc"), 360)
    anh_sang = _chuoi(bc.get("anhSangThoiDai") or bc.get("anhSang"), 260)
    if not (the_ky_txt or quoc_gia or kien_truc or anh_sang):
        return {}
    the_ky = uoc_luong_the_ky(the_ky_txt, nien_dai_goi_y)
    vat_cam_them: tuple[str, ...] = ()
    if the_ky is not None and the_ky < 20:
        vat_cam_them = VAT_CAM_BOI_CANH_TRUOC_THE_KY_20_EN
        if the_ky <= 5:
            vat_cam_them = vat_cam_them + VAT_CAM_BOI_CANH_CO_DAI_EN
    ket_qua: dict[str, Any] = {
        "theKy": the_ky_txt,
        "quocGia": quoc_gia,
        "kienTrucDacTrung": kien_truc,
        "anhSangThoiDai": anh_sang,
        "vatCamHienDai": _gop_duy_nhat(bc.get("vatCamHienDai") or [], vat_cam_them, gioi_han=16),
    }
    if the_ky is not None:
        ket_qua["theKySo"] = the_ky
    return ket_qua


def chuan_hoa_su_kien_xac_minh(raw_list: Any, gioi_han: int = 14) -> list[dict[str, str]]:
    """Chuan hoa danhSachSuKienXacMinh: {nam, diaDiem, suKien, nhanVat, dinhLyCongThuc, congThucLatex, nguon}."""
    ket_qua: list[dict[str, str]] = []
    for item in raw_list if isinstance(raw_list, list) else []:
        if not isinstance(item, dict):
            continue
        su_kien = _chuoi(item.get("suKien") or item.get("moTa"), 240)
        nam = _chuoi(item.get("nam"), 40)
        if not su_kien and not nam:
            continue
        latex = _chuoi(item.get("congThucLatex"), 240)
        if latex:
            try:
                from scripts.pipeline.tao_kich_ban_10p import kiem_tra_latex

                latex, _ = kiem_tra_latex(latex)
            except Exception:  # pragma: no cover - chi phong thu
                pass
        nguon = item.get("nguon") or item.get("nguonDoiChieu") or ""
        if isinstance(nguon, list):
            nguon = next((str(x).strip() for x in nguon if str(x).strip()), "")
        ket_qua.append(
            {
                "nam": nam,
                "diaDiem": _chuoi(item.get("diaDiem"), 160),
                "suKien": su_kien,
                "nhanVat": _chuoi(item.get("nhanVat"), 120),
                "dinhLyCongThuc": _chuoi(item.get("dinhLyCongThuc") or item.get("dinhLy"), 200),
                "congThucLatex": latex,
                "nguon": _chuoi(nguon, 300),
            }
        )
        if len(ket_qua) >= gioi_han:
            break
    return ket_qua


# ---------------------------------------------------------------------------
# 2. Gan ho so tu lieu vao kich ban (danhSachNhanVat + boiCanhThoiDai)
# ---------------------------------------------------------------------------

def _ten_cua_nhan_vat_that(nv_that: dict[str, Any]) -> list[str]:
    ds = [str(nv_that.get("ten") or "")]
    hs = nv_that.get(KHOA_HO_SO)
    if isinstance(hs, dict) and isinstance(hs.get("tenChinhXac"), dict):
        ds += [str(hs["tenChinhXac"].get("quocTe") or ""), str(hs["tenChinhXac"].get("tiengViet") or "")]
    return [x for x in ds if x.strip()]


def tim_nhan_vat_that(nv: dict[str, Any], ds_nhan_vat_that: list[dict[str, Any]]) -> dict[str, Any] | None:
    """Khop nhan vat kich ban voi nhan vat that (ten/id, bo dau, trung token ho/ten >= 3 ky tu)."""
    token_nv = _token_ten(nv.get("ten")) | _token_ten(str(nv.get("id") or "").replace("_", " "))
    if nv.get("tenThat"):
        token_nv |= _token_ten(nv.get("tenThat"))
    if not token_nv:
        return None
    tot_nhat: tuple[float, dict[str, Any] | None] = (0.0, None)
    for that in ds_nhan_vat_that:
        if not isinstance(that, dict):
            continue
        token_that: set[str] = set()
        for ten in _ten_cua_nhan_vat_that(that):
            token_that |= _token_ten(ten)
        if not token_that:
            continue
        chung = token_nv & token_that
        if not chung:
            continue
        diem = len(chung) / max(1, min(len(token_nv), len(token_that)))
        if diem > tot_nhat[0]:
            tot_nhat = (diem, that)
    return tot_nhat[1]


def _la_mascot(nv: dict[str, Any]) -> bool:
    return bool(nv.get("laMascot")) or str(nv.get("id") or "").strip().lower().startswith("mascot")


def dong_bo_ho_so_tu_lieu(
    kich_ban: dict[str, Any],
    tu_lieu: dict[str, Any] | None,
) -> tuple[dict[str, Any], dict[str, Any]]:
    """Gan hoSoNgoaiHinhLichSu + tenThat cho nhan vat khop ten va boiCanhThoiDai vao kich ban (ban sao)."""
    kb = copy.deepcopy(kich_ban) if isinstance(kich_ban, dict) else {}
    thong_ke: dict[str, Any] = {"daGanHoSo": [], "khongCoTrongTuLieu": []}
    if not isinstance(tu_lieu, dict):
        return kb, thong_ke
    ds_that = [x for x in (tu_lieu.get("nhanVatThat") or []) if isinstance(x, dict)]
    for nv in kb.get("danhSachNhanVat") or []:
        if not isinstance(nv, dict) or _la_mascot(nv):
            continue
        that = tim_nhan_vat_that(nv, ds_that)
        if that is None:
            thong_ke["khongCoTrongTuLieu"].append(str(nv.get("id") or nv.get("ten") or ""))
            continue
        hs = chuan_hoa_ho_so_ngoai_hinh(
            that.get(KHOA_HO_SO), ten_mac_dinh=str(that.get("ten") or ""), nien_dai=str(that.get("nienDai") or "")
        )
        if hs is None:
            continue
        nv[KHOA_HO_SO] = hs
        nv["tenThat"] = hs["tenChinhXac"]["quocTe"]
        if that.get("nienDai"):
            nv["nienDai"] = str(that.get("nienDai"))
        thong_ke["daGanHoSo"].append(str(nv.get("id") or ""))
    thoi_dai = tu_lieu.get(KHOA_THOI_DAI)
    if isinstance(thoi_dai, dict) and thoi_dai:
        kb[KHOA_THOI_DAI] = copy.deepcopy(thoi_dai)
    return kb, thong_ke


# ---------------------------------------------------------------------------
# 3. Lop kiem dinh tat dinh
# ---------------------------------------------------------------------------

def _lay_theo_duong_dan(goc: Any, duong_dan: str) -> tuple[bool, Any]:
    tokens = re.findall(r"([A-Za-z0-9_]+)|\[(\d+)\]", str(duong_dan or ""))
    if not tokens:
        return False, None
    cur = goc
    for khoa, chi_so in tokens:
        if khoa:
            if not isinstance(cur, dict) or khoa not in cur:
                return False, None
            cur = cur[khoa]
        else:
            i = int(chi_so)
            if not isinstance(cur, list) or not 0 <= i < len(cur):
                return False, None
            cur = cur[i]
    return True, cur


def _dat_theo_duong_dan(goc: Any, duong_dan: str, gia_tri: str) -> bool:
    tokens = re.findall(r"([A-Za-z0-9_]+)|\[(\d+)\]", str(duong_dan or ""))
    if not tokens:
        return False
    cur = goc
    for idx, (khoa, chi_so) in enumerate(tokens):
        cuoi = idx == len(tokens) - 1
        if khoa:
            if not isinstance(cur, dict) or khoa not in cur:
                return False
            if cuoi:
                cur[khoa] = gia_tri
                return True
            cur = cur[khoa]
        else:
            i = int(chi_so)
            if not isinstance(cur, list) or not 0 <= i < len(cur):
                return False
            if cuoi:
                cur[i] = gia_tri
                return True
            cur = cur[i]
    return False


def _truong_cuoi(duong_dan: str) -> str:
    tokens = re.findall(r"([A-Za-z0-9_]+)|\[(\d+)\]", str(duong_dan or ""))
    for khoa, _ in reversed(tokens):
        if khoa:
            return khoa
    return ""


def _cha_cua(duong_dan: str) -> str:
    """'chuong[0].canh[1].phuDe[2]' -> 'chuong[0].canh[1]' ; 'a.b.loiThoai' -> 'a.b'."""
    m = re.match(r"^(.*)\.[A-Za-z0-9_]+(?:\[\d+\])?$", str(duong_dan or ""))
    return m.group(1) if m else ""


def thu_thap_su_kien_tu_lieu(tu_lieu: dict[str, Any] | None) -> list[dict[str, Any]]:
    """Gop moc su kien co nam tu timeline_su_kien, nienDaiChuan va danhSachSuKienXacMinh."""
    ds: list[dict[str, Any]] = []
    if not isinstance(tu_lieu, dict):
        return ds
    for khoa in ("timeline_su_kien", "nienDaiChuan", KHOA_SU_KIEN):
        for m in tu_lieu.get(khoa) or []:
            if not isinstance(m, dict):
                continue
            nam = trich_nam(m.get("nam"))
            mo_ta = " ".join(str(m.get(k) or "") for k in ("suKien", "moTa", "diaDiem", "nhanVat", "dinhLyCongThuc"))
            if nam:
                ds.append({"nam": nam[0], "token": _token_noi_dung(mo_ta), "moTa": _chuoi(mo_ta, 200)})
    return ds


def thu_thap_nam_xac_minh(tu_lieu: dict[str, Any] | None) -> set[int]:
    nam: set[int] = {sk["nam"] for sk in thu_thap_su_kien_tu_lieu(tu_lieu)}
    if isinstance(tu_lieu, dict):
        for nv in tu_lieu.get("nhanVatThat") or []:
            if isinstance(nv, dict):
                nam.update(trich_nam(nv.get("nienDai")))
    return nam


def _nam_sinh_mat(nien_dai: Any) -> tuple[int | None, int | None]:
    ds = trich_nam(nien_dai)
    if not ds:
        return None, None
    return ds[0], (ds[1] if len(ds) > 1 else None)


def _su_kien_khop_nhat(van_ban: str, su_kien: list[dict[str, Any]]) -> tuple[float, dict[str, Any] | None]:
    token = _token_noi_dung(van_ban)
    if not token:
        return 0.0, None
    tot: tuple[float, dict[str, Any] | None] = (0.0, None)
    for sk in su_kien:
        if not sk["token"]:
            continue
        diem = len(token & sk["token"]) / max(1, min(len(token), len(sk["token"])))
        if diem > tot[0]:
            tot = (diem, sk)
    return tot


def _chuan_hoa_latex_so_sanh(latex: Any) -> str:
    s = str(latex or "")
    s = re.sub(r"\\(left|right|displaystyle|,|;|!|quad|qquad)", "", s)
    s = s.replace("{", "").replace("}", "")
    return re.sub(r"\s+", "", s)


def _so_ky_tu_lech(a: str, b: str) -> int:
    lech = 0
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag != "equal":
            lech += max(i2 - i1, j2 - j1)
    return lech


_PHEP_TOAN = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.Pow: operator.pow,
    ast.USub: operator.neg,
    ast.UAdd: operator.pos,
}


def _tinh_bieu_thuc_so(bieu_thuc: str) -> float | None:
    """Tinh an toan bieu thuc chi gom so + - * / ^ ( ) (khong eval tuy y)."""
    s = bieu_thuc.replace("\\times", "*").replace("\\cdot", "*").replace("\\div", "/").replace("^", "**")
    s = s.replace("{", "(").replace("}", ")").replace(" ", "")
    if not s or not re.fullmatch(r"[0-9+\-*/().]+", s):
        return None
    try:
        cay = ast.parse(s, mode="eval")
    except SyntaxError:
        return None

    def _tinh(nut: ast.AST) -> float:
        if isinstance(nut, ast.Expression):
            return _tinh(nut.body)
        if isinstance(nut, ast.Constant) and isinstance(nut.value, (int, float)):
            return float(nut.value)
        if isinstance(nut, ast.BinOp) and type(nut.op) in _PHEP_TOAN:
            trai, phai = _tinh(nut.left), _tinh(nut.right)
            if isinstance(nut.op, ast.Pow) and abs(phai) > 64:
                raise ValueError("so mu qua lon")
            return _PHEP_TOAN[type(nut.op)](trai, phai)
        if isinstance(nut, ast.UnaryOp) and type(nut.op) in _PHEP_TOAN:
            return _PHEP_TOAN[type(nut.op)](_tinh(nut.operand))
        raise ValueError("nut khong ho tro")

    try:
        return _tinh(cay)
    except (ValueError, ZeroDivisionError, OverflowError):
        return None


def kiem_tra_so_hoc_latex(latex: str) -> str:
    """Dang 'A = B (= C)' toan so -> tra ve mo ta loi neu cac ve khong bang nhau, nguoc lai ''."""
    ve = [v for v in str(latex or "").split("=")]
    if len(ve) < 2:
        return ""
    gia_tri = [_tinh_bieu_thuc_so(v) for v in ve]
    if any(g is None for g in gia_tri):
        return ""
    goc = gia_tri[0]
    for g in gia_tri[1:]:
        if abs(float(g) - float(goc)) > 1e-9 * max(1.0, abs(float(goc))):  # type: ignore[arg-type]
            return f"Các vế của '{latex}' không bằng nhau ({' ≠ '.join(f'{x:g}' for x in gia_tri)})."  # type: ignore[union-attr]
    return ""


def _duyet_canh(kich_ban: dict[str, Any]):
    for ci, ch in enumerate(kich_ban.get("chuong") or []):
        if not isinstance(ch, dict):
            continue
        for ki, canh in enumerate(ch.get("canh") or []):
            if isinstance(canh, dict):
                yield f"chuong[{ci}].canh[{ki}]", canh


def _van_ban_canh(canh: dict[str, Any]) -> str:
    phan = [str(canh.get(k) or "") for k in ("tieuDeNho", "loiThoai", "phuDeHoi")]
    phan += [str(x) for x in (canh.get("phuDe") or []) if isinstance(x, str)]
    for lt in canh.get("luotThoai") or []:
        if isinstance(lt, dict):
            phan.append(str(lt.get("noiDung") or ""))
    bc = canh.get("baoChiCo")
    if isinstance(bc, dict):
        phan += [str(bc.get(k) or "") for k in ("tieuDeBao", "tieuDePhu", "nhanAnhMinhHoa")]
    return " ".join(phan)


def _cong_thuc_xac_minh(tu_lieu: dict[str, Any] | None) -> list[str]:
    ds: list[str] = []
    if not isinstance(tu_lieu, dict):
        return ds
    for kt in tu_lieu.get("kienThucToanCotLoi") or []:
        if isinstance(kt, dict) and str(kt.get("congThucLatex") or "").strip():
            ds.append(str(kt["congThucLatex"]).strip())
    for sk in tu_lieu.get(KHOA_SU_KIEN) or []:
        if isinstance(sk, dict) and str(sk.get("congThucLatex") or "").strip():
            ds.append(str(sk["congThucLatex"]).strip())
    return ds


def _them_loi(
    ds: list[dict[str, Any]],
    truc: str,
    duong_dan: str,
    gia_tri_sai: str,
    gia_tri_dung: str,
    ly_do: str,
    nguon: str = "tat_dinh",
) -> None:
    ds.append(
        {
            "truc": truc,
            "duongDan": duong_dan,
            "giaTriSai": gia_tri_sai,
            "giaTriDung": gia_tri_dung,
            "lyDo": ly_do,
            "nguon": nguon,
        }
    )


def kiem_dinh_tat_dinh(
    kich_ban: dict[str, Any],
    tu_lieu: dict[str, Any] | None,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """
    Tra ve (ban_va, canh_bao). ban_va co giaTriDung -> ap dung duoc; canh_bao chi ghi nhan (de AI xu ly).
    Khong goi mang, ket qua tat dinh 100%.
    """
    ban_va: list[dict[str, Any]] = []
    canh_bao: list[dict[str, Any]] = []
    if not isinstance(tu_lieu, dict) or not tu_lieu:
        return ban_va, canh_bao

    su_kien = thu_thap_su_kien_tu_lieu(tu_lieu)
    nam_hop_le = thu_thap_nam_xac_minh(tu_lieu)
    cong_thuc_dung = _cong_thuc_xac_minh(tu_lieu)
    cong_thuc_dung_chuan = {_chuan_hoa_latex_so_sanh(x): x for x in cong_thuc_dung}
    ds_that = [x for x in (tu_lieu.get("nhanVatThat") or []) if isinstance(x, dict)]
    thoi_dai = tu_lieu.get(KHOA_THOI_DAI) if isinstance(tu_lieu.get(KHOA_THOI_DAI), dict) else {}
    the_ky_tap = thoi_dai.get("theKySo") if isinstance(thoi_dai.get("theKySo"), int) else uoc_luong_the_ky(
        thoi_dai.get("theKy"), " ".join(str(nv.get("nienDai") or "") for nv in ds_that)
    )

    def _sua_nam(
        duong_dan: str, gia_tri: str, ngu_canh: str, chi_4: bool, ten_truong: str, cho_phep_sua: bool = True
    ) -> None:
        if not nam_hop_le:
            return
        for nam in trich_nam(gia_tri, chi_4_chu_so=chi_4):
            if nam in nam_hop_le:
                continue
            diem, sk = _su_kien_khop_nhat(ngu_canh, su_kien)
            if cho_phep_sua and sk is not None and diem >= NGUONG_TRUNG_KHOP_SU_KIEN:
                moi = re.sub(rf"(?<!\d){nam}(?!\d)", str(sk["nam"]), gia_tri)
                _them_loi(
                    ban_va, TRUC_THOI_GIAN, duong_dan, gia_tri, moi,
                    f"{ten_truong}: năm {nam} không có trong tư liệu; sự kiện khớp nhất là năm {sk['nam']} ({sk['moTa'][:90]}).",
                )
                gia_tri = moi
            else:
                _them_loi(
                    canh_bao, TRUC_THOI_GIAN, duong_dan, gia_tri, "",
                    f"{ten_truong}: năm {nam} không có trong tư liệu đã xác minh.",
                )

    # 3a. Moc thoi gian tren the dia diem / namMoc / mocDiaDiem / mocThoiGian / bao co
    for goc_dd, canh in _duyet_canh(kich_ban):
        ngu_canh = _van_ban_canh(canh)
        for truong in ("namMoc", "mocDiaDiem"):
            gt = canh.get(truong)
            if isinstance(gt, str) and gt.strip():
                _sua_nam(f"{goc_dd}.{truong}", gt, ngu_canh, False, truong)
        gt_tdn = canh.get("tieuDeNho")
        if isinstance(gt_tdn, str) and gt_tdn.strip():
            # tieuDeNho co the chua so khong phai nam (bien so xe, so trang...) -> chi canh bao, AI quyet dinh
            _sua_nam(f"{goc_dd}.tieuDeNho", gt_tdn, ngu_canh, True, "tieuDeNho", cho_phep_sua=False)
        for mi, moc in enumerate(canh.get("mocThoiGian") or []):
            if isinstance(moc, dict) and isinstance(moc.get("nam"), str):
                _sua_nam(f"{goc_dd}.mocThoiGian[{mi}].nam", moc["nam"], str(moc.get("moTa") or ""), False, "mocThoiGian")
        bc = canh.get("baoChiCo")
        if isinstance(bc, dict) and isinstance(bc.get("ngayPhatHanh"), str) and bc["ngayPhatHanh"].strip():
            ngu_canh_bao = " ".join(str(bc.get(k) or "") for k in ("tieuDeBao", "tieuDePhu")) + " " + ngu_canh
            _sua_nam(f"{goc_dd}.baoChiCo.ngayPhatHanh", bc["ngayPhatHanh"], ngu_canh_bao, False, "CanhBaoChiCo")

        # 3b. Logic tuoi: nhan vat xuat hien truoc nam sinh
        nam_canh = trich_nam(canh.get("namMoc") or canh.get("mocDiaDiem"))
        if nam_canh:
            for nv in canh.get("nhanVat") or []:
                if not isinstance(nv, dict):
                    continue
                nv_kb = next(
                    (x for x in kich_ban.get("danhSachNhanVat") or [] if isinstance(x, dict) and x.get("id") == nv.get("id")),
                    None,
                )
                that = tim_nhan_vat_that(nv_kb, ds_that) if nv_kb else None
                sinh, _mat = _nam_sinh_mat(that.get("nienDai")) if that else (None, None)
                if sinh is not None and nam_canh[0] < sinh:
                    _them_loi(
                        canh_bao, TRUC_THOI_GIAN, f"{goc_dd}.namMoc", str(canh.get("namMoc") or ""), "",
                        f"{that.get('ten')} sinh năm {sinh} nhưng xuất hiện trong cảnh năm {nam_canh[0]}.",
                    )

        # 3c. Cong thuc LaTeX: lech nho so voi cong thuc da xac minh -> va; so hoc thuan so sai -> canh bao
        ds_ct: list[tuple[str, str]] = []
        for li, ct in enumerate(canh.get("congThucLatex") or []):
            if isinstance(ct, dict) and isinstance(ct.get("latex"), str):
                ds_ct.append((f"{goc_dd}.congThucLatex[{li}].latex", ct["latex"]))
        if isinstance(bc, dict) and isinstance(bc.get("congThucMinhHoa"), str) and bc["congThucMinhHoa"].strip():
            ds_ct.append((f"{goc_dd}.baoChiCo.congThucMinhHoa", bc["congThucMinhHoa"]))
        for dd_ct, latex in ds_ct:
            chuan = _chuan_hoa_latex_so_sanh(latex)
            if not chuan or chuan in cong_thuc_dung_chuan:
                continue
            gan_nhat = None
            lech_min = 10**6
            for k_chuan, goc in cong_thuc_dung_chuan.items():
                lech = _so_ky_tu_lech(chuan, k_chuan)
                if lech < lech_min:
                    lech_min, gan_nhat = lech, goc
            if (
                gan_nhat is not None
                and 0 < lech_min <= SO_KY_TU_LECH_CONG_THUC_TOI_DA
                and len(chuan) >= 6
                and lech_min * 4 <= len(chuan)
            ):
                _them_loi(
                    ban_va, TRUC_TOAN_HOC, dd_ct, latex, gan_nhat,
                    f"Công thức lệch {lech_min} ký tự so với công thức đã xác minh '{gan_nhat}'.",
                )
                continue
            loi_so_hoc = kiem_tra_so_hoc_latex(latex)
            if loi_so_hoc:
                _them_loi(canh_bao, TRUC_TOAN_HOC, dd_ct, latex, "", loi_so_hoc)

    # 3d. Nhan vat khong co trong tu lieu (chong tao nhan vat lich su gia; mascot duoc mien)
    if ds_that:
        for ni, nv in enumerate(kich_ban.get("danhSachNhanVat") or []):
            if isinstance(nv, dict) and not _la_mascot(nv) and tim_nhan_vat_that(nv, ds_that) is None:
                _them_loi(
                    canh_bao, TRUC_SU_KIEN, f"danhSachNhanVat[{ni}].ten", str(nv.get("ten") or ""), "",
                    "Nhân vật không có trong danh sách nhân vật lịch sử thật của tư liệu (cần xác nhận là vai hư cấu).",
                )

    # 3e. Mo ta tao hinh / boi canh chua do vat hien dai khi tap truoc the ky 20
    if the_ky_tap is not None and the_ky_tap < 20:
        def _quet(duong_dan: str, gt: Any) -> None:
            if not isinstance(gt, str) or not gt.strip():
                return
            khong_dau = bo_dau(gt)
            trung = [tk for tk in TU_KHOA_HIEN_DAI if re.search(rf"\b{re.escape(tk)}\b", khong_dau)]
            if trung:
                _them_loi(
                    canh_bao, TRUC_TAO_HINH, duong_dan, gt, "",
                    f"Mô tả có yếu tố sai thời đại ({', '.join(trung[:4])}) cho bối cảnh thế kỷ {the_ky_tap}.",
                )

        for ni, nv in enumerate(kich_ban.get("danhSachNhanVat") or []):
            if isinstance(nv, dict):
                _quet(f"danhSachNhanVat[{ni}].moTaNgoaiHinh", nv.get("moTaNgoaiHinh"))
        for bi, bc_ai in enumerate(kich_ban.get("danhSachBoiCanhAI") or []):
            if isinstance(bc_ai, dict):
                _quet(f"danhSachBoiCanhAI[{bi}].moTaTiengAnh", bc_ai.get("moTaTiengAnh"))

    return ban_va, canh_bao


# ---------------------------------------------------------------------------
# 4. Ap dung ban va
# ---------------------------------------------------------------------------

def ap_dung_ban_va(
    kich_ban: dict[str, Any],
    ds_ban_va: list[dict[str, Any]],
) -> tuple[dict[str, Any], list[dict[str, Any]], list[dict[str, Any]]]:
    """Ap ban va {duongDan, giaTriSai, giaTriDung} len ban sao kich ban -> (kich_ban_moi, da_ap, bo_qua)."""
    kb = copy.deepcopy(kich_ban)
    da_ap: list[dict[str, Any]] = []
    bo_qua: list[dict[str, Any]] = []
    for va in ds_ban_va:
        if not isinstance(va, dict):
            continue
        dd = str(va.get("duongDan") or "").strip()
        dung = va.get("giaTriDung")
        sai = str(va.get("giaTriSai") or "")
        truong = _truong_cuoi(dd)
        if not dd or not isinstance(dung, str) or not dung.strip():
            bo_qua.append(dict(va, lyDoBoQua="thieu duongDan/giaTriDung"))
            continue
        if truong not in TRUONG_DUOC_VA:
            bo_qua.append(dict(va, lyDoBoQua=f"truong '{truong}' khong nam trong danh sach duoc va"))
            continue
        co, hien_tai = _lay_theo_duong_dan(kb, dd)
        if not co or not isinstance(hien_tai, str):
            bo_qua.append(dict(va, lyDoBoQua="duong dan khong ton tai"))
            continue
        if sai and sai != hien_tai:
            if sai not in hien_tai:
                bo_qua.append(dict(va, lyDoBoQua="giaTriSai khong con trong kich ban"))
                continue
            moi = hien_tai.replace(sai, dung)
        else:
            moi = dung
        if truong == "latex":
            try:
                from scripts.pipeline.tao_kich_ban_10p import kiem_tra_latex

                moi, _ = kiem_tra_latex(moi)
            except Exception:  # pragma: no cover
                pass
        if moi == hien_tai:
            continue
        _dat_theo_duong_dan(kb, dd, moi)
        # Loi doc TTS cu khong con khop -> xoa de chuanbi_dai sinh lai tu chuoi da sua
        if truong in ("loiThoai", "noiDung"):
            co_cha, cha = _lay_theo_duong_dan(kb, _cha_cua(dd))
            if co_cha and isinstance(cha, dict):
                cha.pop("loiDocTts", None)
        da_ap.append(dict(va, giaTriTruoc=hien_tai, giaTriSau=moi))
    return kb, da_ap, bo_qua


# ---------------------------------------------------------------------------
# 5. Luot AI (1 lan, co Checkpoint)
# ---------------------------------------------------------------------------

def trich_noi_dung_kiem_dinh(kich_ban: dict[str, Any]) -> list[dict[str, str]]:
    """Danh sach {duongDan, giaTri} cac truong can doi chieu gui AI (gioi han kich thuoc)."""
    ds: list[dict[str, str]] = []

    def _them(dd: str, gt: Any) -> None:
        if isinstance(gt, str) and gt.strip() and len(ds) < SO_MUC_GUI_AI_TOI_DA:
            ds.append({"duongDan": dd, "giaTri": _chuoi(gt, DO_DAI_GIA_TRI_GUI_AI)})

    for ni, nv in enumerate(kich_ban.get("danhSachNhanVat") or []):
        if isinstance(nv, dict):
            _them(f"danhSachNhanVat[{ni}].ten", nv.get("ten"))
            _them(f"danhSachNhanVat[{ni}].moTaNgoaiHinh", nv.get("moTaNgoaiHinh"))
    for bi, bc in enumerate(kich_ban.get("danhSachBoiCanhAI") or []):
        if isinstance(bc, dict):
            _them(f"danhSachBoiCanhAI[{bi}].moTaTiengAnh", bc.get("moTaTiengAnh"))
    for goc, canh in _duyet_canh(kich_ban):
        for k in ("namMoc", "mocDiaDiem", "tieuDeNho", "phuDeHoi", "loiThoai"):
            _them(f"{goc}.{k}", canh.get(k))
        for i, pd in enumerate(canh.get("phuDe") or []):
            _them(f"{goc}.phuDe[{i}]", pd)
        for i, lt in enumerate(canh.get("luotThoai") or []):
            if isinstance(lt, dict):
                _them(f"{goc}.luotThoai[{i}].noiDung", lt.get("noiDung"))
        for i, ct in enumerate(canh.get("congThucLatex") or []):
            if isinstance(ct, dict):
                _them(f"{goc}.congThucLatex[{i}].latex", ct.get("latex"))
        for i, m in enumerate(canh.get("mocThoiGian") or []):
            if isinstance(m, dict):
                _them(f"{goc}.mocThoiGian[{i}].nam", m.get("nam"))
                _them(f"{goc}.mocThoiGian[{i}].moTa", m.get("moTa"))
        bc = canh.get("baoChiCo")
        if isinstance(bc, dict):
            for k in ("ngayPhatHanh", "tieuDeBao", "tieuDePhu", "congThucMinhHoa"):
                _them(f"{goc}.baoChiCo.{k}", bc.get(k))
    return ds


def tom_tat_tu_lieu_cho_kiem_dinh(tu_lieu: dict[str, Any]) -> str:
    dong: list[str] = []
    for khoa, nhan in (("timeline_su_kien", "MỐC THỜI GIAN"), (KHOA_SU_KIEN, "SỰ KIỆN ĐÃ XÁC MINH")):
        ds = [m for m in tu_lieu.get(khoa) or [] if isinstance(m, dict)]
        if ds:
            dong.append(f"[{nhan}]")
            for m in ds[:14]:
                phan = [str(m.get("nam") or ""), str(m.get("diaDiem") or ""), str(m.get("suKien") or m.get("moTa") or "")]
                if m.get("dinhLyCongThuc") or m.get("congThucLatex"):
                    phan.append(f"định lý: {m.get('dinhLyCongThuc') or ''} `{m.get('congThucLatex') or ''}`")
                if m.get("nguon"):
                    phan.append(f"nguồn: {m.get('nguon')}")
                dong.append("- " + " | ".join(p for p in phan if p))
    ds_nv = [nv for nv in tu_lieu.get("nhanVatThat") or [] if isinstance(nv, dict)]
    if ds_nv:
        dong.append("[NHÂN VẬT LỊCH SỬ THẬT]")
        for nv in ds_nv[:8]:
            hs = nv.get(KHOA_HO_SO) if isinstance(nv.get(KHOA_HO_SO), dict) else {}
            dong.append(
                f"- {nv.get('ten', '')} ({nv.get('nienDai', '')}) — {nv.get('vaiTro', '')}"
                + (f" | tuổi trong tập: {hs.get('doTuoiTrongTap')}" if hs.get("doTuoiTrongTap") else "")
                + (f" | trang phục: {hs.get('trangPhucChuanThoiDai')}" if hs.get("trangPhucChuanThoiDai") else "")
            )
    ds_kt = [kt for kt in tu_lieu.get("kienThucToanCotLoi") or [] if isinstance(kt, dict)]
    if ds_kt:
        dong.append("[CÔNG THỨC TOÁN CHUẨN]")
        for kt in ds_kt[:6]:
            dong.append(f"- {kt.get('tenKienThuc', '')}: `{kt.get('congThucLatex', '')}` — {kt.get('giaiThichDeHieu', '')}")
    td = tu_lieu.get(KHOA_THOI_DAI)
    if isinstance(td, dict) and td:
        dong.append(
            f"[BỐI CẢNH THỜI ĐẠI] {td.get('theKy', '')} | {td.get('quocGia', '')} | kiến trúc: {td.get('kienTrucDacTrung', '')}"
            f" | cấm: {', '.join(td.get('vatCamHienDai') or [])}"
        )
    return "\n".join(dong)


def tao_prompt_kiem_dinh_su_hoc(kich_ban: dict[str, Any], tu_lieu: dict[str, Any]) -> str:
    noi_dung = trich_noi_dung_kiem_dinh(kich_ban)
    dong_kb = "\n".join(f"{m['duongDan']} = {json.dumps(m['giaTri'], ensure_ascii=False)}" for m in noi_dung)
    return f"""
CONG KIEM DINH SU HOC & TOAN HOC (v4.2) — đối chiếu kịch bản với tư liệu đã xác minh bằng Google Search.

=== TƯ LIỆU ĐÃ XÁC MINH (NGUỒN SỰ THẬT DUY NHẤT) ===
{tom_tat_tu_lieu_cho_kiem_dinh(tu_lieu)}

=== CÁC TRƯỜNG KỊCH BẢN CẦN ĐỐI CHIẾU (duongDan = giá trị) ===
{dong_kb}

NHIỆM VỤ: rà soát đúng 4 trục và CHỈ báo lỗi chắc chắn sai so với tư liệu:
1. {TRUC_THOI_GIAN}: năm sự kiện, năm sinh/mất, logic tuổi nhân vật, mốc trên thẻ địa điểm (tieuDeNho/namMoc/mocDiaDiem) và báo cổ (baoChiCo).
2. {TRUC_TOAN_HOC}: từng công thức LaTeX (dấu, số mũ, điều kiện, kết quả số học) và phát biểu định lý trong thoại.
3. {TRUC_SU_KIEN}: tình tiết bịa đặt, sai địa danh, gán nhầm định lý/tác giả, nhân vật lịch sử giả (mascot_pi là vai dẫn hư cấu hợp lệ).
4. {TRUC_TAO_HINH}: mô tả nhân vật/bối cảnh sai thế kỷ (đồ vật, trang phục, kiến trúc hiện đại).

LUẬT BẢN VÁ:
- `duongDan` PHẢI sao y đúng một đường dẫn ở danh sách trên.
- `giaTriSai` là đoạn chuỗi SAI xuất hiện nguyên văn trong giá trị hiện tại; `giaTriDung` là đoạn thay thế ngắn nhất, giữ nguyên văn phong và tiếng Việt có dấu đầy đủ.
- Với công thức (`.latex`), `giaTriDung` là LaTeX KaTeX chuẩn (thoát \\\\ trong JSON, không bọc $).
- Không có lỗi -> `loiPhatHien: []`. KHÔNG sửa văn phong, KHÔNG sửa chỗ đúng.

Trả về DUY NHẤT JSON:
{{"loiPhatHien": [{{"truc": "{TRUC_THOI_GIAN}", "duongDan": "chuong[0].canh[1].namMoc", "giaTriSai": "1914", "giaTriDung": "1913", "lyDo": "Lá thư gửi Hardy năm 1913", "nguon": "https://..."}}], "nhanXet": "1 câu tóm tắt"}}
""".strip()


def bam_dau_vao_kiem_dinh(kich_ban: dict[str, Any], tu_lieu: dict[str, Any]) -> str:
    goc = json.dumps(
        {"phienBan": PHIEN_BAN_KIEM_DINH, "kichBan": trich_noi_dung_kiem_dinh(kich_ban), "tuLieu": tom_tat_tu_lieu_cho_kiem_dinh(tu_lieu)},
        ensure_ascii=False,
        sort_keys=True,
    )
    return hashlib.sha256(goc.encode("utf-8")).hexdigest()[:32]


def _chuan_hoa_loi_ai(raw: Any) -> tuple[list[dict[str, Any]], str]:
    if not isinstance(raw, dict):
        return [], ""
    ds: list[dict[str, Any]] = []
    for item in raw.get("loiPhatHien") or raw.get("banVa") or []:
        if not isinstance(item, dict):
            continue
        truc = str(item.get("truc") or "").strip()
        ds.append(
            {
                "truc": truc if truc in CAC_TRUC_KIEM_DINH else TRUC_SU_KIEN,
                "duongDan": str(item.get("duongDan") or "").strip(),
                "giaTriSai": str(item.get("giaTriSai") or ""),
                "giaTriDung": str(item.get("giaTriDung") or ""),
                "lyDo": _chuoi(item.get("lyDo"), 300),
                "nguon": _chuoi(item.get("nguon") or "ai", 300),
            }
        )
    return ds, _chuoi(raw.get("nhanXet"), 300)


def _doc_json(file: Path) -> dict[str, Any] | None:
    try:
        du_lieu = json.loads(file.read_text(encoding="utf-8"))
        return du_lieu if isinstance(du_lieu, dict) else None
    except (OSError, json.JSONDecodeError):
        return None


def _ghi_json(file: Path, du_lieu: Any) -> None:
    file.parent.mkdir(parents=True, exist_ok=True)
    tam = file.with_suffix(file.suffix + ".tmp")
    tam.write_text(json.dumps(du_lieu, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    tam.replace(file)


def kiem_dinh_su_hoc_kich_ban(
    kich_ban: dict[str, Any],
    tu_lieu: dict[str, Any] | None,
    slug: str = "",
    thu_muc_du_lieu: Path | None = None,
    client: Any = None,
    bo_cache: bool = False,
    goi_ai: bool = True,
) -> tuple[dict[str, Any], dict[str, Any]]:
    """
    Cong kiem dinh chay TRUOC sinh anh/TTS: gan ho so tu lieu -> va tat dinh -> 1 luot AI (Checkpoint)
    -> ghi bao_cao_kiem_dinh_su_hoc.json. Khong bao gio nem loi ra ngoai.
    """
    slug_dung = str(slug or kich_ban.get("slug") or "").strip()
    base = ((thu_muc_du_lieu or (GOC_DU_AN / "du_lieu")) / slug_dung) if slug_dung else None
    bao_cao: dict[str, Any] = {
        "phienBan": PHIEN_BAN_KIEM_DINH,
        "slug": slug_dung,
        "thoiDiem": datetime.datetime.now().isoformat(timespec="seconds"),
        "trangThai": "da_kiem_dinh",
        "nguonAi": "khong",
        "soLoiPhatHien": 0,
        "soLoiDaSua": 0,
        "theoTruc": {t: {"phatHien": 0, "daSua": 0} for t in CAC_TRUC_KIEM_DINH},
        "daSua": [],
        "canhBao": [],
        "boQua": [],
        "hoSoDaGan": [],
        "nhanXetAi": "",
    }

    if not isinstance(tu_lieu, dict) or not tu_lieu:
        bao_cao["trangThai"] = "bo_qua_thieu_tu_lieu"
        print("[KiemDinhSuHoc][CANH BAO] Khong co tu_lieu_nghien_cuu -> bo qua cong kiem dinh (khong chan tap).")
        if base is not None:
            _ghi_json(base / TEN_BAO_CAO_KIEM_DINH, bao_cao)
        return kich_ban, bao_cao

    try:
        kb, tk_ho_so = dong_bo_ho_so_tu_lieu(kich_ban, tu_lieu)
        bao_cao["hoSoDaGan"] = tk_ho_so["daGanHoSo"]

        # Lop 1: tat dinh
        va_td, canh_bao_td = kiem_dinh_tat_dinh(kb, tu_lieu)
        kb, da_ap_td, bo_qua_td = ap_dung_ban_va(kb, va_td)
        bao_cao["canhBao"].extend(canh_bao_td)
        bao_cao["boQua"].extend(bo_qua_td)
        da_sua: list[dict[str, Any]] = list(da_ap_td)
        so_phat_hien = len(va_td) + len(canh_bao_td)
        for m in va_td + canh_bao_td:
            bao_cao["theoTruc"][m["truc"]]["phatHien"] += 1

        # Lop 2: 1 luot AI co Checkpoint
        if goi_ai:
            file_ck = base / TEN_CHECKPOINT_KIEM_DINH if base is not None else None
            hash_vao = bam_dau_vao_kiem_dinh(kb, tu_lieu)
            loi_ai: list[dict[str, Any]] | None = None
            ck = _doc_json(file_ck) if (file_ck is not None and file_ck.exists() and not bo_cache) else None
            if ck and ck.get("hashDauVao") == hash_vao and isinstance(ck.get("loiPhatHien"), list):
                loi_ai = ck["loiPhatHien"]
                bao_cao["nhanXetAi"] = str(ck.get("nhanXet") or "")
                bao_cao["nguonAi"] = "checkpoint"
                print(f"[KiemDinhSuHoc][CHECKPOINT] Dung lai ket qua AI ({len(loi_ai)} loi) -> khong goi API.")
            else:
                try:
                    gemini = client
                    if gemini is None:
                        from scripts.pipeline.gemini_client import GeminiClient

                        gemini = GeminiClient()
                    raw = gemini.tao_json(
                        prompt=tao_prompt_kiem_dinh_su_hoc(kb, tu_lieu),
                        system_instruction=(
                            "Bạn là biên tập viên kiểm chứng sử học và Toán học cực kỳ khắt khe. "
                            "Chỉ báo lỗi chắc chắn sai so với tư liệu, trả về DUY NHẤT JSON hợp lệ, tiếng Việt có dấu."
                        ),
                        nhiet_do=0.1,
                        max_output_tokens=4096,
                    )
                    if isinstance(raw, tuple):
                        raw = raw[0]
                    loi_ai, nhan_xet = _chuan_hoa_loi_ai(raw)
                    bao_cao["nhanXetAi"] = nhan_xet
                    bao_cao["nguonAi"] = "api"
                    if file_ck is not None:
                        _ghi_json(
                            file_ck,
                            {
                                "phienBan": PHIEN_BAN_KIEM_DINH,
                                "hashDauVao": hash_vao,
                                "loiPhatHien": loi_ai,
                                "nhanXet": nhan_xet,
                            },
                        )
                except Exception as err:  # API qua tai / mat mang -> canh bao, tiep tuc an toan
                    bao_cao["trangThai"] = "canh_bao_khong_kiem_dinh_duoc_ai"
                    bao_cao["loiAi"] = f"{type(err).__name__}: {str(err)[:300]}"
                    print(
                        f"[KiemDinhSuHoc][CANH BAO] Khong goi duoc AI kiem dinh ({type(err).__name__}) -> "
                        "giu ket qua lop tat dinh, tiep tuc san xuat an toan."
                    )
            if loi_ai:
                for m in loi_ai:
                    truc = m.get("truc") if m.get("truc") in CAC_TRUC_KIEM_DINH else TRUC_SU_KIEN
                    bao_cao["theoTruc"][truc]["phatHien"] += 1
                so_phat_hien += len(loi_ai)
                kb, da_ap_ai, bo_qua_ai = ap_dung_ban_va(kb, loi_ai)
                da_sua.extend(da_ap_ai)
                bao_cao["boQua"].extend(bo_qua_ai)

        for m in da_sua:
            truc = m.get("truc") if m.get("truc") in CAC_TRUC_KIEM_DINH else TRUC_SU_KIEN
            bao_cao["theoTruc"][truc]["daSua"] += 1
        bao_cao["daSua"] = da_sua
        bao_cao["soLoiPhatHien"] = so_phat_hien
        bao_cao["soLoiDaSua"] = len(da_sua)
    except Exception as err:  # phong thu tuyet doi: cong kiem dinh khong duoc lam sap tap
        bao_cao["trangThai"] = "canh_bao_loi_noi_bo"
        bao_cao["loiNoiBo"] = f"{type(err).__name__}: {str(err)[:300]}"
        print(f"[KiemDinhSuHoc][CANH BAO] Loi noi bo {err} -> giu nguyen kich ban.")
        kb = kich_ban

    print(
        f"[KiemDinhSuHoc] Phat hien {bao_cao['soLoiPhatHien']} loi, DA SUA {bao_cao['soLoiDaSua']} | "
        + " | ".join(f"{t}: {v['daSua']}/{v['phatHien']}" for t, v in bao_cao["theoTruc"].items())
        + f" | AI: {bao_cao['nguonAi']} | ho so ngoai hinh: {len(bao_cao['hoSoDaGan'])} nhan vat."
    )
    if base is not None:
        _ghi_json(base / TEN_BAO_CAO_KIEM_DINH, bao_cao)
    return kb, bao_cao


# ---------------------------------------------------------------------------
# CLI: chay lai cong kiem dinh cho 1 tap da co nhap_kich_ban.json
# ---------------------------------------------------------------------------

def tao_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="Cong Kiem Dinh Su Hoc & Toan Hoc v4.2 (truoc sinh anh/TTS).")
    p.add_argument("--slug", required=True, help="Slug tap trong du_lieu/<slug>/")
    p.add_argument("--bo-cache", action="store_true", help="Bo qua checkpoint_kiem_dinh.json, goi lai AI")
    p.add_argument("--chi-tat-dinh", action="store_true", help="Chi chay lop kiem dinh tat dinh (khong goi API)")
    return p


def main(argv: list[str] | None = None) -> int:
    args = tao_parser().parse_args(argv)
    base = GOC_DU_AN / "du_lieu" / args.slug
    kb = _doc_json(base / "nhap_kich_ban.json")
    if kb is None:
        print(f"[KiemDinhSuHoc] Khong doc duoc {base / 'nhap_kich_ban.json'}")
        return 1
    tu_lieu = _doc_json(base / "tu_lieu_nghien_cuu.json")
    kb_moi, bao_cao = kiem_dinh_su_hoc_kich_ban(
        kb, tu_lieu, slug=args.slug, bo_cache=args.bo_cache, goi_ai=not args.chi_tat_dinh
    )
    if bao_cao["soLoiDaSua"]:
        _ghi_json(base / "nhap_kich_ban.json", kb_moi)
        print(f"[KiemDinhSuHoc] Da ghi lai nhap_kich_ban.json ({bao_cao['soLoiDaSua']} ban va).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
