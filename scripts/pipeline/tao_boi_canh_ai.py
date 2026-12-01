# -*- coding: utf-8 -*-
"""Sinh boi canh minh hoa 2D phong cach truyen tranh chau Au bang Gemini/Imagen & phan tich anh sang Pillow (v3.0)."""

from __future__ import annotations

import argparse
import base64
import colorsys
import copy
import hashlib
import io
import json
import os
import re
import sys
import time
import urllib.parse
from pathlib import Path
from typing import Any, Callable

from PIL import Image

GOC_DU_AN = Path(__file__).resolve().parents[2]
if str(GOC_DU_AN) not in sys.path:
    sys.path.insert(0, str(GOC_DU_AN))

from scripts.pipeline.gemini_client import (
    GeminiClient,
    _chuan_hoa_ten_model,
    _la_loi_het_quota_429,
    _la_loi_model_khong_hop_le,
    _la_loi_quota_hoac_tam_thoi,
    _tach_danh_sach_khong_trung,
    lay_cau_hinh_gemini,
    tai_env,
)

# Anime v4.0: Khoa chat phong cach "Modern Anime Background Cinema" (Makoto Shinkai x Ghibli x Dr. Stone aesthetic)
# dong nhat cho toan bo boi canh: bau troi may khoi ruc ro, tia nang xuyen cua so, kien truc co & thien nhien giau chi tiet,
# chieu sau tien canh-hau canh ro net, khoang sang can doi phia duoi cho nhan vat ban than, tuyet doi khong nguoi & khong chu.
STYLE_BIBLE_BOI_CANH = (
    "High-budget Shonen Anime Hand-Painted Scenery (One Piece modern arcs Wano / Egghead x Makoto Shinkai "
    "dramatic lighting), a Modern Anime Background Cinema key background: lavish hand-painted anime "
    "background art with crisp confident linework and rich cel-painted color, vivid saturated palette with "
    "deep atmospheric perspective and colored haze. Dramatic towering cumulus clouds with sharp sunlit rims in "
    "a saturated gradient sky, powerful volumetric god rays and sunbeams streaming through windows and tree "
    "canopies, glowing light shafts and dust motes, richly detailed hand-drawn historical architecture "
    "(ornate carvings, worn stone, timber, brass, tiles) and lush living nature. Cinematic warm golden key "
    "light against cool blue-violet shadows (warm/cool split) with high-contrast shonen drama. Strong layered "
    "depth: detailed dark framing foreground elements at the left and right edges, a readable midground set "
    "and an atmospheric distant background, parallax-ready layers. Composition keeps a calm, evenly lit open "
    "area in the lower-center of the frame (clear flat ground in the lower 30%, breathing space) so "
    "half-body anime characters can stand out clearly in front. COMPLETELY EMPTY scene with ZERO people, "
    "ZERO human figures, ZERO faces, ZERO silhouettes of people, ZERO characters, ZERO text, ZERO letters, "
    "ZERO numbers, ZERO signage, ZERO logos, ZERO watermarks, 16:9 widescreen."
)

# Khoa phong cach cho khung hinh can canh dac ta vat the (ban do co, so tay cong thuc, qua dia cau, tau buom...)
STYLE_BIBLE_CAN_CANH_VAT_THE = (
    "High-budget Shonen Anime Modern Anime Background Cinema close-up insert (One Piece modern arcs x "
    "Makoto Shinkai dramatic lighting): hand-painted anime still-life with crisp confident linework, vivid "
    "saturated cel-painted color with deep atmospheric haze, richly detailed "
    "historical centerpiece object (antique parchment map, candlelit leather notebook, brass celestial globe, "
    "or wooden sailing ship at sea), volumetric light rays and soft bloom, warm key light against cool "
    "shadows (warm/cool split), shallow layered depth with soft foreground framing, tight cinematic "
    "composition, ZERO people, ZERO human figures, ZERO hands, ZERO text, ZERO letters, ZERO numbers, "
    "ZERO watermarks, 16:9 widescreen."
)

GEMINI_GENERATE_ENDPOINT_TEMPLATE = (
    "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
)
IMAGEN_PREDICT_ENDPOINT_TEMPLATE = (
    "https://generativelanguage.googleapis.com/v1beta/models/{model}:predict"
)

GEMINI_IMAGE_MODELS_LIST_URL = "https://generativelanguage.googleapis.com/v1beta/models"

# Thu tu uu tien theo bang deprecations Gemini API (cap nhat 11/2026):
# - imagen-3.0-generate-002 (tat 10/11/2025), imagen-4.0-* (tat 17/08/2026),
#   gemini-2.0-flash-exp-image-generation / *-image-preview deu da ngung -> tra HTTP 404.
# - gemini-2.5-flash-image con chay den 15/03/2027 nen chi giu lam du phong cuoi.
# Co the doi ma khong sua code qua bien GEMINI_IMAGE_MODELS (.env / GitHub Secrets / Variables).
# v3.7: bo sung ten model ban preview thuc te tren API (models.list van tu loai ten khong ton tai & tu phat hien them).
MAC_DINH_IMAGE_MODELS: tuple[str, ...] = (
    "gemini-nano-banana-2.1",
    "gemini-3.1-flash-image",
    "gemini-3.1-flash-image-preview",
    "gemini-3.1-flash-lite-image",
    "gemini-3-pro-image",
    "gemini-3-pro-image-preview",
    "gemini-2.5-flash-image",
)

# Gioi han so model tu phat hien them (ngoai danh sach cau hinh) khi do GET /v1beta/models
SO_MODEL_TU_PHAT_HIEN_TOI_DA = 3

LOAI_ANH_SANG_HOP_LE: tuple[str, ...] = (
    "nang_am",
    "anh_nen",
    "dem_lanh",
    "trung_tinh",
    "hoang_hon",
)

KICH_THUOC_MAC_DINH: tuple[int, int] = (1280, 720)
CHAT_LUONG_JPEG_MAC_DINH = 86
GIOI_HAN_DUNG_LUONG_KB = 250
SO_LUONG_BOI_CANH_TOI_DA_MAC_DINH = 20
SO_LUONG_BOI_CANH_MUC_TIEU_MIN = 14

# Mo ta chi tiet kien truc/thien nhien cho du 22 boi canh v2.0
MO_TA_BOI_CANH_EN: dict[str, str] = {
    "bo_bien_hy_lap": (
        "Ancient Greek Mediterranean coastline with whitewashed marble colonnades, gnarled olive "
        "trees, terracotta rooftops along limestone cliffs, calm turquoise sea, and a wide sunlit "
        "stone promenade"
    ),
    "vuon_tao_dong_que": (
        "17th-century English countryside orchard with mature leafy apple trees, low mossy stone "
        "wall, distant timber cottage, rolling green meadows, and an open flat grass clearing"
    ),
    "pho_co_chau_au": (
        "Historic European cobblestone avenue lined with timber-framed and sandstone facades, "
        "wrought-iron streetlamps, arched wooden doors, and a wide flat stone walkway"
    ),
    "rung_nui_thien_nhien": (
        "Scenic European alpine valley with tall pine woods, distant rugged mountain peaks, "
        "winding dirt path, wildflower edges, and open level grassy ground"
    ),
    "thu_vien_co_dien": (
        "Grand classical European library hall with towering dark oak bookshelves filled with "
        "leather-bound volumes, tall arched windows, brass reading lamps, and open polished wooden floor"
    ),
    "lop_hoc_bang_xanh": (
        "19th-century European schoolroom interior with a wide green slate chalkboard on the far "
        "wall, wooden lectern, tall mullioned windows, oak paneling, and open plank floor"
    ),
    "bau_troi_dem_vu_tru": (
        "Wide hilltop ridge overlooking a deep indigo starry night sky with luminous constellations, "
        "faint Milky Way band, distant cypress silhouettes, and level rocky ground"
    ),
    "phong_nen_hai_huoc": (
        "Warm whimsical European graphic-novel studio backdrop with soft cream parchment arches, "
        "playful muted geometric motifs on the rear wall, and a clean flat wooden stage floor"
    ),
    "quang_truong_hy_lap": (
        "Classical ancient Greek agora courtyard with fluted Doric marble columns, carved stone "
        "steps, Mediterranean cypress trees, terracotta porticos, and open paved plaza ground"
    ),
    "thu_vien_trung_co": (
        "Medieval European abbey scriptorium with vaulted limestone arches, tall narrow arched "
        "windows, wooden shelves stacked with rolled parchment scrolls, and flat flagstone floor"
    ),
    "dai_thien_van_phuc_hung": (
        "Renaissance stone astronomical observatory terrace with classical arched colonnades, "
        "large brass armillary sphere set back near the balustrade, panoramic sky, and flat stone tiles"
    ),
    "giang_duong_hien_dai": (
        "Classic university mathematics lecture theater with wide dark slate board at the rear, "
        "tiered oak seating softly receding behind, warm pendant lights, and wide open wooden podium"
    ),
    "nha_co_phong_sinh": (
        "Warm traditional heritage wooden house interior with carved timber pillars, woven earthy "
        "rugs, glowing brass oil lamp on a distant wooden chest, open lattice window, and flat floor"
    ),
    "cang_bien_tau_thuy": (
        "Historic European stone harbor pier with tall wooden sailing ships moored along the quay, "
        "coiled mooring ropes, distant stone lighthouse, calm harbor water, and wide timber boardwalk"
    ),
    "phong_tro_bep_lua": (
        "Modest historic European attic study room with a glowing brick hearth fireplace, rustic "
        "wooden writing desk against the back wall, stacked old books, and open floorboards"
    ),
    "phong_benh_vien": (
        "Early 20th-century quiet sunlit sanatorium room with tall white paned windows showing green "
        "trees outside, soft cream plaster walls, tidy iron bed placed neatly to one side, and open floor"
    ),
    "duong_pho_xe_co": (
        "Early 20th-century London brick street with classical stone storefronts, vintage cast-iron "
        "streetlamps, parked antique black motorcar in the background, and wide flat cobblestone pavement"
    ),
    "giang_duong_dai_hoc": (
        "Historic Cambridge-style university lecture hall with tall gothic arched windows, rich oak "
        "wainscoting, wide slate chalkboard along the back wall, and spacious polished timber floor"
    ),
    "san_truong_co_dien": (
        "Historic European college quadrangle courtyard with ivy-draped sandstone arches, cloister "
        "walkways, manicured courtyard lawn, wrought-iron lanterns, and wide level stone path"
    ),
    "phong_thi_nghiem_co": (
        "19th-century natural philosophy laboratory with tall arched windows, wooden shelves of "
        "glass flasks and brass scientific instruments along the far wall, and open stone floor"
    ),
    "khong_gian_vu_tru_toan": (
        "Atmospheric stylized mathematical cosmos with translucent golden geometric polyhedra and "
        "delicate celestial arcs above a deep twilight horizon and a clean flat dark slate floor plane"
    ),
    "lang_que_an_do_a_dong": (
        "Traditional historic South Asian village courtyard with warm sandstone pillars, terracotta "
        "tiled roofs, lush banyan and palm trees, clay water jars near walls, and open swept earth ground"
    ),
    "phong_giam_co": (
        "19th-century European stone prison cell interior (Sainte-Pelagie style), weathered grey "
        "stone walls, high barred iron window casting cool slanted moonlight, simple wooden writing "
        "desk with manuscript sheets and dim candle to one side, heavy iron cell door in background, "
        "and open flat stone floor"
    ),
}

MO_TA_THOI_TIET_EN: dict[str, str] = {
    "khong": "clear balanced natural daylight with gentle warm ambiance",
    "nang_dep": "bright warm golden sunlight casting soft crisp architectural shadows across the ground",
    "hoang_hon": "rich golden-amber sunset sky with warm orange and coral atmospheric light and long shadows",
    "ban_dem": "quiet deep midnight blue moonlit atmosphere with cool indigo shadows and subtle starlight",
    "mua_nhe": "soft overcast rainy atmosphere with misty cool grey-blue light and damp reflective stone",
    "la_roi": "crisp autumn afternoon golden light with a few drifting amber leaves in the background",
    "tuyet_roi": "serene winter overcast pale daylight with gentle light snowfall and soft frosted ledges",
}

MO_TA_VAT_THE_CAN_CANH_EN: dict[str, str] = {
    "ban_hoc_den_dau": (
        "Close-up of an open aged leather mathematical notebook with geometric diagrams and chalk "
        "sketches illuminated by a warm flickering brass oil lamp on a dark antique wooden desk"
    ),
    "qua_dia_cau": (
        "Close-up of an ornate antique brass-mounted parchment terrestrial globe resting on a carved "
        "oak library table bathed in warm slanted window sunlight"
    ),
    "tau_thuy": (
        "Close-up scenic view of an antique wooden multi-masted sailing ship with billowing cream "
        "sails cutting across sunlit ocean swells toward an expansive horizon"
    ),
    "phong_bi_thu_tay": (
        "Close-up of weathered cream parchment manuscript pages and a wax-sealed vintage envelope "
        "resting beside a brass inkwell and feather quill on a warm oak desk"
    ),
    "kinh_thien_van": (
        "Close-up of a polished antique brass refracting telescope on a wooden tripod angled through "
        "a stone observatory arch toward a glowing twilight sky"
    ),
    "cuon_giay": (
        "Close-up of an unrolled ancient parchment map and geometric scroll held flat by bronze "
        "weights on a warm candlelit stone table"
    ),
    "compa_co": (
        "Close-up of an antique brass drafting compass and wooden straightedge resting over an aged "
        "parchment map with delicate geometric arcs"
    ),
    "thuoc_compa": (
        "Close-up of classical wooden ruler, set square, and brass compass laid neatly across an "
        "old scholar's parchment sheet in warm directional light"
    ),
    "ban_tinh_co": (
        "Close-up of a handcrafted antique wooden abacus with worn beads beside parchment ledgers "
        "under warm golden lantern light"
    ),
    "bien_so_xe": (
        "Close-up of the gleaming brass radiator grille and classic vintage enamel plate on the front "
        "of an early 20th-century black motorcar parked on a misty cobblestone street"
    ),
    "dong_ho_cat": (
        "Close-up of an ornate brass-framed glass hourglass with glowing golden sand trickling down "
        "on a sunlit carved stone windowsill"
    ),
    "tach_tra_nong": (
        "Close-up of a warm porcelain teacup with delicate rising steam beside brass spectacles and "
        "an open notebook on a rustic wooden cafe table"
    ),
    "khoi_da_dien": (
        "Close-up of finely crafted wooden and brass Platonic polyhedra models arranged on a dark "
        "velvet scholar's desk in warm sidelight"
    ),
}

_NHOM_THOI_TIET_MAP: dict[str, str] = {
    "ban_dem": "dem",
    "hoang_hon": "hoang_hon",
    "mua_nhe": "am_u",
    "tuyet_roi": "am_u",
    "khong": "ngay",
    "nang_dep": "ngay",
    "la_roi": "ngay",
}

_BOI_CANH_NOI_THAT_NEN: frozenset[str] = frozenset(
    {
        "thu_vien_co_dien",
        "thu_vien_trung_co",
        "phong_tro_bep_lua",
        "nha_co_phong_sinh",
        "phong_thi_nghiem_co",
        "phong_giam_co",
    }
)


def _la_loi_key_bi_chan(status: int, body: str) -> bool:
    """
    v3.7: Loi o cap API KEY (khong phai model): 401/403 (PERMISSION_DENIED, 'not allowed by policy',
    key bi gioi han API/IP/referrer) hoac 400 API_KEY_INVALID / key het han.
    -> phai XOAY sang key khac thu lai CUNG model, khong duoc bo model.
    """
    if status in (401, 403):
        return True
    if status == 400:
        thap = str(body or "").lower()
        return "api_key_invalid" in thap or (
            "api key" in thap and any(tk in thap for tk in ("not valid", "invalid", "expired"))
        )
    return False


def _la_quota_anh_bang_0(status: int, body: str) -> bool:
    """v3.7: HTTP 429 voi 'limit: 0' = project/key free tier KHONG duoc cap quota model tao anh (can bat billing)."""
    return status == 429 and re.search(r"limit\W{0,3}\s*0(?!\d)", str(body or "")) is not None


def _la_model_imagen(model: str) -> bool:
    return "imagen" in _chuan_hoa_ten_model(model).lower()


def lay_cau_hinh_anh_ai(
    duong_dan_env: Path | str | None = None,
    env_override: dict[str, str] | None = None,
) -> tuple[list[str], list[str]]:
    """Lay danh sach GEMINI_API_KEYS va GEMINI_IMAGE_MODELS tu .env / bien moi truong."""
    keys, _ = lay_cau_hinh_gemini(duong_dan_env=duong_dan_env, env_override=env_override)
    tu_file = tai_env(duong_dan_env)
    nguon: dict[str, str] = {}
    nguon.update(tu_file)
    if os.environ.get("GEMINI_IMAGE_MODELS"):
        nguon["GEMINI_IMAGE_MODELS"] = os.environ["GEMINI_IMAGE_MODELS"]
    if env_override and "GEMINI_IMAGE_MODELS" in env_override:
        nguon["GEMINI_IMAGE_MODELS"] = env_override["GEMINI_IMAGE_MODELS"]

    raw_models = nguon.get("GEMINI_IMAGE_MODELS", "").strip()
    models = (
        _tach_danh_sach_khong_trung(raw_models, chuan_hoa=_chuan_hoa_ten_model)
        if raw_models
        else []
    )
    return keys, models or list(MAC_DINH_IMAGE_MODELS)


def _la_model_tao_anh(ten: str, methods: list[str]) -> bool:
    """Model tao anh hop le: ten chua image/imagen/nano-banana va ho tro generateContent hoac predict."""
    thap = ten.lower()
    if not any(tu in thap for tu in ("image", "imagen", "nano-banana")):
        return False
    if any(tu in thap for tu in ("embedding", "veo", "tts", "audio")):
        return False
    return "generateContent" in methods or "predict" in methods


def do_model_anh_kha_dung(
    models_cau_hinh: list[str] | tuple[str, ...],
    api_keys: list[str],
    http_get_caller: Callable[[str, int], tuple[int, str]] | None = None,
    timeout_giay: int = 20,
    so_tu_phat_hien_toi_da: int = SO_MODEL_TU_PHAT_HIEN_TOI_DA,
) -> tuple[list[str], dict[str, Any]]:
    """
    Kiem tra nhanh model tao anh kha dung bang 1 lan GET /v1beta/models (co phan trang).
    - Giu nguyen THU TU cua danh sach cau hinh (GEMINI_IMAGE_MODELS), loai bo model khong con tren API
      (vi du da bi tat -> se tra HTTP 404), roi bo sung toi da `so_tu_phat_hien_toi_da` model tao anh
      moi do API liet ke ma chua co trong cau hinh.
    - Neu khong do duoc (mat mang, key loi, phan hoi rong) -> tra ve nguyen danh sach cau hinh.
    Tra ve (danh_sach_models_se_dung, thong_tin_do).
    """
    cau_hinh: list[str] = []
    for m in models_cau_hinh:
        ten = _chuan_hoa_ten_model(m)
        if ten and ten not in cau_hinh:
            cau_hinh.append(ten)
    thong_tin: dict[str, Any] = {
        "daDo": False,
        "modelsCauHinh": list(cau_hinh),
        "modelsBiLoai": [],
        "modelsTuPhatHien": [],
        "modelsAnhTrenApi": [],
        "loi": "",
    }
    if not api_keys:
        thong_tin["loi"] = "missing_api_key"
        return cau_hinh, thong_tin

    goi_get = http_get_caller or GeminiClient._goi_http_get_mac_dinh
    ten_anh_tren_api: list[str] = []
    loi_cuoi = ""
    for key in api_keys:
        ten_tim_thay: list[str] = []
        page_token = ""
        thanh_cong = False
        for _ in range(10):  # toi da 10 trang x 1000 model
            tham_so = {"key": key, "pageSize": "1000"}
            if page_token:
                tham_so["pageToken"] = page_token
            url = f"{GEMINI_IMAGE_MODELS_LIST_URL}?{urllib.parse.urlencode(tham_so)}"
            try:
                status, body = goi_get(url, timeout_giay)
            except Exception as err:  # khong bao gio crash pipeline
                status, body = 503, f"ClientError: {err}"
            if status != 200:
                loi_cuoi = f"HTTP {status}: {str(body)[:160]}"
                break
            try:
                du_lieu = json.loads(body)
            except (json.JSONDecodeError, ValueError):
                loi_cuoi = "Phan hoi models.list khong phai JSON"
                break
            for item in (du_lieu.get("models") if isinstance(du_lieu, dict) else None) or []:
                if not isinstance(item, dict):
                    continue
                ten = _chuan_hoa_ten_model(str(item.get("name") or ""))
                methods = [str(x) for x in (item.get("supportedGenerationMethods") or [])]
                if ten and _la_model_tao_anh(ten, methods) and ten not in ten_tim_thay:
                    ten_tim_thay.append(ten)
            thanh_cong = True
            page_token = str(du_lieu.get("nextPageToken") or "") if isinstance(du_lieu, dict) else ""
            if not page_token:
                break
        if thanh_cong and ten_tim_thay:
            ten_anh_tren_api = ten_tim_thay
            break

    if not ten_anh_tren_api:
        thong_tin["loi"] = loi_cuoi or "models.list khong liet ke model tao anh nao"
        print(
            f"[BoiCanhAI][KIEM TRA MODEL] Khong do duoc danh sach model anh ({thong_tin['loi']}) "
            f"-> giu nguyen cau hinh: {', '.join(cau_hinh)}"
        )
        return cau_hinh, thong_tin

    tap_api = set(ten_anh_tren_api)
    giu_lai = [m for m in cau_hinh if m in tap_api]
    bi_loai = [m for m in cau_hinh if m not in tap_api]

    def _uu_tien_tu_phat_hien(ten: str) -> tuple[int, int, str]:
        thap = ten.lower()
        # Uu tien ban on dinh (khong preview/exp), roi den ho Gemini truoc Imagen
        la_thu_nghiem = 1 if ("preview" in thap or "exp" in thap) else 0
        la_imagen = 1 if "imagen" in thap else 0
        return (la_thu_nghiem, la_imagen, ten)

    moi = sorted((m for m in ten_anh_tren_api if m not in cau_hinh), key=_uu_tien_tu_phat_hien)
    tu_phat_hien = moi[: max(0, int(so_tu_phat_hien_toi_da))]
    ket_qua = giu_lai + tu_phat_hien or cau_hinh

    thong_tin.update(
        {
            "daDo": True,
            "modelsBiLoai": bi_loai,
            "modelsTuPhatHien": tu_phat_hien,
            "modelsAnhTrenApi": ten_anh_tren_api,
        }
    )
    print(
        f"[BoiCanhAI][KIEM TRA MODEL] API liet ke {len(ten_anh_tren_api)} model anh | "
        f"dung: {', '.join(ket_qua)} | bo qua (khong co tren API): {', '.join(bi_loai) or 'khong'} | "
        f"tu phat hien them: {', '.join(tu_phat_hien) or 'khong'}"
    )
    return ket_qua, thong_tin


def _lam_sach_ma_file(chuoi: str) -> str:
    sach = re.sub(r"[^a-zA-Z0-9_]+", "_", str(chuoi or "").strip().lower()).strip("_")
    return sach or "boi_canh"


def tao_khoi_thoi_dai_boi_canh(thoi_dai: dict[str, Any] | None) -> str:
    """
    v4.2: Khoi prompt "dung thoi dai" tu boiCanhThoiDai cua tu_lieu_nghien_cuu.json:
    the ky + quoc gia + kien truc + anh sang thoi dai + danh sach do vat hien dai bi CAM.
    """
    if not isinstance(thoi_dai, dict) or not thoi_dai:
        return ""
    phan: list[str] = []
    the_ky = re.sub(r"\s+", " ", str(thoi_dai.get("theKy") or "")).strip()
    quoc_gia = re.sub(r"\s+", " ", str(thoi_dai.get("quocGia") or "")).strip()
    if the_ky or quoc_gia:
        phan.append(
            "Historically accurate period: " + ", ".join(x for x in (the_ky, quoc_gia) if x)
        )
    kien_truc = re.sub(r"\s+", " ", str(thoi_dai.get("kienTrucDacTrung") or "")).strip()
    if kien_truc:
        phan.append(f"Period architecture and materials: {kien_truc[:360]}")
    anh_sang = re.sub(r"\s+", " ", str(thoi_dai.get("anhSangThoiDai") or "")).strip()
    if anh_sang:
        phan.append(f"Period-accurate light sources: {anh_sang[:260]}")
    cam = [str(x).strip() for x in (thoi_dai.get("vatCamHienDai") or []) if str(x).strip()]
    if cam:
        phan.append("STRICTLY NO anachronistic objects: " + ", ".join(cam[:16]))
    return ". ".join(phan) + "." if phan else ""


def tao_prompt_boi_canh(
    boi_canh: str,
    thoi_tiet: str = "nang_dep",
    mo_ta_bo_sung: str = "",
    loai_khung_hinh: str = "boi_canh",
    dao_cu_chinh: str = "",
    boi_canh_lich_su: str = "",
    thoi_dai: dict[str, Any] | None = None,
) -> str:
    """
    Xay dung prompt sinh anh minh hoa khoa chat STYLE_BIBLE_BOI_CANH hoac
    STYLE_BIBLE_CAN_CANH_VAT_THE de dam bao dong nhat tuyet doi toan tap.
    v4.2: thoi_dai (boiCanhThoiDai) -> the ky, quoc gia, kien truc, anh sang dung thoi dai + cam do vat hien dai.
    """
    khoi_thoi_dai = tao_khoi_thoi_dai_boi_canh(thoi_dai)
    thoi_tiet_sach = str(thoi_tiet or "nang_dep").strip().lower()
    mo_ta_tt = MO_TA_THOI_TIET_EN.get(thoi_tiet_sach, MO_TA_THOI_TIET_EN["nang_dep"])
    lich_su_sach = re.sub(r"\s+", " ", str(boi_canh_lich_su or "").strip())
    bo_sung_sach = re.sub(r"\s+", " ", str(mo_ta_bo_sung or "").strip())

    if str(loai_khung_hinh or "").strip().lower() == "can_canh_vat_the":
        dc_sach = str(dao_cu_chinh or "").strip().lower()
        mo_ta_vat = MO_TA_VAT_THE_CAN_CANH_EN.get(
            dc_sach,
            (
                "Close-up of antique mathematical instruments, parchment map, and leather formula "
                "notebook resting on a weathered wooden desk under warm atmospheric lighting"
            ),
        )
        phan: list[str] = [f"Subject: {mo_ta_vat}."]
        phan.append(f"Lighting and mood: {mo_ta_tt}.")
        if lich_su_sach:
            phan.append(f"Historical era tone: {lich_su_sach}.")
        if khoi_thoi_dai:
            phan.append(khoi_thoi_dai)
        if bo_sung_sach:
            phan.append(f"Visual details: {bo_sung_sach}.")
        phan.append(f"Art direction: {STYLE_BIBLE_CAN_CANH_VAT_THE}")
        return " ".join(phan)

    bc_sach = str(boi_canh or "thu_vien_co_dien").strip().lower()
    mo_ta_bc = MO_TA_BOI_CANH_EN.get(bc_sach, MO_TA_BOI_CANH_EN["thu_vien_co_dien"])
    phan = [f"Setting: {mo_ta_bc}.", f"Atmosphere and lighting: {mo_ta_tt}."]
    if lich_su_sach:
        phan.append(f"Historical era tone: {lich_su_sach}.")
    if khoi_thoi_dai:
        phan.append(khoi_thoi_dai)
    if bo_sung_sach:
        phan.append(f"Environmental details: {bo_sung_sach}.")
    phan.append(f"Art direction: {STYLE_BIBLE_BOI_CANH}")
    return " ".join(phan)


def bam_mo_ta_boi_canh(
    prompt: str,
    loai_khung_hinh: str = "boi_canh",
    kich_thuoc: tuple[int, int] = KICH_THUOC_MAC_DINH,
) -> str:
    """Tinh SHA-256 cho prompt + loai khung hinh + do phan giai de cache chong ton quota."""
    w, h = int(kich_thuoc[0]), int(kich_thuoc[1])
    payload = f"{loai_khung_hinh}|{w}x{h}|{prompt.strip()}".encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


def suy_luan_anh_sang_mac_dinh(thoi_tiet: str = "nang_dep", boi_canh: str = "") -> dict[str, Any]:
    """Tra ve doi tuong anhSangMoiTruong mac dinh an toan khi dung fallback SVG."""
    tt = str(thoi_tiet or "nang_dep").strip().lower()
    bc = str(boi_canh or "").strip().lower()
    if tt == "ban_dem" or bc in ("bau_troi_dem_vu_tru", "khong_gian_vu_tru_toan"):
        if bc in _BOI_CANH_NOI_THAT_NEN:
            return {"mauAm": "#E8A24A", "doToi": 0.68, "loaiAnhSang": "anh_nen"}
        return {"mauAm": "#3B5284", "doToi": 0.78, "loaiAnhSang": "dem_lanh"}
    if tt == "hoang_hon":
        return {"mauAm": "#E88B5A", "doToi": 0.42, "loaiAnhSang": "hoang_hon"}
    if tt in ("mua_nhe", "tuyet_roi"):
        return {"mauAm": "#B9C6D2", "doToi": 0.36, "loaiAnhSang": "trung_tinh"}
    if bc in ("phong_tro_bep_lua", "thu_vien_trung_co", "nha_co_phong_sinh"):
        return {"mauAm": "#E6B46B", "doToi": 0.52, "loaiAnhSang": "anh_nen"}
    if tt == "khong":
        return {"mauAm": "#D8DCE2", "doToi": 0.24, "loaiAnhSang": "trung_tinh"}
    return {"mauAm": "#F4D99B", "doToi": 0.18, "loaiAnhSang": "nang_am"}


def phan_tich_anh_sang_moi_truong(
    nguon_anh: Path | str | bytes | Image.Image,
) -> dict[str, Any]:
    """
    Dung Pillow phan tich mau sac trung binh & do sang cua anh nen, tra ve doi tuong
    anhSangMoiTruong gom: mauAm (#RRGGBB), doToi (0..1), loaiAnhSang
    (nang_am | anh_nen | dem_lanh | trung_tinh | hoang_hon).
    """
    can_dong = False
    if isinstance(nguon_anh, Image.Image):
        img = nguon_anh
    elif isinstance(nguon_anh, (bytes, bytearray)):
        img = Image.open(io.BytesIO(nguon_anh))
        can_dong = True
    else:
        img = Image.open(Path(nguon_anh))
        can_dong = True

    try:
        rgb_nho = img.convert("RGB").resize((160, 90), _lay_bo_loc_resize())
        raw = rgb_nho.tobytes()
    finally:
        if can_dong:
            img.close()

    so_pixel = len(raw) // 3
    if so_pixel == 0:
        return {"mauAm": "#D8DCE2", "doToi": 0.3, "loaiAnhSang": "trung_tinh"}

    tong_lum = 0.0
    tong_r = 0.0
    tong_g = 0.0
    tong_b = 0.0
    # Tich luy mau tong sang chu dao (uu tien pixel sang de bat dung nguon sang moi truong)
    tong_w = 0.0
    wr = 0.0
    wg = 0.0
    wb = 0.0

    for i in range(0, len(raw), 3):
        r = raw[i]
        g = raw[i + 1]
        b = raw[i + 2]
        lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255.0
        tong_lum += lum
        tong_r += r
        tong_g += g
        tong_b += b
        trong_so = 0.15 + (lum * lum)
        tong_w += trong_so
        wr += r * trong_so
        wg += g * trong_so
        wb += b * trong_so

    avg_lum = tong_lum / float(so_pixel)
    do_toi = round(max(0.0, min(1.0, 1.0 - avg_lum)), 3)

    if tong_w > 0:
        lr = wr / tong_w
        lg = wg / tong_w
        lb = wb / tong_w
    else:
        lr = tong_r / float(so_pixel)
        lg = tong_g / float(so_pixel)
        lb = tong_b / float(so_pixel)

    ri = max(0, min(255, int(round(lr))))
    gi = max(0, min(255, int(round(lg))))
    bi = max(0, min(255, int(round(lb))))
    mau_am = f"#{ri:02X}{gi:02X}{bi:02X}"

    h, s, _v = colorsys.rgb_to_hsv(lr / 255.0, lg / 255.0, lb / 255.0)
    h_deg = h * 360.0
    do_am = (lr - lb) / 255.0

    # Phan loai 5 nhom anh sang moi truong cho Remotion dong bo len nhan vat
    if do_toi >= 0.58:
        if do_am >= 0.12 or (s >= 0.25 and (h_deg <= 55.0 or h_deg >= 330.0)):
            loai_anh_sang = "anh_nen"
        else:
            loai_anh_sang = "dem_lanh"
    elif 0.28 <= do_toi < 0.65 and s >= 0.28 and (h_deg <= 34.0 or h_deg >= 315.0) and (lr - lg) >= 22.0:
        loai_anh_sang = "hoang_hon"
    elif (
        (do_am >= 0.08 and s >= 0.15 and 25.0 <= h_deg <= 68.0)
        or (do_toi < 0.42 and do_am >= 0.14 and h_deg < 25.0)
    ):
        loai_anh_sang = "nang_am"
    elif do_toi >= 0.48 and do_am <= -0.05:
        loai_anh_sang = "dem_lanh"
    else:
        loai_anh_sang = "trung_tinh"

    return {
        "mauAm": mau_am,
        "doToi": do_toi,
        "loaiAnhSang": loai_anh_sang,
    }


def _lay_bo_loc_resize() -> Any:
    resampling = getattr(Image, "Resampling", None)
    if resampling is not None and hasattr(resampling, "LANCZOS"):
        return resampling.LANCZOS
    return getattr(Image, "LANCZOS", 1)


def _cat_can_giua_16_9(img: Image.Image, target_w: int, target_h: int) -> Image.Image:
    w, h = img.size
    if w <= 0 or h <= 0:
        return img
    ti_le_dich = float(target_w) / float(target_h)
    ti_le_goc = float(w) / float(h)
    if abs(ti_le_goc - ti_le_dich) < 0.005:
        return img
    if ti_le_goc > ti_le_dich:
        new_w = max(1, int(round(h * ti_le_dich)))
        x0 = (w - new_w) // 2
        return img.crop((x0, 0, x0 + new_w, h))
    new_h = max(1, int(round(w / ti_le_dich)))
    y0 = (h - new_h) // 2
    return img.crop((0, y0, w, y0 + new_h))


def luu_va_nen_anh_boi_canh(
    raw_bytes: bytes,
    file_dich: Path,
    kich_thuoc: tuple[int, int] = KICH_THUOC_MAC_DINH,
    chat_luong: int = CHAT_LUONG_JPEG_MAC_DINH,
    gioi_han_kb: int = GIOI_HAN_DUNG_LUONG_KB,
) -> dict[str, Any]:
    """
    Giai ma anh tho, cat can 16:9, resize chuan (1280x720 hoac 1920x1080) va nen JPEG
    chat luong 86 (tu dong ha nhe neu vuot gioi_han_kb de luon < 250KB).
    """
    target_w, target_h = int(kich_thuoc[0]), int(kich_thuoc[1])
    if target_w <= 0 or target_h <= 0:
        raise ValueError(f"Kich thuoc anh khong hop le: {kich_thuoc!r}")

    with Image.open(io.BytesIO(raw_bytes)) as img_goc:
        if img_goc.mode in ("RGBA", "LA") or (img_goc.mode == "P" and "transparency" in img_goc.info):
            rgba = img_goc.convert("RGBA")
            nen = Image.new("RGB", rgba.size, (242, 236, 224))
            nen.paste(rgba, mask=rgba.split()[-1])
            rgb = nen
        else:
            rgb = img_goc.convert("RGB")

        can_16_9 = _cat_can_giua_16_9(rgb, target_w, target_h)
        da_resize = can_16_9.resize((target_w, target_h), _lay_bo_loc_resize())

        max_bytes = max(32, int(gioi_han_kb)) * 1024
        q_hien_tai = max(40, min(95, int(chat_luong)))
        cac_muc_q = [q_hien_tai] + [
            q for q in (82, 78, 72, 66, 60, 52, 44, 36, 28, 20) if q < q_hien_tai
        ]

        du_lieu_jpg = b""
        q_cuoi = q_hien_tai
        for q in cac_muc_q:
            buf = io.BytesIO()
            da_resize.save(
                buf,
                format="JPEG",
                quality=q,
                optimize=True,
                progressive=True,
                subsampling="4:2:0",
            )
            du_lieu_jpg = buf.getvalue()
            q_cuoi = q
            if len(du_lieu_jpg) <= max_bytes:
                break

    file_dich.parent.mkdir(parents=True, exist_ok=True)
    file_tam = file_dich.with_suffix(".jpg.tmp")
    file_tam.write_bytes(du_lieu_jpg)
    file_tam.replace(file_dich)

    return {
        "width": target_w,
        "height": target_h,
        "sizeBytes": len(du_lieu_jpg),
        "quality": q_cuoi,
    }


def _trich_anh_tu_phan_hoi(body: str) -> bytes | None:
    """Trich bytes anh tu phan hoi Gemini generateContent (inlineData) hoac Imagen predict."""
    try:
        du_lieu = json.loads(body)
    except (json.JSONDecodeError, ValueError):
        return None
    if not isinstance(du_lieu, dict):
        return None

    # 1. Dinh dang Gemini generateContent: candidates[].content.parts[].inlineData.data
    for cand in du_lieu.get("candidates") or []:
        if not isinstance(cand, dict):
            continue
        parts = cand.get("content", {}).get("parts") or []
        for part in parts:
            if not isinstance(part, dict):
                continue
            inline = part.get("inlineData") or part.get("inline_data")
            if isinstance(inline, dict) and isinstance(inline.get("data"), str) and inline["data"].strip():
                mime = str(inline.get("mimeType") or inline.get("mime_type") or "image/png").lower()
                if mime.startswith("image/") or not mime:
                    try:
                        return base64.b64decode(inline["data"])
                    except (ValueError, TypeError):
                        continue

    # 2. Dinh dang Imagen predict: predictions[].bytesBase64Encoded (hoac image.imageBytes)
    for pred in du_lieu.get("predictions") or []:
        if not isinstance(pred, dict):
            continue
        b64_raw = pred.get("bytesBase64Encoded")
        if not b64_raw and isinstance(pred.get("image"), dict):
            b64_raw = pred["image"].get("imageBytes") or pred["image"].get("bytesBase64Encoded")
        if not b64_raw and isinstance(pred.get("inlineData"), dict):
            b64_raw = pred["inlineData"].get("data")
        if isinstance(b64_raw, str) and b64_raw.strip():
            try:
                return base64.b64decode(b64_raw)
            except (ValueError, TypeError):
                continue

    return None


class TrinhTaoBoiCanhAI:
    """
    Client tao anh boi canh 2D tu Gemini / Imagen REST API (Python stdlib urllib/json/base64 + Pillow).
    Tu dong xoay vong GEMINI_API_KEYS, thu lai khi 429/503, chuyen fallback qua GEMINI_IMAGE_MODELS
    va tra ve ket qua fallback an toan (duongDanAnh=None) khi offline hoac het quota.
    """

    def __init__(
        self,
        api_keys: list[str] | None = None,
        image_models: list[str] | tuple[str, ...] | None = None,
        duong_dan_env: Path | str | None = None,
        env_override: dict[str, str] | None = None,
        timeout_giay: int = 120,
        backoff_co_so: float = 1.5,
        so_vong_toi_da: int = 2,
        che_do_offline: bool = False,
        http_caller: Callable[[str, dict[str, Any], str, int], tuple[int, str]] | None = None,
        sleep_fn: Callable[[float], None] | None = None,
        http_get_caller: Callable[[str, int], tuple[int, str]] | None = None,
        kiem_tra_model: bool | None = None,
    ) -> None:
        env_keys, env_models = lay_cau_hinh_anh_ai(
            duong_dan_env=duong_dan_env,
            env_override=env_override,
        )
        self.api_keys = list(api_keys) if api_keys is not None else env_keys
        if image_models is not None:
            sach: list[str] = []
            for m in image_models:
                ten = _chuan_hoa_ten_model(m)
                if ten and ten not in sach:
                    sach.append(ten)
            self.image_models = sach or list(MAC_DINH_IMAGE_MODELS)
        else:
            self.image_models = env_models

        self.timeout_giay = int(timeout_giay)
        self.backoff_co_so = float(backoff_co_so)
        self.so_vong_toi_da = max(1, int(so_vong_toi_da))
        self.che_do_offline = bool(che_do_offline)
        self._chi_so_key = 0
        self._http_caller = http_caller or GeminiClient._goi_http_mac_dinh
        self._sleep = sleep_fn or time.sleep
        self._models_khong_kha_dung: set[str] = set()
        self._het_sach_quota = False
        # v3.7: key bi chan (401/403/API_KEY_INVALID) duoc ghi nho de xoay qua, khong lam bo model
        self._keys_bi_chan: set[int] = set()
        self._het_key_hop_le = False
        self.chan_doan_loi: dict[str, int] = {}
        self.models_da_goi: list[str] = []
        self.nhat_ky_loi: list[str] = []
        self._http_get_caller = http_get_caller
        # Kiem tra nhanh model kha dung (GET /v1beta/models) chi khi goi mang that:
        # mac dinh BAT khi dung HTTP caller that hoac co truyen http_get_caller (test mock),
        # TAT khi test truyen http_caller gia ma khong co http_get_caller (khong cham mang).
        # Co the tat bang bien moi truong GEMINI_IMAGE_KIEM_TRA_MODEL=0.
        if kiem_tra_model is None:
            env_tat = str(os.environ.get("GEMINI_IMAGE_KIEM_TRA_MODEL", "1")).strip().lower() in (
                "0", "false", "no", "khong", "off",
            )
            kiem_tra_model = (not env_tat) and (http_caller is None or http_get_caller is not None)
        self._can_kiem_tra_model = bool(kiem_tra_model)
        self.thong_tin_kiem_tra_model: dict[str, Any] = {"daDo": False}
        self._models_khong_ho_tro_image_config: set[str] = set()

    def kiem_tra_nhanh_models(self) -> list[str]:
        """Do 1 lan / phien danh sach model anh kha dung, sap lai self.image_models (khong crash)."""
        if not self._can_kiem_tra_model:
            return list(self.image_models)
        self._can_kiem_tra_model = False
        if self.che_do_offline or not self.api_keys:
            return list(self.image_models)
        models_moi, thong_tin = do_model_anh_kha_dung(
            self.image_models,
            self.api_keys,
            http_get_caller=self._http_get_caller,
            timeout_giay=min(30, self.timeout_giay),
        )
        self.thong_tin_kiem_tra_model = thong_tin
        if models_moi:
            for bi_loai in thong_tin.get("modelsBiLoai") or []:
                self._ghi_nhan_loi(f"SKIP (model_not_listed): '{bi_loai}' khong con tren Gemini API (models.list).")
            self.image_models = models_moi
        return list(self.image_models)

    def _ghi_nhan_model_da_goi(self, model: str) -> None:
        if model and model not in self.models_da_goi:
            self.models_da_goi.append(model)

    def _ghi_nhan_loi(self, thong_bao: str) -> None:
        sach = str(thong_bao or "").strip()
        if sach and sach not in self.nhat_ky_loi:
            self.nhat_ky_loi.append(sach)

    def _xoay_key(self) -> None:
        if not self.api_keys:
            return
        so_key = len(self.api_keys)
        for _ in range(so_key):
            self._chi_so_key = (self._chi_so_key + 1) % so_key
            if self._chi_so_key not in self._keys_bi_chan:
                return

    def _dem_chan_doan(self, nhan: str) -> None:
        self.chan_doan_loi[nhan] = self.chan_doan_loi.get(nhan, 0) + 1

    @staticmethod
    def _dung_yeu_cau(model: str, prompt: str, co_image_config: bool = True) -> tuple[str, dict[str, Any]]:
        if _la_model_imagen(model):
            url = IMAGEN_PREDICT_ENDPOINT_TEMPLATE.format(model=model)
            payload = {
                "instances": [{"prompt": prompt}],
                "parameters": {
                    "sampleCount": 1,
                    "aspectRatio": "16:9",
                },
            }
            return url, payload

        url = GEMINI_GENERATE_ENDPOINT_TEMPLATE.format(model=model)
        payload = {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {
                "responseModalities": ["TEXT", "IMAGE"],
            },
        }
        if co_image_config:
            payload["generationConfig"]["imageConfig"] = {"aspectRatio": "16:9"}
        return url, payload

    def goi_tao_anh_tho(self, prompt: str) -> tuple[bytes | None, str | None, str | None]:
        """
        Goi REST tao anh qua danh sach GEMINI_IMAGE_MODELS va GEMINI_API_KEYS.
        Tra ve (raw_bytes, model_thanh_cong, thong_bao_loi). Khong bao gio nem ngoai le crash pipeline.
        """
        if self.che_do_offline:
            ly_do = "SKIP (che_do_offline=True): dang chay che do offline/mock, bo qua goi API tao anh."
            self._ghi_nhan_loi(ly_do)
            return None, None, ly_do
        if not self.api_keys:
            ly_do = (
                "SKIP (missing_api_key): chua cau hinh GEMINI_API_KEYS/GEMINI_API_KEY "
                f"(models={', '.join(self.image_models)})."
            )
            self._ghi_nhan_loi(ly_do)
            return None, None, ly_do
        if self._het_key_hop_le:
            ly_do = (
                "SKIP (all_keys_blocked): toan bo GEMINI_API_KEYS bi tu choi 401/403/API_KEY_INVALID "
                "(key bi gioi han API/chinh sach) -> fallback SVG."
            )
            self._ghi_nhan_loi(ly_do)
            return None, None, ly_do
        if self._het_sach_quota:
            ly_do = (
                "SKIP (quota_exhausted): toan bo key va model tao anh da het quota HTTP 429 "
                f"trong phien nay (models={', '.join(self.image_models)})."
            )
            self._ghi_nhan_loi(ly_do)
            return None, None, ly_do

        self.kiem_tra_nhanh_models()

        so_key = len(self.api_keys)
        tong_luot_moi_model = so_key * self.so_vong_toi_da
        loi_cuoi = ""
        co_loi_quota_toan_cuc = True

        for model in self.image_models:
            if model in self._models_khong_kha_dung:
                continue
            self._ghi_nhan_model_da_goi(model)
            url, payload = self._dung_yeu_cau(
                model, prompt, co_image_config=model not in self._models_khong_ho_tro_image_config
            )
            keys_bi_429: set[int] = set()

            for luot in range(tong_luot_moi_model):
                if self._chi_so_key in self._keys_bi_chan:
                    self._xoay_key()
                key = self.api_keys[self._chi_so_key]
                key_an = f"...{key[-4:]}" if len(key) >= 4 else "***"
                try:
                    status, body = self._http_caller(url, payload, key, self.timeout_giay)
                except Exception as err:
                    status, body = 503, f"ClientError: {err}"

                if status == 200:
                    anh_bytes = _trich_anh_tu_phan_hoi(body)
                    if anh_bytes:
                        print(f"[BoiCanhAI][OK] Model '{model}' tra ve HTTP 200 (key #{self._chi_so_key + 1} {key_an}).")
                        return anh_bytes, model, None
                    loi_cuoi = (
                        f"HTTP 200 nhung khong tim thay du lieu anh tu model '{model}' "
                        f"(key #{self._chi_so_key + 1} {key_an})."
                    )
                    print(f"[BoiCanhAI][FAIL] {loi_cuoi}")
                    self._ghi_nhan_loi(loi_cuoi)
                    co_loi_quota_toan_cuc = False
                    break

                loi_cuoi = (
                    f"HTTP {status} (model={model}, key #{self._chi_so_key + 1} {key_an}): "
                    f"{body[:220]}"
                )
                self._ghi_nhan_loi(loi_cuoi)

                if (
                    status == 400
                    and model not in self._models_khong_ho_tro_image_config
                    and not _la_model_imagen(model)
                    and any(tu in body for tu in ("imageConfig", "image_config", "aspectRatio", "aspect_ratio"))
                ):
                    # Model khong nhan imageConfig.aspectRatio -> goi lai 1 lan khong kem imageConfig
                    self._models_khong_ho_tro_image_config.add(model)
                    url, payload = self._dung_yeu_cau(model, prompt, co_image_config=False)
                    print(f"[BoiCanhAI][RETRY] Model '{model}' khong ho tro imageConfig -> goi lai khong kem aspectRatio.")
                    continue

                if _la_loi_key_bi_chan(status, body):
                    # v3.7 (va loi 0 anh AI): 403 'not allowed by policy' / key loi CHI la loi cua 1 key ->
                    # danh dau key, xoay sang key khac va goi lai CUNG model thay vi bo model.
                    self._keys_bi_chan.add(self._chi_so_key)
                    self._dem_chan_doan(f"key_bi_chan_http_{status}")
                    co_loi_quota_toan_cuc = False
                    if len(self._keys_bi_chan) >= so_key:
                        self._het_key_hop_le = True
                        print(
                            f"[BoiCanhAI][FAIL] Tat ca {so_key} key bi tu choi HTTP {status} (key bi gioi han API/chinh sach) "
                            f"-> dung goi anh AI, fallback SVG | chi_tiet={body[:160]}"
                        )
                        return None, None, loi_cuoi
                    print(
                        f"[BoiCanhAI][RETRY] Key #{self._chi_so_key + 1} {key_an} bi tu choi HTTP {status} "
                        f"-> danh dau & xoay key khac (model '{model}' giu nguyen) | chi_tiet={body[:120]}"
                    )
                    self._xoay_key()
                    continue

                if _la_loi_model_khong_hop_le(status, body) or status == 400:
                    # Model khong ho tro tao anh / sai ten / khong co quyen -> bo qua model nay ngay
                    if status in (404, 400):
                        self._models_khong_kha_dung.add(model)
                    co_loi_quota_toan_cuc = False
                    print(
                        f"[BoiCanhAI][FAIL] Model '{model}' tra ve HTTP {status} "
                        f"(key #{self._chi_so_key + 1} {key_an}) -> chuyen model tiep theo | chi_tiet={body[:160]}"
                    )
                    break

                if _la_loi_quota_hoac_tam_thoi(status, body):
                    if _la_quota_anh_bang_0(status, body):
                        self._dem_chan_doan("quota_anh_free_tier_bang_0")
                        print(
                            f"[BoiCanhAI][CHAN DOAN] Model '{model}' tra HTTP 429 'limit: 0' tren key #{self._chi_so_key + 1}: "
                            "project free tier KHONG co quota model tao anh -> can bat billing cho project cua key nay."
                        )
                    else:
                        self._dem_chan_doan(f"http_{status}")
                    if _la_loi_het_quota_429(status, body) or _la_quota_anh_bang_0(status, body):
                        keys_bi_429.add(self._chi_so_key)
                    self._xoay_key()

                    if len(keys_bi_429 | self._keys_bi_chan) >= so_key:
                        print(
                            f"[BoiCanhAI][FAIL] Model '{model}' het quota HTTP {status} tren tat ca {so_key} key "
                            "-> chuyen model du phong..."
                        )
                        break

                    vong = (luot // so_key) + 1
                    cho = (
                        self.backoff_co_so * (2 ** (vong - 1))
                        if (luot + 1) % so_key == 0 or so_key == 1
                        else 0.35
                    )
                    print(
                        f"[BoiCanhAI][RETRY] Model '{model}' gap HTTP {status} "
                        f"-> xoay sang key #{self._chi_so_key + 1}/{so_key}, cho {cho:.1f}s..."
                    )
                    self._sleep(cho)
                    continue

                print(f"[BoiCanhAI][FAIL] {loi_cuoi}")
                co_loi_quota_toan_cuc = False
                break

        if co_loi_quota_toan_cuc and loi_cuoi:
            self._het_sach_quota = True
        return None, None, loi_cuoi or f"Khong co model tao anh kha dung (models={', '.join(self.image_models)})."

    def tao_mot_boi_canh(
        self,
        slug: str,
        ma_boi_canh: str,
        boi_canh: str,
        thoi_tiet: str = "nang_dep",
        mo_ta_bo_sung: str = "",
        loai_khung_hinh: str = "boi_canh",
        dao_cu_chinh: str = "",
        boi_canh_lich_su: str = "",
        thu_muc_public: Path | None = None,
        thoi_dai: dict[str, Any] | None = None,
        cache_hien_tai: dict[str, Any] | None = None,
        bo_cache: bool = False,
        kich_thuoc: tuple[int, int] = KICH_THUOC_MAC_DINH,
        chat_luong: int = CHAT_LUONG_JPEG_MAC_DINH,
        gioi_han_kb: int = GIOI_HAN_DUNG_LUONG_KB,
    ) -> dict[str, Any]:
        """
        Tao (hoac lay tu cache) 1 anh boi canh, nen JPEG <250KB va phan tich anh sang Pillow.
        Neu loi/offline/het quota -> tra ve duongDanAnh=None + anhSangMoiTruong an toan.
        """
        ma_sach = _lam_sach_ma_file(ma_boi_canh)
        prompt = tao_prompt_boi_canh(
            boi_canh=boi_canh,
            thoi_tiet=thoi_tiet,
            mo_ta_bo_sung=mo_ta_bo_sung,
            loai_khung_hinh=loai_khung_hinh,
            dao_cu_chinh=dao_cu_chinh,
            boi_canh_lich_su=boi_canh_lich_su,
            thoi_dai=thoi_dai,
        )
        hash_mo_ta = bam_mo_ta_boi_canh(prompt, loai_khung_hinh=loai_khung_hinh, kich_thuoc=kich_thuoc)

        public_root = thu_muc_public or (GOC_DU_AN / "public")
        rel_path = f"boi_canh/{slug}/{ma_sach}.jpg"
        file_dich = public_root / "boi_canh" / slug / f"{ma_sach}.jpg"

        # 1. Kiem tra cache theo hash mo ta + file ton tai
        if not bo_cache and isinstance(cache_hien_tai, dict):
            ban_ghi = cache_hien_tai.get(ma_sach)
            if (
                isinstance(ban_ghi, dict)
                and ban_ghi.get("hashMoTa") == hash_mo_ta
                and file_dich.exists()
                and file_dich.stat().st_size > 0
            ):
                anh_sang = ban_ghi.get("anhSangMoiTruong")
                if not (
                    isinstance(anh_sang, dict)
                    and isinstance(anh_sang.get("mauAm"), str)
                    and isinstance(anh_sang.get("doToi"), (int, float))
                    and anh_sang.get("loaiAnhSang") in LOAI_ANH_SANG_HOP_LE
                ):
                    anh_sang = phan_tich_anh_sang_moi_truong(file_dich)
                return {
                    "maBoiCanh": ma_sach,
                    "duongDanAnh": rel_path,
                    "duongDanTuyetDoi": str(file_dich),
                    "anhSangMoiTruong": anh_sang,
                    "tuCache": True,
                    "hashMoTa": hash_mo_ta,
                    "prompt": prompt,
                    "model": ban_ghi.get("model"),
                    "loaiKhungHinh": loai_khung_hinh,
                    "nguon": "cache",
                    "sizeBytes": file_dich.stat().st_size,
                    "loi": None,
                }

        # 2. Goi API sinh anh
        raw_bytes, model_ok, thong_bao_loi = self.goi_tao_anh_tho(prompt)
        if not raw_bytes:
            return {
                "maBoiCanh": ma_sach,
                "duongDanAnh": None,
                "duongDanTuyetDoi": None,
                "anhSangMoiTruong": suy_luan_anh_sang_mac_dinh(thoi_tiet=thoi_tiet, boi_canh=boi_canh),
                "tuCache": False,
                "hashMoTa": hash_mo_ta,
                "prompt": prompt,
                "model": None,
                "loaiKhungHinh": loai_khung_hinh,
                "nguon": "fallback_svg",
                "sizeBytes": 0,
                "loi": thong_bao_loi,
            }

        # 3. Luu anh JPEG chuan 16:9 <250KB va phan tich anh sang bang Pillow
        try:
            meta_anh = luu_va_nen_anh_boi_canh(
                raw_bytes=raw_bytes,
                file_dich=file_dich,
                kich_thuoc=kich_thuoc,
                chat_luong=chat_luong,
                gioi_han_kb=gioi_han_kb,
            )
            anh_sang = phan_tich_anh_sang_moi_truong(file_dich)
        except Exception as err:
            return {
                "maBoiCanh": ma_sach,
                "duongDanAnh": None,
                "duongDanTuyetDoi": None,
                "anhSangMoiTruong": suy_luan_anh_sang_mac_dinh(thoi_tiet=thoi_tiet, boi_canh=boi_canh),
                "tuCache": False,
                "hashMoTa": hash_mo_ta,
                "prompt": prompt,
                "model": model_ok,
                "loaiKhungHinh": loai_khung_hinh,
                "nguon": "fallback_svg",
                "sizeBytes": 0,
                "loi": f"Loi xu ly/nen anh Pillow: {err}",
            }

        return {
            "maBoiCanh": ma_sach,
            "duongDanAnh": rel_path,
            "duongDanTuyetDoi": str(file_dich),
            "anhSangMoiTruong": anh_sang,
            "tuCache": False,
            "hashMoTa": hash_mo_ta,
            "prompt": prompt,
            "model": model_ok,
            "loaiKhungHinh": loai_khung_hinh,
            "nguon": "ai",
            "sizeBytes": meta_anh["sizeBytes"],
            "width": meta_anh["width"],
            "height": meta_anh["height"],
            "quality": meta_anh["quality"],
            "loi": None,
        }


def _suy_luan_dao_cu_can_canh(canh: dict[str, Any]) -> str:
    """Tim dao cu noi bat phu hop cho khung hinh can canh vat the."""
    ds_dc = canh.get("daoCu")
    if isinstance(ds_dc, list):
        for item in ds_dc:
            if isinstance(item, dict):
                loai = str(item.get("loai") or "").strip().lower()
                if loai in MO_TA_VAT_THE_CAN_CANH_EN:
                    return loai
    return ""


def _la_canh_can_canh_vat_the(canh: dict[str, Any]) -> tuple[bool, str]:
    """Xac dinh canh nen dung khung hinh can canh vat the (STYLE_BIBLE_CAN_CANH_VAT_THE)."""
    dao_cu = _suy_luan_dao_cu_can_canh(canh)
    if not dao_cu:
        return False, ""
    may_quay = canh.get("mayQuay") if isinstance(canh.get("mayQuay"), dict) else {}
    goc_quay = str(may_quay.get("gocQuay") or "").strip().lower()
    if goc_quay == "zoom_dao_cu":
        return True, dao_cu
    loai_canh = str(canh.get("loaiCanh") or "").strip().lower()
    nhan_vat = canh.get("nhanVat") if isinstance(canh.get("nhanVat"), list) else []
    if loai_canh == "chuyen_canh_lich_su" and len(nhan_vat) == 0:
        return True, dao_cu
    return False, ""


def lap_ke_hoach_boi_canh_tap(
    du_lieu: dict[str, Any],
    so_luong_toi_da: int = SO_LUONG_BOI_CANH_TOI_DA_MAC_DINH,
    so_luong_muc_tieu_toi_thieu: int = SO_LUONG_BOI_CANH_MUC_TIEU_MIN,
) -> tuple[list[dict[str, Any]], dict[str, str]]:
    """
    Gom nhom thong minh cac canh trong 1 tap de sinh toi da 14-20 boi canh doc ban
    (tai su dung chung cho cac canh cung dia diem/anh sang voi goc quay khac nhau).
    Tra ve (danh_sach_ke_hoach_boi_canh, ban_do_canh_id_sang_ma_boi_canh).
    """
    toi_da = max(1, int(so_luong_toi_da))
    muc_tieu_min = max(1, min(toi_da, int(so_luong_muc_tieu_toi_thieu)))

    thong_tin_canh: list[dict[str, Any]] = []
    for idx_ch, ch in enumerate(du_lieu.get("chuong") or []):
        if not isinstance(ch, dict):
            continue
        ch_id = str(ch.get("id") or f"chuong_{idx_ch + 1}")
        for idx_c, canh in enumerate(ch.get("canh") or []):
            if not isinstance(canh, dict):
                continue
            cid = str(canh.get("id") or f"canh_{len(thong_tin_canh) + 1:03d}")
            bc = str(canh.get("boiCanh") or "thu_vien_co_dien").strip().lower()
            tt = str(canh.get("thoiTiet") or "nang_dep").strip().lower()
            nhom_tt = _NHOM_THOI_TIET_MAP.get(tt, "ngay")
            la_cc, dc_cc = _la_canh_can_canh_vat_the(canh)
            nam_moc = str(canh.get("namMoc") or "").strip()
            tieu_de_nho = str(canh.get("tieuDeNho") or "").strip()
            thong_tin_canh.append(
                {
                    "canhId": cid,
                    "chuongIdx": idx_ch,
                    "chuongId": ch_id,
                    "boiCanh": bc,
                    "thoiTiet": tt,
                    "nhomThoiTiet": nhom_tt,
                    "loaiKhungHinh": "can_canh_vat_the" if la_cc else "boi_canh",
                    "daoCuChinh": dc_cc,
                    "namMoc": nam_moc,
                    "tieuDeNho": tieu_de_nho,
                    "thuTu": len(thong_tin_canh),
                }
            )

    if not thong_tin_canh:
        return [], {}

    # 0. Uu tien danhSachBoiCanhAI[] do AI Dao dien v3.0 quy hoach (14-20 dia diem + 4-6 can canh vat the)
    ds_ai_raw = du_lieu.get("danhSachBoiCanhAI")
    if isinstance(ds_ai_raw, list) and ds_ai_raw:
        tieu_de_tap = str(du_lieu.get("tieuDe") or "").strip()
        ai_items: list[dict[str, Any]] = []
        ai_by_ma: dict[str, dict[str, Any]] = {}
        for idx_ai, raw_item in enumerate(ds_ai_raw, start=1):
            if not isinstance(raw_item, dict):
                continue
            ma_raw = str(raw_item.get("maBoiCanhAI") or raw_item.get("maBoiCanh") or f"bc_{idx_ai:02d}").strip()
            ma_sach = _lam_sach_ma_file(ma_raw)
            if not ma_sach or ma_sach in ai_by_ma:
                continue
            loai_kh = str(raw_item.get("loaiKhungHinh") or "boi_canh").strip().lower()
            if loai_kh not in ("boi_canh", "can_canh_vat_the"):
                loai_kh = "boi_canh"
            bc_item = str(raw_item.get("boiCanh") or "thu_vien_co_dien").strip().lower()
            tt_item = str(raw_item.get("thoiTiet") or "nang_dep").strip().lower()
            mo_ta_en = re.sub(
                r"\s+",
                " ",
                str(raw_item.get("moTaTiengAnh") or raw_item.get("moTaBoSung") or "").strip(),
            )
            item_chuan = {
                "maBoiCanh": ma_sach,
                "loaiKhungHinh": loai_kh,
                "boiCanh": bc_item,
                "thoiTiet": tt_item,
                "nhomThoiTiet": _NHOM_THOI_TIET_MAP.get(tt_item, "ngay"),
                "daoCuChinh": str(raw_item.get("daoCuChinh") or "").strip().lower(),
                "boiCanhLichSu": tieu_de_tap,
                "moTaBoSung": mo_ta_en,
                "danhSachCanhId": [],
            }
            ai_items.append(item_chuan)
            ai_by_ma[ma_sach] = item_chuan

        if ai_items:
            # Anh xa canhId -> maBoiCanhAI theo truong maBoiCanhAI (hoac fallback khop boiCanh/loaiKhungHinh)
            canh_to_ma_ai: dict[str, str] = {}
            raw_canh_by_id: dict[str, dict[str, Any]] = {}
            for ch in du_lieu.get("chuong") or []:
                if not isinstance(ch, dict):
                    continue
                for c_obj in ch.get("canh") or []:
                    if isinstance(c_obj, dict) and c_obj.get("id"):
                        raw_canh_by_id[str(c_obj["id"])] = c_obj

            # Chi giu toi da `toi_da` boi canh uu tien cac ma duoc tham chieu
            ds_hop_le = ai_items[:toi_da]
            tap_hop_le = {m["maBoiCanh"]: m for m in ds_hop_le}

            for info in thong_tin_canh:
                cid = info["canhId"]
                c_raw = raw_canh_by_id.get(cid) or {}
                ma_ch = _lam_sach_ma_file(str(c_raw.get("maBoiCanhAI") or c_raw.get("maBoiCanh") or "")) if (c_raw.get("maBoiCanhAI") or c_raw.get("maBoiCanh")) else ""
                if ma_ch and ma_ch in tap_hop_le:
                    chon = tap_hop_le[ma_ch]
                else:
                    la_dac_ta = bool(c_raw.get("laKhungTranhDacTa")) or info["loaiKhungHinh"] == "can_canh_vat_the"
                    loai_tim = "can_canh_vat_the" if la_dac_ta else "boi_canh"
                    chon = next(
                        (m for m in ds_hop_le if m["loaiKhungHinh"] == loai_tim and m["boiCanh"] == info["boiCanh"]),
                        None,
                    )
                    if chon is None:
                        chon = next((m for m in ds_hop_le if m["boiCanh"] == info["boiCanh"]), None)
                    if chon is None:
                        chon = next((m for m in ds_hop_le if m["loaiKhungHinh"] == loai_tim), ds_hop_le[0])
                chon["danhSachCanhId"].append(cid)
                canh_to_ma_ai[cid] = chon["maBoiCanh"]

            ke_hoach_ai = [
                {
                    "maBoiCanh": m["maBoiCanh"],
                    "loaiKhungHinh": m["loaiKhungHinh"],
                    "boiCanh": m["boiCanh"],
                    "thoiTiet": m["thoiTiet"],
                    "nhomThoiTiet": m["nhomThoiTiet"],
                    "daoCuChinh": m["daoCuChinh"] if m["loaiKhungHinh"] == "can_canh_vat_the" else "",
                    "boiCanhLichSu": m["boiCanhLichSu"],
                    "moTaBoSung": m["moTaBoSung"],
                    "soCanhDung": len(m["danhSachCanhId"]),
                    "danhSachCanhId": list(m["danhSachCanhId"]),
                }
                for m in ds_hop_le
                if m["danhSachCanhId"]
            ]
            if ke_hoach_ai:
                return ke_hoach_ai, canh_to_ma_ai

    # 1. Gom nhom ban dau theo (loaiKhungHinh, boiCanh/daoCu, nhomThoiTiet)
    nhom_map: dict[tuple[str, str, str], list[dict[str, Any]]] = {}
    thu_tu_khoa: list[tuple[str, str, str]] = []
    for item in thong_tin_canh:
        if item["loaiKhungHinh"] == "can_canh_vat_the":
            khoa = ("can_canh_vat_the", item["daoCuChinh"], item["nhomThoiTiet"])
        else:
            khoa = ("boi_canh", item["boiCanh"], item["nhomThoiTiet"])
        if khoa not in nhom_map:
            nhom_map[khoa] = []
            thu_tu_khoa.append(khoa)
        nhom_map[khoa].append(item)

    # 2. Neu tap dai (>=40 canh) nhung co it nhom (< muc_tieu_min), tach them bien the theo hoi cho nhom lon
    nhom_danh_sach: list[dict[str, Any]] = [
        {
            "khoa": k,
            "items": list(nhom_map[k]),
            "bienThe": 1,
        }
        for k in thu_tu_khoa
    ]

    if len(thong_tin_canh) >= 40 and len(nhom_danh_sach) < muc_tieu_min:
        while len(nhom_danh_sach) < muc_tieu_min:
            # Tim nhom boi_canh co nhieu canh nhat trai tren >= 2 hoi
            ung_vien_idx = -1
            diem_tot = 0
            for idx, nh in enumerate(nhom_danh_sach):
                if nh["khoa"][0] != "boi_canh" or len(nh["items"]) < 6:
                    continue
                cac_hoi = sorted({it["chuongIdx"] for it in nh["items"]})
                if len(cac_hoi) < 2:
                    continue
                if len(nh["items"]) > diem_tot:
                    diem_tot = len(nh["items"])
                    ung_vien_idx = idx
            if ung_vien_idx == -1:
                break

            nh_tach = nhom_danh_sach[ung_vien_idx]
            cac_hoi = sorted({it["chuongIdx"] for it in nh_tach["items"]})
            moc_chia = cac_hoi[len(cac_hoi) // 2]
            phan_1 = [it for it in nh_tach["items"] if it["chuongIdx"] < moc_chia]
            phan_2 = [it for it in nh_tach["items"] if it["chuongIdx"] >= moc_chia]
            if not phan_1 or not phan_2:
                break
            nh_tach["items"] = phan_1
            so_bt = sum(1 for nh in nhom_danh_sach if nh["khoa"] == nh_tach["khoa"]) + 1
            nhom_danh_sach.insert(
                ung_vien_idx + 1,
                {
                    "khoa": nh_tach["khoa"],
                    "items": phan_2,
                    "bienThe": so_bt,
                },
            )

    # 3. Neu vuot qua so_luong_toi_da (mac dinh 20), gop bot nhom it xuat hien nhat vao nhom gan nhat
    while len(nhom_danh_sach) > toi_da:
        # Chon nhom it canh nhat (uu tien gop nhom it canh)
        idx_nho = min(range(len(nhom_danh_sach)), key=lambda i: (len(nhom_danh_sach[i]["items"]), -i))
        nh_gop = nhom_danh_sach.pop(idx_nho)
        k_gop = nh_gop["khoa"]

        # Tim dich gop tot nhat: cung (loai, dia_diem) -> cung dia_diem -> cung nhom_thoi_tiet -> nhom lon nhat
        def _diem_tuong_dong(nh: dict[str, Any]) -> tuple[int, int, int, int]:
            k = nh["khoa"]
            return (
                1 if (k[0] == k_gop[0] and k[1] == k_gop[1]) else 0,
                1 if (k[0] == k_gop[0] and k[2] == k_gop[2]) else 0,
                1 if k[0] == k_gop[0] else 0,
                len(nh["items"]),
            )

        idx_dich = max(range(len(nhom_danh_sach)), key=lambda i: _diem_tuong_dong(nhom_danh_sach[i]))
        nhom_danh_sach[idx_dich]["items"].extend(nh_gop["items"])

    # 4. Tao ke hoach chi tiet va anh xa canhId -> maBoiCanh
    tieu_de_tap = str(du_lieu.get("tieuDe") or "").strip()
    ke_hoach: list[dict[str, Any]] = []
    canh_to_ma: dict[str, str] = {}

    for stt, nh in enumerate(nhom_danh_sach, start=1):
        items = nh["items"]
        dai_dien = items[0]
        loai_kh, ten_chinh, nhom_tt = nh["khoa"]
        tien_to = "cc" if loai_kh == "can_canh_vat_the" else "bc"
        hau_to_bt = f"_v{nh['bienThe']}" if nh["bienThe"] > 1 else ""
        ma_boi_canh = _lam_sach_ma_file(f"{tien_to}_{stt:02d}_{ten_chinh}_{nhom_tt}{hau_to_bt}")

        nam_moc = next((it["namMoc"] for it in items if it["namMoc"]), "")
        mo_ta_them = ""
        if nh["bienThe"] > 1:
            mo_ta_them = f"alternate framing angle variant {nh['bienThe']} of the same historical place"

        boi_canh_lich_su = " — ".join(p for p in (nam_moc, tieu_de_tap) if p)

        ke_hoach.append(
            {
                "maBoiCanh": ma_boi_canh,
                "loaiKhungHinh": loai_kh,
                "boiCanh": dai_dien["boiCanh"],
                "thoiTiet": dai_dien["thoiTiet"],
                "nhomThoiTiet": nhom_tt,
                "daoCuChinh": dai_dien["daoCuChinh"] if loai_kh == "can_canh_vat_the" else "",
                "boiCanhLichSu": boi_canh_lich_su,
                "moTaBoSung": mo_ta_them,
                "soCanhDung": len(items),
                "danhSachCanhId": [it["canhId"] for it in items],
            }
        )
        for it in items:
            canh_to_ma[it["canhId"]] = ma_boi_canh

    return ke_hoach, canh_to_ma


def sinh_boi_canh_cho_tap(
    slug: str,
    du_lieu: dict[str, Any],
    thu_muc_du_lieu: Path | None = None,
    thu_muc_public: Path | None = None,
    duong_dan_env: Path | str | None = None,
    env_override: dict[str, str] | None = None,
    che_do_offline: bool = False,
    bo_cache: bool = False,
    so_luong_toi_da: int = SO_LUONG_BOI_CANH_TOI_DA_MAC_DINH,
    so_luong_muc_tieu_toi_thieu: int = SO_LUONG_BOI_CANH_MUC_TIEU_MIN,
    kich_thuoc: tuple[int, int] = KICH_THUOC_MAC_DINH,
    chat_luong: int = CHAT_LUONG_JPEG_MAC_DINH,
    gioi_han_kb: int = GIOI_HAN_DUNG_LUONG_KB,
    api_keys: list[str] | None = None,
    image_models: list[str] | tuple[str, ...] | None = None,
    http_caller: Callable[[str, dict[str, Any], str, int], tuple[int, str]] | None = None,
    sleep_fn: Callable[[float], None] | None = None,
    http_get_caller: Callable[[str, int], tuple[int, str]] | None = None,
    thoi_dai: dict[str, Any] | None = None,
) -> tuple[dict[str, Any], dict[str, Any]]:
    """
    Sinh toi da 14-20 boi canh doc ban cho ca tap, luu public/boi_canh/<slug>/<ma>.jpg,
    v4.2: thoi_dai (hoac du_lieu['boiCanhThoiDai']) -> prompt dung the ky / kien truc / anh sang, cam do vat hien dai.
    cache theo hash mo ta tai du_lieu/<slug>/cache_boi_canh.json, va gan anhBoiCanh +
    anhSangMoiTruong vao tung canh cua du_lieu.
    """
    ket_qua_du_lieu = copy.deepcopy(du_lieu)
    thoi_dai_dung = thoi_dai if isinstance(thoi_dai, dict) and thoi_dai else ket_qua_du_lieu.get("boiCanhThoiDai")
    if not isinstance(thoi_dai_dung, dict):
        thoi_dai_dung = None
    ke_hoach, canh_to_ma = lap_ke_hoach_boi_canh_tap(
        ket_qua_du_lieu,
        so_luong_toi_da=so_luong_toi_da,
        so_luong_muc_tieu_toi_thieu=so_luong_muc_tieu_toi_thieu,
    )

    base_du_lieu = (thu_muc_du_lieu or (GOC_DU_AN / "du_lieu")) / slug
    base_du_lieu.mkdir(parents=True, exist_ok=True)
    file_cache = base_du_lieu / "cache_boi_canh.json"

    cache_cu: dict[str, Any] = {}
    if file_cache.exists() and not bo_cache:
        try:
            loaded = json.loads(file_cache.read_text(encoding="utf-8"))
            if isinstance(loaded, dict):
                cache_cu = loaded
        except (OSError, json.JSONDecodeError):
            cache_cu = {}

    trinh = TrinhTaoBoiCanhAI(
        api_keys=api_keys,
        image_models=image_models,
        duong_dan_env=duong_dan_env,
        env_override=env_override,
        che_do_offline=che_do_offline,
        http_caller=http_caller,
        sleep_fn=sleep_fn,
        http_get_caller=http_get_caller,
    )

    ket_qua_theo_ma: dict[str, dict[str, Any]] = {}
    cache_moi: dict[str, Any] = dict(cache_cu)
    so_sinh_moi = 0
    so_hit_cache = 0
    so_fallback = 0

    print(
        f"[BoiCanhAI] Tap '{slug}': lap ke hoach {len(ke_hoach)} boi canh doc ban "
        f"(cho {len(canh_to_ma)} canh) | models={trinh.image_models} | "
        f"so_api_key={len(trinh.api_keys)} | offline={che_do_offline}."
    )
    if che_do_offline:
        print(
            "[BoiCanhAI][SKIP] Bo qua goi API sinh anh nen AI vi che_do_offline=True "
            "(fallback sang 23 boi canh SVG noi bo)."
        )
    elif not trinh.api_keys:
        print(
            "[BoiCanhAI][SKIP] Bo qua goi API sinh anh nen AI vi KHONG tim thay GEMINI_API_KEYS/GEMINI_API_KEY "
            f"(models da cau hinh: {', '.join(trinh.image_models)})."
        )

    models_thanh_cong: set[str] = set()
    ly_do_fallback_map: list[str] = []

    for idx, muc in enumerate(ke_hoach, start=1):
        ma = muc["maBoiCanh"]
        kq = trinh.tao_mot_boi_canh(
            slug=slug,
            ma_boi_canh=ma,
            boi_canh=muc["boiCanh"],
            thoi_tiet=muc["thoiTiet"],
            mo_ta_bo_sung=muc["moTaBoSung"],
            loai_khung_hinh=muc["loaiKhungHinh"],
            dao_cu_chinh=muc["daoCuChinh"],
            boi_canh_lich_su=muc["boiCanhLichSu"],
            thu_muc_public=thu_muc_public,
            thoi_dai=thoi_dai_dung,
            cache_hien_tai=cache_cu,
            bo_cache=bo_cache,
            kich_thuoc=kich_thuoc,
            chat_luong=chat_luong,
            gioi_han_kb=gioi_han_kb,
        )
        ket_qua_theo_ma[ma] = kq

        if kq["nguon"] == "cache":
            so_hit_cache += 1
            if kq.get("model"):
                models_thanh_cong.add(str(kq["model"]))
        elif kq["nguon"] == "ai":
            so_sinh_moi += 1
            if kq.get("model"):
                models_thanh_cong.add(str(kq["model"]))
            cache_moi[ma] = {
                "hashMoTa": kq["hashMoTa"],
                "duongDanAnh": kq["duongDanAnh"],
                "anhSangMoiTruong": kq["anhSangMoiTruong"],
                "model": kq["model"],
                "loaiKhungHinh": kq["loaiKhungHinh"],
                "sizeBytes": kq["sizeBytes"],
            }
            file_cache.write_text(
                json.dumps(cache_moi, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
                newline="\n",
            )
        else:
            so_fallback += 1
            ly_do = str(kq.get("loi") or "Khong ro nguyen nhan").strip()
            if ly_do and ly_do not in ly_do_fallback_map:
                ly_do_fallback_map.append(ly_do)
            if so_fallback <= 5:
                print(f"[BoiCanhAI][FALLBACK] ma='{ma}' ({muc['boiCanh']}) -> SVG | ly_do={ly_do}")

        if idx % 5 == 0 or idx == len(ke_hoach):
            print(
                f"[BoiCanhAI] Tien do: {idx}/{len(ke_hoach)} "
                f"(AI moi: {so_sinh_moi}, cache: {so_hit_cache}, fallback SVG: {so_fallback})"
            )

    # Gan anhBoiCanh va anhSangMoiTruong vao tung canh trong du_lieu
    so_canh_co_anh = 0
    for ch in ket_qua_du_lieu.get("chuong") or []:
        if not isinstance(ch, dict):
            continue
        for canh in ch.get("canh") or []:
            if not isinstance(canh, dict):
                continue
            cid = str(canh.get("id") or "")
            ma = canh_to_ma.get(cid)
            kq_bc = ket_qua_theo_ma.get(ma) if ma else None
            if kq_bc is not None:
                canh["anhBoiCanh"] = kq_bc["duongDanAnh"]
                canh["anhSangMoiTruong"] = copy.deepcopy(kq_bc["anhSangMoiTruong"])
                if (
                    kq_bc.get("loaiKhungHinh") == "can_canh_vat_the"
                    and canh.get("laKhungTranhDacTa") is None
                    and not (canh.get("nhanVat") or [])
                ):
                    canh["laKhungTranhDacTa"] = True
                if kq_bc["duongDanAnh"]:
                    so_canh_co_anh += 1
            else:
                canh["anhBoiCanh"] = None
                canh["anhSangMoiTruong"] = suy_luan_anh_sang_mac_dinh(
                    thoi_tiet=str(canh.get("thoiTiet") or "nang_dep"),
                    boi_canh=str(canh.get("boiCanh") or ""),
                )

    so_anh_ai_thanh_cong = so_sinh_moi + so_hit_cache
    models_da_goi = list(trinh.models_da_goi)
    ly_do_tong_hop = list(dict.fromkeys([*ly_do_fallback_map, *trinh.nhat_ky_loi]))

    tong_bo = len(ke_hoach)
    ti_le_anh_ai = round(100.0 * so_anh_ai_thanh_cong / tong_bo, 1) if tong_bo else 0.0
    ti_le_fallback = round(100.0 * so_fallback / tong_bo, 1) if tong_bo else 0.0
    print(
        f"[BoiCanhAI][TONG KET] Tap '{slug}': anh AI thanh cong {so_anh_ai_thanh_cong}/{tong_bo} bo "
        f"(AI moi={so_sinh_moi}, cache={so_hit_cache}, fallback_svg={so_fallback}) | "
        f"ti le AI: {ti_le_anh_ai:.1f}% | ti le fallback SVG: {ti_le_fallback:.1f}% | "
        f"canh co anh AI: {so_canh_co_anh}/{len(canh_to_ma)} canh | "
        f"models da goi: {', '.join(models_da_goi) if models_da_goi else 'khong_goi_api'} | "
        f"models thanh cong: {', '.join(sorted(models_thanh_cong)) if models_thanh_cong else 'khong'}"
    )
    if so_fallback > 0 and ly_do_tong_hop:
        print(
            f"[BoiCanhAI][TONG KET LOI] {len(ly_do_tong_hop)} ly do skip/fail: "
            + " || ".join(ly_do_tong_hop[:4])
        )
    chan_doan = dict(getattr(trinh, "chan_doan_loi", {}) or {})
    if chan_doan:
        print(
            "[BoiCanhAI][CHAN DOAN] "
            + ", ".join(f"{k}={v}" for k, v in sorted(chan_doan.items()))
            + (f" | key bi chan: {len(trinh._keys_bi_chan)}/{len(trinh.api_keys)}" if trinh.api_keys else "")
        )

    thong_ke = {
        "trangThai": "hoan_tat",
        "tongBoiCanhDocBan": len(ke_hoach),
        "soAnhAiThanhCong": so_anh_ai_thanh_cong,
        "soSinhMoi": so_sinh_moi,
        "soDungCache": so_hit_cache,
        "soFallbackSvg": so_fallback,
        "tiLeAnhAi": ti_le_anh_ai,
        "tiLeFallbackSvg": ti_le_fallback,
        "kiemTraModel": copy.deepcopy(trinh.thong_tin_kiem_tra_model),
        "soCanhCoAnhAi": so_canh_co_anh,
        "tongCanh": len(canh_to_ma),
        "modelsDaCauHinh": list(trinh.image_models),
        "modelsDaGoi": models_da_goi,
        "modelsThanhCong": sorted(models_thanh_cong),
        "lyDoBoQuaHoacLoi": ly_do_tong_hop,
        "chanDoanLoi": chan_doan,
        "danhSachBoiCanh": [
            {
                "maBoiCanh": m["maBoiCanh"],
                "duongDanAnh": ket_qua_theo_ma[m["maBoiCanh"]]["duongDanAnh"],
                "nguon": ket_qua_theo_ma[m["maBoiCanh"]]["nguon"],
                "model": ket_qua_theo_ma[m["maBoiCanh"]].get("model"),
                "loi": ket_qua_theo_ma[m["maBoiCanh"]].get("loi"),
                "loaiKhungHinh": m["loaiKhungHinh"],
                "soCanhDung": m["soCanhDung"],
                "anhSangMoiTruong": ket_qua_theo_ma[m["maBoiCanh"]]["anhSangMoiTruong"],
            }
            for m in ke_hoach
        ],
    }
    return ket_qua_du_lieu, thong_ke


def tao_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Sinh boi canh minh hoa 2D phong cach truyen tranh chau Au & phan tich anh sang Pillow."
    )
    parser.add_argument("--slug", default="", help="Slug tap phim trong du_lieu/<slug>/ (bat buoc tru khi --kiem-tra-model).")
    parser.add_argument(
        "--kiem-tra-model",
        action="store_true",
        help="Chi kiem tra nhanh model tao anh kha dung (GET /v1beta/models) theo GEMINI_IMAGE_MODELS roi thoat.",
    )
    parser.add_argument("--input", default="", help="Duong dan file JSON dau vao (mac dinh du_lieu/<slug>/du_lieu_render.json).")
    parser.add_argument("--output", default="", help="Duong dan file JSON dau ra (mac dinh ghi de file dau vao).")
    parser.add_argument("--toi-da", type=int, default=SO_LUONG_BOI_CANH_TOI_DA_MAC_DINH, help="So boi canh doc ban toi da (mac dinh 20).")
    parser.add_argument("--chieu-rong", type=int, default=KICH_THUOC_MAC_DINH[0], help="Chieu rong anh JPEG (mac dinh 1280).")
    parser.add_argument("--chieu-cao", type=int, default=KICH_THUOC_MAC_DINH[1], help="Chieu cao anh JPEG (mac dinh 720).")
    parser.add_argument("--chat-luong", type=int, default=CHAT_LUONG_JPEG_MAC_DINH, help="Chat luong JPEG (mac dinh 86).")
    parser.add_argument("--bo-cache", action="store_true", help="Bo qua cache va sinh lai anh.")
    parser.add_argument("--offline", action="store_true", help="Chay che do offline/fallback SVG (khong goi API).")
    return parser


def main(argv: list[str] | None = None) -> int:
    args = tao_parser().parse_args(argv)
    if args.kiem_tra_model:
        keys, models = lay_cau_hinh_anh_ai()
        print(f"[BoiCanhAI][KIEM TRA MODEL] Cau hinh GEMINI_IMAGE_MODELS: {', '.join(models)} | so_api_key={len(keys)}")
        if not keys:
            print("[BoiCanhAI][KIEM TRA MODEL] Chua co GEMINI_API_KEYS/GEMINI_API_KEY -> khong the do.")
            return 0
        models_dung, thong_tin = do_model_anh_kha_dung(models, keys)
        print(json.dumps({"modelsSeDung": models_dung, **thong_tin}, ensure_ascii=False, indent=2))
        return 0
    slug = args.slug.strip()
    if not slug:
        print("[LOI] Thieu --slug (hoac dung --kiem-tra-model).")
        return 2
    file_in = Path(args.input) if args.input.strip() else (GOC_DU_AN / "du_lieu" / slug / "du_lieu_render.json")
    if not file_in.exists():
        print(f"[LOI] Khong tim thay file dau vao: {file_in}")
        return 2
    file_out = Path(args.output) if args.output.strip() else file_in

    du_lieu = json.loads(file_in.read_text(encoding="utf-8"))
    du_lieu_moi, thong_ke = sinh_boi_canh_cho_tap(
        slug=slug,
        du_lieu=du_lieu,
        che_do_offline=args.offline,
        bo_cache=args.bo_cache,
        so_luong_toi_da=args.toi_da,
        kich_thuoc=(args.chieu_rong, args.chieu_cao),
        chat_luong=args.chat_luong,
    )
    file_out.write_text(
        json.dumps(du_lieu_moi, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    print(
        f"[OK] Da cap nhat boi canh AI tai {file_out} | "
        f"{thong_ke['tongBoiCanhDocBan']} boi canh doc ban "
        f"(AI: {thong_ke['soSinhMoi']}, cache: {thong_ke['soDungCache']}, fallback: {thong_ke['soFallbackSvg']})."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
