# -*- coding: utf-8 -*-
"""Anime v4.1 Phan B1: Sinh luoi chan dung Anime 2x2 (4 bieu cam) cho toi da 3 nhan vat chinh,
tach phong chroma bang BFS Flood-Fill thuan Pillow, khu am mau vien, QA Gate, chuan khung 640x720 PNG
va tu sinh anh bong lung (over_the_shoulder) tu mat na alpha - 0 luot goi API them.

Chi dung Python stdlib + Pillow. Tai su dung TrinhTaoBoiCanhAI (xoay key 401/403/429 + circuit breaker).
"""

from __future__ import annotations

import argparse
import colorsys
import copy
import hashlib
import io
import json
import re
import sys
from collections import deque
from pathlib import Path
from typing import Any, Callable

from PIL import Image, ImageChops, ImageDraw, ImageFilter

GOC_DU_AN = Path(__file__).resolve().parents[2]
if str(GOC_DU_AN) not in sys.path:
    sys.path.insert(0, str(GOC_DU_AN))

from scripts.pipeline.kiem_dinh_su_hoc import KHOA_HO_SO, dong_bo_ho_so_tu_lieu  # noqa: E402
from scripts.pipeline.tao_boi_canh_ai import (  # noqa: E402
    GEMINI_GENERATE_ENDPOINT_TEMPLATE,
    IMAGEN_PREDICT_ENDPOINT_TEMPLATE,
    TrinhTaoBoiCanhAI,
    _la_model_imagen,
    _lay_bo_loc_resize,
)

# ---------------------------------------------------------------------------
# Hang so
# ---------------------------------------------------------------------------

STYLE_BIBLE_NHAN_VAT_ANIME = (
    "Historical Anime Likeness: a faithful historical portrait likeness of a REAL historical person rendered in "
    "refined high-budget Japanese anime cel-shaded production art (image quality inspired by Vinland Saga, "
    "Orb: On the Movements of the Earth and Dr. Stone). "
    "LINEART: crisp sharp black ink lineart with elegant thick-to-thin tapered strokes like a Japanese key "
    "animator drawing by hand, darker contour on the outer silhouette; absolutely NOT flat vector art, NOT "
    "western cartoon, NOT 3D render, NOT chibi. "
    "LIKENESS FIRST: the face must stay recognisable as the real person from historical portraits and "
    "photographs - true ethnicity and skin tone, true age at the time of the episode, real face shape, nose, "
    "brows and jaw, the real hairstyle and hair color, real facial hair (or clean-shaven) and real glasses "
    "(or none); grounded, mature anime proportions with realistic eyes (no oversized sparkly eyes). "
    "NO generic spiky anime hair, NO neon hair colors, NO generic teenage anime protagonist face, NO overly "
    "cartoonish or childish distortion unless the historical figure was actually a child in that scene. "
    "SHADING: 2-tone hard cel-shading shadows (no soft airbrush, no gradient smear) with cinematic warm key "
    "light and subtle cool rim highlights painted INSIDE the hair and clothes edges. "
    "COSTUME: strictly period-accurate clothing, fabrics and accessories of the person's own century and "
    "country with natural fabric folds; NO anachronistic clothes (no hoodies, no zippers, no modern glasses "
    "for anyone before the 20th century). "
    "STRICT LAYOUT: exactly four equal panels arranged in a 2x2 grid that together fill the whole square "
    "image, NO frames, NO borders, NO dividing lines, NO gutters, NO text, NO labels, NO captions, "
    "NO numbers, NO watermark, NO drop shadow and NO cast shadow on the background, "
    "NO white sticker outline, NO white halo, NO glow and NO light border around the character: "
    "the black ink contour touches the flat background directly. "
    "Every panel shows the SAME single character, half-body bust framed from the waist up, the head "
    "fully inside the panel with clear empty space above the hair, body turned in a three-quarter view "
    "facing to the RIGHT of the image, identical face, identical hairstyle, identical outfit and identical "
    "colors in all four panels, the waist touching the bottom edge of each panel. "
    "Panel order is mandatory: TOP-LEFT = calm confident neutral expression; TOP-RIGHT = witty warm smile; "
    "BOTTOM-LEFT = serious focused thinking expression with furrowed brows; BOTTOM-RIGHT = astonished "
    "eureka expression with wide eyes. "
)

BIEU_CAM_LUOI_2X2: tuple[str, ...] = ("binh_thuong", "vui_ve", "suy_tu", "bat_ngo")
TEN_TEP_BONG_LUNG = "bong_lung"
TEN_TEP_META = "meta.json"
CAC_TEP_BAT_BUOC: tuple[str, ...] = BIEU_CAM_LUOI_2X2 + (TEN_TEP_BONG_LUNG,)

KICH_THUOC_KHUNG: tuple[int, int] = (640, 720)
TI_LE_CAT_LEM_MEP = 0.025  # cat 2.5% mep trong moi o de tranh vet ranh gioi
CANH_O_TOI_DA_XU_LY = 760  # thu nho anh nguon de BFS thuan Python chay nhanh
NGUONG_DUC_TOI_THIEU = 0.12
NGUONG_DUC_TOI_DA = 0.85
NGUONG_KHOANG_CACH_NEN = 96.0  # khoang cach RGB toi mau phong -> chac chan la nen
NGUONG_KHOANG_CACH_MEM = 170.0  # vung chuyen tiep alpha mem o lop bien
NGUONG_LECH_CHROMA_TOI_DA = 150.0  # mau mau goc o lech qua xa mau phong ky vong -> anh hong
SO_LOP_KHU_AM_MAU = 4  # khu am mau 4px quanh vien (toc, vai)
# v4.2: boc vien sticker trang / quang sang AI hay ve quanh nguoi (chi khi bam sat net muc toi)
SO_PX_VIEN_STICKER_TOI_DA = 6
NGUONG_SANG_STICKER = 190  # min(r,g,b) sau khu am mau
NGUONG_BAO_HOA_STICKER = 48  # max - min: gan trang / xam sang
NGUONG_TOI_NET_MUC = 96  # do sang < 96 coi la net muc
HE_SO_TOI_MEP: tuple[float, float] = (0.72, 0.88)  # ep toi lop bien 1-2px nhu net muc, chong vien sang

MAU_PHONG_XANH_LA: tuple[int, int, int] = (0, 255, 0)
MAU_PHONG_HONG: tuple[int, int, int] = (255, 0, 255)
MAU_BONG_LUNG: tuple[int, int, int] = (0x14, 0x19, 0x2B)
MAU_RIM_BONG_LUNG: tuple[int, int, int] = (0xE0, 0xA8, 0x5C)  # ho phach am, khong trang
DO_DAY_RIM_BONG_LUNG = 3

SO_NHAN_VAT_TOI_DA_MAC_DINH = 3

# v4.2: duong mat (ti le chieu cao khung 640x720) cho eye_cut_in - dong bo DAI_MAT_ANH_AI ben Remotion
TAM_MAT_MAC_DINH = 0.32
TAM_MAT_MIN = 0.14
TAM_MAT_MAX = 0.48
KHOA_TAM_MAT_DU_LIEU = "tamMatNhanVatAi"

TU_KHOA_TONG_XANH_LA: tuple[str, ...] = (
    "xanh_la", "xanh la", "xanh lá", "xanh_luc", "xanh luc", "xanh lục", "luc_bao", "lục bảo",
    "nguyet_que", "nguyet que", "nguyệt quế", "green", "laurel", "olive", "emerald", "jade",
    "la_cay", "lá cây", "reu", "rêu",
)

MO_TA_TRANG_PHUC_EN: dict[str, str] = {
    "ao_vest_co_dien": "a classic tailored three-piece vest suit with a crisp collar and tie",
    "ao_choang_hoc_gia": "a long scholar's academic robe over a high-collared shirt",
    "ao_co_an_do": "a traditional Indian kurta with a neat high collar",
    "ao_len_mua_dong": "a cozy knitted winter sweater over a collared blouse",
    "ao_choang_hy_lap": "an ancient Greek draped chiton and himation",
    "quan_phuc_co": "a historical military officer's uniform jacket with buttons",
    "thuong_dan": "simple historical commoner's working clothes",
}
MO_TA_KIEU_TOC_EN: dict[str, str] = {
    "gon_gang": "neat short combed hair",
    "xoan_co_dien": "classic voluminous curly hair",
    "toc_bac_dai": "long silver-white hair",
    "khan_quan": "a wrapped head turban",
    "mu_rong_vanh": "a wide-brimmed hat",
    "mu_noi": "a bowler hat",
    "hoi_hoi": "a receding hairline with tufts on the sides",
}
MO_TA_RAU_EN: dict[str, str] = {
    "ria_mep": "a trimmed mustache",
    "rau_quai_non": "a full chinstrap beard",
    "rau_bac_dai": "a long silver beard",
}
MO_TA_PHU_KIEN_EN: dict[str, str] = {
    "vong_nguyet_que": "a green laurel wreath on the head",
    "toc_gia_17": "a 17th-century powdered periwig",
    "kinh_tron": "small round spectacles",
    "mu_noi_phap": "a French bicorne hat",
    "ao_choang": "a flowing cape",
    "khan_choang": "a draped scarf shawl",
    "mu_tham_tu": "a deerstalker detective cap",
}
MO_TA_DO_TUOI_EN: dict[str, str] = {
    "tre_em": "a young child",
    "thieu_nien": "a teenager",
    "truong_thanh": "an adult",
    "gia": "an elderly person",
    "cao_tuoi": "an elderly person",
}


# ---------------------------------------------------------------------------
# Chon phong chroma & prompt
# ---------------------------------------------------------------------------

def _mau_hex_sang_rgb(gia_tri: Any) -> tuple[int, int, int] | None:
    chuoi = str(gia_tri or "").strip().lstrip("#")
    if len(chuoi) == 3:
        chuoi = "".join(c * 2 for c in chuoi)
    if len(chuoi) != 6 or not re.fullmatch(r"[0-9a-fA-F]{6}", chuoi):
        return None
    return int(chuoi[0:2], 16), int(chuoi[2:4], 16), int(chuoi[4:6], 16)


def _la_mau_xanh_la(rgb: tuple[int, int, int] | None) -> bool:
    """Mau thuoc dai hue xanh la (75-165 do) du bao hoa de co the bi phong #00FF00 an mat."""
    if rgb is None:
        return False
    h, l, s = colorsys.rgb_to_hls(rgb[0] / 255.0, rgb[1] / 255.0, rgb[2] / 255.0)
    do = h * 360.0
    return 75.0 <= do <= 165.0 and s >= 0.22 and 0.12 <= l <= 0.9


def chon_mau_phong_chroma(nhan_vat: dict[str, Any]) -> dict[str, Any]:
    """
    Chon phong don sac an toan: nhan vat co tong xanh la (ao xanh luc, vong nguyet que, phu kien xanh...)
    -> phong #FF00FF pure magenta; nguoc lai -> phong #00FF00 pure chroma green.
    """
    nv = nhan_vat if isinstance(nhan_vat, dict) else {}
    ly_do: list[str] = []
    van_ban = " ".join(
        str(nv.get(k) or "")
        for k in ("trangPhuc", "phuKien", "kieuToc", "moTa", "moTaNgoaiHinh", "moTaTrangPhuc", "ngoaiHinh", "mauAoMoTa")
    ).lower()
    for tu in TU_KHOA_TONG_XANH_LA:
        if tu in van_ban:
            ly_do.append(f"tu_khoa:{tu}")
            break
    for khoa in ("mauAo", "mauChuDao", "mauPhuKien", "mauToc", "mauMat"):
        if _la_mau_xanh_la(_mau_hex_sang_rgb(nv.get(khoa))):
            ly_do.append(f"mau_xanh_la:{khoa}")
    if ly_do:
        return {"hex": "#FF00FF", "rgb": MAU_PHONG_HONG, "ten": "magenta", "lyDo": ly_do}
    return {"hex": "#00FF00", "rgb": MAU_PHONG_XANH_LA, "ten": "green", "lyDo": ["mac_dinh"]}


def _ma_sang_mo_ta(ma: Any, bang: dict[str, str]) -> str:
    chuoi = str(ma or "").strip()
    if not chuoi or chuoi.lower() == "khong":
        return ""
    return bang.get(chuoi, chuoi.replace("_", " "))


def _ho_so_ngoai_hinh(nv: dict[str, Any], ho_so: dict[str, Any] | None = None) -> dict[str, Any]:
    if isinstance(ho_so, dict) and ho_so:
        return ho_so
    hs = nv.get(KHOA_HO_SO)
    return hs if isinstance(hs, dict) else {}


def tao_khoi_ho_so_lich_su(ho_so: dict[str, Any], ten_du_phong: str = "") -> str:
    """Khoi prompt "Historical Anime Likeness" tu hoSoNgoaiHinhLichSu (ten that, sac toc, tuoi, guong mat, trang phuc, cam)."""
    if not isinstance(ho_so, dict) or not ho_so:
        return ""
    ten = ho_so.get("tenChinhXac")
    ten_qt = str((ten.get("quocTe") if isinstance(ten, dict) else ten) or ten_du_phong or "").strip()
    phan: list[str] = []
    if ten_qt:
        phan.append(
            f"REAL HISTORICAL PERSON: {ten_qt} - a faithful portrait likeness of {ten_qt} as documented in historical "
            "portraits and photographs"
        )
    for khoa, nhan in (
        ("quocTichSacToc", "Nationality / ethnicity / era"),
        ("doTuoiTrongTap", "Exact age in this episode"),
        ("dacDiemGuongMatThat", "Real facial features, hairstyle, facial hair and glasses"),
        ("trangPhucChuanThoiDai", "Period-accurate costume"),
    ):
        gia_tri = re.sub(r"\s+", " ", str(ho_so.get(khoa) or "")).strip()
        if gia_tri:
            phan.append(f"{nhan}: {gia_tri[:420]}")
    cam = [str(x).strip() for x in (ho_so.get("dieuCamSaiThoiDai") or []) if str(x).strip()]
    if cam:
        phan.append("STRICTLY FORBIDDEN (anachronisms / off-model): " + "; ".join(cam[:16]))
    return ". ".join(phan) + ". " if phan else ""


def tao_prompt_luoi_2x2(
    nhan_vat: dict[str, Any],
    mau_phong: dict[str, Any] | None = None,
    boi_canh_lich_su: str = "",
    ho_so: dict[str, Any] | None = None,
) -> str:
    """Prompt sinh luoi 2x2 dong nhat cho 1 nhan vat (du lieu dong tu danhSachNhanVat, khong hardcode).
    v4.2: co hoSoNgoaiHinhLichSu -> nhung ten that + sac toc + tuoi + guong mat + trang phuc chuan + dieu cam;
    ho so thang ma SVG (toc/trang phuc/tuoi/rau) de khong mau thuan."""
    nv = nhan_vat if isinstance(nhan_vat, dict) else {}
    hs = _ho_so_ngoai_hinh(nv, ho_so)
    phong = mau_phong or chon_mau_phong_chroma(nv)
    gioi_tinh = str(nv.get("gioiTinh") or "").strip().lower()
    gioi = "woman" if gioi_tinh in ("nu", "female", "f") else ("man" if gioi_tinh in ("nam", "male", "m") else "person")
    tuoi = MO_TA_DO_TUOI_EN.get(str(nv.get("doTuoi") or "").strip(), "an adult")

    chi_tiet: list[str] = []
    ten = str(nv.get("tenThat") or nv.get("ten") or "").strip()
    if hs:
        chi_tiet.append(f"a {gioi}")
        bang_ma: tuple[tuple[Any, dict[str, str]], ...] = ((nv.get("phuKien"), MO_TA_PHU_KIEN_EN),)
    else:
        if ten:
            chi_tiet.append(f"an anime-stylized historical portrayal inspired by {ten}")
        chi_tiet.append(f"{tuoi} {gioi}")
        bang_ma = (
            (nv.get("trangPhuc"), MO_TA_TRANG_PHUC_EN),
            (nv.get("kieuToc"), MO_TA_KIEU_TOC_EN),
            (nv.get("coRau"), MO_TA_RAU_EN),
            (nv.get("phuKien"), MO_TA_PHU_KIEN_EN),
        )
    for ma, bang in bang_ma:
        mo_ta = _ma_sang_mo_ta(ma, bang)
        if mo_ta:
            chi_tiet.append(mo_ta)
    for khoa, nhan in (("mauAo", "main outfit color"), ("mauToc", "hair color"), ("mauDa", "skin tone")):
        if _mau_hex_sang_rgb(nv.get(khoa)):
            chi_tiet.append(f"{nhan} {str(nv.get(khoa)).upper()}")
    mo_ta_tu_do = str(nv.get("moTaNgoaiHinh") or nv.get("moTa") or "").strip()
    if mo_ta_tu_do:
        chi_tiet.append(mo_ta_tu_do[:240])
    if boi_canh_lich_su:
        chi_tiet.append(f"historical era: {str(boi_canh_lich_su)[:160]}")

    phong_hex = str(phong.get("hex") or "#00FF00")
    ten_phong = "pure magenta" if phong.get("ten") == "magenta" else "pure chroma-key green"
    tranh_mau = (
        "The character must NOT wear or hold anything magenta or pink."
        if phong.get("ten") == "magenta"
        else "The character must NOT wear or hold anything bright green."
    )
    return (
        STYLE_BIBLE_NHAN_VAT_ANIME
        + tao_khoi_ho_so_lich_su(hs, ten_du_phong=ten)
        + "Character: " + "; ".join(chi_tiet) + ". "
        + f"BACKGROUND: one perfectly flat uniform solid {ten_phong} {phong_hex} color filling every panel "
        "edge to edge, no gradient, no texture, no floor, no vignette, no glow. "
        + tranh_mau
        + " Square 1:1 image."
    )


def bam_prompt_nhan_vat(prompt: str) -> str:
    return hashlib.sha256(f"nhan_vat_2x2|v4.2-likeness|{prompt}".encode("utf-8")).hexdigest()[:24]


# ---------------------------------------------------------------------------
# Tach nen BFS Flood-Fill + khu am mau + QA + chuan khung
# ---------------------------------------------------------------------------

def _lay_du_lieu_pixel(anh: Image.Image) -> list[Any]:
    """Tuong thich Pillow cu/moi: get_flattened_data (Pillow >= 12.1) hoac getdata."""
    ham = getattr(anh, "get_flattened_data", None)
    return list(ham() if callable(ham) else anh.getdata())


def _khoang_cach(p: tuple[int, ...], q: tuple[int, ...]) -> float:
    return ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2) ** 0.5


def _lay_mau_phong_goc(o: Image.Image, kich_mau: int = 6) -> tuple[int, int, int]:
    """Lay mau phong tai 4 goc o (trung vi tung kenh) - ben vung truoc nhieu nen JPEG."""
    w, h = o.size
    k = max(1, min(kich_mau, w // 8, h // 8))
    px = o.load()
    r_ds: list[int] = []
    g_ds: list[int] = []
    b_ds: list[int] = []
    for x0, y0 in ((0, 0), (w - k, 0), (0, h - k), (w - k, h - k)):
        for y in range(y0, y0 + k):
            for x in range(x0, x0 + k):
                r, g, b = px[x, y][:3]
                r_ds.append(r)
                g_ds.append(g)
                b_ds.append(b)
    r_ds.sort()
    g_ds.sort()
    b_ds.sort()
    giua = len(r_ds) // 2
    return r_ds[giua], g_ds[giua], b_ds[giua]


def _khu_am_mau_pixel(r: int, g: int, b: int, la_magenta: bool) -> tuple[int, int, int]:
    """Despill: xanh la -> g <= max(r,b); magenta -> min(r,b) khong vuot qua g qua nhieu."""
    if la_magenta:
        thap = min(r, b)
        if thap > g:
            du = thap - g
            return r - du, g, b - du
        return r, g, b
    tran = max(r, b)
    if g > tran:
        return r, tran, b
    return r, g, b


def tach_nen_mot_o(
    o: Image.Image,
    mau_phong_ky_vong: tuple[int, int, int] | None = None,
    nguong_nen: float = NGUONG_KHOANG_CACH_NEN,
    nguong_mem: float = NGUONG_KHOANG_CACH_MEM,
) -> tuple[Image.Image, dict[str, Any]]:
    """
    Tach phong 1 o bang BFS Flood-Fill CHI tu 4 canh vien (vung nen noi ra bien), khong dung toi
    chi tiet cung mau nam kin ben trong nhan vat. Tra ve (anh RGBA cung kich thuoc, thong tin QA).
    """
    rgb = o.convert("RGB")
    w, h = rgb.size
    n = w * h
    mau_phong = _lay_mau_phong_goc(rgb)
    lech_chroma = _khoang_cach(mau_phong, mau_phong_ky_vong) if mau_phong_ky_vong else 0.0
    goc = mau_phong_ky_vong or mau_phong
    la_magenta = goc[0] > 128 and goc[2] > 128 and goc[1] < 128

    du_lieu = _lay_du_lieu_pixel(rgb)
    pr, pg, pb = mau_phong
    nguong2 = nguong_nen * nguong_nen
    ung_vien = bytearray(n)
    for i, (r, g, b) in enumerate(du_lieu):
        dr = r - pr
        dg = g - pg
        db = b - pb
        if dr * dr + dg * dg + db * db <= nguong2:
            ung_vien[i] = 1

    # 1. BFS tu moi pixel bien la ung vien nen
    la_nen = bytearray(n)
    hang_doi: deque[int] = deque()
    bien: list[int] = list(range(w)) + list(range((h - 1) * w, n))
    bien += [y * w for y in range(1, h - 1)] + [y * w + w - 1 for y in range(1, h - 1)]
    for i in bien:
        if ung_vien[i] and not la_nen[i]:
            la_nen[i] = 1
            hang_doi.append(i)
    while hang_doi:
        i = hang_doi.popleft()
        x = i % w
        if x > 0:
            j = i - 1
            if ung_vien[j] and not la_nen[j]:
                la_nen[j] = 1
                hang_doi.append(j)
        if x < w - 1:
            j = i + 1
            if ung_vien[j] and not la_nen[j]:
                la_nen[j] = 1
                hang_doi.append(j)
        if i >= w:
            j = i - w
            if ung_vien[j] and not la_nen[j]:
                la_nen[j] = 1
                hang_doi.append(j)
        if i < n - w:
            j = i + w
            if ung_vien[j] and not la_nen[j]:
                la_nen[j] = 1
                hang_doi.append(j)

    # 1b. v4.2: boc vien sticker trang / quang sang AI hay ve quanh nguoi (nam giua nen va net muc)
    so_px_sticker = _boc_vien_sticker_sang(du_lieu, la_nen, w, h, la_magenta)

    # 2. Khoang cach toi nen (theo so buoc 4-lan can) cho cac lop bien 1..SO_LOP_KHU_AM_MAU
    lop = bytearray(n)  # 0 = nen hoac sau ben trong; k = lop bien thu k
    hien_tai: list[int] = []
    for i in range(n):
        if la_nen[i]:
            continue
        x = i % w
        if (
            (x > 0 and la_nen[i - 1])
            or (x < w - 1 and la_nen[i + 1])
            or (i >= w and la_nen[i - w])
            or (i < n - w and la_nen[i + w])
        ):
            lop[i] = 1
            hien_tai.append(i)
    for k in range(2, SO_LOP_KHU_AM_MAU + 1):
        ke_tiep: list[int] = []
        for i in hien_tai:
            x = i % w
            for j, hop_le in ((i - 1, x > 0), (i + 1, x < w - 1), (i - w, i >= w), (i + w, i < n - w)):
                if hop_le and not la_nen[j] and not lop[j]:
                    lop[j] = k
                    ke_tiep.append(j)
        hien_tai = ke_tiep

    # 3. Alpha + khu am mau vien + lam mem alpha lop 1-2px
    khoang_mem = max(1.0, nguong_mem - nguong_nen)
    ket_qua: list[tuple[int, int, int, int]] = []
    so_duc = 0
    so_duc_nua_tren = 0
    nua_h = h // 2
    for i, (r, g, b) in enumerate(du_lieu):
        if la_nen[i]:
            ket_qua.append((0, 0, 0, 0))
            continue
        k = lop[i]
        a = 255
        if k:
            r, g, b = _khu_am_mau_pixel(r, g, b, la_magenta)
            if k <= 2:
                d = _khoang_cach((du_lieu[i][0], du_lieu[i][1], du_lieu[i][2]), mau_phong)
                f = max(0.0, min(1.0, (d - nguong_nen) / khoang_mem))
                a = int(round(255 * (0.35 + 0.65 * f))) if k == 1 else int(round(255 * (0.8 + 0.2 * f)))
                # v4.2: ep toi mep ngoai nhu net muc -> khong bao gio co vet sang / rang cua sang tren nen toi
                he_so = HE_SO_TOI_MEP[k - 1]
                r, g, b = int(r * he_so), int(g * he_so), int(b * he_so)
        ket_qua.append((r, g, b, a))
        if a >= 128:
            so_duc += 1
            if i // w < nua_h:
                so_duc_nua_tren += 1

    anh = Image.new("RGBA", (w, h))
    anh.putdata(ket_qua)
    thong_tin = {
        "mauPhongMau": "#%02X%02X%02X" % mau_phong,
        "lechChroma": round(lech_chroma, 1),
        "tiLeDuc": round(so_duc / float(n), 4) if n else 0.0,
        "tiLeDucNuaTren": round(so_duc_nua_tren / float(so_duc), 4) if so_duc else 0.0,
        "soPixelNen": int(sum(la_nen)),
        "soPixelVienSticker": int(so_px_sticker),
    }
    return anh, thong_tin


def _la_diem_sang_sticker(r: int, g: int, b: int, la_magenta: bool) -> bool:
    """Diem gan trang / xam sang it bao hoa (sau khu am mau) - dac trung vien sticker & quang sang."""
    r, g, b = _khu_am_mau_pixel(r, g, b, la_magenta)
    thap = min(r, g, b)
    return thap >= NGUONG_SANG_STICKER and max(r, g, b) - thap <= NGUONG_BAO_HOA_STICKER


def _boc_vien_sticker_sang(
    du_lieu: list[Any],
    la_nen: bytearray,
    w: int,
    h: int,
    la_magenta: bool,
    do_day_toi_da: int = SO_PX_VIEN_STICKER_TOI_DA,
) -> int:
    """
    Loang tiep tu nen vao cac pixel sang it bao hoa (vien sticker trang AI hay ve) TOI DA `do_day_toi_da` px,
    CHI khi gan do co net muc toi (ban kinh do_day+2) -> vien trang bam sat net muc bi boc sach, con ao trang /
    da sang co net vien ben ngoai khong bao gio bi an. Cap nhat `la_nen` tai cho, tra ve so pixel da boc.
    """
    n = w * h
    if n == 0:
        return 0
    toi = Image.new("L", (w, h))
    toi.putdata([255 if (0.299 * r + 0.587 * g + 0.114 * b) < NGUONG_TOI_NET_MUC else 0 for r, g, b in du_lieu])
    kich = 2 * (do_day_toi_da + 2) + 1
    gan_muc = _lay_du_lieu_pixel(toi.filter(ImageFilter.MaxFilter(kich)))

    bien_hien_tai: list[int] = []
    for i in range(n):
        if la_nen[i]:
            continue
        x = i % w
        if (x > 0 and la_nen[i - 1]) or (x < w - 1 and la_nen[i + 1]) or (i >= w and la_nen[i - w]) or (i < n - w and la_nen[i + w]):
            bien_hien_tai.append(i)

    da_boc = 0
    for _ in range(max(0, int(do_day_toi_da))):
        ke_tiep: list[int] = []
        for i in bien_hien_tai:
            if la_nen[i] or not gan_muc[i]:
                continue
            r, g, b = du_lieu[i]
            if not _la_diem_sang_sticker(r, g, b, la_magenta):
                continue
            la_nen[i] = 1
            da_boc += 1
            x = i % w
            for j, hop_le in ((i - 1, x > 0), (i + 1, x < w - 1), (i - w, i >= w), (i + w, i < n - w)):
                if hop_le and not la_nen[j]:
                    ke_tiep.append(j)
        if not ke_tiep:
            break
        bien_hien_tai = ke_tiep
    return da_boc


def kiem_dinh_chat_luong_o(
    anh: Image.Image,
    thong_tin: dict[str, Any],
    nguong_duc_min: float = NGUONG_DUC_TOI_THIEU,
    nguong_duc_max: float = NGUONG_DUC_TOI_DA,
    nguong_lech_chroma: float = NGUONG_LECH_CHROMA_TOI_DA,
) -> list[str]:
    """QA Gate: tra ve danh sach loi (rong = dat)."""
    loi: list[str] = []
    ti_le = float(thong_tin.get("tiLeDuc") or 0.0)
    if float(thong_tin.get("lechChroma") or 0.0) > nguong_lech_chroma:
        loi.append(f"phong_khong_dung_chroma(lech={thong_tin.get('lechChroma')})")
    if ti_le < nguong_duc_min:
        loi.append(f"ti_le_duc_qua_thap({ti_le:.3f}<{nguong_duc_min})")
    elif ti_le > nguong_duc_max:
        loi.append(f"ti_le_duc_qua_cao({ti_le:.3f}>{nguong_duc_max})")
    hop = anh.getchannel("A").point(lambda v: 255 if v >= 128 else 0).getbbox()
    if hop is None:
        loi.append("khong_co_nhan_vat")
    else:
        if hop[1] > anh.size[1] * 0.45:
            loi.append("mat_nua_tren(dinh_hinh_qua_thap)")
        if float(thong_tin.get("tiLeDucNuaTren") or 0.0) < 0.12:
            loi.append("mat_nua_tren(it_pixel_duc_phia_tren)")
    return loi


def _cat_luoi_2x2(anh: Image.Image, ti_le_cat_lem: float = TI_LE_CAT_LEM_MEP) -> list[Image.Image]:
    w, h = anh.size
    o_w, o_h = w // 2, h // 2
    lem_x = max(1, int(round(o_w * ti_le_cat_lem)))
    lem_y = max(1, int(round(o_h * ti_le_cat_lem)))
    ds: list[Image.Image] = []
    for hang in range(2):
        for cot in range(2):
            x0, y0 = cot * o_w, hang * o_h
            # Cat lem 2.5% cac mep TRONG (giap ranh o khac) + 1 lem nhe mep ngoai de bo vien JPEG
            trai = x0 + (lem_x if cot == 1 else max(1, lem_x // 3))
            phai = x0 + o_w - (lem_x if cot == 0 else max(1, lem_x // 3))
            tren = y0 + (lem_y if hang == 1 else max(1, lem_y // 3))
            duoi = y0 + o_h - (lem_y if hang == 0 else max(1, lem_y // 3))
            ds.append(anh.crop((trai, tren, phai, duoi)))
    return ds


def _tam_ngang_than(anh: Image.Image, hop: tuple[int, int, int, int]) -> float:
    """Diem neo ngang = trong tam pixel duc cua 10% hang duoi cung (than nguoi) - chong giat khi doi bieu cam."""
    alpha = anh.getchannel("A")
    x0, y0, x1, y1 = hop
    cao = max(1, y1 - y0)
    y_bat_dau = max(y0, y1 - max(1, cao // 10))
    px = alpha.load()
    tong = 0
    dem = 0
    for y in range(y_bat_dau, y1):
        for x in range(x0, x1):
            if px[x, y] >= 128:
                tong += x
                dem += 1
    return (tong / dem) if dem else (x0 + x1) / 2.0


def chuan_hoa_khung_dong_bo(
    cac_anh: list[Image.Image],
    kich_thuoc: tuple[int, int] = KICH_THUOC_KHUNG,
    le_tren: float = 0.04,
) -> list[Image.Image]:
    """Cat khoang trong thua, dung CHUNG 1 ti le cho ca 4 bieu cam va can day-giua theo tam than."""
    W, H = int(kich_thuoc[0]), int(kich_thuoc[1])
    thong_tin: list[tuple[Image.Image, tuple[int, int, int, int], float]] = []
    for anh in cac_anh:
        hop = anh.getchannel("A").getbbox() or (0, 0, anh.size[0], anh.size[1])
        thong_tin.append((anh, hop, _tam_ngang_than(anh, hop)))

    ti_le = min(
        min(
            (H * (1.0 - le_tren)) / max(1, hop[3] - hop[1]),
            # nua rong ve moi phia cua diem neo phai lot canvas
            (W / 2.0) / max(1.0, tam - hop[0], hop[2] - tam),
        )
        for _, hop, tam in thong_tin
    )
    bo_loc = _lay_bo_loc_resize()
    ket_qua: list[Image.Image] = []
    for anh, hop, tam in thong_tin:
        cat = anh.crop(hop)
        moi_w = max(1, int(round(cat.size[0] * ti_le)))
        moi_h = max(1, int(round(cat.size[1] * ti_le)))
        cat = cat.resize((moi_w, moi_h), bo_loc)
        khung = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        x = int(round(W / 2.0 - (tam - hop[0]) * ti_le))
        y = H - moi_h
        # Canvas trong suot hoan toan -> paste truc tiep (Pillow tu cat phan tran bien), giu nguyen alpha
        khung.paste(cat, (x, max(0, y)))
        ket_qua.append(khung)
    return ket_qua


def _khu_am_mau_vien_ban_trong(anh: Image.Image, la_magenta: bool) -> Image.Image:
    """Luot khu am mau cuoi tren pixel ban trong suot sau resize (chong vet xanh/hong do LANCZOS ringing)."""
    du_lieu = _lay_du_lieu_pixel(anh)
    moi = [
        (*_khu_am_mau_pixel(r, g, b, la_magenta), a) if 0 < a < 255 else (r, g, b, a)
        for r, g, b, a in du_lieu
    ]
    ket_qua = Image.new("RGBA", anh.size)
    ket_qua.putdata(moi)
    return ket_qua


def tach_nen_va_cat_luoi_2x2(
    nguon: Image.Image | bytes,
    mau_phong: tuple[int, int, int] | None = None,
    kich_thuoc: tuple[int, int] = KICH_THUOC_KHUNG,
    nguong_duc_min: float = NGUONG_DUC_TOI_THIEU,
    nguong_duc_max: float = NGUONG_DUC_TOI_DA,
) -> dict[str, Any]:
    """
    Chia luoi 2x2 -> 4 bieu cam (binh_thuong, vui_ve, suy_tu, bat_ngo), BFS tach phong, khu am mau vien,
    QA Gate tung o va chuan khung dong bo 640x720 RGBA. KHONG nem ngoai le: loi -> thanhCong=False.
    """
    ket_qua: dict[str, Any] = {"thanhCong": False, "bieuCam": {}, "qa": {}, "loi": []}
    try:
        if isinstance(nguon, (bytes, bytearray)):
            with Image.open(io.BytesIO(bytes(nguon))) as tam:
                anh = tam.convert("RGB")
        else:
            anh = nguon.convert("RGB")
    except Exception as err:  # anh hong / khong giai ma duoc
        ket_qua["loi"].append(f"khong_giai_ma_duoc_anh: {err}")
        return ket_qua

    w, h = anh.size
    if w < 64 or h < 64:
        ket_qua["loi"].append(f"anh_qua_nho({w}x{h})")
        return ket_qua
    canh_o = max(w, h) / 2.0
    if canh_o > CANH_O_TOI_DA_XU_LY:
        he_so = CANH_O_TOI_DA_XU_LY / canh_o
        anh = anh.resize((max(2, int(w * he_so)), max(2, int(h * he_so))), _lay_bo_loc_resize())

    cac_o = _cat_luoi_2x2(anh)
    da_tach: list[Image.Image] = []
    for ten, o in zip(BIEU_CAM_LUOI_2X2, cac_o):
        anh_o, tt = tach_nen_mot_o(o, mau_phong_ky_vong=mau_phong)
        loi_o = kiem_dinh_chat_luong_o(anh_o, tt, nguong_duc_min, nguong_duc_max)
        tt["loi"] = loi_o
        ket_qua["qa"][ten] = tt
        if loi_o:
            ket_qua["loi"].append(f"{ten}: {', '.join(loi_o)}")
        da_tach.append(anh_o)

    if ket_qua["loi"]:
        return ket_qua

    mau_goc = mau_phong or _lay_mau_phong_goc(cac_o[0].convert("RGB"))
    la_magenta = mau_goc[0] > 128 and mau_goc[2] > 128 and mau_goc[1] < 128
    for ten, khung in zip(BIEU_CAM_LUOI_2X2, chuan_hoa_khung_dong_bo(da_tach, kich_thuoc=kich_thuoc)):
        ket_qua["bieuCam"][ten] = _khu_am_mau_vien_ban_trong(khung, la_magenta)
    ket_qua["thanhCong"] = True
    return ket_qua


def tao_bong_lung_tu_alpha(
    anh: Image.Image,
    mau_bong: tuple[int, int, int] = MAU_BONG_LUNG,
    mau_rim: tuple[int, int, int] = MAU_RIM_BONG_LUNG,
    do_day_rim: int = DO_DAY_RIM_BONG_LUNG,
    huong_anh_sang: tuple[int, int] = (-1, -1),
) -> Image.Image:
    """
    Tu anh RGBA da tach nen, phu mau cham toi #14192B giu nguyen alpha goc va them dai rim light
    `do_day_rim` px o mep huong anh sang (mac dinh trai-tren) -> anh bong lung cho cu may over_the_shoulder.
    """
    rgba = anh.convert("RGBA")
    alpha = rgba.getchannel("A")
    w, h = rgba.size
    bong = Image.new("RGBA", (w, h), mau_bong + (255,))
    # v4.2: rim nhat dan vao trong (1px dam -> mo dan), mau ho phach am thay vi trang -> khong lo vien sticker
    # va khong rang cua sang tren nen toi. Mat na dich NGUOC huong sang: phan alpha khong bi che = mep phia sang.
    so_lop = max(1, int(do_day_rim))
    mat_na_rim = Image.new("L", (w, h), 0)
    truoc = alpha
    for lop in range(1, so_lop + 1):
        dich = Image.new("L", (w, h), 0)
        dich.paste(alpha, (-int(huong_anh_sang[0]) * lop, -int(huong_anh_sang[1]) * lop))
        dai = ImageChops.subtract(truoc, ImageChops.multiply(truoc, dich))  # phan con lai chua bi che o lop nay
        cuong_do = int(round(255 * (1.0 - (lop - 1) / float(so_lop + 1))))
        mat_na_rim = ImageChops.lighter(mat_na_rim, dai.point(lambda v, c=cuong_do: v * c // 255))
        truoc = ImageChops.multiply(truoc, dich)
    lop_rim = Image.new("RGBA", (w, h), mau_rim + (255,))
    lop_rim.putalpha(mat_na_rim)
    bong.alpha_composite(lop_rim)
    bong.putalpha(alpha)  # giu nguyen vung trong suot khop mat na goc
    return bong


def uoc_luong_tam_mat(anh: Image.Image) -> float:
    """
    Uoc luong do cao duong mat (ti le 0..1 tinh tu dinh khung) tu mat na alpha cua anh ban than da chuan khung:
    tim CO (hang hep nhat trong 18%-65% than tren) -> mat ~ 60% quang dinh toc -> co. Dung cho eye_cut_in de
    dat doi mat dung TAM doc dai cat. Ket qua kep trong [TAM_MAT_MIN, TAM_MAT_MAX]; thieu du lieu -> mac dinh.
    """
    rgba = anh.convert("RGBA")
    w, h = rgba.size
    alpha = rgba.getchannel("A")
    hop = alpha.point(lambda v: 255 if v >= 128 else 0).getbbox()
    if not hop or h <= 0:
        return TAM_MAT_MAC_DINH
    y0, y1 = hop[1], hop[3]
    cao = max(1, y1 - y0)

    # 1. Uu tien vung DA MAT: hang da dau tien (duoi toc mai) -> cam (be rong da tut < 60% mat rong nhat)
    pr = rgba.load()
    dem_da: list[int] = []
    gioi_han = y0 + int(cao * 0.6)
    for y in range(y0, gioi_han):
        dem = 0
        for x in range(hop[0], hop[2]):
            r, g, b, a = pr[x, y]
            if a >= 128 and r > 95 and g > 40 and b > 20 and r > g and r > b and r - min(g, b) > 15:
                dem += 1
        dem_da.append(dem)
    nguong_da = max(4, int(w * 0.03))
    lien_tuc = 8  # da mat phai lien tuc >= 8 hang (bo qua dom sang le tren toc)
    dau = next(
        (i for i in range(len(dem_da) - lien_tuc) if all(d >= nguong_da for d in dem_da[i : i + lien_tuc])),
        -1,
    )
    if dau >= 0:
        dinh = 0
        cam = -1
        for i, d in enumerate(dem_da[dau:]):
            dinh = max(dinh, d)
            if i >= 10 and d < 0.6 * dinh:
                cam = i
                break
        if cam > 0 and dinh >= nguong_da * 2:
            tam = (y0 + dau + 0.35 * cam) / float(h)
            return round(max(TAM_MAT_MIN, min(TAM_MAT_MAX, tam)), 4)

    # 2. Du phong: CO = hang alpha hep nhat
    px = alpha.load()
    tu = y0 + int(cao * 0.18)
    den = y0 + int(cao * 0.65)
    y_co = -1
    rong_min = w + 1
    for y in range(tu, max(tu + 1, den)):
        dem = 0
        for x in range(hop[0], hop[2]):
            if px[x, y] >= 128:
                dem += 1
        # giu hang hep nhat; hoa -> hang thap hon (gan vai) de khong bat nham khe toc
        if 0 < dem <= rong_min:
            rong_min = dem
            y_co = y
    if y_co < 0:
        return TAM_MAT_MAC_DINH
    tam = (y0 + 0.6 * (y_co - y0)) / float(h)
    return round(max(TAM_MAT_MIN, min(TAM_MAT_MAX, tam)), 4)


# ---------------------------------------------------------------------------
# Chon nhan vat & dieu phoi sinh anh
# ---------------------------------------------------------------------------

def dem_loi_thoai_nhan_vat(du_lieu: dict[str, Any]) -> dict[str, int]:
    """Dem so loi thoai moi nhan vat: luotThoai[].nhanVatId + canh doi_thoai/noi_tam (nguoiNoi/dangNoi)."""
    dem: dict[str, int] = {}

    def _cong(nv_id: Any) -> None:
        ma = str(nv_id or "").strip()
        if ma:
            dem[ma] = dem.get(ma, 0) + 1

    for ch in du_lieu.get("chuong") or []:
        if not isinstance(ch, dict):
            continue
        for canh in ch.get("canh") or []:
            if not isinstance(canh, dict):
                continue
            luot = canh.get("luotThoai")
            if isinstance(luot, list) and luot:
                for lt in luot:
                    if isinstance(lt, dict):
                        _cong(lt.get("nhanVatId") or lt.get("nguoiNoi"))
                continue
            vai = str(canh.get("vaiNoi") or "").strip().lower()
            kieu = str(canh.get("kieuPhatNgon") or "").strip().lower()
            if vai != "nhan_vat" and kieu not in ("doi_thoai", "noi_tam"):
                continue
            nguoi = canh.get("nguoiNoi") or canh.get("nguoiDangNoi")
            if not nguoi:
                ds_nv = [nv for nv in (canh.get("nhanVat") or []) if isinstance(nv, dict)]
                chon = next((nv for nv in ds_nv if nv.get("dangNoi")), ds_nv[0] if ds_nv else None)
                nguoi = chon.get("id") if chon else None
            _cong(nguoi)
    return dem


def chon_nhan_vat_chinh(du_lieu: dict[str, Any], so_toi_da: int = SO_NHAN_VAT_TOI_DA_MAC_DINH) -> list[dict[str, Any]]:
    """Toi da `so_toi_da` nhan vat (co trong danhSachNhanVat, bo mascot) co nhieu loi thoai nhat; hoa -> thu tu khai bao."""
    ds = [nv for nv in (du_lieu.get("danhSachNhanVat") or []) if isinstance(nv, dict) and str(nv.get("id") or "").strip()]
    ds = [nv for nv in ds if not str(nv.get("id")).strip().lower().startswith("mascot") and not nv.get("laMascot")]
    dem = dem_loi_thoai_nhan_vat(du_lieu)
    thu_tu = {str(nv["id"]).strip(): idx for idx, nv in enumerate(ds)}
    co_thoai = [nv for nv in ds if dem.get(str(nv["id"]).strip(), 0) > 0]
    co_thoai.sort(key=lambda nv: (-dem[str(nv["id"]).strip()], thu_tu[str(nv["id"]).strip()]))
    return co_thoai[: max(0, int(so_toi_da))]


class TrinhTaoNhanVatAI(TrinhTaoBoiCanhAI):
    """Cung co che xoay key/circuit breaker cua TrinhTaoBoiCanhAI, chi doi khung anh sang vuong 1:1."""

    @staticmethod
    def _dung_yeu_cau(model: str, prompt: str, co_image_config: bool = True) -> tuple[str, dict[str, Any]]:
        if _la_model_imagen(model):
            return IMAGEN_PREDICT_ENDPOINT_TEMPLATE.format(model=model), {
                "instances": [{"prompt": prompt}],
                "parameters": {"sampleCount": 1, "aspectRatio": "1:1"},
            }
        payload: dict[str, Any] = {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"responseModalities": ["TEXT", "IMAGE"]},
        }
        if co_image_config:
            payload["generationConfig"]["imageConfig"] = {"aspectRatio": "1:1"}
        return GEMINI_GENERATE_ENDPOINT_TEMPLATE.format(model=model), payload


def _duong_dan_tuong_doi(slug: str, nv_id: str) -> dict[str, str]:
    return {ten: f"nhan_vat/{slug}/{nv_id}/{ten}.png" for ten in CAC_TEP_BAT_BUOC}


def _lam_sach_id(nv_id: Any) -> str:
    return re.sub(r"[^a-z0-9_\-]+", "_", str(nv_id or "").strip().lower()).strip("_") or "nhan_vat"


def _du_bo_anh(thu_muc: Path) -> bool:
    return all((thu_muc / f"{ten}.png").is_file() and (thu_muc / f"{ten}.png").stat().st_size > 0 for ten in CAC_TEP_BAT_BUOC)


def tinh_tam_mat_bo_anh(bieu_cam: dict[str, Image.Image]) -> float:
    """Tam mat trung binh cua 2 anh eye_cut_in dung (bat_ngo, suy_tu); thieu -> binh_thuong -> mac dinh."""
    ds = [uoc_luong_tam_mat(bieu_cam[t]) for t in ("bat_ngo", "suy_tu") if t in bieu_cam]
    if not ds and "binh_thuong" in bieu_cam:
        ds = [uoc_luong_tam_mat(bieu_cam["binh_thuong"])]
    return round(sum(ds) / len(ds), 4) if ds else TAM_MAT_MAC_DINH


def _doc_tam_mat_checkpoint(meta: dict[str, Any], thu_muc: Path) -> float:
    gia_tri = meta.get("tamMat") if isinstance(meta, dict) else None
    if isinstance(gia_tri, (int, float)) and TAM_MAT_MIN <= float(gia_tri) <= TAM_MAT_MAX:
        return round(float(gia_tri), 4)
    bo: dict[str, Image.Image] = {}
    try:
        for t in ("bat_ngo", "suy_tu"):
            with Image.open(thu_muc / f"{t}.png") as im:
                bo[t] = im.convert("RGBA")
    except OSError:
        return TAM_MAT_MAC_DINH
    return tinh_tam_mat_bo_anh(bo)


def luu_bo_anh_nhan_vat(bieu_cam: dict[str, Image.Image], thu_muc: Path) -> None:
    thu_muc.mkdir(parents=True, exist_ok=True)
    tat_ca = dict(bieu_cam)
    tat_ca[TEN_TEP_BONG_LUNG] = tao_bong_lung_tu_alpha(bieu_cam["binh_thuong"])
    for ten, anh in tat_ca.items():
        file_dich = thu_muc / f"{ten}.png"
        file_tam = thu_muc / f"{ten}.png.tmp"
        anh.save(file_tam, format="PNG", optimize=True)
        file_tam.replace(file_dich)


def sinh_nhan_vat_cho_tap(
    slug: str,
    du_lieu: dict[str, Any],
    thu_muc_public: Path | None = None,
    duong_dan_env: Path | str | None = None,
    env_override: dict[str, str] | None = None,
    bo_cache: bool = False,
    so_toi_da: int = SO_NHAN_VAT_TOI_DA_MAC_DINH,
    api_keys: list[str] | None = None,
    image_models: list[str] | tuple[str, ...] | None = None,
    http_caller: Callable[[str, dict[str, Any], str, int], tuple[int, str]] | None = None,
    sleep_fn: Callable[[float], None] | None = None,
    http_get_caller: Callable[[str, int], tuple[int, str]] | None = None,
    che_do_offline: bool = False,
    trinh_tao: TrinhTaoBoiCanhAI | None = None,
    tu_lieu: dict[str, Any] | None = None,
) -> tuple[dict[str, Any], dict[str, Any]]:
    """
    Sinh bo anh chan dung AI cho toi da 3 nhan vat noi nhieu nhat, luu public/nhan_vat/<slug>/<id>/*.png,
    v4.2: tu_lieu (tu_lieu_nghien_cuu.json) -> gan hoSoNgoaiHinhLichSu cho nhan vat khop ten truoc khi dung prompt.
    Checkpoint = du 5 PNG + meta.json cung hash prompt -> bo qua goi API. Gan du_lieu['anhNhanVatAi'].
    Nhan vat that bai KHONG duoc ghi vao anhNhanVatAi -> Remotion tu roi ve SVG an toan.
    """
    ket_qua_du_lieu = copy.deepcopy(du_lieu)
    if isinstance(tu_lieu, dict) and tu_lieu:
        ket_qua_du_lieu, _tk_ho_so = dong_bo_ho_so_tu_lieu(ket_qua_du_lieu, tu_lieu)
    public_root = thu_muc_public or (GOC_DU_AN / "public")
    ds_chon = chon_nhan_vat_chinh(ket_qua_du_lieu, so_toi_da=so_toi_da)
    boi_canh_ls = str(ket_qua_du_lieu.get("boiCanhLichSu") or ket_qua_du_lieu.get("chuDe") or "")

    trinh = trinh_tao
    anh_xa: dict[str, dict[str, str]] = {}
    tam_mat: dict[str, float] = {}
    chi_tiet: list[dict[str, Any]] = []
    so_moi = so_checkpoint = so_that_bai = 0

    for nv in ds_chon:
        nv_id_goc = str(nv.get("id")).strip()
        nv_id = _lam_sach_id(nv_id_goc)
        phong = chon_mau_phong_chroma(nv)
        prompt = tao_prompt_luoi_2x2(nv, phong, boi_canh_lich_su=boi_canh_ls)
        hash_prompt = bam_prompt_nhan_vat(prompt)
        thu_muc = public_root / "nhan_vat" / slug / nv_id
        file_meta = thu_muc / TEN_TEP_META
        ban_ghi: dict[str, Any] = {
            "id": nv_id_goc,
            "mauPhong": phong["hex"],
            "hashPrompt": hash_prompt,
            "coHoSoLichSu": isinstance(nv.get(KHOA_HO_SO), dict),
        }

        if not bo_cache and _du_bo_anh(thu_muc):
            meta_cu: dict[str, Any] = {}
            try:
                meta_cu = json.loads(file_meta.read_text(encoding="utf-8")) if file_meta.exists() else {}
            except (OSError, json.JSONDecodeError):
                meta_cu = {}
            if not meta_cu or meta_cu.get("hashPrompt") == hash_prompt:
                anh_xa[nv_id_goc] = _duong_dan_tuong_doi(slug, nv_id)
                tam_mat[nv_id_goc] = _doc_tam_mat_checkpoint(meta_cu, thu_muc)
                so_checkpoint += 1
                ban_ghi.update({"nguon": "checkpoint", "thanhCong": True})
                chi_tiet.append(ban_ghi)
                print(f"[NhanVatAI][CHECKPOINT] '{nv_id_goc}' da du 5 PNG -> bo qua goi API.")
                continue

        if trinh is None:
            trinh = TrinhTaoNhanVatAI(
                api_keys=api_keys,
                image_models=image_models,
                duong_dan_env=duong_dan_env,
                env_override=env_override,
                che_do_offline=che_do_offline,
                http_caller=http_caller,
                sleep_fn=sleep_fn,
                http_get_caller=http_get_caller,
            )
        raw, model_ok, loi_api = trinh.goi_tao_anh_tho(prompt)
        if not raw:
            so_that_bai += 1
            ban_ghi.update({"nguon": "fallback_svg", "thanhCong": False, "loi": loi_api})
            chi_tiet.append(ban_ghi)
            print(f"[NhanVatAI][FALLBACK] '{nv_id_goc}' khong co anh AI ({loi_api}) -> Remotion dung SVG.")
            continue

        kq = tach_nen_va_cat_luoi_2x2(raw, mau_phong=phong["rgb"])
        if not kq["thanhCong"]:
            so_that_bai += 1
            ban_ghi.update({"nguon": "fallback_svg", "thanhCong": False, "model": model_ok, "loi": "; ".join(kq["loi"])})
            chi_tiet.append(ban_ghi)
            print(f"[NhanVatAI][QA FAIL] '{nv_id_goc}': {'; '.join(kq['loi'])} -> Remotion dung SVG.")
            continue

        try:
            luu_bo_anh_nhan_vat(kq["bieuCam"], thu_muc)
            gia_tri_tam_mat = tinh_tam_mat_bo_anh(kq["bieuCam"])
            meta = {
                "id": nv_id_goc,
                "hashPrompt": hash_prompt,
                "model": model_ok,
                "mauPhong": phong["hex"],
                "kichThuoc": list(KICH_THUOC_KHUNG),
                "tamMat": gia_tri_tam_mat,
                "qa": {ten: {k: v for k, v in tt.items() if k != "loi"} for ten, tt in kq["qa"].items()},
            }
            file_meta.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        except Exception as err:
            so_that_bai += 1
            ban_ghi.update({"nguon": "fallback_svg", "thanhCong": False, "loi": f"Loi luu PNG: {err}"})
            chi_tiet.append(ban_ghi)
            continue

        anh_xa[nv_id_goc] = _duong_dan_tuong_doi(slug, nv_id)
        tam_mat[nv_id_goc] = gia_tri_tam_mat
        so_moi += 1
        ban_ghi.update({"nguon": "ai", "thanhCong": True, "model": model_ok})
        chi_tiet.append(ban_ghi)
        print(f"[NhanVatAI][OK] '{nv_id_goc}' -> 4 bieu cam + bong lung (phong {phong['hex']}, model {model_ok}).")

    if anh_xa:
        ket_qua_du_lieu["anhNhanVatAi"] = anh_xa
        ket_qua_du_lieu[KHOA_TAM_MAT_DU_LIEU] = {k: v for k, v in tam_mat.items() if k in anh_xa}
    else:
        ket_qua_du_lieu.pop("anhNhanVatAi", None)
        ket_qua_du_lieu.pop(KHOA_TAM_MAT_DU_LIEU, None)

    thong_ke = {
        "tongNhanVatChon": len(ds_chon),
        "soSinhMoi": so_moi,
        "soDungCheckpoint": so_checkpoint,
        "soFallbackSvg": so_that_bai,
        "nhanVatCoAnhAi": sorted(anh_xa.keys()),
        "chiTiet": chi_tiet,
    }
    print(
        f"[NhanVatAI] Tap '{slug}': {len(anh_xa)}/{len(ds_chon)} nhan vat co anh AI "
        f"(moi {so_moi}, checkpoint {so_checkpoint}, fallback SVG {so_that_bai})."
    )
    return ket_qua_du_lieu, thong_ke


# ---------------------------------------------------------------------------
# Chay thu nhanh bang API that: 1 nhan vat mau + 1 boi canh mau -> out/qa_anime_real/
# ---------------------------------------------------------------------------

THU_MUC_THU_MAU = GOC_DU_AN / "out" / "qa_anime_real"
NHAN_VAT_THU_MAU_MAC_DINH: dict[str, Any] = {
    # Nhan vat CHUNG chung (khong gan voi tap nao) - chi de nghiem thu chat luong phong cach & tach nen
    "id": "nhan_vat_thu_mau",
    "gioiTinh": "nam",
    "doTuoi": "truong_thanh",
    "trangPhuc": "ao_choang_hoc_gia",
    "kieuToc": "xoan_co_dien",
    "mauAo": "#7A2E2E",
    "moTaNgoaiHinh": "a passionate young scholar-mathematician with determined sharp eyes and windswept dark hair",
}
THOI_DAI_THU_MAU_MAC_DINH = "Renaissance Europe, 16th century"
MAU_NEN_KIEM_VIEN: tuple[int, int, int] = (0x0B, 0x0F, 0x1E)  # nen toi de soi vien trang / rang cua sang


def _ghep_tam_kiem_vien(bieu_cam: dict[str, Image.Image], tam_mat: float) -> Image.Image:
    """Ghep 4 bieu cam + bong_lung tren nen toi #0B0F1E (soi vien sang) + vach do danh dau duong mat."""
    thu_tu = list(BIEU_CAM_LUOI_2X2) + [TEN_TEP_BONG_LUNG]
    W, H = KICH_THUOC_KHUNG
    tam = Image.new("RGB", (W * len(thu_tu), H), MAU_NEN_KIEM_VIEN)
    ve = ImageDraw.Draw(tam)
    y = int(round(tam_mat * H))
    for idx, ten in enumerate(thu_tu):
        anh = bieu_cam.get(ten)
        if anh is None:
            continue
        tam.paste(anh, (idx * W, 0), anh)
        ve.line((idx * W + 8, y, idx * W + 40, y), fill=(255, 64, 64), width=3)
        ve.line(((idx + 1) * W - 40, y, (idx + 1) * W - 8, y), fill=(255, 64, 64), width=3)
    return tam


def _ghep_xem_truoc_canh(nen: Image.Image | None, bieu_cam: dict[str, Image.Image]) -> Image.Image:
    """Mo phong 1 khung hai nguoi 1920x1080: nguoi noi (trai, nhin phai) + nguoi nghe lat guong, ha sang 0.86."""
    bo_loc = _lay_bo_loc_resize()
    if nen is not None:
        khung = nen.convert("RGB").resize((1920, 1080), bo_loc)
    else:
        khung = Image.new("RGB", (1920, 1080), (0x1B, 0x22, 0x3A))
    cao = 860
    for ten, x_tam, lat, do_sang in (("binh_thuong", 560, False, 1.0), ("bat_ngo", 1360, True, 0.86)):
        anh = bieu_cam.get(ten)
        if anh is None:
            continue
        rong = int(round(anh.size[0] * cao / anh.size[1]))
        moi = anh.resize((rong, cao), bo_loc)
        if lat:
            moi = moi.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        if do_sang < 1.0:
            r, g, b, a = moi.split()
            r, g, b = (kenh.point(lambda v, k=do_sang: int(v * k)) for kenh in (r, g, b))
            moi = Image.merge("RGBA", (r, g, b, a))
        khung.paste(moi, (x_tam - rong // 2, 1080 - cao), moi)
    return khung


def chay_thu_mau(
    thu_muc_ra: Path | None = None,
    nhan_vat: dict[str, Any] | None = None,
    thoi_dai: str = THOI_DAI_THU_MAU_MAC_DINH,
    boi_canh: str = "thu_vien_co_dien",
    thoi_tiet: str = "nang_dep",
    duong_dan_env: Path | str | None = None,
    env_override: dict[str, str] | None = None,
    http_caller: Callable[[str, dict[str, Any], str, int], tuple[int, str]] | None = None,
    sleep_fn: Callable[[float], None] | None = None,
) -> int:
    """
    Goi API THAT dung 1 luot nhan vat (luoi 2x2) + 1 luot boi canh, luu vao out/qa_anime_real/:
    luoi_2x2_goc.png, nhan_vat/*.png, boi_canh.jpg, tam_kiem_vien_nen_toi.png, xem_truoc_canh.png, bao_cao.json.
    Tra 0 = ca 2 dat, 1 = co hang muc that bai, 2 = khong co API key (khong goi mang).
    """
    from scripts.pipeline.tao_boi_canh_ai import luu_va_nen_anh_boi_canh, tao_prompt_boi_canh

    ra = Path(thu_muc_ra) if thu_muc_ra else THU_MUC_THU_MAU
    env = duong_dan_env if duong_dan_env is not None else (GOC_DU_AN / ".env")
    nv = dict(nhan_vat or NHAN_VAT_THU_MAU_MAC_DINH)
    chung: dict[str, Any] = {"duong_dan_env": env, "env_override": env_override, "http_caller": http_caller, "sleep_fn": sleep_fn}
    trinh_nv = TrinhTaoNhanVatAI(**chung)
    if not trinh_nv.api_keys:
        print(
            "[ThuMau][SKIP] Chua co GEMINI_API_KEYS / GEMINI_API_KEY trong .env -> khong goi API. "
            "Them key vao .env roi chay lai: python -X utf8 scripts/pipeline/tao_nhan_vat_ai.py --thu-mau"
        )
        return 2
    ra.mkdir(parents=True, exist_ok=True)
    bao_cao: dict[str, Any] = {"nhanVat": {}, "boiCanh": {}}

    # 1. Nhan vat (1 luot goi luoi 2x2)
    phong = chon_mau_phong_chroma(nv)
    prompt_nv = tao_prompt_luoi_2x2(nv, phong, boi_canh_lich_su=thoi_dai)
    print(f"[ThuMau] Goi API nhan vat (phong {phong['hex']}, models: {', '.join(trinh_nv.image_models[:4])}...)")
    raw, model_nv, loi_nv = trinh_nv.goi_tao_anh_tho(prompt_nv)
    bieu_cam: dict[str, Image.Image] = {}
    bao_cao["nhanVat"] = {"prompt": prompt_nv, "model": model_nv, "mauPhong": phong["hex"]}
    if raw:
        try:
            with Image.open(io.BytesIO(raw)) as goc:
                goc.convert("RGB").save(ra / "luoi_2x2_goc.png")
        except Exception:
            pass
        kq = tach_nen_va_cat_luoi_2x2(raw, mau_phong=phong["rgb"])
        bao_cao["nhanVat"]["qa"] = kq["qa"]
        if kq["thanhCong"]:
            bieu_cam = dict(kq["bieuCam"])
            luu_bo_anh_nhan_vat(bieu_cam, ra / "nhan_vat")
            bieu_cam[TEN_TEP_BONG_LUNG] = tao_bong_lung_tu_alpha(bieu_cam["binh_thuong"])
            tam_mat = tinh_tam_mat_bo_anh(bieu_cam)
            bao_cao["nhanVat"].update({"thanhCong": True, "tamMat": tam_mat})
            _ghep_tam_kiem_vien(bieu_cam, tam_mat).save(ra / "tam_kiem_vien_nen_toi.png")
            print(f"[ThuMau][OK] Nhan vat: 5 PNG + tam kiem vien nen toi (tamMat={tam_mat}, model {model_nv}).")
        else:
            bao_cao["nhanVat"].update({"thanhCong": False, "loi": kq["loi"]})
            print(f"[ThuMau][QA FAIL] Nhan vat: {'; '.join(kq['loi'])} (xem anh goc {ra / 'luoi_2x2_goc.png'})")
    else:
        bao_cao["nhanVat"].update({"thanhCong": False, "loi": loi_nv})
        print(f"[ThuMau][LOI] Nhan vat: {loi_nv}")

    # 2. Boi canh (1 luot goi 16:9)
    trinh_bc = TrinhTaoBoiCanhAI(**chung)
    prompt_bc = tao_prompt_boi_canh(boi_canh=boi_canh, thoi_tiet=thoi_tiet, boi_canh_lich_su=thoi_dai)
    print("[ThuMau] Goi API boi canh 16:9...")
    raw_bc, model_bc, loi_bc = trinh_bc.goi_tao_anh_tho(prompt_bc)
    nen: Image.Image | None = None
    bao_cao["boiCanh"] = {"prompt": prompt_bc, "model": model_bc, "boiCanh": boi_canh}
    if raw_bc:
        try:
            tt_bc = luu_va_nen_anh_boi_canh(raw_bc, ra / "boi_canh.jpg", kich_thuoc=(1920, 1080))
            with Image.open(ra / "boi_canh.jpg") as im_bc:
                nen = im_bc.convert("RGB")
            bao_cao["boiCanh"].update({"thanhCong": True, "thongTin": tt_bc})
            print(f"[ThuMau][OK] Boi canh: {ra / 'boi_canh.jpg'} (model {model_bc}).")
        except Exception as err:
            bao_cao["boiCanh"].update({"thanhCong": False, "loi": f"luu_anh: {err}"})
            print(f"[ThuMau][LOI] Boi canh luu anh: {err}")
    else:
        bao_cao["boiCanh"].update({"thanhCong": False, "loi": loi_bc})
        print(f"[ThuMau][LOI] Boi canh: {loi_bc}")

    # 3. Anh ghep xem truoc (nen AI + nguoi noi / nguoi nghe)
    if bieu_cam or nen is not None:
        _ghep_xem_truoc_canh(nen, bieu_cam).save(ra / "xem_truoc_canh.png")
        print(f"[ThuMau] Anh ghep xem truoc: {ra / 'xem_truoc_canh.png'}")
    (ra / "bao_cao.json").write_text(
        json.dumps(bao_cao, ensure_ascii=False, indent=2, default=str) + "\n", encoding="utf-8"
    )
    dat = bool(bao_cao["nhanVat"].get("thanhCong")) and bool(bao_cao["boiCanh"].get("thanhCong"))
    print(f"[ThuMau] {'DAT' if dat else 'CHUA DAT'} -> {ra}")
    return 0 if dat else 1


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def tao_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Sinh luoi chan dung Anime 2x2 & tach nen Pillow cho nhan vat chinh.")
    parser.add_argument("--slug", default="", help="Slug tap trong du_lieu/<slug>/ (doc du_lieu_render.json).")
    parser.add_argument("--so-toi-da", type=int, default=SO_NHAN_VAT_TOI_DA_MAC_DINH, help="So nhan vat toi da (mac dinh 3).")
    parser.add_argument("--bo-cache", action="store_true", help="Bo qua Checkpoint, sinh lai toan bo.")
    parser.add_argument("--tach-tu-file", default="", help="Chi tach nen 1 anh luoi 2x2 co san (khong goi API).")
    parser.add_argument("--thu-muc-ra", default="", help="Thu muc ra cho --tach-tu-file / --thu-mau.")
    parser.add_argument(
        "--thu-mau",
        action="store_true",
        help="Chay thu API THAT: 1 nhan vat mau + 1 boi canh mau -> out/qa_anime_real/ (can key trong .env).",
    )
    parser.add_argument("--thu-mau-nhan-vat", default="", help="File JSON 1 nhan vat (thay nhan vat mau chung).")
    parser.add_argument("--thu-mau-thoi-dai", default=THOI_DAI_THU_MAU_MAC_DINH, help="Thoi dai lich su cho prompt.")
    parser.add_argument("--thu-mau-boi-canh", default="thu_vien_co_dien", help="Ma boi canh (vd thu_vien_co_dien).")
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = tao_parser()
    args = parser.parse_args(argv)
    slug = args.slug.strip()
    if args.thu_mau:
        nv_tuy_chon = None
        if args.thu_mau_nhan_vat:
            nv_tuy_chon = json.loads(Path(args.thu_mau_nhan_vat).read_text(encoding="utf-8"))
        return chay_thu_mau(
            thu_muc_ra=Path(args.thu_muc_ra) if args.thu_muc_ra else None,
            nhan_vat=nv_tuy_chon,
            thoi_dai=args.thu_mau_thoi_dai,
            boi_canh=args.thu_mau_boi_canh,
        )
    if not slug:
        parser.error("can --slug (hoac dung --thu-mau / --tach-tu-file)")
    if args.tach_tu_file:
        nguon = Path(args.tach_tu_file)
        kq = tach_nen_va_cat_luoi_2x2(nguon.read_bytes())
        if not kq["thanhCong"]:
            print(f"[NhanVatAI][QA FAIL] {'; '.join(kq['loi'])}")
            return 1
        thu_muc_ra = Path(args.thu_muc_ra) if args.thu_muc_ra else (GOC_DU_AN / "out" / "nhan_vat" / slug)
        luu_bo_anh_nhan_vat(kq["bieuCam"], thu_muc_ra)
        meta_tach = {"tamMat": tinh_tam_mat_bo_anh(kq["bieuCam"]), "kichThuoc": list(KICH_THUOC_KHUNG)}
        (thu_muc_ra / TEN_TEP_META).write_text(json.dumps(meta_tach, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"[NhanVatAI][OK] Da luu 5 PNG vao {thu_muc_ra} (tamMat={meta_tach['tamMat']})")
        return 0

    file_render = GOC_DU_AN / "du_lieu" / slug / "du_lieu_render.json"
    du_lieu = json.loads(file_render.read_text(encoding="utf-8"))
    du_lieu_moi, _ = sinh_nhan_vat_cho_tap(slug=slug, du_lieu=du_lieu, bo_cache=args.bo_cache, so_toi_da=args.so_toi_da)
    file_render.write_text(json.dumps(du_lieu_moi, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
