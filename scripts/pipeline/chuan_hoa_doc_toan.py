# -*- coding: utf-8 -*-
"""Chuan hoa ky hieu/cong thuc Toan hoc trong loi thoai sang tieng Viet doc TTS tu nhien."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

# Tu dien phat am mac dinh cho cac nha Toan hoc, dia danh lich su & thuat ngu Toan tieng Anh pho bien
TU_DIEN_PHAT_AM_MAC_DINH: dict[str, str] = {
    "Srinivasa Ramanujan": "Xri-ni-va-xa Ra-ma-nu-gian",
    "Ramanujan": "Ra-ma-nu-gian",
    "Srinivasa": "Xri-ni-va-xa",
    "G. H. Hardy": "Gi-Ét Ha-đi",
    "Godfrey Harold Hardy": "Gót-phri Ha-rôn Ha-đi",
    "Hardy": "Ha-đi",
    "Littlewood": "Lít-tơ-út",
    "Madras": "Ma-đơ-rát",
    "Kumbakonam": "Kum-ba-cô-nam",
    "Erode": "I-rốt",
    "Cambridge": "Kem-brít",
    "Trinity College": "Tri-ni-ti Co-lít",
    "Namagiri": "Na-ma-ghi-ri",
    "mock theta": "móc thê-ta",
    "Pythagoras": "Pi-ta-go",
    "Hippasus": "Híp-pa-xút",
    "Euclid": "Ơ-clít",
    "Archimedes": "Ác-si-mét",
    "Leonhard Euler": "Lê-ô-na Ơ-le",
    "Euler": "Ơ-le",
    "Carl Friedrich Gauss": "Các Phri-đơ-rích Gau-xơ",
    "Gauss": "Gau-xơ",
    "Évariste Galois": "Ê-va-rít Ga-loa",
    "Evariste Galois": "Ê-va-rít Ga-loa",
    "Galois": "Ga-loa",
    "Joseph Fourier": "Giô-dép Phu-ri-ê",
    "Siméon Denis Poisson": "Xi-mê-ông Đơ-ni Poa-xông",
    "Simeon Denis Poisson": "Xi-mê-ông Đơ-ni Poa-xông",
    "Poisson": "Poa-xông",
    "Augustin-Louis Cauchy": "Ô-gút-xtanh Lu-i Cô-si",
    "Cauchy": "Cô-si",
    "Sainte-Pélagie": "Xanh Pê-la-gi",
    "Sainte-Pelagie": "Xanh Pê-la-gi",
    "École Polytechnique": "Ê-côn Pô-li-tếch-ních",
    "Ecole Polytechnique": "Ê-côn Pô-li-tếch-ních",
    "Louis-le-Grand": "Lu-i Lơ-Grăng",
    "Isaac Newton": "Ai-dắc Niu-tơn",
    "Newton": "Niu-tơn",
    "Leibniz": "Lai-bơ-nít",
    "Fermat": "Phéc-ma",
    "Riemann": "Ri-man",
    "Georg Cantor": "Gê-oóc Can-to",
    "Cantor": "Can-to",
    "Emmy Noether": "Em-mi Nơ-tơ",
    "Noether": "Nơ-tơ",
    "Hilbert": "Hin-bét",
    "Kurt Gödel": "Cuốc Gơ-đen",
    "Gödel": "Gơ-đen",
    "Godel": "Gơ-đen",
    "Alan Turing": "A-lan Tua-ring",
    "Turing": "Tua-ring",
    "Fourier": "Phu-ri-ê",
    "Laplace": "La-plát",
    "Descartes": "Đề-các",
    "Pascal": "Pát-xcan",
    "Fibonacci": "Phi-bô-na-xi",
    "Al-Khwarizmi": "An Khoa-rít-mi",
    "Hypatia": "Hi-pa-ti-a",
    "Ada Lovelace": "A-đa Lấp-lây",
    "Königsberg": "Kơ-ních-béc",
    "Konigsberg": "Kơ-ních-béc",
    "Alexandria": "A-lếch-xan-đri-a",
    "Samos": "Xa-mốt",
    "Göttingen": "Gốt-tin-gen",
    "Oxford": "Óc-phớt",
    "Royal Society": "Roi-ồ Xô-xai-ơ-ti",
    "partition": "pa-ti-sần",
    "modular": "mô-đu-la",
    "zeta": "dê-ta",
    "theta": "thê-ta",
    "calculus": "can-kiu-lớt",
    "algorithm": "an-gô-ri-dầm",
    "theorem": "thi-ơ-rầm",
    "taxicab": "tắc-xi-cáp",
}


def chuan_hoa_tu_dien_phat_am(raw: Any) -> dict[str, str]:
    """Lam sach tu dien phat am {tu_goc: phien_am_tieng_viet}."""
    ket_qua: dict[str, str] = {}
    if not isinstance(raw, dict):
        return ket_qua
    for k, v in raw.items():
        khoa = re.sub(r"\s+", " ", str(k or "").strip())
        gia_tri = re.sub(r"\s+", " ", str(v or "").strip())
        if khoa and gia_tri:
            ket_qua[khoa] = gia_tri
    return ket_qua


def tai_tu_dien_phat_am(
    duong_dan_tu_lieu: Path | str | None = None,
    tu_dien_bo_sung: dict[str, str] | None = None,
    dung_mac_dinh: bool = True,
) -> dict[str, str]:
    """
    Nap tu dien phat am hop nhat theo thu tu uu tien tang dan:
    1. TU_DIEN_PHAT_AM_MAC_DINH (neu dung_mac_dinh=True)
    2. truong `tu_dien_phat_am` (hoac `tuDienPhatAm`) trong tu_lieu_nghien_cuu.json (neu ton tai)
    3. `tu_dien_bo_sung` truyen truc tiep
    """
    hop_nhat: dict[str, str] = {}
    khoa_lower_map: dict[str, str] = {}

    def _them_nguon(nguon: dict[str, str]) -> None:
        for k, v in chuan_hoa_tu_dien_phat_am(nguon).items():
            kl = k.casefold()
            if kl in khoa_lower_map and khoa_lower_map[kl] != k:
                hop_nhat.pop(khoa_lower_map[kl], None)
            khoa_lower_map[kl] = k
            hop_nhat[k] = v

    if dung_mac_dinh:
        _them_nguon(TU_DIEN_PHAT_AM_MAC_DINH)

    if duong_dan_tu_lieu is not None:
        p = Path(duong_dan_tu_lieu)
        if p.exists() and p.is_file():
            try:
                data = json.loads(p.read_text(encoding="utf-8"))
            except (json.JSONDecodeError, OSError):
                data = {}
            if isinstance(data, dict):
                raw_td = data.get("tu_dien_phat_am") or data.get("tuDienPhatAm")
                if isinstance(raw_td, dict):
                    _them_nguon(raw_td)

    if tu_dien_bo_sung:
        _them_nguon(tu_dien_bo_sung)

    return hop_nhat


def ap_dung_tu_dien_phat_am(van_ban: str, tu_dien: dict[str, str] | None) -> str:
    """
    Thay the ten rieng / dia danh / thuat ngu nuoc ngoai sang phien am tieng Viet cho Edge TTS.
    Uu tien cum tu dai truoc va dung ranh gioi tu de tranh cat nham ben trong tu khac.
    """
    if not van_ban or not tu_dien:
        return van_ban

    sach_td = chuan_hoa_tu_dien_phat_am(tu_dien)
    if not sach_td:
        return van_ban

    # Sap xep giam dan theo do dai cum tu de "Srinivasa Ramanujan" / "mock theta" khop truoc
    cac_khoa = sorted(sach_td.keys(), key=len, reverse=True)
    ban_do_lower = {k.casefold(): sach_td[k] for k in cac_khoa}
    pattern = re.compile(
        r"(?<!\w)(" + "|".join(re.escape(k) for k in cac_khoa) + r")(?!\w)",
        flags=re.IGNORECASE | re.UNICODE,
    )
    return pattern.sub(lambda m: ban_do_lower.get(m.group(1).casefold(), m.group(1)), van_ban)

BANG_CHI_SO_TREN: dict[str, str] = {
    "⁰": "0",
    "¹": "1",
    "²": "2",
    "³": "3",
    "⁴": "4",
    "⁵": "5",
    "⁶": "6",
    "⁷": "7",
    "⁸": "8",
    "⁹": "9",
    "⁻": "-",
    "⁺": "+",
    "ⁿ": "n",
}

PHAN_SO_PHO_BIEN: dict[tuple[str, str], str] = {
    ("1", "2"): "một phần hai",
    ("1", "3"): "một phần ba",
    ("1", "4"): "một phần tư",
    ("3", "4"): "ba phần tư",
}

DON_VI_GACH_CHEO: list[tuple[str, str]] = [
    (r"\bkm/h\b", "ki-lô-mét trên giờ"),
    (r"\bm/s\b", "mét trên giây"),
    (r"\bkm/s\b", "ki-lô-mét trên giây"),
]


def _doc_so_mu(mu_raw: str) -> str:
    mu = mu_raw.strip().strip("{}")
    if mu == "2":
        return " bình phương"
    if mu == "3":
        return " lập phương"
    if mu.startswith("-"):
        return f" mũ âm {mu[1:].strip()}"
    if mu.startswith("+"):
        return f" mũ dương {mu[1:].strip()}"
    return f" mũ {mu}"


def _chuyen_superscript(match: re.Match[str]) -> str:
    co_so = match.group(1)
    chuoi_mu = "".join(BANG_CHI_SO_TREN.get(ch, ch) for ch in match.group(2))
    return f"{co_so}{_doc_so_mu(chuoi_mu)}"


def _chuyen_phan_so(match: re.Match[str]) -> str:
    tu = match.group(1).strip()
    mau = match.group(2).strip()
    if (tu, mau) in PHAN_SO_PHO_BIEN:
        return PHAN_SO_PHO_BIEN[(tu, mau)]
    return f"{tu} phần {mau}"


_CHU_SO_VIET: tuple[str, ...] = (
    "không",
    "một",
    "hai",
    "ba",
    "bốn",
    "năm",
    "sáu",
    "bảy",
    "tám",
    "chín",
)

_DON_VI_SAU_SO_KHONG_PHAI_NAM = (
    r"năm|tháng|ngày|giờ|phút|giây|km|m|mét|cm|mm|kg|gam|lần|người|trang|cuốn|"
    r"quyển|tờ|đồng|xu|franc|euro|usd|đô|bảng|phần|độ|cây\s+số|dặm|tấn|lít"
)


def doc_nam_4_chu_so_tieng_viet(nam: int) -> str:
    """
    Chuyen nam 4 chu so (1000..2999) thanh cach doc tieng Viet tu nhien cho Edge TTS
    (VD: 1823 -> 'một nghìn tám trăm hai mươi ba', 1831 -> 'một nghìn tám trăm ba mươi mốt',
    1805 -> 'một nghìn tám trăm linh năm', 2000 -> 'hai nghìn').
    """
    if not (1000 <= nam <= 2999):
        return str(nam)
    nghin = nam // 1000
    tram = (nam % 1000) // 100
    chuc = (nam % 100) // 10
    don_vi = nam % 10

    phan: list[str] = [f"{_CHU_SO_VIET[nghin]} nghìn"]
    if tram == 0 and chuc == 0 and don_vi == 0:
        return phan[0]

    phan.append(f"{_CHU_SO_VIET[tram]} trăm")
    if chuc == 0 and don_vi == 0:
        return " ".join(phan)

    if chuc == 0:
        phan.append(f"linh {_CHU_SO_VIET[don_vi]}")
    elif chuc == 1:
        if don_vi == 0:
            phan.append("mười")
        elif don_vi == 5:
            phan.append("mười lăm")
        else:
            phan.append(f"mười {_CHU_SO_VIET[don_vi]}")
    else:
        phan.append(f"{_CHU_SO_VIET[chuc]} mươi")
        if don_vi == 1:
            phan.append("mốt")
        elif don_vi == 4:
            phan.append("tư")
        elif don_vi == 5:
            phan.append("lăm")
        elif don_vi != 0:
            phan.append(_CHU_SO_VIET[don_vi])

    return " ".join(phan)


def chuan_hoa_nam_4_chu_so_tts(van_ban: str) -> str:
    """
    Chuan hoa cac nam 4 chu so trong van ban TTS (VD: 'năm 1823' -> 'năm một nghìn tám trăm hai mươi ba',
    '1831' -> 'một nghìn tám trăm ba mươi mốt') de Edge TTS khong doc nham thanh 'muoi tam tram'
    hay 'mot tam ba muoi mot'. Chi ap dung cho chuoi TTS, KHONG thay doi phu de hien thi.
    """
    if not van_ban:
        return ""

    s = van_ban

    # 1. Truong hop ro rang co tu "năm" ngay phia truoc (VD: "năm 1823", "Năm 1000", "năm 2025")
    def _thay_co_tu_nam(match: re.Match[str]) -> str:
        tu_nam = match.group(1)
        so = int(match.group(2))
        if 1000 <= so <= 2099:
            return f"{tu_nam} {doc_nam_4_chu_so_tieng_viet(so)}"
        return match.group(0)

    s = re.sub(
        r"\b(năm|Năm|NĂM)\s+(\d{4})(?!\d)",
        _thay_co_tu_nam,
        s,
    )

    # 2. Truong hop nam 4 chu so dung doc lap (1100..2099), tranh so luong (vd "1000 năm", "1729 đồng")
    #    va tranh ma so / bien so ("số 1729", "biển số 1729", "phẩy 1414")
    pat_doc_lap = re.compile(
        r"(?<!\d)(?<!\.)(?<!phẩy\s)(?<!số\s)(?<!Số\s)(?<!taxi\s)(?<!mã\s)"
        r"\b(1[1-9]\d{2}|20\d{2})\b"
        r"(?!\s*(?:" + _DON_VI_SAU_SO_KHONG_PHAI_NAM + r")\b)",
        flags=re.UNICODE,
    )

    def _thay_nam_doc_lap(match: re.Match[str]) -> str:
        so = int(match.group(1))
        return doc_nam_4_chu_so_tieng_viet(so)

    s = pat_doc_lap.sub(_thay_nam_doc_lap, s)
    return s


def chuan_hoa_doc_toan(
    van_ban: str,
    tu_dien_phat_am: dict[str, str] | None = None,
    dung_tu_dien_mac_dinh: bool = True,
) -> str:
    """
    Chuyen ky hieu/cong thuc Toan va ten rieng/thuat ngu nuoc ngoai trong loi thoai
    sang cach doc tieng Viet tu nhien de Edge TTS doc troi chay
    (VD: √2, π, x^2, ∞, TCN, so thap phan, phan so, Ramanujan -> Ra-ma-nu-gian...).
    Khong lam thay doi van ban goc dung cho phu de / man hinh.
    """
    if not van_ban:
        return ""

    s = van_ban.strip()

    # 1. Boc dau $ neu co trong loi thoai
    s = re.sub(r"\$\$(.*?)\$\$", r" \1 ", s)
    s = re.sub(r"\$([^$]+)\$", r" \1 ", s)

    # 2. Xu ly cac lenh LaTeX co ban neu lo xuat hien trong loi thoai
    s = re.sub(
        r"\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}",
        lambda m: f" {m.group(1).strip()} phần {m.group(2).strip()} ",
        s,
    )
    s = re.sub(
        r"\\sqrt\s*\{([^{}]+)\}",
        lambda m: f" căn bậc hai của {m.group(1).strip()} ",
        s,
    )
    thay_latex = [
        (r"\\pi\b", " pi "),
        (r"\\infty\b", " vô cực "),
        (r"\\approx\b", " xấp xỉ "),
        (r"\\neq\b|\\ne\b", " khác "),
        (r"\\leq\b|\\le\b", " nhỏ hơn hoặc bằng "),
        (r"\\geq\b|\\ge\b", " lớn hơn hoặc bằng "),
        (r"\\times\b|\\cdot\b", " nhân "),
        (r"\\div\b", " chia "),
        (r"\\pm\b", " cộng trừ "),
        (r"\\implies\b|\\Rightarrow\b", " suy ra "),
        (r"\\to\b|\\rightarrow\b", " tiến tới "),
        (r"\\notin\b", " không thuộc "),
        (r"\\in\b", " thuộc "),
        (r"\\mathbb\{Q\}", " tập số hữu tỉ Q "),
        (r"\\mathbb\{R\}", " tập số thực R "),
        (r"\\mathbb\{Z\}", " tập số nguyên Z "),
        (r"\\mathbb\{N\}", " tập số tự nhiên N "),
        (r"\\gcd\b", " ước chung lớn nhất "),
        (r"\\quad\b|\\,", " "),
    ]
    for pattern, repl in thay_latex:
        s = re.sub(pattern, repl, s)

    # 3. Moc lich su TCN / SCN va ky hieu ~ truoc so
    s = re.sub(r"\bTCN\b", "trước Công nguyên", s)
    s = re.sub(r"\bSCN\b", "sau Công nguyên", s)
    s = re.sub(r"~\s*(\d+)", r"khoảng \1", s)

    # 4. Don vi gach cheo truoc khi xu ly phan so
    for pattern, repl in DON_VI_GACH_CHEO:
        s = re.sub(pattern, repl, s, flags=re.IGNORECASE)

    # 5. Can bac ba & can bac hai
    s = re.sub(r"∛\s*\(([^()]+)\)", r"căn bậc ba của \1", s)
    s = re.sub(r"∛\s*([a-zA-Z0-9.,]+)", r"căn bậc ba của \1", s)
    s = re.sub(r"√\s*\(([^()]+)\)", r"căn bậc hai của \1", s)
    s = re.sub(r"√\s*([a-zA-Z0-9.,]+)", r"căn bậc hai của \1", s)

    # 6. Luy thua dang ^ va dang chi so tren Unicode (x^2, x^{10}, x², 10⁻⁶)
    s = re.sub(
        r"([a-zA-Z0-9)])\s*\^\s*(\{[^{}]+\}|[+-]?[a-zA-Z0-9]+)",
        lambda m: f"{m.group(1)}{_doc_so_mu(m.group(2))}",
        s,
    )
    s = re.sub(
        r"([a-zA-Z0-9)])([⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿ]+)",
        _chuyen_superscript,
        s,
    )

    # 7. Hang so & ky hieu Toan Unicode
    thay_ky_hieu = [
        ("π", " pi "),
        ("∞", " vô cực "),
        ("φ", " phi "),
        ("θ", " thê-ta "),
        ("Δ", " đen-ta "),
        ("±", " cộng trừ "),
        ("≈", " xấp xỉ "),
        ("≠", " khác "),
        ("≤", " nhỏ hơn hoặc bằng "),
        ("≥", " lớn hơn hoặc bằng "),
        ("×", " nhân "),
        ("÷", " chia "),
        ("⇒", " suy ra "),
        ("→", " đến "),
        ("∉", " không thuộc "),
        ("∈", " thuộc "),
        ("ℚ", " tập số hữu tỉ Q "),
        ("ℝ", " tập số thực R "),
        ("ℤ", " tập số nguyên Z "),
        ("ℕ", " tập số tự nhiên N "),
        ("∫", " tích phân "),
        ("∑", " tổng xích ma "),
    ]
    for ky_hieu, cach_doc in thay_ky_hieu:
        s = s.replace(ky_hieu, cach_doc)

    # 8. Phan tram & do
    s = re.sub(r"(\d+(?:[.,]\d+)?)\s*%", r"\1 phần trăm", s)
    s = re.sub(r"(\d+(?:[.,]\d+)?)\s*°", r"\1 độ", s)

    # 8b. Ngay/thang dang dd/mm/yyyy hoac thang mm/yyyy truoc khi xu ly phan so
    s = re.sub(
        r"\b(?:ngày\s+)?(\d{1,2})\s*/\s*(\d{1,2})\s*/\s*(\d{4})\b",
        r"ngày \1 tháng \2 năm \3",
        s,
        flags=re.IGNORECASE,
    )
    s = re.sub(
        r"\btháng\s+(\d{1,2})\s*/\s*(\d{4})\b",
        r"tháng \1 năm \2",
        s,
        flags=re.IGNORECASE,
    )

    # 9. Phan so (p/q, 3/4, 22/7, 1/2...) - tranh ngay thang dd/mm/yyyy
    s = re.sub(
        r"(?<![\w/])([a-zA-Z]|\d{1,4})\s*/\s*([a-zA-Z]|\d{1,4})(?![\w/])",
        _chuyen_phan_so,
        s,
    )

    # 10. So hang nghin co nhieu dau cham (vd 1.000.000 -> 1000000) va dang x.000 -> x000
    s = re.sub(r"\b(\d{1,3}(?:\.\d{3}){2,})\b", lambda m: m.group(1).replace(".", ""), s)
    s = re.sub(r"\b(\d{1,3})\.000\b", r"\g<1>000", s)

    # 11. So thap phan (3.14 -> 3 phẩy 14, 1,414 -> 1 phẩy 414)
    s = re.sub(r"(?<!\d)(\d+)[.,](\d+)(?!\d)", r"\1 phẩy \2", s)

    # 11b. Chuan hoa nam 4 chu so sang tieng Viet tu nhien cho Edge TTS (v3.6)
    s = chuan_hoa_nam_4_chu_so_tts(s)

    # 12. Cac toan tu ASCII trong bieu thuc (=>, ->, =, +)
    s = s.replace("=>", " suy ra ")
    s = s.replace("->", " đến ")
    s = re.sub(r"(?<=\w)\s*=\s*(?=\w)", " bằng ", s)
    s = re.sub(r"(?<=\w)\s*\+\s*(?=\w)", " cộng ", s)
    s = re.sub(r"\bgcd\s*\(([^()]+)\)", r"ước chung lớn nhất của \1", s, flags=re.IGNORECASE)

    # 13. Ap dung tu dien phat am ten rieng / dia danh / thuat ngu nuoc ngoai (chi dung cho TTS)
    if tu_dien_phat_am is not None or dung_tu_dien_mac_dinh:
        tu_dien_ap_dung = tai_tu_dien_phat_am(
            tu_dien_bo_sung=tu_dien_phat_am,
            dung_mac_dinh=dung_tu_dien_mac_dinh,
        )
        s = ap_dung_tu_dien_phat_am(s, tu_dien_ap_dung)

    # 14. Don dep khoang trang & dau cau thua
    s = s.replace("—", ", ")
    s = re.sub(r"\s+([,.;:!?])", r"\1", s)
    s = re.sub(r"\s{2,}", " ", s)
    return s.strip()


# ==============================================================================
# v3.7: TACH TUYET DOI `phuDe` (HIEN THI) VA `loiDocTts` (DOC AM THANH)
# - phuDe / .srt: giu nguyen chu so chuan (1950, 123456), cat sach tien to ten nhan vat "Joan Clarke: ".
# - loiDocTts: chuoi rieng cho Edge TTS (nam 4 chu so, day so ma/mat khau, ky hieu Toan doc thanh chu).
# ==============================================================================

_CHU_SO_SANG_SO: dict[str, int] = {
    "không": 0,
    "một": 1,
    "mốt": 1,
    "hai": 2,
    "ba": 3,
    "bốn": 4,
    "tư": 4,
    "năm": 5,
    "lăm": 5,
    "sáu": 6,
    "bảy": 7,
    "bẩy": 7,
    "tám": 8,
    "chín": 9,
}
_CHU_SO_DON_LE: frozenset[str] = frozenset(
    {"không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "bẩy", "tám", "chín"}
)

# Nhan vai nguoi dan chuyen hay bi AI chen truoc loi thoai (khong viet hoa toan bo)
_NHAN_VAI_DAN_CHUYEN: tuple[str, ...] = (
    "người dẫn chuyện",
    "người kể chuyện",
    "dẫn chuyện",
    "lời dẫn",
    "narrator",
    "giáo sư pi",
    "mascot pi",
    "mascot",
)
# Tu dau cum KHONG phai ten nguoi (nhan de thong thuong, khong duoc cat)
_NHAN_KHONG_PHAI_TEN: frozenset[str] = frozenset(
    {
        "câu", "hỏi", "đáp", "bước", "ví", "kết", "gợi", "chú", "lưu", "mẹo", "tóm",
        "định", "giả", "chứng", "lời", "bài", "đề", "ghi", "nhưng", "và", "vì", "nên",
    }
)
_TIEU_TU_TEN_CHO_PHEP: frozenset[str] = frozenset(
    {"de", "da", "di", "du", "von", "van", "le", "la", "der", "al", "bin", "ibn"}
)

_PAT_TIEN_TO_TEN = re.compile(
    r"^\s*[\(\[]?\s*([^\W\d_][\w'’.\-]*(?:\s+[^\W\d_][\w'’.\-]*){0,4})\s*[\)\]]?\s*[:：]\s*",
    flags=re.UNICODE,
)


def _la_cum_ten_nguoi(cum: str, ds_ten: list[str] | None = None) -> bool:
    cum_sach = re.sub(r"\s+", " ", cum.strip())
    if not cum_sach or len(cum_sach) > 42:
        return False
    thap = cum_sach.casefold()
    if thap in _NHAN_VAI_DAN_CHUYEN:
        return True
    for ten in ds_ten or []:
        ten_sach = re.sub(r"\s+", " ", str(ten or "").strip()).casefold()
        if ten_sach and (thap == ten_sach or thap == ten_sach.split(" ")[-1]):
            return True
    tu_list = cum_sach.split(" ")
    if tu_list[0].casefold() in _NHAN_KHONG_PHAI_TEN:
        return False
    for idx, tu in enumerate(tu_list):
        if idx > 0 and tu.casefold() in _TIEU_TU_TEN_CHO_PHEP:
            continue
        if not tu[:1].isupper():
            return False
    return True


def loc_tien_to_ten_nhan_vat(van_ban: str, ds_ten: list[str] | None = None) -> str:
    """
    Cat sach tien to ten nhan vat / nhan vai AI chen vao dau loi thoai hoac dau moi cau
    (VD: "Joan Clarke: Mật khẩu là 123456." -> "Mật khẩu là 123456.").
    Khong cat nhan de thong thuong ("Đáp án: 42", "Câu hỏi: ...") va khong dong den chu so.
    """
    if not van_ban:
        return ""
    doan_list = re.split(r"(\n+|(?<=[.!?…])\s+)", str(van_ban))
    ket_qua: list[str] = []
    for doan in doan_list:
        if not doan or doan.isspace():
            ket_qua.append(doan or "")
            continue
        sach = doan
        for _ in range(2):  # ho tro "Mascot Pi: Alan Turing: ..." long nhau
            m = _PAT_TIEN_TO_TEN.match(sach)
            if not m or not _la_cum_ten_nguoi(m.group(1), ds_ten):
                break
            con_lai = sach[m.end():]
            if not con_lai.strip():
                break
            sach = con_lai
        ket_qua.append(sach)
    return re.sub(r"[ \t]{2,}", " ", "".join(ket_qua)).strip()


_DON_VI_SAU_MUOI = ("một", "hai", "ba", "bốn", "lăm", "năm", "sáu", "bảy", "bẩy", "tám", "chín")
_DON_VI_SAU_MUOI_CHUC = ("mốt", "hai", "ba", "bốn", "tư", "lăm", "năm", "sáu", "bảy", "bẩy", "tám", "chín")


def _doc_so_duoi_100(tokens: list[str], i: int) -> tuple[int, int] | None:
    """Doc phan chuc/don vi sau 'trăm' (linh/lẻ X, mười X, X mươi Y). Tra ve (gia_tri, so_token)."""
    if i >= len(tokens):
        return None
    t0 = tokens[i]
    if t0 in ("linh", "lẻ") and i + 1 < len(tokens) and tokens[i + 1] in _CHU_SO_DON_LE and tokens[i + 1] != "không":
        return _CHU_SO_SANG_SO[tokens[i + 1]], 2
    if t0 == "mười":
        if i + 1 < len(tokens) and tokens[i + 1] in _DON_VI_SAU_MUOI:
            return 10 + _CHU_SO_SANG_SO[tokens[i + 1]], 2
        return 10, 1
    if t0 in _CHU_SO_DON_LE and t0 not in ("không", "một") and i + 1 < len(tokens) and tokens[i + 1] == "mươi":
        chuc = _CHU_SO_SANG_SO[t0] * 10
        if i + 2 < len(tokens) and tokens[i + 2] in _DON_VI_SAU_MUOI_CHUC:
            return chuc + _CHU_SO_SANG_SO[tokens[i + 2]], 3
        return chuc, 2
    return None


def _doc_nam_bang_chu(tokens: list[str], i: int) -> tuple[int, int] | None:
    """Nhan dien 'một nghìn chín trăm năm mươi' (1000..2999) tai vi tri i. Tra ve (so, so_token)."""
    if i + 1 >= len(tokens) or tokens[i] not in ("một", "hai") or tokens[i + 1] not in ("nghìn", "ngàn"):
        return None
    gia_tri = _CHU_SO_SANG_SO[tokens[i]] * 1000
    j = i + 2
    if j + 1 < len(tokens) and tokens[j] in _CHU_SO_DON_LE and tokens[j + 1] == "trăm":
        gia_tri += _CHU_SO_SANG_SO[tokens[j]] * 100
        j += 2
        duoi = _doc_so_duoi_100(tokens, j)
        if duoi:
            gia_tri += duoi[0]
            j += duoi[1]
    elif j < len(tokens) and tokens[j] in ("linh", "lẻ"):
        duoi = _doc_so_duoi_100(tokens, j)
        if duoi:
            gia_tri += duoi[0]
            j += duoi[1]
    if j - i < 3:  # "hai nghìn" don le (so luong) -> giu nguyen chu cho tu nhien
        return None
    return gia_tri, j - i


def khoi_phuc_chu_so_hien_thi(van_ban: str) -> str:
    """
    Dao nguoc chuoi so bi viet thanh chu (AI viet loi doc TTS vao loiThoai) ve chu so chuan cho phu de:
    - "năm một nghìn chín trăm năm mươi" -> "năm 1950"
    - "mật khẩu một hai ba bốn năm sáu" -> "mật khẩu 123456" (day >= 4 chu so don doc lien tiep)
    """
    if not van_ban:
        return ""
    phan = re.split(r"(\s+)", str(van_ban))
    tu_idx = [k for k, p in enumerate(phan) if p and not p.isspace()]

    def _tach(p: str) -> tuple[str, str, str]:
        m = re.match(r"^(\W*)(\w+?)(\W*)$", p, flags=re.UNICODE)
        if not m:
            return "", "", p
        return m.group(1), m.group(2), m.group(3)

    goc = [_tach(phan[k]) for k in tu_idx]
    tokens = [g[1].casefold() for g in goc]
    thay: dict[int, tuple[int, str]] = {}
    i = 0
    while i < len(tokens):
        nam = _doc_nam_bang_chu(tokens, i)
        if nam:
            n_tok = nam[1]
            # Cum so khong duoc vat qua dau cau o giua
            if not any(goc[k][2] for k in range(i, i + n_tok - 1)) and not any(goc[k][0] for k in range(i + 1, i + n_tok)):
                thay[i] = (n_tok, str(nam[0]))
                i += n_tok
                continue
        j = i
        while j < len(tokens) and tokens[j] in _CHU_SO_DON_LE and (j == i or (not goc[j - 1][2] and not goc[j][0])):
            j += 1
        if j - i >= 4:
            thay[i] = (j - i, "".join(str(_CHU_SO_SANG_SO[t]) for t in tokens[i:j]))
            i = j
            continue
        i += 1

    if not thay:
        return str(van_ban)
    moi = list(phan)
    for vi_tri, (so_tok, chuoi) in sorted(thay.items(), reverse=True):
        k_dau = tu_idx[vi_tri]
        k_cuoi = tu_idx[vi_tri + so_tok - 1]
        moi[k_dau : k_cuoi + 1] = [goc[vi_tri][0] + chuoi + goc[vi_tri + so_tok - 1][2]]
    return "".join(moi)


def tao_phu_de_hien_thi(van_ban: str, ds_ten: list[str] | None = None) -> str:
    """Chuoi HIEN THI chuan cho phuDe / .srt / bong bong: cat tien to ten nhan vat + giu chu so chuan."""
    sach = loc_tien_to_ten_nhan_vat(str(van_ban or ""), ds_ten)
    sach = khoi_phuc_chu_so_hien_thi(sach)
    return re.sub(r"\s+", " ", sach).strip()


_PAT_NGU_CANH_DAY_SO = re.compile(
    r"(?i)\b(mật\s+khẩu|mã\s+số|mã\s+pin|mã|pin|password|dãy\s+số|dãy|số\s+điện\s+thoại|số\s+hiệu|"
    r"biển\s+số|số\s+máy|chìa\s+khóa|khóa)((?:\s+[^\d\s.,;!?]+){0,5}?\s*(?:là|:)?\s*)(\d{3,12})(?![\d.,]\d)",
    flags=re.UNICODE,
)


def doc_day_so_tung_chu_so(van_ban: str) -> str:
    """Doc tung chu so cho ma/mat khau/day so (VD: 'mật khẩu 123456' -> 'mật khẩu một hai ba bốn năm sáu')."""
    if not van_ban:
        return ""

    def _thay(m: re.Match[str]) -> str:
        return m.group(1) + m.group(2) + " ".join(_CHU_SO_VIET[int(c)] for c in m.group(3))

    s = _PAT_NGU_CANH_DAY_SO.sub(_thay, str(van_ban))
    # Day so dai >= 7 chu so lien nhau (so dien thoai, ma) doc tung chu so
    s = re.sub(r"(?<![\d.,])(\d{7,})(?![\d.,])", lambda m: " ".join(_CHU_SO_VIET[int(c)] for c in m.group(1)), s)
    return s


def tao_loi_doc_tts(
    van_ban: str,
    tu_dien_phat_am: dict[str, str] | None = None,
    ds_ten: list[str] | None = None,
    dung_tu_dien_mac_dinh: bool = True,
) -> str:
    """
    Chuoi DOC rieng cho Edge TTS (`loiDocTts`): bat dau tu ban hien thi sach (khong tien to ten),
    doc day so ma/mat khau tung chu so, roi chuan hoa ky hieu Toan + nam 4 chu so + phien am ten rieng.
    """
    hien_thi = tao_phu_de_hien_thi(van_ban, ds_ten)
    return chuan_hoa_doc_toan(
        doc_day_so_tung_chu_so(hien_thi),
        tu_dien_phat_am=tu_dien_phat_am,
        dung_tu_dien_mac_dinh=dung_tu_dien_mac_dinh,
    )
