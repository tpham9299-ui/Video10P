import type { LoaiBieuCam, LoaiBoiCanh, LoaiHanhDong, TuTheNhanVat } from '../kieu_dai';

/**
 * Flat Editorial 2.5D (v4.0): 6 bo bieu cam mat co MI MAT & LONG MAY ro rang
 * thay cho mat cham tron trong vo hon.
 */
export type BoMatEditorial =
  | 'binh_thuong'
  | 'cuoi_cong'
  | 'nheo_di_dom'
  | 'mo_to_bat_ngo'
  | 'nhiu_suy_tu'
  | 'met_moi';

export const DANH_SACH_BO_MAT_EDITORIAL: readonly BoMatEditorial[] = [
  'binh_thuong',
  'cuoi_cong',
  'nheo_di_dom',
  'mo_to_bat_ngo',
  'nhiu_suy_tu',
  'met_moi',
] as const;

export type ThamSoBoMat = {
  bo: BoMatEditorial;
  /** Ban kinh ngang/doc tron mat */
  rx: number;
  ry: number;
  /** Do phu mi tren (0 = mo han, 1 = nham han) */
  phuMiTren: number;
  /** Do nang mi duoi (0..0.4) - nheo mat */
  nangMiDuoi: number;
  /** Ban kinh con nguoi + diem sang */
  rNguoi: number;
  rDiemSang: number;
  /** Long may: do nang chung (px, am = cao hon), do nghieng dau trong/ngoai, do cong */
  mayNang: number;
  mayTrong: number;
  mayNgoai: number;
  mayCong: number;
  /** Lech rieng long may phia sau (nhuong may di dom) */
  mayLechSau: number;
  /** Do dam ma ung (0..1) */
  maUng: number;
  /** Mat cuoi cong hinh vong cung (khong ve trong mat) */
  matCuoiCong: boolean;
  /** Nep nhan giua 2 long may (suy tu / tuc gian) */
  nepNhan: boolean;
  /** Quang tham duoi mat (met moi) */
  quangTham: boolean;
};

/** Anh xa 9 LoaiBieuCam du lieu vao 6 bo mat Editorial */
export function chonBoMatTheoBieuCam(bieuCam: LoaiBieuCam | undefined): BoMatEditorial {
  switch (bieuCam) {
    case 'vui_tuoi':
      return 'cuoi_cong';
    case 'tinh_quai':
    case 'tu_man':
      return 'nheo_di_dom';
    case 'ngac_nhien':
    case 'hoang_mang':
      return 'mo_to_bat_ngo';
    case 'tram_tu':
    case 'tuc_gian':
      return 'nhiu_suy_tu';
    case 'can_loi_mat_do':
      return 'met_moi';
    case 'binh_thuong':
    default:
      return 'binh_thuong';
  }
}

/** Tham so hinh hoc tat dinh cho tung bo mat (toa do cuc bo dau ban kinh ~26px) */
export function tinhThamSoBoMat(bieuCam: LoaiBieuCam | undefined): ThamSoBoMat {
  const bo = chonBoMatTheoBieuCam(bieuCam);
  const coSo: ThamSoBoMat = {
    bo,
    rx: 3.5,
    ry: 4.4,
    phuMiTren: 0.16,
    nangMiDuoi: 0,
    rNguoi: 2.35,
    rDiemSang: 0.95,
    mayNang: 0,
    mayTrong: 0,
    mayNgoai: 0.4,
    mayCong: 1.5,
    mayLechSau: 0,
    maUng: 0.3,
    matCuoiCong: false,
    nepNhan: false,
    quangTham: false,
  };
  switch (bo) {
    case 'cuoi_cong':
      return { ...coSo, matCuoiCong: true, mayNang: -1.6, mayCong: 2.4, maUng: 0.55 };
    case 'nheo_di_dom':
      return {
        ...coSo,
        rx: 3.7,
        ry: 4.1,
        phuMiTren: bieuCam === 'tu_man' ? 0.52 : 0.44,
        nangMiDuoi: 0.18,
        mayNang: bieuCam === 'tu_man' ? 0.6 : 0,
        mayTrong: bieuCam === 'tu_man' ? 0.4 : 1.2,
        mayNgoai: -0.6,
        mayCong: 1.1,
        mayLechSau: bieuCam === 'tinh_quai' ? -3.2 : -1.2,
        maUng: 0.36,
      };
    case 'mo_to_bat_ngo':
      return {
        ...coSo,
        rx: 4.5,
        ry: 5.5,
        phuMiTren: 0,
        rNguoi: bieuCam === 'hoang_mang' ? 2.1 : 2.5,
        rDiemSang: 1.25,
        mayNang: -4.2,
        mayTrong: bieuCam === 'hoang_mang' ? -1.6 : 0,
        mayNgoai: bieuCam === 'hoang_mang' ? 1.4 : 0.2,
        mayCong: 2.8,
        maUng: 0.4,
      };
    case 'nhiu_suy_tu':
      return {
        ...coSo,
        rx: 3.4,
        ry: 4.1,
        phuMiTren: bieuCam === 'tuc_gian' ? 0.36 : 0.3,
        mayNang: 1,
        mayTrong: bieuCam === 'tuc_gian' ? 3.4 : 2.2,
        mayNgoai: -1.2,
        mayCong: 0.4,
        maUng: bieuCam === 'tuc_gian' ? 0.42 : 0.22,
        nepNhan: true,
      };
    case 'met_moi':
      return {
        ...coSo,
        rx: 3.6,
        ry: 4.1,
        phuMiTren: 0.58,
        mayNang: 0.8,
        mayTrong: -1.4,
        mayNgoai: 2.2,
        mayCong: 0.6,
        maUng: 0.12,
        quangTham: true,
      };
    case 'binh_thuong':
    default:
      return coSo;
  }
}

/**
 * Tra ve path SVG cua phan elip NAM DUOI duong ngang y0 (mi mat tren che phan tren),
 * tat dinh 100% khong can clipPath. Tra ve chuoi rong neu bi che het.
 */
export function phanElipDuoiDuongNgang(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  y0: number,
): string {
  const f = (v: number) => v.toFixed(2);
  if (y0 <= cy - ry) {
    return `M ${f(cx - rx)} ${f(cy)} A ${f(rx)} ${f(ry)} 0 1 0 ${f(cx + rx)} ${f(cy)} A ${f(rx)} ${f(ry)} 0 1 0 ${f(cx - rx)} ${f(cy)} Z`;
  }
  if (y0 >= cy + ry - 0.05) {
    return '';
  }
  const k = (y0 - cy) / ry;
  const nua = rx * Math.sqrt(Math.max(0, 1 - k * k));
  const lon = y0 < cy ? 1 : 0;
  return `M ${f(cx - nua)} ${f(y0)} A ${f(rx)} ${f(ry)} 0 ${lon} 0 ${f(cx + nua)} ${f(y0)} Z`;
}

/**
 * Luat vat ly san khau (v4.0): dong tac ngoi BAT BUOC co ghe/ban -> tu nang tuThe 'dung'
 * sang 'ngoi_ban' khi hanhDong = 'ngoi_doc_sach' (cam ngoi lo lung giua khong trung).
 */
export function giaiTuTheHieuLuc(
  tuThe: TuTheNhanVat | undefined,
  hanhDong: LoaiHanhDong | undefined,
): TuTheNhanVat {
  const tt = tuThe ?? 'dung';
  if (hanhDong === 'ngoi_doc_sach' && (tt === 'dung' || tt === 'mac_ao_khoac')) {
    return 'ngoi_ban';
  }
  return tt;
}

export type KieuGheNgoi = 'go_co_dien' | 'hien_dai' | 'tang_da_ngoai_troi';

const BOI_CANH_HIEN_DAI: ReadonlySet<string> = new Set([
  'giang_duong_hien_dai',
  'phong_benh_vien',
  'khong_gian_vu_tru_toan',
]);

const BOI_CANH_NGOAI_TROI: ReadonlySet<string> = new Set([
  'bo_bien_hy_lap',
  'vuon_tao_dong_que',
  'rung_nui_thien_nhien',
  'bau_troi_dem_vu_tru',
  'quang_truong_hy_lap',
  'cang_bien_tau_thuy',
  'duong_pho_xe_co',
  'pho_co_chau_au',
  'san_truong_co_dien',
  'lang_que_an_do_a_dong',
]);

/** Chon kieu ghe/ban phu hop boi canh cho tu the ngoi */
export function chonKieuGheTheoBoiCanh(boiCanh: LoaiBoiCanh | string | undefined | null): KieuGheNgoi {
  const bc = String(boiCanh || '');
  if (BOI_CANH_NGOAI_TROI.has(bc)) {
    return 'tang_da_ngoai_troi';
  }
  if (BOI_CANH_HIEN_DAI.has(bc)) {
    return 'hien_dai';
  }
  return 'go_co_dien';
}
