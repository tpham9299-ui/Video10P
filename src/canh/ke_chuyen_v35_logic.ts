import type { Canh } from '../kieu_dai';
import { easeInOutCubic, easeOutBack, kepGiaTri } from '../xuong/duong_cong';

export type Diem2D = {
  x: number;
  y: number;
};

export type TrangThaiHanhTrinh = {
  tienDo: number;
  viTri: Diem2D;
  gocHuongDeg: number;
  daDenNoi: boolean;
};

/**
 * Toa do tuyen duong cong Bezier bac 2 chuan tren khung 1920x1080 cho CanhBanDoHanhTrinh:
 * P0 (diemDi ben trai duoi) -> P1 (dinh cong giua) -> P2 (diemDen ben phai tren).
 */
export const TOA_DO_BAN_DO_MAC_DINH = {
  p0: { x: 360, y: 690 } as Diem2D,
  p1: { x: 960, y: 260 } as Diem2D,
  p2: { x: 1560, y: 420 } as Diem2D,
};

/** Tinh diem & goc tiep tuyen tat dinh 100% tren duong Bezier bac 2 theo frame */
export function tinhTrangThaiHanhTrinh(
  frame: number,
  thoiLuongCanh: number,
  p0: Diem2D = TOA_DO_BAN_DO_MAC_DINH.p0,
  p1: Diem2D = TOA_DO_BAN_DO_MAC_DINH.p1,
  p2: Diem2D = TOA_DO_BAN_DO_MAC_DINH.p2,
): TrangThaiHanhTrinh {
  const tong = Math.max(12, thoiLuongCanh);
  const fBatDau = Math.min(10, Math.floor(tong * 0.08));
  const fKetThuc = Math.max(fBatDau + 10, Math.floor(tong * 0.86));
  const rawT = kepGiaTri((frame - fBatDau) / Math.max(1, fKetThuc - fBatDau), 0, 1);
  const t = easeInOutCubic(rawT);

  const u = 1 - t;
  const x = u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x;
  const y = u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y;

  // Dao ham tiep tuyen de xoay nhe bieu tuong tau/thu theo huong di chuyen
  const dx = 2 * u * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
  const dy = 2 * u * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
  const gocRaw = (Math.atan2(dy, dx) * 180) / Math.PI;
  const gocHuongDeg = kepGiaTri(gocRaw, -32, 32);

  return {
    tienDo: Number(t.toFixed(4)),
    viTri: { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) },
    gocHuongDeg: Number(gocHuongDeg.toFixed(2)),
    daDenNoi: rawT >= 0.96,
  };
}

export type BienDoiBaoChiCo = {
  scale: number;
  xoayDeg: number;
  opacity: number;
  hienTieuDePhu: boolean;
};

/**
 * Hieu ung to bao giay co xoay phong vao man hinh tat dinh 100% (v3.5):
 * - 0..18 frame: xoay 1 vong (-360deg -> -2.2deg) & phong 0.16 -> 1.0 voi easeOutBack
 * - >18 frame: giu nghieng bao dien anh (-2.2deg) kem nhip zoom cham 1.0 -> 1.03
 */
export function tinhBienDoiBaoChiCo(
  frame: number,
  thoiLuongCanh: number,
): BienDoiBaoChiCo {
  const fVao = 18;
  const tong = Math.max(24, thoiLuongCanh);
  if (frame < fVao) {
    const p = kepGiaTri(frame / fVao, 0, 1);
    const e = easeOutBack(p);
    return {
      scale: Number((0.16 + 0.84 * e).toFixed(4)),
      xoayDeg: Number((-360 + 357.8 * kepGiaTri(p * 1.04, 0, 1)).toFixed(2)),
      opacity: Number(kepGiaTri(p * 1.4, 0, 1).toFixed(3)),
      hienTieuDePhu: false,
    };
  }
  const pSau = kepGiaTri((frame - fVao) / Math.max(1, tong - fVao), 0, 1);
  return {
    scale: Number((1.0 + pSau * 0.032).toFixed(4)),
    xoayDeg: Number((-2.2 + Math.sin((frame - fVao) * 0.04) * 0.5).toFixed(2)),
    opacity: 1,
    hienTieuDePhu: frame >= fVao + 4,
  };
}

export type TrangThaiPhanUngCam = {
  zoom: number;
  nhapTraTienDo: number;
  nhuongMayOffsetY: number;
  hienTemChu: boolean;
  temScale: number;
};

/** Tinh dong tac can mat cho CanhPhanUngCam (1.5-2.5s = 45-75 frame, tat dinh 100%) */
export function tinhTrangThaiPhanUngCam(
  frame: number,
  thoiLuongCanh: number,
): TrangThaiPhanUngCam {
  const tong = Math.max(20, thoiLuongCanh);
  const p = kepGiaTri(frame / tong, 0, 1);
  // Zoom nhe nhanh vao mat de tang nhip hai (1.92 -> 2.12)
  const zoom = 1.92 + easeInOutCubic(kepGiaTri(frame / 14, 0, 1)) * 0.14 + p * 0.06;
  // Nhip nang tach tra len mieng roi ha nhe
  const nhapTraTienDo = kepGiaTri(Math.sin(p * Math.PI), 0, 1);
  // Nhuong may len roi giu nguyen
  const nhuongMayOffsetY = -10 * easeOutBack(kepGiaTri((frame - 6) / 10, 0, 1));
  const hienTemChu = frame >= 8;
  const temScale = hienTemChu
    ? Number(kepGiaTri(easeOutBack(kepGiaTri((frame - 8) / 10, 0, 1)), 0.1, 1.15).toFixed(3))
    : 0;

  return {
    zoom: Number(zoom.toFixed(3)),
    nhapTraTienDo: Number(nhapTraTienDo.toFixed(3)),
    nhuongMayOffsetY: Number(nhuongMayOffsetY.toFixed(2)),
    hienTemChu,
    temScale,
  };
}

/**
 * Vung an toan chuan YouTube End-Screen (khung 1920x1080):
 * - 2 khung video 16:9 trai & phai dat o vung giua-tren (khong cham phu de day y>900, chua khoang giua cho Mascot)
 */
export const VUNG_END_SCREEN_YOUTUBE = {
  khungTrai: { x: 88, y: 318, width: 544, height: 306 },
  khungPhai: { x: 1288, y: 318, width: 544, height: 306 },
  vungMascotGiua: { x: 960, y: 830 },
} as const;

export type ChuDeMinhHoaBaoChi =
  | 'chien_tranh'
  | 'mat_ma'
  | 'phuong_tien'
  | 'may_tinh'
  | 'nha_tu'
  | 'hoc_vien'
  | 'pho_co'
  | 'hanh_trinh'
  | 'vu_tru'
  | 'toan_hoc'
  | 'ban_thao'
  | 'xe_dap'
  | 'ban_do_chien_su'
  | 'sach_co'
  | 'hinh_hoc'
  | 'chan_dung';

const MA_TRANH_BAO_CHI_HOP_LE: readonly ChuDeMinhHoaBaoChi[] = [
  'chien_tranh',
  'mat_ma',
  'phuong_tien',
  'may_tinh',
  'nha_tu',
  'hoc_vien',
  'pho_co',
  'hanh_trinh',
  'vu_tru',
  'toan_hoc',
  'ban_thao',
  'xe_dap',
  'ban_do_chien_su',
  'sach_co',
  'hinh_hoc',
  'chan_dung',
];

/** Tu khoa chu de dac thu (v3.7) - uu tien truoc boi canh de tranh minh hoa khop sat chu thich */
const TU_KHOA_TRANH_DAC_THU: ReadonlyArray<[ChuDeMinhHoaBaoChi, RegExp]> = [
  ['xe_dap', /(?:xe\s*đạp|đạp\s*xe|xích\s*xe|bàn\s*đạp|bicycle)/i],
  ['ban_do_chien_su', /(?:bản\s*đồ\s*(?:chiến|quân|mặt\s*trận|tác\s*chiến)|sa\s*bàn|chiến\s*dịch|hành\s*quân|tiền\s*tuyến|đổ\s*bộ|phòng\s*tác\s*chiến)/i],
  ['chien_tranh', /(?:chiến\s*tranh|thế\s*chiến|quân\s*đội|quân\s*sự|mặt\s*trận|chiến\s*trường|tàu\s*ngầm|u-?boat|phát\s*xít|không\s*kích|xe\s*tăng|hải\s*quân|đồng\s*minh)/i],
  ['mat_ma', /(?:mật\s*mã|mã\s*hóa|giải\s*mã|bẻ\s*khóa|enigma|bletchley|mật\s*khẩu|mật\s*thư|cipher|mã\s*morse|bánh\s*răng|rotor|rô-?to)/i],
  ['phuong_tien', /(?:xe\s*hơi|ô\s*tô|tàu\s*hỏa|đầu\s*máy|đường\s*sắt|xe\s*ngựa|xe\s*buýt|máy\s*bay|khinh\s*khí\s*cầu)/i],
  ['may_tinh', /(?:máy\s*tính|máy\s*turing|bombe|colossus|cỗ\s*máy|trí\s*tuệ\s*nhân\s*tạo|robot|điện\s*toán)/i],
];

/** Chu de chi xet tren chu thich anh / tieu de bao (v4.0) - tranh nham khi loi thoai nhac thoang qua */
const TU_KHOA_TRANH_CHU_THICH: ReadonlyArray<[ChuDeMinhHoaBaoChi, RegExp]> = [
  ['chan_dung', /(?:chân\s*dung|bức\s*ảnh|ảnh\s*chụp|gương\s*mặt|khuôn\s*mặt|ảnh\s*thẻ)/i],
  ['hinh_hoc', /(?:hình\s*học|tam\s*giác|hình\s*tròn|đường\s*tròn|đa\s*giác|com-?pa|thước\s*kẻ|góc\s*vuông|euclid)/i],
  ['sach_co', /(?:sách\s*cổ|cuốn\s*sách|quyển\s*sách|trang\s*sách|cổ\s*thư|thư\s*viện|luận\s*văn|bài\s*báo\s*khoa\s*học|tạp\s*chí|công\s*trình)/i],
];

/** Tim chu de tranh theo danh sach tu khoa tren 1 doan van ban */
function timChuDeTheoTuKhoa(
  vanBan: string,
  ...danhSach: ReadonlyArray<ReadonlyArray<[ChuDeMinhHoaBaoChi, RegExp]>>
): ChuDeMinhHoaBaoChi | null {
  if (!vanBan.trim()) {
    return null;
  }
  for (const ds of danhSach) {
    for (const [ma, re] of ds) {
      if (re.test(vanBan)) {
        return ma;
      }
    }
  }
  return null;
}

/**
 * Giu nguyen 100% tieng Viet co dau khi chuyen in hoa cho tieu de bao co (v3.6).
 * Tuyet doi khong dung ham bo dau ASCII.
 */
export function chuanHoaChuInHoaTiengViet(vanBan: string): string {
  return String(vanBan || '')
    .trim()
    .normalize('NFC')
    .toLocaleUpperCase('vi-VN');
}

/**
 * Chon chu de tranh minh hoa bao co phu hop boi canh thay vi 1 bieu tuong phong bi cung (v3.6).
 */
export function chonChuDeMinhHoaBaoChi(
  canh: Pick<Canh, 'boiCanh' | 'loiThoai' | 'tieuDeNho' | 'baoChiCo' | 'anhBoiCanh'>,
): ChuDeMinhHoaBaoChi {
  const vb = [
    canh.baoChiCo?.tieuDeBao || '',
    canh.baoChiCo?.tieuDePhu || '',
    canh.baoChiCo?.nhanAnhMinhHoa || '',
    canh.tieuDeNho || '',
    canh.loiThoai || '',
    canh.anhBoiCanh || '',
  ]
    .join(' ')
    .toLowerCase();

  // v4.0: CHU THICH ANH duoc uu tien tuyet doi (tranh phai khop dung dong chu ngay duoi tranh),
  // sau do moi den tieu de/tieu de phu -> vd "MAT MA VA TACH TRA" + chu thich "xe dap" => tranh xe dap.
  const chuThichAnh = (canh.baoChiCo?.nhanAnhMinhHoa || '').toLowerCase();
  const theoChuThich = timChuDeTheoTuKhoa(chuThichAnh, TU_KHOA_TRANH_DAC_THU, TU_KHOA_TRANH_CHU_THICH);
  if (theoChuThich) {
    return theoChuThich;
  }
  const vbTieuDe = [canh.baoChiCo?.tieuDeBao || '', canh.baoChiCo?.tieuDePhu || '']
    .join(' ')
    .toLowerCase();
  const theoTieuDe = timChuDeTheoTuKhoa(vbTieuDe, TU_KHOA_TRANH_DAC_THU, TU_KHOA_TRANH_CHU_THICH);
  if (theoTieuDe) {
    return theoTieuDe;
  }
  const maSan = canh.baoChiCo?.maTranhMinhHoa;
  if (maSan && MA_TRANH_BAO_CHI_HOP_LE.includes(maSan)) {
    return maSan;
  }
  for (const [ma, re] of TU_KHOA_TRANH_DAC_THU) {
    if (re.test(vb)) {
      return ma;
    }
  }

  if (
    canh.boiCanh === 'phong_giam_co' ||
    // v3.6.1: nhan ca bien the KHONG dau (du lieu AI cu mat dau: "trong nguc", "nha tu") de tranh minh hoa sai chu de
    /(?:nhà\s*tù|ngục|sainte[\s-]*p[eé]lagie|phòng\s*giam|bắt\s*giam|song\s*sắt|tù\s*nhân|\bnha\s+tu\b|\bnguc\b|\bphong\s+giam\b|\bbat\s+giam\b|\bsong\s+sat\b)/i.test(vb)
  ) {
    return 'nha_tu';
  }
  if (
    canh.boiCanh === 'giang_duong_dai_hoc' ||
    canh.boiCanh === 'lop_hoc_bang_xanh' ||
    canh.boiCanh === 'giang_duong_hien_dai' ||
    /(?:polytechnique|louis[\s-]*le[\s-]*grand|giảng\s*đường|học\s*viện|hội\s*đồng|khảo\s*thí|thi\s*trượt|bảng\s*đen|ném\s*phấn)/i.test(
      vb,
    )
  ) {
    return 'hoc_vien';
  }
  if (
    canh.boiCanh === 'cang_bien_tau_thuy' ||
    /(?:tàu\s*thủy|cảng\s*biển|hành\s*trình|vượt\s*biển|du\s*học|biển\s*khơi)/i.test(vb)
  ) {
    return 'hanh_trinh';
  }
  if (
    canh.boiCanh === 'bau_troi_dem_vu_tru' ||
    canh.boiCanh === 'khong_gian_vu_tru_toan' ||
    canh.boiCanh === 'dai_thien_van_phuc_hung' ||
    /(?:vũ\s*trụ|thiên\s*văn|ngôi\s*sao|hành\s*tinh|kính\s*thiên\s*văn)/i.test(vb)
  ) {
    return 'vu_tru';
  }
  if (
    canh.boiCanh === 'pho_co_chau_au' ||
    canh.boiCanh === 'duong_pho_xe_co' ||
    canh.boiCanh === 'san_truong_co_dien' ||
    /(?:paris|cách\s*mạng|đường\s*phố|đấu\s*súng|quảng\s*trường|thành\s*phố)/i.test(vb)
  ) {
    return 'pho_co';
  }
  if (/(?:định\s*lý|công\s*thức|phương\s*trình|chứng\s*minh|tam\s*giác|hình\s*tròn|hình\s*học|số\s*nguyên\s*tố)/i.test(vb)) {
    return 'toan_hoc';
  }
  return 'ban_thao';
}

const REGEX_END_SCREEN_RAMANUJAN_CANTOR_1729 =
  /(?:số\s*máy\s*1729|\b1729\b|ramanujan|cantor)/i;

/**
 * Xoa bo chu cung "So may 1729" va ten tap Ramanujan/Cantor co dinh khoi End-Screen (v3.6);
 * thay bang tieu de goi y dong/chung cho kenh Story Math.
 */
export function lamSachChuDeEndScreen(
  vanBan: string | undefined,
  tieuDeVideo: string,
  macDinh: string,
): string {
  const sach = String(vanBan || '').trim();
  if (!sach) return macDinh;
  const tieuDeLow = String(tieuDeVideo || '').toLowerCase();
  const tapChinhNoiVeRamanujan = tieuDeLow.includes('ramanujan');
  const tapChinhNoiVeCantor = tieuDeLow.includes('cantor');

  if (REGEX_END_SCREEN_RAMANUJAN_CANTOR_1729.test(sach)) {
    const chua1729HoacRam = /(?:số\s*máy\s*1729|\b1729\b|ramanujan)/i.test(sach);
    const chuaCantor = /cantor/i.test(sach);
    if ((chua1729HoacRam && !tapChinhNoiVeRamanujan) || (chuaCantor && !tapChinhNoiVeCantor)) {
      return macDinh;
    }
    if (/số\s*máy\s*1729/i.test(sach)) {
      return macDinh;
    }
  }
  return sach;
}
