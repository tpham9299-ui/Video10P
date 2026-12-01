# -*- coding: utf-8 -*-
"""Tao giong doc Edge TTS co cache SHA-256, do thoi luong bang ffprobe, tinh frame 30fps va chia phu de."""

from __future__ import annotations

import argparse
import array
import asyncio
import copy
import hashlib
import json
import math
import re
import subprocess
import sys
from pathlib import Path
from typing import Any, Callable

GOC_DU_AN = Path(__file__).resolve().parents[2]
if str(GOC_DU_AN) not in sys.path:
    sys.path.insert(0, str(GOC_DU_AN))

from scripts.pipeline.chuan_hoa_doc_toan import (
    chuan_hoa_doc_toan,
    tai_tu_dien_phat_am,
    tao_loi_doc_tts,
    tao_phu_de_hien_thi,
)
from scripts.pipeline.gemini_client import GeminiClient, tai_env
from scripts.pipeline.kiem_dinh_su_hoc import dong_bo_ho_so_tu_lieu
from scripts.pipeline.tao_boi_canh_ai import (
    SO_LUONG_BOI_CANH_TOI_DA_MAC_DINH,
    sinh_boi_canh_cho_tap,
)
from scripts.pipeline.tao_nhan_vat_ai import (
    SO_NHAN_VAT_TOI_DA_MAC_DINH,
    sinh_nhan_vat_cho_tap,
)
from scripts.pipeline.tao_kich_ban_10p import (
    ap_dung_cong_thuc_giu_chan,
    kiem_tra_dau_tieng_viet,
    tu_dong_sua_dau_tieng_viet,
)

MAC_DINH_VOICE = "vi-VN-NamMinhNeural"
MAC_DINH_VOICE_NU = "vi-VN-HoaiMyNeural"
MAC_DINH_VOICE_NHAN_VAT = "vi-VN-NamMinhNeural"
MAC_DINH_VOICE_BINH_LUAN_HAI = "vi-VN-NamMinhNeural"
MAC_DINH_RATE = "+10%"
MAC_DINH_PITCH = "+0Hz"
MAC_DINH_FPS = 30
NGHI_GIUA_CANH_GIAY = 0.25
NGHI_CHUYEN_HOI_GIAY = 0.75
NGHI_TRUOC_PUNCHLINE_GIAY = 0.35
NGHI_GIUA_LUOT_THOAI_GIAY = 0.30
NGHI_LUOT_THOAI_HAI_HUOC_GIAY = 0.38
NGUONG_TOI_THIEU_GIAY = 600.0
THOI_GIAN_HIEN_DAP_AN_TOI_THIEU_GIAY = 2.8
RMS_SAMPLE_RATE = 16000
RMS_NGUONG_IM_LANG = 0.008
RMS_SAN_CHUAN_HOA = 0.08

VAI_NOI_HOP_LE: tuple[str, ...] = ("nguoi_dan", "nhan_vat", "binh_luan_hai")
KIEU_PHAT_NGON_HOP_LE: tuple[str, ...] = ("dan_chuyen", "doi_thoai", "noi_tam")
CAM_XUC_GIONG_HOP_LE: tuple[str, ...] = (
    "hook",
    "hai_huoc",
    "kich_tinh",
    "bi_an",
    "tram_lang",
    "giai_thich",
    "binh_thuong",
)
ID_MASCOT_KENH = "mascot_pi"

# Dieu bien prosody Edge TTS theo cam xuc tung cau/canh cho Nguoi Dan Chuyen & Mascot (v3.6)
PROSODY_THEO_CAM_XUC: dict[str, dict[str, str]] = {
    "hook": {"rate": "+14%", "pitch": "+4Hz"},
    "hai_huoc": {"rate": "+14%", "pitch": "+4Hz"},
    "kich_tinh": {"rate": "+14%", "pitch": "+4Hz"},
    "bi_an": {"rate": "-2%", "pitch": "-3Hz"},
    "tram_lang": {"rate": "-2%", "pitch": "-3Hz"},
    "giai_thich": {"rate": "+8%", "pitch": "+1Hz"},
    "binh_thuong": {"rate": "+8%", "pitch": "+1Hz"},
}

# Ho so giong nhan vat nam/nu cho canh doi thoai (v3.6):
# CAM TUYET DOI gan giong nu vi-VN-HoaiMyNeural cho nhan vat nam lich su!
HO_SO_GIONG_NAM_TRE: dict[str, str] = {
    "voice": "vi-VN-NamMinhNeural",
    "rate": "+12%",
    "pitch": "+6Hz",
}
HO_SO_GIONG_NAM_LON_TUOI: dict[str, str] = {
    "voice": "vi-VN-NamMinhNeural",
    "rate": "-2%",
    "pitch": "-7Hz",
}
HO_SO_GIONG_NU_MAC_DINH: dict[str, str] = {
    "voice": "vi-VN-HoaiMyNeural",
    "rate": "+4%",
    "pitch": "+2Hz",
}
HO_SO_GIONG_NHAN_VAT: tuple[dict[str, str], ...] = (
    {"voice": "vi-VN-NamMinhNeural", "rate": "+12%", "pitch": "+6Hz"},
    {"voice": "vi-VN-NamMinhNeural", "rate": "-2%", "pitch": "-7Hz"},
    {"voice": "vi-VN-NamMinhNeural", "rate": "+5%", "pitch": "-3Hz"},
    {"voice": "vi-VN-NamMinhNeural", "rate": "+10%", "pitch": "+3Hz"},
)

_TU_KHOA_NHAN_VAT_NU: tuple[str, ...] = (
    "hypatia",
    "ada lovelace",
    "lovelace",
    "emmy noether",
    "noether",
    "sophie germain",
    "germain",
    "kovalevskaya",
    "mirzakhani",
    "katherine johnson",
    "grace hopper",
    "agnesi",
    "chatelet",
    "châtelet",
    "nữ thần",
    "namagiri",
    "cô giáo",
    "cô ",
    "bà ",
    "mẹ ",
    "chị ",
    "nữ ",
    "phụ nữ",
    "quý bà",
    "công chúa",
    "nữ hoàng",
)

_TU_KHOA_NHAN_VAT_NAM_TRE: tuple[str, ...] = (
    "galois",
    "evariste",
    "évariste",
    "abel",
    "ramanujan",
    "học sinh",
    "sinh viên",
    "thiếu niên",
    "cậu bé",
    "chàng trai",
    "trẻ",
)

_TU_KHOA_NHAN_VAT_NAM_LON_TUOI: tuple[str, ...] = (
    "fourier",
    "poisson",
    "cauchy",
    "kronecker",
    "hardy",
    "littlewood",
    "hilbert",
    "euler",
    "gauss",
    "newton",
    "leibniz",
    "fermat",
    "archimedes",
    "pythagoras",
    "euclid",
    "laplace",
    "lagrange",
    "legendre",
    "giáo sư",
    "viện sĩ",
    "hiệu trưởng",
    "giám khảo",
    "thầy giáo",
    "trưởng lão",
)

# ==============================================================================
# VOICE CAST ENGINE ANIME v4.0: 5 vai giong tu 2 giong Edge TTS + rate/pitch + EQ FFmpeg nhe
# (chi EQ & high-pass bien do nho, KHONG asetrate/formant manh de giong van trong treo, khong meo robot)
# ==============================================================================
HO_SO_GIONG_ANIME: dict[str, dict[str, str]] = {
    # 1. Nam tre, nhanh nhen, sang: nhan nhe dai "presence" 3.5kHz
    "thien_tai_tre": {
        "voice": "vi-VN-NamMinhNeural",
        "rate": "+8%",
        "pitch": "+3Hz",
        "boLoc": "highpass=f=80,equalizer=f=3500:t=q:w=1.2:g=2",
    },
    # 2. Nam trung nien/gia, uy nghiem, tram am: EQ am (nang 160Hz, ha xi 5.2kHz)
    "giao_su_tram": {
        "voice": "vi-VN-NamMinhNeural",
        "rate": "-2%",
        "pitch": "-6Hz",
        "boLoc": "equalizer=f=160:t=q:w=1.1:g=3,equalizer=f=5200:t=q:w=1.4:g=-2",
    },
    # 3. Nam sac / cang thang / gat gong: EQ nhan trung am 1.6kHz
    "doi_thu_gat": {
        "voice": "vi-VN-NamMinhNeural",
        "rate": "+6%",
        "pitch": "+1Hz",
        "boLoc": "highpass=f=100,equalizer=f=1600:t=q:w=1.0:g=3.5",
    },
    # 4. Nu dong hanh HoaiMyNeural, bieu cam linh hoat theo cam xuc canh (xem PROSODY_NU_DONG_HANH)
    "nu_dong_hanh": {
        "voice": "vi-VN-HoaiMyNeural",
        "rate": "+4%",
        "pitch": "+2Hz",
        "boLoc": "equalizer=f=4800:t=q:w=1.5:g=1.5",
    },
    # 5. Dan chuyen Anime: NamMinhNeural tram, diem tinh cho 10-15% cau chuyen moc thoi gian
    "dan_chuyen_anime": {
        "voice": "vi-VN-NamMinhNeural",
        "rate": "+6%",
        "pitch": "-3Hz",
        "boLoc": "equalizer=f=200:t=q:w=1.2:g=1.5",
    },
}

# Bieu cam linh hoat cua nu_dong_hanh theo camXucGiong cua canh
PROSODY_NU_DONG_HANH: dict[str, dict[str, str]] = {
    "hook": {"rate": "+10%", "pitch": "+5Hz"},
    "hai_huoc": {"rate": "+10%", "pitch": "+5Hz"},
    "kich_tinh": {"rate": "+8%", "pitch": "+3Hz"},
    "bi_an": {"rate": "-2%", "pitch": "-2Hz"},
    "tram_lang": {"rate": "-4%", "pitch": "-3Hz"},
    "giai_thich": {"rate": "+4%", "pitch": "+2Hz"},
    "binh_thuong": {"rate": "+4%", "pitch": "+2Hz"},
}

# Doc thoai noi tam: vang nhe "trong dau" de nguoi xem nhan ra ngay nhan vat dang suy nghi
BO_LOC_NOI_TAM = "aecho=0.8:0.88:45:0.25"
KHOANG_LANG_TRUOC_MS_MIN = 250
KHOANG_LANG_TRUOC_MS_MAX = 500


def chuan_hoa_khoang_lang_giay(gia_tri_ms: Any) -> float:
    """Doi khoangLangTruocMs (250-500ms) sang giay; tra 0.0 neu khong khai bao / sai kieu."""
    if gia_tri_ms is None or isinstance(gia_tri_ms, bool):
        return 0.0
    try:
        ms = float(gia_tri_ms)
    except (TypeError, ValueError):
        return 0.0
    if not math.isfinite(ms) or ms <= 0:
        return 0.0
    return round(max(KHOANG_LANG_TRUOC_MS_MIN, min(KHOANG_LANG_TRUOC_MS_MAX, ms)) / 1000.0, 3)


def lay_ho_so_giong_anime(ten_ho_so: str, cam_xuc: str | None = None) -> dict[str, str] | None:
    """Tra ve {voice, rate, pitch, boLoc} cua 1 vai giong Anime (None neu ten khong hop le)."""
    ho_so = HO_SO_GIONG_ANIME.get(str(ten_ho_so or "").strip())
    if ho_so is None:
        return None
    kq = dict(ho_so)
    cx = str(cam_xuc or "").strip().lower()
    if ten_ho_so == "nu_dong_hanh" and cx in PROSODY_NU_DONG_HANH:
        kq.update(PROSODY_NU_DONG_HANH[cx])
    return kq


def tao_chuoi_bo_loc_giong(bo_loc_am_sac: str = "", kieu_phat_ngon: str = "") -> str:
    """Ghep chuoi -af FFmpeg: EQ am sac cua vai giong + aecho cho doc thoai noi tam."""
    phan = [x.strip() for x in (bo_loc_am_sac or "").split(",") if x.strip()]
    if str(kieu_phat_ngon or "").strip() == "noi_tam" and BO_LOC_NOI_TAM not in phan:
        phan.append(BO_LOC_NOI_TAM)
    return ",".join(phan)


def chon_ho_so_giong(
    nhan_vat_id: str = "",
    ho_so_khai_bao: str | None = None,
    danh_sach_nv: list[dict[str, Any]] | None = None,
) -> str | None:
    """
    Chon vai giong Anime theo thu tu uu tien: hoSoGiong khai bao (luot/canh) -> hoSoGiong co dinh cua nhan vat
    trong danhSachNhanVat. Tra None khi kich ban cu khong khai bao (giu nguyen logic khoa giong v3.6).
    """
    if str(ho_so_khai_bao or "").strip() in HO_SO_GIONG_ANIME:
        return str(ho_so_khai_bao).strip()
    nv_id = str(nhan_vat_id or "").strip().lower()
    if nv_id and isinstance(danh_sach_nv, list):
        for nv in danh_sach_nv:
            if isinstance(nv, dict) and str(nv.get("id") or "").strip().lower() == nv_id:
                hsg = str(nv.get("hoSoGiong") or "").strip()
                if hsg in HO_SO_GIONG_ANIME:
                    return hsg
                break
    return None


def ap_bo_loc_am_sac_mp3(duong_dan_mp3: Path, chuoi_bo_loc: str) -> bool:
    """
    Ap chuoi -af FFmpeg (EQ am sac / aecho noi tam) len file MP3 tai cho.
    Fallback an toan: neu FFmpeg thieu filter hoac loi -> giu nguyen file goc, tra False.
    """
    if not chuoi_bo_loc or not duong_dan_mp3.exists():
        return False
    file_tam = duong_dan_mp3.with_suffix(".eq.mp3")
    try:
        res = subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-i",
                str(duong_dan_mp3),
                "-af",
                chuoi_bo_loc,
                "-c:a",
                "libmp3lame",
                "-q:a",
                "3",
                str(file_tam),
            ],
            capture_output=True,
            check=False,
        )
    except OSError:
        return False
    if res.returncode == 0 and file_tam.exists() and file_tam.stat().st_size > 0:
        file_tam.replace(duong_dan_mp3)
        return True
    if file_tam.exists():
        try:
            file_tam.unlink()
        except OSError:
            pass
    loi = res.stderr.decode("utf-8", errors="replace").strip()[:160] if res.stderr else ""
    print(f"[VoiceCast][CANH BAO] Bo qua bo loc am sac cho {duong_dan_mp3.name} (fallback giong goc): {loi}")
    return False


# Cau hinh mac dinh theo vai noi (v3.6: KHOA DUY NHAT vi-VN-NamMinhNeural cho nguoi_dan & binh_luan_hai)
CAU_HINH_VAI_MAC_DINH: dict[str, dict[str, str]] = {
    "nguoi_dan": {
        "env_voice": "TTS_VOICE_NGUOI_DAN",
        "env_rate": "TTS_RATE_NGUOI_DAN",
        "env_pitch": "TTS_PITCH_NGUOI_DAN",
        "voice": MAC_DINH_VOICE,
        "rate": "+0%",
        "pitch": "+0Hz",
    },
    "nhan_vat": {
        "env_voice": "TTS_VOICE_NHAN_VAT",
        "env_rate": "TTS_RATE_NHAN_VAT",
        "env_pitch": "TTS_PITCH_NHAN_VAT",
        "voice": MAC_DINH_VOICE_NHAN_VAT,
        "rate": "+12%",
        "pitch": "+6Hz",
    },
    "binh_luan_hai": {
        "env_voice": "TTS_VOICE_BINH_LUAN_HAI",
        "env_rate": "TTS_RATE_BINH_LUAN_HAI",
        "env_pitch": "TTS_PITCH_BINH_LUAN_HAI",
        "voice": MAC_DINH_VOICE_BINH_LUAN_HAI,
        "rate": "+14%",
        "pitch": "+4Hz",
    },
}


def _cong_phan_tram(base: str, delta: str) -> str:
    """Cong hai chuoi phan tram Edge TTS (vd: '+5%' + '-2%' -> '+3%')."""
    def _doc(s: str) -> int:
        m = re.match(r"^\s*([+-]?\d+)\s*%?\s*$", str(s or "0"))
        return int(m.group(1)) if m else 0

    tong = max(-50, min(80, _doc(base) + _doc(delta)))
    return f"+{tong}%" if tong >= 0 else f"{tong}%"


def _cong_hz(base: str, delta: str) -> str:
    """Cong hai chuoi cao do Hz Edge TTS (vd: '+0Hz' + '+4Hz' -> '+4Hz')."""
    def _doc(s: str) -> int:
        m = re.match(r"^\s*([+-]?\d+)\s*(?:hz)?\s*$", str(s or "0"), flags=re.IGNORECASE)
        return int(m.group(1)) if m else 0

    tong = max(-30, min(30, _doc(base) + _doc(delta)))
    return f"+{tong}Hz" if tong >= 0 else f"{tong}Hz"


def xac_dinh_kieu_phat_ngon(canh: dict[str, Any]) -> str:
    """
    Phan tach ro 2 loai phat ngon trong canh (v3.6):
    - 'dan_chuyen' (mac dinh): loi ke ngoi thu 3 & Mascot Giao Su Pi.
    - 'doi_thoai': nhan vat noi truc tiep (luotThoai[], boCuc='doi_thoai', loaiCanh='doi_thoai', vaiNoi='nhan_vat').
    """
    raw = str(canh.get("kieuPhatNgon") or "").strip().lower()
    if raw in KIEU_PHAT_NGON_HOP_LE:
        return raw
    luot = canh.get("luotThoai")
    if isinstance(luot, list) and any(isinstance(lt, dict) and str(lt.get("noiDung") or "").strip() for lt in luot):
        return "doi_thoai"
    bo_cuc = str(canh.get("boCuc") or "").strip().lower()
    loai_canh = str(canh.get("loaiCanh") or "").strip().lower()
    vai_noi = str(canh.get("vaiNoi") or "").strip().lower()
    if bo_cuc == "doi_thoai" or loai_canh == "doi_thoai" or vai_noi == "nhan_vat":
        return "doi_thoai"
    return "dan_chuyen"


def suy_luan_cam_xuc_giong(
    canh: dict[str, Any],
    tam_trang_hoi: str | None = None,
    la_mo_dau_tap: bool = False,
) -> str:
    """
    Suy luan cam xuc giong doc TTS cho prosody rate/pitch (v3.6):
    - hook / hai_huoc / kich_tinh -> rate='+14%', pitch='+4Hz'
    - bi_an / tram_lang -> rate='-2%', pitch='-3Hz'
    - giai_thich / binh_thuong -> rate='+8%', pitch='+1Hz'
    """
    raw = str(canh.get("camXucGiong") or "").strip().lower()
    if raw in CAM_XUC_GIONG_HOP_LE:
        return raw

    bo_cuc = str(canh.get("boCuc") or "").strip().lower()
    loai_canh = str(canh.get("loaiCanh") or "").strip().lower()
    vai_noi = str(canh.get("vaiNoi") or "").strip().lower()
    thoi_tiet = str(canh.get("thoiTiet") or "").strip().lower()
    tam_trang = str(tam_trang_hoi or "").strip().lower()
    goc_quay = str((canh.get("mayQuay") or {}).get("gocQuay") or "").strip().lower() if isinstance(canh.get("mayQuay"), dict) else ""

    if bo_cuc == "mo_dau" or la_mo_dau_tap:
        return "hook"
    if (
        bo_cuc in ("hai_huoc", "phan_ung_cam")
        or bool(canh.get("ngatNhacPunchline"))
        or vai_noi == "binh_luan_hai"
        or co_loi_binh_hai_huoc(canh)
    ):
        return "hai_huoc"
    if bo_cuc == "bao_chi_co" or goc_quay == "can_mat_kich_tinh" or tam_trang == "kich_tinh":
        return "kich_tinh"
    if bo_cuc == "ket_thuc" or tam_trang == "tram_lang":
        return "tram_lang"
    if tam_trang == "bi_an" or thoi_tiet == "ban_dem":
        return "bi_an"
    if bo_cuc in ("giai_thich_toan", "dong_thoi_gian", "ban_do_hanh_trinh") or loai_canh in ("giang_toan", "tuong_tac_khan_gia"):
        return "giai_thich"
    return "binh_thuong"


def xac_dinh_gioi_tinh_nhan_vat(
    nv_info: dict[str, Any] | None,
    nhan_vat_id: str = "",
) -> str:
    """
    Xac dinh gioi tinh nhan vat ('nam' | 'nu') cho TTS doi thoai (v3.6).
    Chi tra ve 'nu' khi co co gioiTinh='nu' hoac ten/id thuc su la nhan vat nu.
    Mac dinh la 'nam' de CAM gan giong nu HoaiMyNeural cho nhan vat nam lich su.
    """
    if isinstance(nv_info, dict):
        gt = str(nv_info.get("gioiTinh") or "").strip().lower()
        if gt in ("nu", "nữ", "female", "f"):
            return "nu"
        if gt in ("nam", "male", "m"):
            return "nam"

    chuoi_kt = f" {nhan_vat_id} {str((nv_info or {}).get('ten') or '')} ".lower()
    if any(kw in chuoi_kt for kw in _TU_KHOA_NHAN_VAT_NU):
        return "nu"
    return "nam"


def xac_dinh_nhom_tuoi_giong(
    nv_info: dict[str, Any] | None,
    nhan_vat_id: str = "",
    canh_nv: dict[str, Any] | None = None,
) -> str:
    """Phan loai nhom tuoi giong cho nhan vat nam ('tre' | 'lon_tuoi' | 'trung_nien')."""
    do_tuoi = str(
        (canh_nv or {}).get("doTuoi")
        or (nv_info or {}).get("doTuoi")
        or ""
    ).strip().lower()
    if do_tuoi in ("thieu_nien", "so_sinh"):
        return "tre"
    if do_tuoi == "gia":
        return "lon_tuoi"

    chuoi_kt = f"{nhan_vat_id} {str((nv_info or {}).get('ten') or '')}".lower()
    if any(kw in chuoi_kt for kw in _TU_KHOA_NHAN_VAT_NAM_TRE):
        return "tre"
    if any(kw in chuoi_kt for kw in _TU_KHOA_NHAN_VAT_NAM_LON_TUOI):
        return "lon_tuoi"

    co_rau = str((canh_nv or {}).get("coRau") or (nv_info or {}).get("coRau") or "").strip().lower()
    kieu_toc = str((canh_nv or {}).get("kieuToc") or (nv_info or {}).get("kieuToc") or "").strip().lower()
    if co_rau in ("rau_bac_dai", "rau_quai_non") or kieu_toc == "toc_bac_dai":
        return "lon_tuoi"

    return "trung_nien"


def lay_cau_hinh_giong_theo_vai(
    vai_noi: str | None,
    env_cfg: dict[str, str] | None = None,
    voice_mac_dinh: str | None = None,
    rate_mac_dinh: str = MAC_DINH_RATE,
    pitch_mac_dinh: str = MAC_DINH_PITCH,
    cam_xuc: str | None = None,
) -> tuple[str, str, str]:
    """
    Anh xa vaiNoi sang (voice, rate, pitch) theo chuan khoa giong v3.6:
    - KHOA CUNG vi-VN-NamMinhNeural cho Nguoi Dan Chuyen (nguoi_dan) & binh_luan_hai & Mascot,
      TUYET DOI khong tu y dao sang giong nu HoaiMyNeural o cac cau dan chuyen.
    - Dieu bien prosody theo cam_xuc khi duoc chi dinh.
    """
    cfg = env_cfg if env_cfg is not None else {}
    vai_sach = str(vai_noi or "").strip().lower()
    cam_xuc_sach = str(cam_xuc or "").strip().lower()

    # Khoa cung giong nam chuan cho moi cau dan chuyen / binh luan / mac dinh
    if vai_sach in ("", "nguoi_dan", "binh_luan_hai"):
        voice_kq = MAC_DINH_VOICE
        if cam_xuc_sach in PROSODY_THEO_CAM_XUC:
            pr = PROSODY_THEO_CAM_XUC[cam_xuc_sach]
            return voice_kq, pr["rate"], pr["pitch"]
        if vai_sach == "binh_luan_hai":
            env_rate = cfg.get("TTS_RATE_BINH_LUAN_HAI", "").strip()
            env_pitch = cfg.get("TTS_PITCH_BINH_LUAN_HAI", "").strip()
            return (
                voice_kq,
                env_rate or PROSODY_THEO_CAM_XUC["hai_huoc"]["rate"],
                env_pitch or PROSODY_THEO_CAM_XUC["hai_huoc"]["pitch"],
            )
        env_rate = cfg.get("TTS_RATE_NGUOI_DAN", "").strip()
        env_pitch = cfg.get("TTS_PITCH_NGUOI_DAN", "").strip()
        return (
            voice_kq,
            env_rate or rate_mac_dinh,
            env_pitch or pitch_mac_dinh,
        )

    # Truong hop vaiNoi='nhan_vat' khong truyen nhan_vat_id -> dung profile nam tre an toan (khong gan HoaiMy)
    env_rate = cfg.get("TTS_RATE_NHAN_VAT", "").strip()
    env_pitch = cfg.get("TTS_PITCH_NHAN_VAT", "").strip()
    return (
        MAC_DINH_VOICE,
        env_rate or HO_SO_GIONG_NAM_TRE["rate"],
        env_pitch or HO_SO_GIONG_NAM_TRE["pitch"],
    )


def lay_cau_hinh_giong_nhan_vat(
    nhan_vat_id: str,
    danh_sach_nv: list[dict[str, Any]] | None = None,
    env_cfg: dict[str, str] | None = None,
    rate_mac_dinh: str = "+0%",
    pitch_mac_dinh: str = MAC_DINH_PITCH,
    canh_nv: dict[str, Any] | None = None,
) -> tuple[str, str, str]:
    """
    Gan giong Edge TTS cho nhan vat trong canh doi thoai theo gioi tinh & do tuoi (v3.6):
    - Mascot Giao Su Pi (mascot_pi): khoa cung vi-VN-NamMinhNeural, rate='+10%', pitch='+0Hz'.
    - Nhan vat nu (gioiTinh='nu' hoac ten nu): vi-VN-HoaiMyNeural.
    - Nhan vat nam tre (vd Galois): vi-VN-NamMinhNeural, rate='+12%', pitch='+6Hz'.
    - Nhan vat nam lon tuoi / giao su (vd Fourier, Poisson): vi-VN-NamMinhNeural, rate='-2%', pitch='-7Hz'.
    - CAM TUYET DOI gan giong nu HoaiMyNeural cho nhan vat nam lich su.
    """
    cfg = env_cfg if env_cfg is not None else {}
    nv_sach = re.sub(r"[^a-zA-Z0-9_]+", "_", str(nhan_vat_id or "").strip().lower()).strip("_")

    # Mascot Giao Su Pi: khoa cung giong nguoi dan chuyen vi-VN-NamMinhNeural (+10%, +0Hz)
    if nv_sach in (ID_MASCOT_KENH, "giao_su_pi", "mascot"):
        return MAC_DINH_VOICE, MAC_DINH_RATE, MAC_DINH_PITCH

    # Tim thong tin nhan vat trong danhSachNhanVat
    nv_info: dict[str, Any] | None = None
    chi_so: int | None = None
    if isinstance(danh_sach_nv, list):
        for idx, item in enumerate(danh_sach_nv):
            if isinstance(item, dict) and str(item.get("id") or "").strip().lower() == str(nhan_vat_id or "").strip().lower():
                chi_so = idx
                nv_info = item
                break

    # Cho phep ghi de rieng theo ID qua .env: TTS_VOICE_NHAN_VAT_<ID>, TTS_RATE_NHAN_VAT_<ID>, TTS_PITCH_NHAN_VAT_<ID>
    if nv_sach:
        khoa_up = nv_sach.upper()
        env_v = cfg.get(f"TTS_VOICE_NHAN_VAT_{khoa_up}", "").strip()
        env_r = cfg.get(f"TTS_RATE_NHAN_VAT_{khoa_up}", "").strip()
        env_p = cfg.get(f"TTS_PITCH_NHAN_VAT_{khoa_up}", "").strip()
        if env_v or env_r or env_p:
            return (
                env_v or MAC_DINH_VOICE,
                env_r or MAC_DINH_RATE,
                env_p or MAC_DINH_PITCH,
            )

    gioi_tinh = xac_dinh_gioi_tinh_nhan_vat(nv_info, nhan_vat_id)
    nhom_tuoi = xac_dinh_nhom_tuoi_giong(nv_info, nhan_vat_id, canh_nv=canh_nv)

    if gioi_tinh == "nu":
        if nhom_tuoi == "tre":
            return MAC_DINH_VOICE_NU, "+8%", "+4Hz"
        if nhom_tuoi == "lon_tuoi":
            return MAC_DINH_VOICE_NU, "-2%", "-3Hz"
        return (
            HO_SO_GIONG_NU_MAC_DINH["voice"],
            HO_SO_GIONG_NU_MAC_DINH["rate"],
            HO_SO_GIONG_NU_MAC_DINH["pitch"],
        )

    # Nhan vat nam: KHOA vi-VN-NamMinhNeural, phan biet ro rang theo do tuoi & ho so
    if nhom_tuoi == "tre":
        return (
            HO_SO_GIONG_NAM_TRE["voice"],
            HO_SO_GIONG_NAM_TRE["rate"],
            HO_SO_GIONG_NAM_TRE["pitch"],
        )
    if nhom_tuoi == "lon_tuoi":
        return (
            HO_SO_GIONG_NAM_LON_TUOI["voice"],
            HO_SO_GIONG_NAM_LON_TUOI["rate"],
            HO_SO_GIONG_NAM_LON_TUOI["pitch"],
        )

    if chi_so is None:
        digest = hashlib.sha256((nv_sach or "nhan_vat").encode("utf-8")).digest()
        chi_so = digest[0] % len(HO_SO_GIONG_NHAN_VAT)

    ho_so = HO_SO_GIONG_NHAN_VAT[chi_so % len(HO_SO_GIONG_NHAN_VAT)]
    return ho_so["voice"], ho_so["rate"], ho_so["pitch"]


def tinh_nghi_nhip_hai_luot_thoai(
    luot_sau: dict[str, Any] | None,
    mac_dinh: float = NGHI_GIUA_LUOT_THOAI_GIAY,
) -> float:
    """
    Tinh khoang nghi nhip hai (0.25s-0.40s) giua 2 luot thoai:
    - Luot doi dap thuong: mac_dinh (0.30s).
    - Luot punchline / ca khia / quat thao / giat minh: 0.38s de tao nhip dien anh & hai duyen.
    """
    co_so = max(0.25, min(0.40, float(mac_dinh)))
    if not isinstance(luot_sau, dict):
        return round(co_so, 3)
    # Anime v4.0: khoang lang kich tinh 250-500ms do bien kich dat truoc cu twist / cau hai
    khoang_lang = chuan_hoa_khoang_lang_giay(luot_sau.get("khoangLangTruocMs"))
    if khoang_lang > 0:
        return round(khoang_lang, 3)
    kieu_bb = str(luot_sau.get("kieuBongBong") or "").strip().lower()
    bieu_cam = str(luot_sau.get("bieuCam") or "").strip().lower()
    if kieu_bb in ("ca_khia", "quat_thao") or bieu_cam in ("can_loi_mat_do", "ngac_nhien", "hoang_mang"):
        return round(max(co_so, min(0.40, NGHI_LUOT_THOAI_HAI_HUOC_GIAY)), 3)
    return round(co_so, 3)


def tinh_moc_va_rms_luot_thoai(
    luot_thoai_goc: list[dict[str, Any]],
    thoi_luong_luot: list[float],
    rms_luot: list[list[float]],
    fps: int = MAC_DINH_FPS,
    nghi_giua_luot: float = NGHI_GIUA_LUOT_THOAI_GIAY,
    dung_nhip_hai_dong: bool = False,
    nghi_dau_giay: float = 0.0,
) -> tuple[list[dict[str, Any]], list[float], float]:
    """
    Tinh batDauFrame / ketThucFrame chinh xac va mang RMS 30fps rieng cho tung luot thoai
    trong luotThoai[], dong thoi ghep mang RMS tong hop cua ca canh (co 0.0 o khoang nghi giua luot).
    Khi `dung_nhip_hai_dong=True`, chen khoang nghi nhip hai 0.25s-0.40s tuy bieu cam / kieu bong bong
    (hoac dung khoangLangTruocMs 250-500ms cua luot sau neu bien kich khai bao).
    `nghi_dau_giay` > 0: khoang lang dau canh (Anime v4.0) -> dich toan bo moc luot + RMS 0.0 dong bo.
    """
    fps_an_toan = max(1, int(fps))
    ket_qua_luot: list[dict[str, Any]] = []
    rms_tong: list[float] = []
    frame_hien_tai = 0
    tong_giay = 0.0
    nghi_dau_an_toan = max(0.0, float(nghi_dau_giay or 0.0))
    if nghi_dau_an_toan > 0:
        nghi_dau_frames = max(0, int(round(nghi_dau_an_toan * fps_an_toan)))
        rms_tong.extend([0.0] * nghi_dau_frames)
        frame_hien_tai += nghi_dau_frames
        tong_giay += nghi_dau_an_toan

    so_luot = len(luot_thoai_goc)
    for idx, luot in enumerate(luot_thoai_goc):
        dur = float(thoi_luong_luot[idx]) if idx < len(thoi_luong_luot) else 2.0
        if not math.isfinite(dur) or dur <= 0:
            dur = 2.0
        so_frame_luot = max(15, int(math.ceil(dur * fps_an_toan)))
        rms_raw = rms_luot[idx] if idx < len(rms_luot) else []
        rms_can = can_chinh_mang_rms(rms_raw, so_frame_luot) if rms_raw else [0.0] * so_frame_luot

        ban_sao = copy.deepcopy(luot)
        ban_sao["batDauFrame"] = int(frame_hien_tai)
        ban_sao["ketThucFrame"] = int(frame_hien_tai + so_frame_luot)
        if rms_raw:
            ban_sao["bienDoAmThanh"] = rms_can

        ket_qua_luot.append(ban_sao)
        rms_tong.extend(rms_can)
        frame_hien_tai += so_frame_luot
        tong_giay += dur

        if idx < so_luot - 1:
            nghi_buoc = (
                tinh_nghi_nhip_hai_luot_thoai(luot_thoai_goc[idx + 1], mac_dinh=nghi_giua_luot)
                if dung_nhip_hai_dong
                else max(0.0, float(nghi_giua_luot))
            )
            nghi_frames = max(0, int(round(nghi_buoc * fps_an_toan)))
            if nghi_frames > 0:
                rms_tong.extend([0.0] * nghi_frames)
                frame_hien_tai += nghi_frames
                tong_giay += nghi_buoc

    return ket_qua_luot, rms_tong, round(tong_giay, 4)


def ghep_audio_luot_thoai_ffmpeg(
    ds_file_mp3: list[Path],
    file_dich: Path,
    nghi_giua_luot_giay: float | list[float] = NGHI_GIUA_LUOT_THOAI_GIAY,
    nghi_dau_giay: float = 0.0,
) -> Path:
    """
    Ghep cac file MP3 cua tung luot thoai (co chen khoang lang nhip hai 0.25s-0.50s giua luot)
    thanh 1 file MP3 thong nhat cho canh bang ffmpeg. `nghi_dau_giay` > 0 chen khoang lang dau canh.
    """
    if not ds_file_mp3:
        raise ValueError("Danh sach file MP3 luot thoai rong.")
    file_dich.parent.mkdir(parents=True, exist_ok=True)
    nghi_dau_an_toan = max(0.0, float(nghi_dau_giay or 0.0))
    if len(ds_file_mp3) == 1 and nghi_dau_an_toan <= 0:
        file_dich.write_bytes(ds_file_mp3[0].read_bytes())
        return file_dich

    file_tam = file_dich.with_suffix(".concat.mp3")
    if file_tam.exists():
        try:
            file_tam.unlink()
        except OSError:
            pass

    cmd: list[str] = ["ffmpeg", "-y", "-v", "error"]
    for p in ds_file_mp3:
        cmd.extend(["-i", str(p)])

    filter_parts: list[str] = []
    concat_inputs: list[str] = []
    if nghi_dau_an_toan > 0:
        filter_parts.append(
            f"anullsrc=r=24000:cl=mono,atrim=0:{nghi_dau_an_toan:.3f},asetpts=PTS-STARTPTS[sdau]"
        )
        concat_inputs.append("[sdau]")
    for idx in range(len(ds_file_mp3)):
        filter_parts.append(f"[{idx}:a]aformat=sample_fmts=fltp:sample_rates=24000:channel_layouts=mono[a{idx}]")
        concat_inputs.append(f"[a{idx}]")
        if idx < len(ds_file_mp3) - 1:
            if isinstance(nghi_giua_luot_giay, (list, tuple)):
                nghi_s = max(0.0, float(nghi_giua_luot_giay[idx])) if idx < len(nghi_giua_luot_giay) else NGHI_GIUA_LUOT_THOAI_GIAY
            else:
                nghi_s = max(0.0, float(nghi_giua_luot_giay))
            if nghi_s > 0:
                filter_parts.append(
                    f"anullsrc=r=24000:cl=mono,atrim=0:{nghi_s:.3f},asetpts=PTS-STARTPTS[s{idx}]"
                )
                concat_inputs.append(f"[s{idx}]")

    n_seg = len(concat_inputs)
    filter_complex = ";".join(filter_parts) + f";{''.join(concat_inputs)}concat=n={n_seg}:v=0:a=1[aout]"
    cmd.extend(
        [
            "-filter_complex",
            filter_complex,
            "-map",
            "[aout]",
            "-c:a",
            "libmp3lame",
            "-q:a",
            "3",
            str(file_tam),
        ]
    )
    res = subprocess.run(cmd, capture_output=True, check=False)
    if res.returncode != 0 or not file_tam.exists() or file_tam.stat().st_size == 0:
        loi_str = res.stderr.decode("utf-8", errors="replace").strip() if res.stderr else ""
        if file_tam.exists():
            try:
                file_tam.unlink()
            except OSError:
                pass
        raise RuntimeError(f"Ghep audio luotThoai bang ffmpeg that bai cho {file_dich.name}: {loi_str}")

    file_tam.replace(file_dich)
    return file_dich


def co_loi_binh_hai_huoc(canh: dict[str, Any]) -> bool:
    """Kiem tra canh co bat KhungLoiBinhHaiHuoc (loiBinhHaiHuoc.noiDung) hay khong."""
    lb = canh.get("loiBinhHaiHuoc")
    return isinstance(lb, dict) and bool(str(lb.get("noiDung") or "").strip())


def xac_dinh_cau_hinh_tts_canh(
    canh: dict[str, Any],
    env_cfg: dict[str, str] | None = None,
    voice_mac_dinh: str | None = None,
    rate_mac_dinh: str = MAC_DINH_RATE,
    pitch_mac_dinh: str = MAC_DINH_PITCH,
    nghi_truoc_punchline: float = NGHI_TRUOC_PUNCHLINE_GIAY,
    danh_sach_nv: list[dict[str, Any]] | None = None,
    tam_trang_hoi: str | None = None,
    la_mo_dau_tap: bool = False,
) -> dict[str, Any]:
    """
    Xac dinh tron bo tham so TTS cho 1 canh theo chuan khoa giong & prosody v3.6:
    - kieuPhatNgon == 'dan_chuyen': KHOA CUNG vi-VN-NamMinhNeural + dieu bien prosody theo camXucGiong.
    - kieuPhatNgon == 'doi_thoai': phan giong theo gioi tinh / do tuoi nhan vat dang noi (cam HoaiMy cho nam).
    - nghiDauGiay > 0 truoc canh co KhungLoiBinhHaiHuoc / ngatNhacPunchline / vaiNoi='binh_luan_hai'.
    """
    kieu_phat_ngon = xac_dinh_kieu_phat_ngon(canh)
    cam_xuc = suy_luan_cam_xuc_giong(canh, tam_trang_hoi=tam_trang_hoi, la_mo_dau_tap=la_mo_dau_tap)
    vai_raw = str(canh.get("vaiNoi") or "").strip().lower()
    vai_hop_le = vai_raw if vai_raw in VAI_NOI_HOP_LE else ("nhan_vat" if kieu_phat_ngon in ("doi_thoai", "noi_tam") else "nguoi_dan")

    nguoi_noi_id = ""
    if kieu_phat_ngon in ("doi_thoai", "noi_tam"):
        nv_list = canh.get("nhanVat") if isinstance(canh.get("nhanVat"), list) else []
        nguoi_noi_id = str(canh.get("nguoiNoi") or canh.get("nguoiDangNoi") or "").strip()
        canh_nv_chon: dict[str, Any] | None = None
        if nguoi_noi_id:
            canh_nv_chon = next(
                (nv for nv in nv_list if isinstance(nv, dict) and str(nv.get("id") or "").strip() == nguoi_noi_id),
                None,
            )
        if canh_nv_chon is None:
            canh_nv_chon = next((nv for nv in nv_list if isinstance(nv, dict) and nv.get("dangNoi")), None)
        if canh_nv_chon is None and nv_list and isinstance(nv_list[0], dict):
            canh_nv_chon = nv_list[0]
        if not nguoi_noi_id and canh_nv_chon is not None:
            nguoi_noi_id = str(canh_nv_chon.get("id") or "").strip()

        if nguoi_noi_id:
            voice_c, rate_c, pitch_c = lay_cau_hinh_giong_nhan_vat(
                nhan_vat_id=nguoi_noi_id,
                danh_sach_nv=danh_sach_nv,
                env_cfg=env_cfg,
                canh_nv=canh_nv_chon,
            )
        else:
            voice_c, rate_c, pitch_c = lay_cau_hinh_giong_theo_vai(
                vai_noi="nhan_vat",
                env_cfg=env_cfg,
                voice_mac_dinh=voice_mac_dinh,
                rate_mac_dinh=rate_mac_dinh,
                pitch_mac_dinh=pitch_mac_dinh,
            )
    else:
        # Dan chuyen / Mascot Giao Su Pi: KHOA CUNG vi-VN-NamMinhNeural + prosody cam xuc
        voice_c, rate_c, pitch_c = lay_cau_hinh_giong_theo_vai(
            vai_noi=vai_hop_le if vai_hop_le in ("nguoi_dan", "binh_luan_hai") else "nguoi_dan",
            env_cfg=env_cfg,
            voice_mac_dinh=voice_mac_dinh,
            rate_mac_dinh=rate_mac_dinh,
            pitch_mac_dinh=pitch_mac_dinh,
            cam_xuc=cam_xuc,
        )

    # Voice Cast Engine Anime v4.0: chi kich hoat khi kich ban khai bao hoSoGiong (canh hoac danhSachNhanVat)
    ho_so_giong = chon_ho_so_giong(
        nhan_vat_id=nguoi_noi_id if kieu_phat_ngon in ("doi_thoai", "noi_tam") else "",
        ho_so_khai_bao=canh.get("hoSoGiong"),
        danh_sach_nv=danh_sach_nv,
    )
    bo_loc_am_sac = ""
    if ho_so_giong:
        cfg_cast = lay_ho_so_giong_anime(ho_so_giong, cam_xuc=cam_xuc)
        if cfg_cast is not None:
            voice_c, rate_c, pitch_c = cfg_cast["voice"], cfg_cast["rate"], cfg_cast["pitch"]
            bo_loc_am_sac = cfg_cast.get("boLoc", "")
    bo_loc_am_sac = tao_chuoi_bo_loc_giong(bo_loc_am_sac, kieu_phat_ngon)

    can_nghi_punchline = co_loi_binh_hai_huoc(canh) or vai_hop_le == "binh_luan_hai" or bool(canh.get("ngatNhacPunchline"))
    nghi_dau = round(max(0.0, float(nghi_truoc_punchline)), 3) if can_nghi_punchline else 0.0
    # Nhip tho phim: khoangLangTruocMs 250-500ms truoc cu twist / cau hai (lay muc lon hon)
    nghi_dau = round(max(nghi_dau, chuan_hoa_khoang_lang_giay(canh.get("khoangLangTruocMs"))), 3)
    return {
        "vaiNoi": vai_hop_le,
        "kieuPhatNgon": kieu_phat_ngon,
        "camXucGiong": cam_xuc,
        "voice": voice_c,
        "rate": rate_c,
        "pitch": pitch_c,
        "nghiDauGiay": nghi_dau,
        "hoSoGiong": ho_so_giong or "",
        "boLocAmSac": bo_loc_am_sac,
    }


def bam_noi_dung_tts(
    van_ban_doc: str,
    voice: str,
    rate: str = "+0%",
    pitch: str = "+0Hz",
    nghi_dau_giay: float = 0.0,
    bo_loc_am_sac: str = "",
) -> str:
    """Tinh SHA-256 cho bo (giong, toc do, cao do, khoang nghi punchline, bo loc am sac, van ban da chuan hoa)."""
    if nghi_dau_giay and nghi_dau_giay > 0:
        payload_str = f"{voice}|{rate}|{pitch}|delay={nghi_dau_giay:.2f}|{van_ban_doc}"
    else:
        payload_str = f"{voice}|{rate}|{pitch}|{van_ban_doc}"
    if bo_loc_am_sac:
        payload_str += f"|af={bo_loc_am_sac}"
    return hashlib.sha256(payload_str.encode("utf-8")).hexdigest()


def lay_ds_ten_nhan_vat(du_lieu: dict[str, Any]) -> list[str]:
    """Danh sach ten hien thi cua nhan vat (de cat tien to "Ten: " khoi phu de/TTS)."""
    ds: list[str] = []
    for nv in du_lieu.get("danhSachNhanVat") or []:
        if not isinstance(nv, dict):
            continue
        for khoa in ("ten", "tenHienThi", "tenDayDu"):
            ten = str(nv.get(khoa) or "").strip()
            if ten and ten not in ds:
                ds.append(ten)
    return ds


def lam_sach_van_ban_hien_thi_kich_ban(du_lieu: dict[str, Any]) -> int:
    """
    v3.7: Chuan hoa tai cho moi chuoi HIEN THI (loiThoai, luotThoai[].noiDung, bongBongThoai, phuDe[]):
    cat tien to ten nhan vat "Joan Clarke: " va khoi phuc chu so chuan ("năm một nghìn chín trăm năm mươi"
    -> "năm 1950", "một hai ba bốn năm sáu" -> "123456"). Tra ve so chuoi da sua.
    """
    ds_ten = lay_ds_ten_nhan_vat(du_lieu)
    so_sua = 0

    def _sach(v: Any) -> Any:
        nonlocal so_sua
        if not isinstance(v, str) or not v.strip():
            return v
        moi = tao_phu_de_hien_thi(v, ds_ten)
        if moi != re.sub(r"\s+", " ", v).strip():
            so_sua += 1
        return moi or v

    for ch in du_lieu.get("chuong") or []:
        if not isinstance(ch, dict):
            continue
        for canh in ch.get("canh") or []:
            if not isinstance(canh, dict):
                continue
            if isinstance(canh.get("loiThoai"), str):
                canh["loiThoai"] = _sach(canh["loiThoai"])
            if isinstance(canh.get("phuDe"), list):
                canh["phuDe"] = [_sach(d) for d in canh["phuDe"] if isinstance(d, str) and d.strip()]
            for lt in canh.get("luotThoai") or []:
                if isinstance(lt, dict) and isinstance(lt.get("noiDung"), str):
                    lt["noiDung"] = _sach(lt["noiDung"])
            for nv in canh.get("nhanVat") or []:
                if isinstance(nv, dict) and isinstance(nv.get("bongBongThoai"), str):
                    nv["bongBongThoai"] = _sach(nv["bongBongThoai"])
    return so_sua


def chia_phu_de(loi_thoai: str, max_ky_tu: int = 86) -> list[str]:
    """Chia loi thoai thanh cac dong phu de gon dep cho khung hinh 16:9."""
    sach = re.sub(r"\s+", " ", (loi_thoai or "").strip())
    if not sach:
        return []
    if len(sach) <= max_ky_tu:
        return [sach]

    # Uu tien tach theo cau / ve cau (. ! ? ; : —)
    cac_cau = [c.strip() for c in re.split(r"(?<=[.!?;:])\s+|\s+—\s+", sach) if c.strip()]
    ket_qua: list[str] = []

    def _cat_theo_tu(doan: str) -> list[str]:
        if len(doan) <= max_ky_tu:
            return [doan]
        # Thu tach theo dau phay truoc neu hop ly
        ve_phay = [v.strip() for v in re.split(r"(?<=,)\s+", doan) if v.strip()]
        if len(ve_phay) > 1 and all(len(v) <= max_ky_tu for v in ve_phay):
            gom: list[str] = []
            buf = ""
            for v in ve_phay:
                if not buf:
                    buf = v
                elif len(buf) + 1 + len(v) <= max_ky_tu:
                    buf = f"{buf} {v}"
                else:
                    gom.append(buf)
                    buf = v
            if buf:
                gom.append(buf)
            return gom

        tu_list = doan.split(" ")
        dong_list: list[str] = []
        buf = ""
        for tu in tu_list:
            if not buf:
                buf = tu
            elif len(buf) + 1 + len(tu) <= max_ky_tu:
                buf = f"{buf} {tu}"
            else:
                dong_list.append(buf)
                buf = tu
        if buf:
            dong_list.append(buf)
        return dong_list

    for cau in cac_cau:
        for manh in _cat_theo_tu(cau):
            if ket_qua and len(ket_qua[-1]) + 1 + len(manh) <= max_ky_tu:
                ket_qua[-1] = f"{ket_qua[-1]} {manh}"
            else:
                ket_qua.append(manh)

    return ket_qua


def dinh_dang_thoi_gian_srt(giay: float) -> str:
    """Dinh dang moc thoi gian (giay) sang chuan SubRip HH:MM:SS,mmm."""
    tong_ms = max(0, int(round(float(giay) * 1000.0)))
    gio = tong_ms // 3_600_000
    phut = (tong_ms % 3_600_000) // 60_000
    s = (tong_ms % 60_000) // 1000
    ms = tong_ms % 1000
    return f"{gio:02d}:{phut:02d}:{s:02d},{ms:03d}"


def ngat_dong_phu_de_srt(van_ban: str, max_ky_tu_dong: int = 44) -> str:
    """Ngat 1 cue phu de thanh 1-2 dong can doi, gon de doc tren YouTube."""
    sach = re.sub(r"\s+", " ", (van_ban or "").strip())
    if not sach or len(sach) <= max_ky_tu_dong:
        return sach

    tu_list = sach.split(" ")
    if len(tu_list) < 2:
        return sach

    # Tim diem ngat gan giua nhat de 2 dong can doi, khong lech qua dai
    muc_tieu = len(sach) / 2.0
    chon_idx = 1
    do_lech_tot = float("inf")
    for idx in range(1, len(tu_list)):
        d1 = " ".join(tu_list[:idx])
        d2 = " ".join(tu_list[idx:])
        lech = abs(len(d1) - muc_tieu)
        # Uu tien nhe khi ca hai dong <= max_ky_tu_dong
        phat = 0.0 if (len(d1) <= max_ky_tu_dong and len(d2) <= max_ky_tu_dong) else 25.0
        diem = lech + phat
        if diem < do_lech_tot:
            do_lech_tot = diem
            chon_idx = idx

    return " ".join(tu_list[:chon_idx]) + "\n" + " ".join(tu_list[chon_idx:])


def tao_noi_dung_srt(
    du_lieu: dict[str, Any],
    fps: int = MAC_DINH_FPS,
    max_ky_tu_dong: int = 44,
) -> str:
    """
    Xuat noi dung phu de chuan SubRip (.srt) tu moc thoi gian 30fps (tuFrame/denFrame)
    va danh sach phuDe[] da chia san trong du_lieu_render.json.
    """
    fps_an_toan = max(1, int(fps))
    khoi_srt: list[str] = []
    stt = 1
    moc_cuoi_ms = 0

    for ch in du_lieu.get("chuong") or []:
        for canh in ch.get("canh") or []:
            tu_frame = int(canh.get("tuFrame", 0))
            den_frame = int(canh.get("denFrame", tu_frame))
            if den_frame <= tu_frame:
                continue

            # Uu tien moc chinh xac tung luot thoai neu canh co luotThoai[] (giu nguyen chu goc dep cho SRT)
            luot_thoai = canh.get("luotThoai")
            if isinstance(luot_thoai, list) and any(
                isinstance(lt, dict)
                and str(lt.get("noiDung") or "").strip()
                and isinstance(lt.get("batDauFrame"), int)
                and isinstance(lt.get("ketThucFrame"), int)
                and int(lt["ketThucFrame"]) > int(lt["batDauFrame"])
                for lt in luot_thoai
            ):
                for lt in luot_thoai:
                    if not isinstance(lt, dict):
                        continue
                    nd_lt = tao_phu_de_hien_thi(str(lt.get("noiDung") or ""))
                    if not nd_lt:
                        continue
                    bd_f = tu_frame + max(0, int(lt.get("batDauFrame") or 0))
                    kt_f = min(den_frame, tu_frame + max(int(lt.get("batDauFrame") or 0) + 1, int(lt.get("ketThucFrame") or 0)))
                    s_ms = max(moc_cuoi_ms, int(round((bd_f / float(fps_an_toan)) * 1000.0)))
                    e_ms = int(round((kt_f / float(fps_an_toan)) * 1000.0))
                    if e_ms <= s_ms:
                        e_ms = s_ms + 300
                    noi_dung_cue = ngat_dong_phu_de_srt(nd_lt, max_ky_tu_dong=max_ky_tu_dong)
                    khoi_srt.append(
                        f"{stt}\n"
                        f"{dinh_dang_thoi_gian_srt(s_ms / 1000.0)} --> {dinh_dang_thoi_gian_srt(e_ms / 1000.0)}\n"
                        f"{noi_dung_cue}"
                    )
                    stt += 1
                    moc_cuoi_ms = max(moc_cuoi_ms, e_ms)
                continue

            ds_dong = canh.get("phuDe") if isinstance(canh.get("phuDe"), list) else []
            ds_dong = [tao_phu_de_hien_thi(str(d)) for d in ds_dong if str(d).strip()]
            ds_dong = [d for d in ds_dong if d]
            if not ds_dong:
                ds_dong = chia_phu_de(str(canh.get("loiThoai") or ""))
            if not ds_dong:
                continue

            bat_dau_ms = max(moc_cuoi_ms, int(round((tu_frame / float(fps_an_toan)) * 1000.0)))
            ket_thuc_ms = int(round((den_frame / float(fps_an_toan)) * 1000.0))

            # Dich nhe diem bat dau neu canh co khoang nghi punchline o dau MP3
            nghi_dau = float(canh.get("nghiDauGiay") or 0.0)
            if nghi_dau > 0 and (ket_thuc_ms - bat_dau_ms) > int(nghi_dau * 1000) + 500:
                bat_dau_ms += int(round(nghi_dau * 1000.0))

            if ket_thuc_ms <= bat_dau_ms:
                ket_thuc_ms = bat_dau_ms + 300

            tong_ms_canh = ket_thuc_ms - bat_dau_ms
            trong_so = [max(1, len(d)) for d in ds_dong]
            tong_ts = float(sum(trong_so))

            con_tro_ms = bat_dau_ms
            for idx, dong in enumerate(ds_dong):
                if idx == len(ds_dong) - 1:
                    end_ms = ket_thuc_ms
                else:
                    phan_ms = max(250, int(round(tong_ms_canh * (trong_so[idx] / tong_ts))))
                    con_lai_toi_thieu = (len(ds_dong) - 1 - idx) * 200
                    end_ms = min(ket_thuc_ms - con_lai_toi_thieu, con_tro_ms + phan_ms)
                    if end_ms <= con_tro_ms:
                        end_ms = con_tro_ms + 200

                noi_dung_cue = ngat_dong_phu_de_srt(dong, max_ky_tu_dong=max_ky_tu_dong)
                khoi_srt.append(
                    f"{stt}\n"
                    f"{dinh_dang_thoi_gian_srt(con_tro_ms / 1000.0)} --> {dinh_dang_thoi_gian_srt(end_ms / 1000.0)}\n"
                    f"{noi_dung_cue}"
                )
                stt += 1
                con_tro_ms = end_ms
                moc_cuoi_ms = max(moc_cuoi_ms, end_ms)

    return ("\n\n".join(khoi_srt) + "\n") if khoi_srt else ""


def xuat_file_srt(
    du_lieu: dict[str, Any],
    duong_dan_xuat: Path,
    fps: int = MAC_DINH_FPS,
    max_ky_tu_dong: int = 44,
) -> Path:
    """Ghi tep phu de chuan SubRip (.srt) ma hoa UTF-8, xuong dong LF."""
    noi_dung = tao_noi_dung_srt(du_lieu, fps=fps, max_ky_tu_dong=max_ky_tu_dong)
    duong_dan_xuat.parent.mkdir(parents=True, exist_ok=True)
    duong_dan_xuat.write_text(noi_dung, encoding="utf-8", newline="\n")
    return duong_dan_xuat


def do_thoi_luong_ffprobe(duong_dan_audio: Path) -> float:
    """Do thoi luong chinh xac (giay) cua file audio bang ffprobe."""
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(duong_dan_audio),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", check=False)
    if res.returncode != 0:
        raise RuntimeError(
            f"ffprobe that bai cho {duong_dan_audio}: {res.stderr.strip() or res.stdout.strip()}"
        )
    try:
        giay = float(res.stdout.strip())
        if not math.isfinite(giay) or giay <= 0:
            raise ValueError(f"Gia tri duration khong hop le: {res.stdout!r}")
        return giay
    except ValueError as err:
        raise RuntimeError(f"Khong doc duoc thoi luong tu ffprobe cho {duong_dan_audio}: {err}") from err


def tinh_bien_do_rms_tu_pcm(
    pcm_bytes: bytes,
    sample_rate: int = RMS_SAMPLE_RATE,
    fps: int = MAC_DINH_FPS,
    tong_frames: int | None = None,
) -> list[float]:
    """
    Tinh mang bien do RMS chuan hoa [0.0..1.0] (lam tron 2 chu so thap phan) theo tung frame
    tu du lieu PCM s16le mono (16-bit signed little-endian).
    """
    if sample_rate <= 0 or fps <= 0:
        raise ValueError("sample_rate va fps phai lon hon 0.")

    so_byte_chan = len(pcm_bytes) - (len(pcm_bytes) % 2)
    samples = array.array("h")
    if so_byte_chan > 0:
        samples.frombytes(pcm_bytes[:so_byte_chan])
        if sys.byteorder != "little":
            samples.byteswap()

    so_mau = len(samples)
    if so_mau == 0:
        return [0.0] * max(0, tong_frames or 0)

    so_frame_audio = max(1, int(math.ceil((so_mau / float(sample_rate)) * fps)))
    so_frame = tong_frames if (tong_frames is not None and tong_frames > 0) else so_frame_audio

    rms_tho: list[float] = []
    for i in range(so_frame):
        bat_dau = int(round(i * sample_rate / float(fps)))
        ket_thuc = int(round((i + 1) * sample_rate / float(fps)))
        if bat_dau >= so_mau or ket_thuc <= bat_dau:
            rms_tho.append(0.0)
            continue
        ket_thuc = min(so_mau, ket_thuc)
        tong_bp = 0
        for s in samples[bat_dau:ket_thuc]:
            tong_bp += s * s
        rms = math.sqrt(tong_bp / float(ket_thuc - bat_dau)) / 32768.0
        rms_tho.append(rms)

    max_rms = max(rms_tho) if rms_tho else 0.0
    if max_rms < RMS_NGUONG_IM_LANG:
        return [0.0] * so_frame

    hoat_dong = sorted(r for r in rms_tho if r >= RMS_NGUONG_IM_LANG)
    idx_p95 = min(len(hoat_dong) - 1, int(0.95 * (len(hoat_dong) - 1)))
    p95 = hoat_dong[idx_p95] if hoat_dong else max_rms
    dinh_chuan = max(p95, max_rms * 0.65, RMS_SAN_CHUAN_HOA)
    mau_so = max(1e-6, dinh_chuan - RMS_NGUONG_IM_LANG)

    ket_qua: list[float] = []
    for r in rms_tho:
        if r < RMS_NGUONG_IM_LANG:
            ket_qua.append(0.0)
        else:
            val = min(1.0, max(0.0, (r - RMS_NGUONG_IM_LANG) / mau_so))
            ket_qua.append(round(val**0.85, 2))
    return ket_qua


def _la_tep_audio_giai_ma_duoc(duong_dan_audio: Path) -> bool:
    """Kiem tra nhanh header tep audio (khong goi ffmpeg) de tranh log nhieu voi fixture gia/tep hong."""
    try:
        with open(duong_dan_audio, "rb") as fh:
            dau = fh.read(12)
    except OSError:
        return False
    if len(dau) < 4:
        return False
    if dau[:3] == b"ID3":
        return True
    if dau[0] == 0xFF and (dau[1] & 0xE0) == 0xE0:  # MPEG audio frame sync
        return True
    if dau[:4] in (b"RIFF", b"OggS", b"fLaC"):
        return True
    return len(dau) >= 8 and dau[4:8] == b"ftyp"  # MP4/M4A


def trich_xuat_bien_do_rms(
    duong_dan_audio: Path,
    fps: int = MAC_DINH_FPS,
    tong_frames: int | None = None,
    sample_rate: int = RMS_SAMPLE_RATE,
) -> list[float]:
    """
    Giai ma file audio thanh PCM s16le 16kHz mono bang ffmpeg roi tinh mang bien do RMS [0.0..1.0] theo tung frame.
    Tra ve [] an toan neu file khong giai ma duoc (de frontend tu dong fallback lip-sync tat dinh).
    """
    if not _la_tep_audio_giai_ma_duoc(duong_dan_audio):
        # Fixture test (vd b"FAKE_MP3_...") hoac tep hong: bo qua ffmpeg de log CI sach, 1 dong ro rang
        print(
            f"[RMS][BO QUA] {duong_dan_audio.name}: khong phai tep audio hop le "
            "(thieu header ID3/MPEG/RIFF/OGG/FLAC/MP4) -> fallback lip-sync tat dinh."
        )
        return []
    cmd = [
        "ffmpeg",
        "-v",
        "error",
        "-i",
        str(duong_dan_audio),
        "-f",
        "s16le",
        "-ac",
        "1",
        "-ar",
        str(sample_rate),
        "-",
    ]
    res = subprocess.run(cmd, capture_output=True, check=False)
    if res.returncode != 0 or not res.stdout:
        loi_str = res.stderr.decode("utf-8", errors="replace").strip() if res.stderr else ""
        dong_dau = next((d.strip() for d in loi_str.splitlines() if d.strip()), "")
        print(
            f"[CANH BAO] Khong trich xuat duoc RMS cho {duong_dan_audio.name}: "
            f"{dong_dau[:200] or 'khong co du lieu PCM'}"
        )
        return []
    return tinh_bien_do_rms_tu_pcm(
        res.stdout,
        sample_rate=sample_rate,
        fps=fps,
        tong_frames=tong_frames,
    )


def can_chinh_mang_rms(bien_do: list[float], so_frame: int) -> list[float]:
    """Can chinh mang RMS khop dung so_frame cua canh (phan nghi cuoi canh duoc dem bang 0.0)."""
    if so_frame <= 0:
        return []
    sach = [round(min(1.0, max(0.0, float(v))), 2) for v in bien_do[:so_frame]]
    if len(sach) < so_frame:
        sach.extend([0.0] * (so_frame - len(sach)))
    return sach


def _dieu_chinh_moc_noi_bo_canh(canh: dict[str, Any], tong_frame_canh: int, fps: int = MAC_DINH_FPS) -> None:
    """Dam bao tuFrame/thoiLuong cua hieu ung, cong thuc & cauHoiTuongTac nam gon trong thoi luong canh."""
    gioi_han_bat_dau = max(0, tong_frame_canh - 20)
    fps_an_toan = max(1, int(fps))

    if isinstance(canh.get("hieuUngHoatHinh"), list):
        for hu in canh["hieuUngHoatHinh"]:
            tu = min(int(hu.get("tuFrame", 0)), gioi_han_bat_dau)
            hu["tuFrame"] = max(0, tu)
            con_lai = max(15, tong_frame_canh - hu["tuFrame"])
            hu["thoiLuong"] = min(int(hu.get("thoiLuong", 75)), con_lai)

    if isinstance(canh.get("loiBinhHaiHuoc"), dict) and "tuFrame" in canh["loiBinhHaiHuoc"]:
        canh["loiBinhHaiHuoc"]["tuFrame"] = min(
            max(0, int(canh["loiBinhHaiHuoc"]["tuFrame"])),
            gioi_han_bat_dau,
        )

    if isinstance(canh.get("congThucLatex"), list) and canh["congThucLatex"]:
        so_ct = len(canh["congThucLatex"])
        buoc = max(15, min(40, (tong_frame_canh - 30) // max(1, so_ct)))
        for idx, ct in enumerate(canh["congThucLatex"]):
            mac_dinh = idx * buoc
            tu = int(ct.get("tuFrame", mac_dinh))
            if tu > gioi_han_bat_dau:
                tu = min(gioi_han_bat_dau, mac_dinh)
            ct["tuFrame"] = max(0, tu)

    # Dam bao canh tuong_tac_khan_gia luon giu it nhat 2.5-3s cuoi canh de hien "DAP AN CHINH XAC"
    chtt = canh.get("cauHoiTuongTac")
    if isinstance(chtt, dict) and str(chtt.get("cauHoi") or "").strip():
        dem_nguoc_giay = max(1, int(chtt.get("thoiGianDemNguocGiay") or 3))
        so_frame_dem = dem_nguoc_giay * fps_an_toan
        min_dap_an_frames = min(
            int(round(tong_frame_canh * 0.55)),
            int(round(THOI_GIAN_HIEN_DAP_AN_TOI_THIEU_GIAY * fps_an_toan)),
        )
        max_hien_dap_an = max(1, tong_frame_canh - min_dap_an_frames)
        bd_raw = chtt.get("batDauDemNguocFrame")
        bat_dau = (
            max(0, int(bd_raw))
            if isinstance(bd_raw, int) and not isinstance(bd_raw, bool)
            else min(24, max(0, max_hien_dap_an - so_frame_dem))
        )
        hd_raw = chtt.get("hienDapAnTuFrame")
        hien_dap_an = (
            max(bat_dau + 1, int(hd_raw))
            if isinstance(hd_raw, int) and not isinstance(hd_raw, bool)
            else (bat_dau + so_frame_dem)
        )
        if hien_dap_an > max_hien_dap_an:
            hien_dap_an = max_hien_dap_an
            bat_dau = max(0, min(bat_dau, hien_dap_an - so_frame_dem))
            if bat_dau >= hien_dap_an:
                bat_dau = max(0, hien_dap_an - max(15, so_frame_dem // 2))
        chtt["batDauDemNguocFrame"] = int(bat_dau)
        chtt["hienDapAnTuFrame"] = int(hien_dap_an)


def chuan_hoa_bo_cuc_ket_thuc(du_lieu: dict[str, Any]) -> int:
    """
    Chi cho phep boCuc='ket_thuc' o dung canh cuoi cung cua hoi cuoi cung toan tap.
    Moi canh o cac hoi giua bi gan nham boCuc='ket_thuc' se tu dong doi thanh 'ke_chuyen'
    de khong hien thi nham banner 'CAM ON BAN DA THEO DOI!'.
    """
    tat_ca_canh = [
        canh
        for ch in (du_lieu.get("chuong") or [])
        if isinstance(ch, dict)
        for canh in (ch.get("canh") or [])
        if isinstance(canh, dict)
    ]
    if not tat_ca_canh:
        return 0
    da_sua = 0
    for idx, canh in enumerate(tat_ca_canh):
        la_canh_cuoi_toan_tap = idx == len(tat_ca_canh) - 1
        if not la_canh_cuoi_toan_tap and canh.get("boCuc") == "ket_thuc":
            canh["boCuc"] = "ke_chuyen"
            da_sua += 1
    return da_sua


def kiem_tra_lien_mach_khung_hinh(du_lieu: dict[str, Any]) -> list[str]:
    """
    Kiem tra toan bo cac canh noi tiep lien mach tu frame 0 den frame cuoi (khong gap frame, khong chong de).
    Tra ve danh sach mo ta loi (rong neu hop le 100%).
    """
    loi: list[str] = []
    tat_ca_canh = [
        canh
        for ch in (du_lieu.get("chuong") or [])
        if isinstance(ch, dict)
        for canh in (ch.get("canh") or [])
        if isinstance(canh, dict)
    ]
    if not tat_ca_canh:
        return ["Khong co canh nao trong du lieu video."]

    frame_truoc = 0
    for idx, canh in enumerate(tat_ca_canh):
        cid = str(canh.get("id") or f"canh_{idx + 1:03d}")
        tu = canh.get("tuFrame")
        den = canh.get("denFrame")
        if not isinstance(tu, int) or isinstance(tu, bool) or not isinstance(den, int) or isinstance(den, bool):
            loi.append(f"[{cid}] tuFrame/denFrame phai la so nguyen (hien tai: {tu!r}, {den!r}).")
            continue
        if den <= tu:
            loi.append(f"[{cid}] denFrame ({den}) phai lon hon tuFrame ({tu}).")
        if idx == 0 and tu != 0:
            loi.append(f"[{cid}] Canh dau tien phai bat dau tu frame 0 (hien tai: {tu}).")
        elif idx > 0 and tu > frame_truoc:
            loi.append(f"[{cid}] Phat hien gap frame giua canh truoc ({frame_truoc}) va {cid} ({tu}).")
        elif idx > 0 and tu < frame_truoc:
            loi.append(f"[{cid}] Phat hien chong de frame tai {cid} ({tu} < {frame_truoc}).")
        frame_truoc = den

    return loi


DAU_HIEU_HARDCODE_PYTHAGORAS: tuple[str, ...] = (
    "~530 tcn",
    "~500 tcn",
    "trường phái pythagoras",
    "hippasus",
    "giả sử √2 = p/q",
    "mâu thuẫn! ⇒ √2 vô tỉ",
    "√2 ≈ 1.4142",
    "y = f(x) • đạo hàm & diện tích ∫",
)


def kiem_tra_ro_ri_pythagoras(
    du_lieu: dict[str, Any],
    la_tap_pythagoras: bool | None = None,
) -> list[str]:
    """
    Phat hien ngay neu du lieu hardcode cua tap Pythagoras lot vao 1 tap phim khac
    (trong mocThoiGian, minhHoaToan hoac tieuDeNho/congThuc).
    """
    if la_tap_pythagoras is None:
        tieu_de_chung = f"{du_lieu.get('tieuDe', '')} {du_lieu.get('chuDe', '')}".lower()
        la_tap_pythagoras = any(k in tieu_de_chung for k in ("pythagoras", "py-ta-go", "hippasus"))

    if la_tap_pythagoras:
        return []

    loi: list[str] = []
    for ch in du_lieu.get("chuong") or []:
        if not isinstance(ch, dict):
            continue
        for canh in ch.get("canh") or []:
            if not isinstance(canh, dict):
                continue
            cid = str(canh.get("id") or "?")
            cac_truong_kiem_tra = [
                ("mocThoiGian", canh.get("mocThoiGian")),
                ("minhHoaToan", canh.get("minhHoaToan")),
            ]
            for ten_truong, gia_tri in cac_truong_kiem_tra:
                if not gia_tri:
                    continue
                chuoi_low = json.dumps(gia_tri, ensure_ascii=False).lower()
                for dau_hieu in DAU_HIEU_HARDCODE_PYTHAGORAS:
                    if dau_hieu in chuoi_low:
                        loi.append(
                            f"[{cid}] Phat hien du lieu hardcode Pythagoras ('{dau_hieu}') "
                            f"lot vao truong '{ten_truong}' cua tap khac!"
                        )
    return loi


def tinh_toan_khung_hinh(
    du_lieu: dict[str, Any],
    thoi_luong_theo_canh: dict[str, float],
    slug: str,
    fps: int = MAC_DINH_FPS,
    nghi_giua_canh: float = NGHI_GIUA_CANH_GIAY,
    nghi_chuyen_hoi: float = NGHI_CHUYEN_HOI_GIAY,
    bien_do_theo_canh: dict[str, list[float]] | None = None,
    nghi_dau_theo_canh: dict[str, float] | None = None,
    luot_thoai_theo_canh: dict[str, list[dict[str, Any]]] | None = None,
) -> tuple[dict[str, Any], dict[str, Any]]:
    """
    Tinh tuFrame/denFrame lien mach o 30fps, gan audioSrc, cap nhat luotThoai[] (batDauFrame/ketThucFrame/RMS)
    va chia phuDe[] giu nguyen chu goc dep.
    Dam bao khong bao gio co gap frame va chi canh cuoi hoi cuoi moi duoc dung boCuc='ket_thuc'.
    Tra ve (du_lieu_render, thong_ke).
    """
    ket_qua = copy.deepcopy(du_lieu)
    so_ket_thuc_sua = chuan_hoa_bo_cuc_ket_thuc(ket_qua)
    ds_chuong = ket_qua.get("chuong") or []

    frame_hien_tai = 0
    tong_audio_giay = 0.0
    tong_canh = 0
    thong_ke_chuong: list[dict[str, Any]] = []

    for idx_ch, ch in enumerate(ds_chuong):
        ds_canh = ch.get("canh") or []
        frame_bat_dau_ch = frame_hien_tai
        for idx_c, canh in enumerate(ds_canh):
            canh_id = str(canh["id"])
            audio_giay = float(thoi_luong_theo_canh.get(canh_id, 4.0))
            if not math.isfinite(audio_giay) or audio_giay <= 0:
                audio_giay = 4.0
            la_cuoi_chuong = idx_c == len(ds_canh) - 1
            co_chuong_sau = idx_ch < len(ds_chuong) - 1
            khoang_nghi = nghi_chuyen_hoi if (la_cuoi_chuong and co_chuong_sau) else nghi_giua_canh

            tong_giay_canh = audio_giay + khoang_nghi
            so_frame = max(30, int(math.ceil(tong_giay_canh * fps)))

            if luot_thoai_theo_canh and luot_thoai_theo_canh.get(canh_id):
                ds_luot = copy.deepcopy(luot_thoai_theo_canh[canh_id])
                canh["luotThoai"] = ds_luot
                max_kt = max((int(lt.get("ketThucFrame") or 0) for lt in ds_luot), default=0)
                if max_kt > 0:
                    so_frame = max(so_frame, max_kt + int(math.ceil(khoang_nghi * fps)))

            # Dam bao canh tuong_tac_khan_gia co du thoi luong cho dem nguoc + >= 2.8-3s hien "DAP AN CHINH XAC"
            chtt = canh.get("cauHoiTuongTac")
            if (
                str(canh.get("loaiCanh") or "") == "tuong_tac_khan_gia"
                or (isinstance(chtt, dict) and str(chtt.get("cauHoi") or "").strip())
            ):
                dem_nguoc_giay = max(1, int((chtt or {}).get("thoiGianDemNguocGiay") or 3))
                bd_dem = (
                    max(0, int(chtt["batDauDemNguocFrame"]))
                    if isinstance(chtt, dict)
                    and isinstance(chtt.get("batDauDemNguocFrame"), int)
                    and not isinstance(chtt.get("batDauDemNguocFrame"), bool)
                    else min(24, int(round(0.7 * fps)))
                )
                so_frame_toi_thieu_tt = bd_dem + int(
                    math.ceil((dem_nguoc_giay + THOI_GIAN_HIEN_DAP_AN_TOI_THIEU_GIAY) * fps)
                )
                hd_raw_t = (
                    int(chtt["hienDapAnTuFrame"])
                    if isinstance(chtt, dict)
                    and isinstance(chtt.get("hienDapAnTuFrame"), int)
                    and not isinstance(chtt.get("hienDapAnTuFrame"), bool)
                    else (bd_dem + dem_nguoc_giay * fps)
                )
                so_frame_toi_thieu_tt = max(
                    so_frame_toi_thieu_tt,
                    hd_raw_t + int(math.ceil(THOI_GIAN_HIEN_DAP_AN_TOI_THIEU_GIAY * fps)),
                )
                so_frame = max(so_frame, so_frame_toi_thieu_tt)

            canh["tuFrame"] = int(frame_hien_tai)
            canh["denFrame"] = int(frame_hien_tai + so_frame)
            canh["audioSrc"] = f"audio/{slug}/{canh_id}.mp3"

            if bien_do_theo_canh and bien_do_theo_canh.get(canh_id):
                canh["bienDoAmThanh"] = can_chinh_mang_rms(bien_do_theo_canh[canh_id], so_frame)

            if nghi_dau_theo_canh and nghi_dau_theo_canh.get(canh_id, 0.0) > 0:
                canh["nghiDauGiay"] = round(float(nghi_dau_theo_canh[canh_id]), 3)

            # Giu nguyen chinh ta goc dep cho phuDe[] tren man hinh & .srt
            if isinstance(canh.get("luotThoai"), list) and canh["luotThoai"]:
                dong_tu_luot = [
                    tao_phu_de_hien_thi(str(lt.get("noiDung") or ""))
                    for lt in canh["luotThoai"]
                    if isinstance(lt, dict) and str(lt.get("noiDung") or "").strip()
                ]
                dong_tu_luot = [d for d in dong_tu_luot if d]
                canh["phuDe"] = dong_tu_luot or chia_phu_de(tao_phu_de_hien_thi(canh.get("loiThoai", "")))
            else:
                # v3.7: phuDe giu nguyen chu so chuan & khong tien to ten (TACH HAN khoi loiDocTts)
                canh["phuDe"] = chia_phu_de(tao_phu_de_hien_thi(canh.get("loiThoai", "")))
            _dieu_chinh_moc_noi_bo_canh(canh, so_frame, fps=fps)

            frame_hien_tai += so_frame
            tong_audio_giay += audio_giay
            tong_canh += 1

        thong_ke_chuong.append(
            {
                "id": ch.get("id", f"chuong_{idx_ch + 1}"),
                "tenChuong": ch.get("tenChuong", f"Hồi {idx_ch + 1}"),
                "soCanh": len(ds_canh),
                "tuFrame": frame_bat_dau_ch,
                "denFrame": frame_hien_tai,
                "giay": round((frame_hien_tai - frame_bat_dau_ch) / fps, 2),
            }
        )

    loi_lien_mach = kiem_tra_lien_mach_khung_hinh(ket_qua)
    if loi_lien_mach:
        raise ValueError("Loi can khung hinh khong lien mach: " + "; ".join(loi_lien_mach))

    tong_frames = frame_hien_tai
    tong_giay = tong_frames / float(fps)
    thong_ke = {
        "tongChuong": len(ds_chuong),
        "tongCanh": tong_canh,
        "tongFrames": tong_frames,
        "tongGiay": round(tong_giay, 2),
        "tongPhut": round(tong_giay / 60.0, 2),
        "tongAudioGiay": round(tong_audio_giay, 2),
        "datTren10Phut": tong_giay >= NGUONG_TOI_THIEU_GIAY,
        "soCanhKetThucDaSua": so_ket_thuc_sua,
        "chuong": thong_ke_chuong,
    }
    return ket_qua, thong_ke


def _chen_khoang_nghi_dau_mp3(duong_dan_mp3: Path, nghi_dau_giay: float) -> bool:
    """
    Chen khoang nghi ngan (im lang) vao dau file MP3 bang ffmpeg (adelay) de tao nhip punchline tu nhien.
    Tra ve True neu chen thanh cong, False neu bo qua hoac gap loi (giu nguyen file goc an toan).
    """
    delay_ms = int(round(max(0.0, float(nghi_dau_giay)) * 1000.0))
    if delay_ms <= 0 or not duong_dan_mp3.exists():
        return False

    file_tam = duong_dan_mp3.with_suffix(".delay.mp3")
    if file_tam.exists():
        try:
            file_tam.unlink()
        except OSError:
            pass

    cmd = [
        "ffmpeg",
        "-y",
        "-v",
        "error",
        "-i",
        str(duong_dan_mp3),
        "-af",
        f"adelay={delay_ms}:all=1",
        "-c:a",
        "libmp3lame",
        "-q:a",
        "3",
        str(file_tam),
    ]
    res = subprocess.run(cmd, capture_output=True, check=False)
    if res.returncode == 0 and file_tam.exists() and file_tam.stat().st_size > 0:
        file_tam.replace(duong_dan_mp3)
        return True

    if file_tam.exists():
        try:
            file_tam.unlink()
        except OSError:
            pass
    return False


async def _tao_file_edge_tts(
    van_ban_doc: str,
    duong_dan_mp3: Path,
    voice: str,
    rate: str,
    pitch: str,
    nghi_dau_giay: float = 0.0,
    bo_loc_am_sac: str = "",
) -> None:
    try:
        import edge_tts
    except ImportError as err:
        raise RuntimeError(
            "Chua cai dat edge-tts. Hay chay: pip install -r requirements.txt"
        ) from err

    duong_dan_mp3.parent.mkdir(parents=True, exist_ok=True)
    file_tam = duong_dan_mp3.with_suffix(".mp3.tmp")
    if file_tam.exists():
        file_tam.unlink()
    try:
        comm = edge_tts.Communicate(text=van_ban_doc, voice=voice, rate=rate, pitch=pitch)
        await comm.save(str(file_tam))
        if not file_tam.exists() or file_tam.stat().st_size == 0:
            raise RuntimeError("Edge TTS tra ve file rong (0 byte).")
        file_tam.replace(duong_dan_mp3)
        # Voice Cast Engine: EQ am sac vai giong + aecho noi tam (truoc khi chen khoang lang dau)
        if bo_loc_am_sac:
            ap_bo_loc_am_sac_mp3(duong_dan_mp3, bo_loc_am_sac)
        if nghi_dau_giay > 0:
            _chen_khoang_nghi_dau_mp3(duong_dan_mp3, nghi_dau_giay)
    except Exception:
        if file_tam.exists():
            try:
                file_tam.unlink()
            except OSError:
                pass
        raise


async def _sinh_audio_hang_loat(
    tac_vu: list[Any],
    voice: str = MAC_DINH_VOICE,
    rate: str = MAC_DINH_RATE,
    pitch: str = MAC_DINH_PITCH,
    toi_da_dong_thoi: int = 1,
    so_lan_thu: int = 7,
    tre_giua_luot: float = 0.35,
    on_done: Callable[[str, Path], None] | None = None,
    tts_coro: Callable[..., Any] | None = None,
    sleep_coro: Callable[[float], Any] | None = None,
) -> None:
    sem = asyncio.Semaphore(max(1, toi_da_dong_thoi))
    ham_tts = tts_coro or _tao_file_edge_tts
    ham_ngu = sleep_coro or asyncio.sleep
    tong = len(tac_vu)
    da_xong = 0

    def _giai_nen_tac_vu(muc: Any) -> tuple[str, str, Path, str, str, str, float]:
        if isinstance(muc, dict):
            return (
                str(muc["id"]),
                str(muc["text"]),
                Path(muc["path"]),
                str(muc.get("voice") or voice),
                str(muc.get("rate") or rate),
                str(muc.get("pitch") or pitch),
                float(muc.get("nghiDauGiay") or 0.0),
            )
        if len(muc) == 3:
            cid, txt, p = muc
            return str(cid), str(txt), Path(p), voice, rate, pitch, 0.0
        cid, txt, p, v_c, r_c, p_c, d_c = muc
        return str(cid), str(txt), Path(p), str(v_c), str(r_c), str(p_c), float(d_c)

    async def _chay_mot(muc: Any) -> None:
        nonlocal da_xong
        canh_id, van_ban_doc, duong_dan_mp3, v_c, r_c, p_c, d_c = _giai_nen_tac_vu(muc)
        bo_loc_c = str(muc.get("boLocAmSac") or "") if isinstance(muc, dict) else ""
        async with sem:
            for lan in range(max(1, so_lan_thu)):
                try:
                    if tts_coro is None:
                        await _tao_file_edge_tts(
                            van_ban_doc,
                            duong_dan_mp3,
                            v_c,
                            r_c,
                            p_c,
                            nghi_dau_giay=d_c,
                            bo_loc_am_sac=bo_loc_c,
                        )
                    else:
                        await ham_tts(van_ban_doc, duong_dan_mp3, v_c, r_c, p_c)
                    da_xong += 1
                    if on_done is not None:
                        on_done(canh_id, duong_dan_mp3)
                    if da_xong % 15 == 0 or da_xong == tong:
                        print(f"[TTS] Tien do: {da_xong}/{tong} canh...")
                    if tre_giua_luot > 0:
                        await ham_ngu(tre_giua_luot)
                    return
                except Exception as err:
                    if lan >= so_lan_thu - 1:
                        raise RuntimeError(f"TTS loi o {canh_id} sau {so_lan_thu} lan thu: {err}") from err
                    cho_giay = min(25.0, 2.0 + lan * 3.5)
                    print(
                        f"[TTS] Tam loi o {canh_id} (lan {lan + 1}/{so_lan_thu}): {err}. "
                        f"Cho {cho_giay:.1f}s roi thu lai..."
                    )
                    await ham_ngu(cho_giay)

    await asyncio.gather(*(_chay_mot(muc) for muc in tac_vu))


def chuan_bi_audio_va_du_lieu_render(
    slug: str,
    duong_dan_nhap: Path | None = None,
    voice: str | None = None,
    rate: str = MAC_DINH_RATE,
    pitch: str = MAC_DINH_PITCH,
    fps: int = MAC_DINH_FPS,
    bo_cache: bool = False,
    thu_muc_du_lieu: Path | None = None,
    thu_muc_public: Path | None = None,
    thu_muc_out: Path | None = None,
    env_override: dict[str, str] | None = None,
    tu_dien_phat_am: dict[str, str] | None = None,
    tts_generator: Callable[..., None] | None = None,
    duration_prober: Callable[[Path], float] | None = None,
    rms_extractor: Callable[[Path, int], list[float]] | None = None,
    audio_concatenator: Callable[[list[Path], Path, float], Path] | None = None,
    tat_anh_ai: bool | None = None,
    so_luong_boi_canh_toi_da: int = SO_LUONG_BOI_CANH_TOI_DA_MAC_DINH,
    bg_generator: Callable[..., tuple[dict[str, Any], dict[str, Any]]] | None = None,
    image_http_caller: Callable[[str, dict[str, Any], str, int], tuple[int, str]] | None = None,
    gemini_client: Any = None,
    tu_sua_dau_tieng_viet: bool | None = None,
    nv_generator: Callable[..., tuple[dict[str, Any], dict[str, Any]]] | None = None,
    so_nhan_vat_ai_toi_da: int = SO_NHAN_VAT_TOI_DA_MAC_DINH,
) -> tuple[Path, dict[str, Any]]:
    """
    Chay toan bo quy trinh:
    - Guardrail kiem_tra_dau_tieng_viet() truoc khi goi Edge TTS (phat hien & tu sua cau >= 20 ky tu thieu dau).
    - Nap tu dong tu_dien_phat_am tu tu_lieu_nghien_cuu.json + tu dien mac dinh (chi ap dung cho Edge TTS,
      giu nguyen chu goc dep cho phu de & man hinh).
    - TTS phan vai da giong (ho tro luotThoai[] nhieu nhan vat voi giong/rate/pitch rieng, nghi nhip hai 0.25s-0.40s
      + RMS 30fps rieng tung luot + batDauFrame/ketThucFrame chinh xac) co cache SHA-256.
    - ffprobe -> trich xuat RMS 30fps -> tinh frame -> sinh boi canh AI -> xuat du_lieu_render.json & phu_de.srt.
    """
    env_cfg = dict(tai_env())
    if env_override:
        env_cfg.update(env_override)
    voice_dung = voice or env_cfg.get("TTS_VOICE") or MAC_DINH_VOICE

    base_du_lieu = (thu_muc_du_lieu or (GOC_DU_AN / "du_lieu")) / slug
    file_nhap = duong_dan_nhap or (base_du_lieu / "nhap_kich_ban.json")
    if not file_nhap.exists():
        raise FileNotFoundError(f"Khong tim thay kich ban nhap: {file_nhap}")

    du_lieu_nhap = json.loads(file_nhap.read_text(encoding="utf-8"))

    # Guardrail tieng Viet co dau TRUOC KHI GOI EDGE TTS (v3.0)
    vi_pham_dau = kiem_tra_dau_tieng_viet(du_lieu_nhap)
    so_chuoi_thieu_dau = len(vi_pham_dau)
    so_chuoi_da_sua_dau = 0
    if vi_pham_dau:
        print(
            f"[Guardrail Tiếng Việt] Phát hiện {so_chuoi_thieu_dau} chuỗi thiếu dấu (>=20 ký tự) trước khi gọi Edge TTS."
        )
        client_sua = gemini_client
        co_key_env = bool(
            (env_cfg.get("GEMINI_API_KEYS") or env_cfg.get("GEMINI_API_KEY") or "").strip()
        )
        nen_tu_sua = (
            bool(tu_sua_dau_tieng_viet)
            if tu_sua_dau_tieng_viet is not None
            else (client_sua is not None or (tts_generator is None and co_key_env))
        )
        if nen_tu_sua and client_sua is None:
            try:
                client_sua = GeminiClient()
            except Exception as err:
                print(f"[Guardrail Tiếng Việt] Không thể khởi tạo GeminiClient để tự sửa dấu: {err}")
                client_sua = None
        if nen_tu_sua and client_sua is not None:
            du_lieu_nhap, ds_sua_dau = tu_dong_sua_dau_tieng_viet(du_lieu_nhap, gemini=client_sua)
            so_chuoi_da_sua_dau = len(ds_sua_dau)
            print(
                f"[Guardrail Tiếng Việt] Đã tự khôi phục dấu cho {so_chuoi_da_sua_dau}/{so_chuoi_thieu_dau} chuỗi trước khi đọc TTS."
            )

    danh_sach_nv = du_lieu_nhap.get("danhSachNhanVat") if isinstance(du_lieu_nhap.get("danhSachNhanVat"), list) else []

    # v3.7: Tach tuyet doi chuoi HIEN THI (phuDe/.srt) va chuoi DOC (loiDocTts) truoc khi goi TTS
    so_chuoi_hien_thi_da_sach = lam_sach_van_ban_hien_thi_kich_ban(du_lieu_nhap)
    if so_chuoi_hien_thi_da_sach:
        print(
            f"[PhuDe v3.7] Da lam sach {so_chuoi_hien_thi_da_sach} chuoi hien thi "
            "(cat tien to ten nhan vat / khoi phuc chu so chuan cho phu de)."
        )
    ds_ten_nv = lay_ds_ten_nhan_vat(du_lieu_nhap)
    # v3.7: phong thu cho kich ban cu/cache: bang giang khong trong + bao co dung ma tranh (khong doi bo cuc khac)
    du_lieu_nhap, nhat_ky_giu_chan = ap_dung_cong_thuc_giu_chan(du_lieu_nhap, ap_dung_doi_nhip=False)
    if nhat_ky_giu_chan:
        print(f"[Giu chan v3.7] Hau kiem truoc TTS: {len(nhat_ky_giu_chan)} muc (bang giang / tranh bao co / bang xanh).")

    # Tu dong nap tu_dien_phat_am tu du_lieu/<slug>/tu_lieu_nghien_cuu.json (+ tu dien mac dinh)
    file_tu_lieu = base_du_lieu / "tu_lieu_nghien_cuu.json"
    # v4.2: gan hoSoNgoaiHinhLichSu + boiCanhThoiDai tu tu lieu (phong thu cho kich ban viet truoc v4.2)
    tu_lieu_ho_so: dict[str, Any] | None = None
    if file_tu_lieu.exists():
        try:
            tl_doc = json.loads(file_tu_lieu.read_text(encoding="utf-8"))
            tu_lieu_ho_so = tl_doc if isinstance(tl_doc, dict) else None
        except (OSError, json.JSONDecodeError):
            tu_lieu_ho_so = None
    if tu_lieu_ho_so:
        du_lieu_nhap, tk_ho_so = dong_bo_ho_so_tu_lieu(du_lieu_nhap, tu_lieu_ho_so)
        if tk_ho_so["daGanHoSo"]:
            print(f"[HoSoLichSu v4.2] Da gan ho so ngoai hinh lich su cho: {', '.join(tk_ho_so['daGanHoSo'])}.")
    tu_dien_dung = tai_tu_dien_phat_am(
        duong_dan_tu_lieu=file_tu_lieu if file_tu_lieu.exists() else None,
        tu_dien_bo_sung=tu_dien_phat_am,
        dung_mac_dinh=True,
    )

    audio_dir = (thu_muc_public or (GOC_DU_AN / "public")) / "audio" / slug
    audio_dir.mkdir(parents=True, exist_ok=True)

    file_cache = base_du_lieu / "cache_audio.json"
    cache_cu: dict[str, Any] = {}
    if file_cache.exists() and not bo_cache:
        try:
            cache_cu = json.loads(file_cache.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            cache_cu = {}

    prober = duration_prober or do_thoi_luong_ffprobe
    extractor = rms_extractor or (lambda p, f: trich_xuat_bien_do_rms(p, fps=f))
    concatenator = audio_concatenator or ghep_audio_luot_thoai_ffmpeg

    can_sinh: list[dict[str, Any]] = []
    thoi_luong_map: dict[str, float] = {}
    bien_do_map: dict[str, list[float]] = {}
    luot_thoai_map: dict[str, list[dict[str, Any]]] = {}
    canh_co_luot_thoai: list[tuple[str, list[dict[str, Any]], list[dict[str, Any]]]] = []
    cache_moi: dict[str, Any] = {}
    thong_ke_vai: dict[str, int] = {}
    so_hit_cache = 0
    so_canh_da_luot = 0

    tat_ca_canh_kem_ngu_canh: list[tuple[dict[str, Any], str | None, bool]] = []
    for idx_ch, ch in enumerate(du_lieu_nhap.get("chuong") or []):
        if not isinstance(ch, dict):
            continue
        tt_hoi = str(ch.get("tamTrangNhac") or "").strip().lower() or None
        for idx_c, c_item in enumerate(ch.get("canh") or []):
            if isinstance(c_item, dict):
                tat_ca_canh_kem_ngu_canh.append((c_item, tt_hoi, idx_ch == 0 and idx_c < 3))
    tat_ca_canh = [item[0] for item in tat_ca_canh_kem_ngu_canh]
    ban_do_canh_theo_id: dict[str, dict[str, Any]] = {str(c.get("id")): c for c in tat_ca_canh}

    def _goi_tts_generator(muc: dict[str, Any]) -> None:
        assert tts_generator is not None
        file_mp3 = muc["path"]
        file_mp3.parent.mkdir(parents=True, exist_ok=True)
        # Tuong thich nguoc ca ham 3 tham so (cid, txt, path) lan ham nhan them voice/rate/pitch
        try:
            import inspect

            so_ts = len(inspect.signature(tts_generator).parameters)
        except (ValueError, TypeError):
            so_ts = 3
        if so_ts >= 6:
            tts_generator(muc["id"], muc["text"], file_mp3, muc["voice"], muc["rate"], muc["pitch"])
        else:
            tts_generator(muc["id"], muc["text"], file_mp3)

    for canh, tam_trang_hoi, la_mo_dau_tap in tat_ca_canh_kem_ngu_canh:
        canh_id = str(canh["id"])
        raw_luot = canh.get("luotThoai")
        ds_luot_hop_le = [
            lt
            for lt in (raw_luot if isinstance(raw_luot, list) else [])
            if isinstance(lt, dict) and str(lt.get("noiDung") or "").strip()
        ]

        if ds_luot_hop_le:
            so_canh_da_luot += 1
            canh_la_noi_tam = str(canh.get("kieuPhatNgon") or "").strip() == "noi_tam"
            canh["kieuPhatNgon"] = "noi_tam" if canh_la_noi_tam else "doi_thoai"
            thong_ke_vai["doi_thoai_nhieu_luot"] = thong_ke_vai.get("doi_thoai_nhieu_luot", 0) + 1
            cam_xuc_canh_lt = suy_luan_cam_xuc_giong(canh, tam_trang_hoi=tam_trang_hoi, la_mo_dau_tap=la_mo_dau_tap)
            meta_luot_list: list[dict[str, Any]] = []
            nv_trong_canh_map = {
                str(nv.get("id") or "").strip().lower(): nv
                for nv in (canh.get("nhanVat") or [])
                if isinstance(nv, dict) and nv.get("id")
            }
            for idx_lt, lt in enumerate(ds_luot_hop_le):
                lt_id = f"{canh_id}_luot_{idx_lt + 1:02d}"
                nv_id = str(lt.get("nhanVatId") or "")
                van_ban_lt = tao_loi_doc_tts(str(lt.get("noiDung") or ""), tu_dien_phat_am=tu_dien_dung, ds_ten=ds_ten_nv)
                lt["loiDocTts"] = van_ban_lt
                v_lt, r_lt, p_lt = lay_cau_hinh_giong_nhan_vat(
                    nhan_vat_id=nv_id,
                    danh_sach_nv=danh_sach_nv,
                    env_cfg=env_cfg,
                    canh_nv=nv_trong_canh_map.get(nv_id.strip().lower()),
                )
                # Voice Cast Engine Anime v4.0: hoSoGiong cua luot -> cua canh (neu dung nguoi noi) -> cua nhan vat
                ho_so_khai_bao_lt = lt.get("hoSoGiong")
                if not ho_so_khai_bao_lt and str(canh.get("nguoiNoi") or "") == nv_id:
                    ho_so_khai_bao_lt = canh.get("hoSoGiong")
                ho_so_lt = chon_ho_so_giong(nv_id, ho_so_khai_bao_lt, danh_sach_nv)
                bo_loc_lt = ""
                if ho_so_lt:
                    cfg_cast_lt = lay_ho_so_giong_anime(ho_so_lt, cam_xuc=cam_xuc_canh_lt)
                    if cfg_cast_lt is not None:
                        v_lt, r_lt, p_lt = cfg_cast_lt["voice"], cfg_cast_lt["rate"], cfg_cast_lt["pitch"]
                        bo_loc_lt = cfg_cast_lt.get("boLoc", "")
                    thong_ke_vai[f"giong:{ho_so_lt}"] = thong_ke_vai.get(f"giong:{ho_so_lt}", 0) + 1
                kieu_lt = "noi_tam" if (canh_la_noi_tam or lt.get("kieuPhatNgon") == "noi_tam") else "doi_thoai"
                if kieu_lt == "noi_tam":
                    thong_ke_vai["noi_tam"] = thong_ke_vai.get("noi_tam", 0) + 1
                bo_loc_lt = tao_chuoi_bo_loc_giong(bo_loc_lt, kieu_lt)
                ma_hash_lt = bam_noi_dung_tts(van_ban_lt, v_lt, r_lt, p_lt, nghi_dau_giay=0.0, bo_loc_am_sac=bo_loc_lt)
                file_mp3_lt = audio_dir / f"{lt_id}.mp3"

                ban_ghi_lt = cache_cu.get(lt_id)
                if (
                    not bo_cache
                    and isinstance(ban_ghi_lt, dict)
                    and ban_ghi_lt.get("hash") == ma_hash_lt
                    and file_mp3_lt.exists()
                    and file_mp3_lt.stat().st_size > 0
                ):
                    so_hit_cache += 1
                    giay_lt = float(ban_ghi_lt.get("duration") or 0)
                    if giay_lt <= 0:
                        giay_lt = prober(file_mp3_lt)
                    if isinstance(ban_ghi_lt.get("bienDoAmThanh"), list) and ban_ghi_lt.get("fps") == fps:
                        rms_lt = list(ban_ghi_lt["bienDoAmThanh"])
                    else:
                        rms_lt = extractor(file_mp3_lt, fps)
                    cache_moi[lt_id] = {
                        "hash": ma_hash_lt,
                        "duration": round(giay_lt, 4),
                        "fps": fps,
                        "bienDoAmThanh": rms_lt,
                        "nhanVatId": nv_id,
                        "voice": v_lt,
                        "rate": r_lt,
                        "pitch": p_lt,
                        "vanBanDoc": van_ban_lt,
                        "boLocAmSac": bo_loc_lt,
                    }
                else:
                    can_sinh.append(
                        {
                            "id": lt_id,
                            "text": van_ban_lt,
                            "path": file_mp3_lt,
                            "hash": ma_hash_lt,
                            "vaiNoi": f"nhan_vat:{nv_id}",
                            "nhanVatId": nv_id,
                            "voice": v_lt,
                            "rate": r_lt,
                            "pitch": p_lt,
                            "nghiDauGiay": 0.0,
                            "laLuotThoai": True,
                            "boLocAmSac": bo_loc_lt,
                        }
                    )
                meta_luot_list.append(
                    {
                        "id": lt_id,
                        "path": file_mp3_lt,
                        "hash": ma_hash_lt,
                        "nhanVatId": nv_id,
                        "voice": v_lt,
                        "rate": r_lt,
                        "pitch": p_lt,
                        "vanBanDoc": van_ban_lt,
                    }
                )
            canh_co_luot_thoai.append((canh_id, ds_luot_hop_le, meta_luot_list))
            continue

        van_ban_doc = tao_loi_doc_tts(str(canh.get("loiThoai") or ""), tu_dien_phat_am=tu_dien_dung, ds_ten=ds_ten_nv)
        canh["loiDocTts"] = van_ban_doc
        cfg_tts = xac_dinh_cau_hinh_tts_canh(
            canh,
            env_cfg=env_cfg,
            voice_mac_dinh=voice,
            rate_mac_dinh=rate,
            pitch_mac_dinh=pitch,
            danh_sach_nv=danh_sach_nv,
            tam_trang_hoi=tam_trang_hoi,
            la_mo_dau_tap=la_mo_dau_tap,
        )
        canh["kieuPhatNgon"] = cfg_tts["kieuPhatNgon"]
        canh["camXucGiong"] = cfg_tts["camXucGiong"]
        vai_key = cfg_tts["vaiNoi"] or "mac_dinh"
        thong_ke_vai[vai_key] = thong_ke_vai.get(vai_key, 0) + 1
        if cfg_tts.get("hoSoGiong"):
            khoa_giong = f"giong:{cfg_tts['hoSoGiong']}"
            thong_ke_vai[khoa_giong] = thong_ke_vai.get(khoa_giong, 0) + 1
        if cfg_tts["kieuPhatNgon"] == "noi_tam":
            thong_ke_vai["noi_tam"] = thong_ke_vai.get("noi_tam", 0) + 1

        ma_hash = bam_noi_dung_tts(
            van_ban_doc,
            cfg_tts["voice"],
            cfg_tts["rate"],
            cfg_tts["pitch"],
            nghi_dau_giay=cfg_tts["nghiDauGiay"],
            bo_loc_am_sac=cfg_tts.get("boLocAmSac", ""),
        )
        file_mp3 = audio_dir / f"{canh_id}.mp3"

        ban_ghi = cache_cu.get(canh_id)
        if (
            not bo_cache
            and isinstance(ban_ghi, dict)
            and ban_ghi.get("hash") == ma_hash
            and file_mp3.exists()
            and file_mp3.stat().st_size > 0
        ):
            so_hit_cache += 1
            giay = float(ban_ghi.get("duration") or 0)
            if giay <= 0:
                giay = prober(file_mp3)
            if isinstance(ban_ghi.get("bienDoAmThanh"), list) and ban_ghi.get("fps") == fps:
                mang_rms = list(ban_ghi["bienDoAmThanh"])
            else:
                mang_rms = extractor(file_mp3, fps)
            thoi_luong_map[canh_id] = giay
            if mang_rms:
                bien_do_map[canh_id] = mang_rms
            cache_moi[canh_id] = {
                "hash": ma_hash,
                "duration": round(giay, 4),
                "fps": fps,
                "bienDoAmThanh": mang_rms,
                "vaiNoi": cfg_tts["vaiNoi"],
                "voice": cfg_tts["voice"],
                "rate": cfg_tts["rate"],
                "pitch": cfg_tts["pitch"],
                "nghiDauGiay": cfg_tts["nghiDauGiay"],
                "vanBanDoc": van_ban_doc,
                "boLocAmSac": cfg_tts.get("boLocAmSac", ""),
            }
        else:
            can_sinh.append(
                {
                    "id": canh_id,
                    "text": van_ban_doc,
                    "path": file_mp3,
                    "hash": ma_hash,
                    "vaiNoi": cfg_tts["vaiNoi"],
                    "voice": cfg_tts["voice"],
                    "rate": cfg_tts["rate"],
                    "pitch": cfg_tts["pitch"],
                    "nghiDauGiay": cfg_tts["nghiDauGiay"],
                    "laLuotThoai": False,
                    "boLocAmSac": cfg_tts.get("boLocAmSac", ""),
                }
            )

    print(
        f"[TTS] Tong {len(tat_ca_canh)} canh ({so_canh_da_luot} canh da luot thoai) | "
        f"Tu dien phat am: {len(tu_dien_dung)} muc | Dung lai cache: {so_hit_cache} | "
        f"Can sinh moi: {len(can_sinh)} (mac dinh: {voice_dung} | vai: {thong_ke_vai})"
    )

    if can_sinh:
        meta_can_sinh = {muc["id"]: muc for muc in can_sinh}

        def _luu_tien_do_mot_muc(muc_id: str, file_mp3: Path) -> None:
            muc = meta_can_sinh[muc_id]
            giay = prober(file_mp3)
            mang_rms = extractor(file_mp3, fps)
            if not muc.get("laLuotThoai"):
                thoi_luong_map[muc_id] = giay
                if mang_rms:
                    bien_do_map[muc_id] = mang_rms
            cache_moi[muc_id] = {
                "hash": muc["hash"],
                "duration": round(giay, 4),
                "fps": fps,
                "bienDoAmThanh": mang_rms,
                "vaiNoi": muc["vaiNoi"],
                "voice": muc["voice"],
                "rate": muc["rate"],
                "pitch": muc["pitch"],
                "nghiDauGiay": muc["nghiDauGiay"],
                "vanBanDoc": muc["text"],
                **({"nhanVatId": muc["nhanVatId"]} if muc.get("nhanVatId") else {}),
                **({"boLocAmSac": muc["boLocAmSac"]} if muc.get("boLocAmSac") else {}),
            }
            # Luu cache tung buoc de neu mang dut giua chung van giu nguyen cac muc da tao xong
            file_cache.write_text(json.dumps(cache_moi, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

        if tts_generator is not None:
            for muc in can_sinh:
                _goi_tts_generator(muc)
                _luu_tien_do_mot_muc(muc["id"], muc["path"])
        else:
            asyncio.run(
                _sinh_audio_hang_loat(
                    can_sinh,
                    voice=voice_dung,
                    rate=rate,
                    pitch=pitch,
                    on_done=_luu_tien_do_mot_muc,
                )
            )

    # Tong hop audio & moc batDauFrame/ketThucFrame/RMS cho cac canh co luotThoai[]
    for canh_id, ds_luot_goc, meta_luot_list in canh_co_luot_thoai:
        thoi_luong_luot: list[float] = []
        rms_luot: list[list[float]] = []
        ds_file_luot: list[Path] = []
        ds_hash_luot: list[str] = []
        for meta_lt in meta_luot_list:
            lt_id = meta_lt["id"]
            info_lt = cache_moi.get(lt_id) or {}
            dur_lt = float(info_lt.get("duration") or prober(meta_lt["path"]))
            rms_item = list(info_lt.get("bienDoAmThanh") or [])
            thoi_luong_luot.append(dur_lt)
            rms_luot.append(rms_item)
            ds_file_luot.append(meta_lt["path"])
            ds_hash_luot.append(meta_lt["hash"])

        ds_nghi_luot = [
            tinh_nghi_nhip_hai_luot_thoai(ds_luot_goc[i + 1], mac_dinh=NGHI_GIUA_LUOT_THOAI_GIAY)
            for i in range(max(0, len(ds_luot_goc) - 1))
        ]
        # Anime v4.0: khoang lang dau canh (khoangLangTruocMs) dong bo audio ghep + moc luot + RMS + SRT
        canh_goc_lt = ban_do_canh_theo_id.get(canh_id, {})
        nghi_dau_luot = chuan_hoa_khoang_lang_giay(canh_goc_lt.get("khoangLangTruocMs"))
        luot_can_chinh, rms_tong_canh, tong_giay_luot = tinh_moc_va_rms_luot_thoai(
            luot_thoai_goc=ds_luot_goc,
            thoi_luong_luot=thoi_luong_luot,
            rms_luot=rms_luot,
            fps=fps,
            nghi_giua_luot=NGHI_GIUA_LUOT_THOAI_GIAY,
            dung_nhip_hai_dong=True,
            nghi_dau_giay=nghi_dau_luot,
        )
        gaps_sig = ",".join(f"{g:.2f}" for g in ds_nghi_luot)
        tien_to_dau = f"|dau={nghi_dau_luot:.3f}" if nghi_dau_luot > 0 else ""
        hash_ghep = hashlib.sha256(
            f"luot_thoai|gaps={gaps_sig}{tien_to_dau}|{'|'.join(ds_hash_luot)}".encode("utf-8")
        ).hexdigest()
        file_mp3_canh = audio_dir / f"{canh_id}.mp3"
        ban_ghi_cu_canh = cache_cu.get(canh_id)
        if not (
            not bo_cache
            and isinstance(ban_ghi_cu_canh, dict)
            and ban_ghi_cu_canh.get("hash") == hash_ghep
            and file_mp3_canh.exists()
            and file_mp3_canh.stat().st_size > 0
        ):
            if audio_concatenator is None:
                ghep_audio_luot_thoai_ffmpeg(
                    ds_file_luot,
                    file_mp3_canh,
                    ds_nghi_luot or NGHI_GIUA_LUOT_THOAI_GIAY,
                    nghi_dau_giay=nghi_dau_luot,
                )
            else:
                nghi_tb = round(sum(ds_nghi_luot) / len(ds_nghi_luot), 3) if ds_nghi_luot else NGHI_GIUA_LUOT_THOAI_GIAY
                concatenator(ds_file_luot, file_mp3_canh, nghi_tb)

        thoi_luong_map[canh_id] = tong_giay_luot
        if any(v > 0 for v in rms_tong_canh):
            bien_do_map[canh_id] = rms_tong_canh
        luot_thoai_map[canh_id] = luot_can_chinh
        cache_moi[canh_id] = {
            "hash": hash_ghep,
            "duration": round(tong_giay_luot, 4),
            "fps": fps,
            "bienDoAmThanh": rms_tong_canh,
            "vaiNoi": "doi_thoai_nhieu_luot",
            "soLuotThoai": len(luot_can_chinh),
        }

    file_cache.write_text(json.dumps(cache_moi, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    nghi_dau_map = {
        cid: float(info.get("nghiDauGiay") or 0.0)
        for cid, info in cache_moi.items()
        if float(info.get("nghiDauGiay") or 0.0) > 0
    }
    du_lieu_render, thong_ke = tinh_toan_khung_hinh(
        du_lieu=du_lieu_nhap,
        thoi_luong_theo_canh=thoi_luong_map,
        slug=slug,
        fps=fps,
        bien_do_theo_canh=bien_do_map,
        nghi_dau_theo_canh=nghi_dau_map,
        luot_thoai_theo_canh=luot_thoai_map,
    )

    # Buoc v3.0: Sinh 14-20 boi canh minh hoa 2D doc ban + phan tich anh sang Pillow
    # Neu dang chay test offline mock TTS ma khong truyen bg_generator/image_http_caller va khong chi dinh tat_anh_ai
    # thi tu dong tat goi mang tao anh AI de bao toan 100% unit test offline.
    tat_anh_ai_thuc = (
        bool(tat_anh_ai)
        if tat_anh_ai is not None
        else (tts_generator is not None and bg_generator is None and image_http_caller is None)
    )
    if not tat_anh_ai_thuc:
        if bg_generator is not None:
            du_lieu_render, thong_ke_bg = bg_generator(
                slug=slug,
                du_lieu=du_lieu_render,
                thu_muc_du_lieu=thu_muc_du_lieu,
                thu_muc_public=thu_muc_public,
                bo_cache=bo_cache,
            )
        else:
            du_lieu_render, thong_ke_bg = sinh_boi_canh_cho_tap(
                slug=slug,
                du_lieu=du_lieu_render,
                thu_muc_du_lieu=thu_muc_du_lieu,
                thu_muc_public=thu_muc_public,
                env_override=env_override,
                bo_cache=bo_cache,
                so_luong_toi_da=so_luong_boi_canh_toi_da,
                http_caller=image_http_caller,
            )
        thong_ke["boiCanhAi"] = thong_ke_bg

        # Anime v4.1 B1: chan dung AI 2x2 (4 bieu cam + bong lung) cho toi da 3 nhan vat noi nhieu nhat.
        # Test truyen bg_generator gia ma khong truyen nv_generator -> bo qua (khong cham mang that).
        if nv_generator is not None or bg_generator is None:
            try:
                if nv_generator is not None:
                    du_lieu_render, thong_ke_nv = nv_generator(
                        slug=slug,
                        du_lieu=du_lieu_render,
                        thu_muc_public=thu_muc_public,
                        bo_cache=bo_cache,
                    )
                else:
                    du_lieu_render, thong_ke_nv = sinh_nhan_vat_cho_tap(
                        slug=slug,
                        du_lieu=du_lieu_render,
                        thu_muc_public=thu_muc_public,
                        env_override=env_override,
                        bo_cache=bo_cache,
                        so_toi_da=so_nhan_vat_ai_toi_da,
                        http_caller=image_http_caller,
                        tu_lieu=tu_lieu_ho_so,
                    )
            except Exception as err:  # khong bao gio lam vo pipeline: Remotion tu roi ve SVG
                du_lieu_render.pop("anhNhanVatAi", None)
                du_lieu_render.pop("tamMatNhanVatAi", None)
                thong_ke_nv = {"trangThai": "loi", "lyDo": str(err), "nhanVatCoAnhAi": []}
                print(f"[NhanVatAI][LOI] {err} -> fallback 100% SVG nhan vat.")
            thong_ke["nhanVatAi"] = thong_ke_nv
        else:
            thong_ke["nhanVatAi"] = {"trangThai": "bo_qua", "lyDo": "bg_generator gia (test)", "nhanVatCoAnhAi": []}
    else:
        thong_ke["nhanVatAi"] = {"trangThai": "da_tat", "lyDo": "tat anh AI", "nhanVatCoAnhAi": []}
        ly_do_tat = (
            "Co --tat-anh-ai duoc bat."
            if tat_anh_ai is True
            else "Che do test offline mock TTS (khong truyen bg_generator/image_http_caller)."
        )
        print(
            f"[BoiCanhAI][SKIP] Bo qua buoc sinh anh nen AI cho tap '{slug}'. "
            f"Ly do: {ly_do_tat} | So anh AI thanh cong: 0/{thong_ke['tongCanh']} canh (fallback 100% SVG)."
        )
        thong_ke["boiCanhAi"] = {
            "trangThai": "da_tat",
            "lyDo": ly_do_tat,
            "tongBoiCanhDocBan": 0,
            "soSinhMoi": 0,
            "soDungCache": 0,
            "soFallbackSvg": 0,
            "tiLeAnhAi": 0.0,
            "soCanhCoAnhAi": 0,
            "tongCanh": thong_ke["tongCanh"],
        }

    file_render = base_du_lieu / "du_lieu_render.json"
    file_render.write_text(
        json.dumps(du_lieu_render, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    # Tu dong xuat phu de chuan SubRip out/<slug>/phu_de.srt
    out_root = (
        thu_muc_out
        if thu_muc_out is not None
        else ((thu_muc_du_lieu.parent / "out") if thu_muc_du_lieu is not None else (GOC_DU_AN / "out"))
    )
    file_srt = xuat_file_srt(du_lieu_render, out_root / slug / "phu_de.srt", fps=fps)
    thong_ke["fileSrt"] = str(file_srt)
    thong_ke["thongKeVaiNoi"] = thong_ke_vai
    thong_ke["soCanhDaLuotThoai"] = so_canh_da_luot
    thong_ke["soTuTrongTuDienPhatAm"] = len(tu_dien_dung)
    thong_ke["soChuoiThieuDauPhatHien"] = so_chuoi_thieu_dau
    thong_ke["soChuoiDaSuaDau"] = so_chuoi_da_sua_dau

    print(f"[OK] Da xuat du lieu render: {file_render}")
    print(f"[OK] Da xuat phu de chuan SRT: {file_srt}")
    print(
        f"[Thong ke] {thong_ke['tongChuong']} hoi | {thong_ke['tongCanh']} canh | "
        f"{thong_ke['tongFrames']} frames | {thong_ke['tongGiay']:.2f}s ({thong_ke['tongPhut']:.2f} phut)"
    )
    if not thong_ke["datTren10Phut"]:
        thieu = NGUONG_TOI_THIEU_GIAY - thong_ke["tongGiay"]
        print(
            f"[CANH BAO] Tong thoi luong thuc te la {thong_ke['tongGiay']:.1f}s (< 600s / 10 phut, thieu {thieu:.1f}s)! "
            "Hay bo sung them canh hoac tang do dai loi thoai trong nhap_kich_ban.json roi chay lai chuanbi_dai.py."
        )

    return file_render, thong_ke


def tao_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Tao giong doc TTS co cache SHA-256, do ffprobe va xuat du_lieu_render.json."
    )
    parser.add_argument("--slug", required=True, help="Ten slug du an trong du_lieu/<slug>/.")
    parser.add_argument("--input", default="", help="Duong dan tuy chinh toi nhap_kich_ban.json.")
    parser.add_argument("--giong", default="", help="Giong Edge TTS (mac dinh vi-VN-NamMinhNeural).")
    parser.add_argument("--toc-do", default=MAC_DINH_RATE, help="Toc do doc TTS (vd: +0%%, +5%%, -5%%).")
    parser.add_argument("--cao-do", default=MAC_DINH_PITCH, help="Cao do giong TTS (mac dinh +0Hz).")
    parser.add_argument("--fps", type=int, default=MAC_DINH_FPS, help="So khung hinh/giay (mac dinh 30).")
    parser.add_argument("--bo-cache", action="store_true", help="Bo qua cache va sinh lai toan bo MP3.")
    parser.add_argument(
        "--tat-anh-ai",
        "--bo-qua-anh-ai",
        dest="tat_anh_ai",
        action="store_true",
        help="Tat sinh anh AI (boi canh + chan dung nhan vat 2x2); Remotion tu dung nen & nhan vat SVG.",
    )
    parser.add_argument(
        "--so-nhan-vat-ai-toi-da",
        type=int,
        default=SO_NHAN_VAT_TOI_DA_MAC_DINH,
        help="So nhan vat chinh toi da duoc sinh chan dung AI 2x2 (mac dinh 3).",
    )
    parser.add_argument(
        "--so-boi-canh-toi-da",
        type=int,
        default=SO_LUONG_BOI_CANH_TOI_DA_MAC_DINH,
        help="So boi canh doc ban AI toi da moi tap (mac dinh 20).",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    args = tao_parser().parse_args(argv)
    chuan_bi_audio_va_du_lieu_render(
        slug=args.slug.strip(),
        duong_dan_nhap=Path(args.input) if args.input else None,
        voice=args.giong.strip() or None,
        rate=args.toc_do,
        pitch=args.cao_do,
        fps=args.fps,
        bo_cache=args.bo_cache,
        tat_anh_ai=args.tat_anh_ai,
        so_luong_boi_canh_toi_da=args.so_boi_canh_toi_da,
        so_nhan_vat_ai_toi_da=args.so_nhan_vat_ai_toi_da,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
