import React from 'react';
import type { LoaiBoiCanh, LoaiThoiTiet } from '../kieu_dai';

/**
 * Bang tong mau Editorial sau (Kurzgesagt x OverSimplified) cho 23 boi canh SVG du phong (v4.0).
 * - tint: mau phu nhan (multiply) hop nhat sac do; giam bao hoa nhe de bot choi
 * - suong: mau suong chieu sau (atmospheric perspective) quanh duong chan troi
 * - vignette: do toi goc khung giu mat nguoi xem o trung tam
 */
export type TongMauEditorial = {
  tint: string;
  doTint: number;
  giamBaoHoa: number;
  suong: string;
  doSuong: number;
  vignette: number;
};

const TONG_AM_TRONG_NHA: TongMauEditorial = {
  tint: '#E6C7A4',
  doTint: 0.26,
  giamBaoHoa: 0.24,
  suong: '#F4E6D0',
  doSuong: 0.1,
  vignette: 0.34,
};
const TONG_LANH_HIEN_DAI: TongMauEditorial = {
  tint: '#B9C8D6',
  doTint: 0.26,
  giamBaoHoa: 0.3,
  suong: '#E7EEF3',
  doSuong: 0.1,
  vignette: 0.3,
};
const TONG_NGOAI_TROI: TongMauEditorial = {
  tint: '#D9D3BC',
  doTint: 0.24,
  giamBaoHoa: 0.26,
  suong: '#F1EEE2',
  doSuong: 0.16,
  vignette: 0.26,
};
const TONG_DEM: TongMauEditorial = {
  tint: '#8E9BC4',
  doTint: 0.24,
  giamBaoHoa: 0.14,
  suong: '#4A5A86',
  doSuong: 0.12,
  vignette: 0.42,
};
const TONG_HOANG_HON: TongMauEditorial = {
  tint: '#F0B48E',
  doTint: 0.24,
  giamBaoHoa: 0.18,
  suong: '#FAD7B5',
  doSuong: 0.14,
  vignette: 0.34,
};

const NHOM_DEM: ReadonlySet<string> = new Set([
  'bau_troi_dem_vu_tru',
  'khong_gian_vu_tru_toan',
  'dai_thien_van_phuc_hung',
  'phong_giam_co',
]);
const NHOM_HIEN_DAI: ReadonlySet<string> = new Set([
  'giang_duong_hien_dai',
  'phong_benh_vien',
  'phong_thi_nghiem_co',
  'phong_nen_hai_huoc',
]);
const NHOM_NGOAI_TROI: ReadonlySet<string> = new Set([
  'bo_bien_hy_lap',
  'vuon_tao_dong_que',
  'pho_co_chau_au',
  'rung_nui_thien_nhien',
  'quang_truong_hy_lap',
  'cang_bien_tau_thuy',
  'duong_pho_xe_co',
  'san_truong_co_dien',
  'lang_que_an_do_a_dong',
]);

/** Chon tong mau Editorial theo boi canh & thoi tiet (tat dinh 100%) */
export function chonTongMauEditorial(
  loai: LoaiBoiCanh | string,
  thoiTiet?: LoaiThoiTiet | string,
): TongMauEditorial {
  if (thoiTiet === 'ban_dem' || NHOM_DEM.has(String(loai))) {
    return TONG_DEM;
  }
  if (thoiTiet === 'hoang_hon') {
    return TONG_HOANG_HON;
  }
  if (NHOM_HIEN_DAI.has(String(loai))) {
    return TONG_LANH_HIEN_DAI;
  }
  if (NHOM_NGOAI_TROI.has(String(loai))) {
    return TONG_NGOAI_TROI;
  }
  return TONG_AM_TRONG_NHA;
}

/**
 * Lop chinh mau Editorial phu len boi canh SVG (chi gradient phang + mix-blend, TUYET DOI khong lam mo).
 * Dat trong cung <svg> 1920x1080 cua boi canh, sau cac lop hau/trung/tien canh.
 */
export const LopPhanLoaiMauEditorial: React.FC<{
  loai: LoaiBoiCanh | string;
  thoiTiet?: LoaiThoiTiet | string;
}> = React.memo(({ loai, thoiTiet }) => {
  const tong = chonTongMauEditorial(loai, thoiTiet);
  const id = `edt-${String(loai)}-${String(thoiTiet ?? 'khong')}`;
  return (
    <g pointerEvents="none">
      <defs>
        <linearGradient id={`${id}-suong`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={tong.suong} stopOpacity={0} />
          <stop offset="42%" stopColor={tong.suong} stopOpacity={tong.doSuong * 0.6} />
          <stop offset="62%" stopColor={tong.suong} stopOpacity={tong.doSuong} />
          <stop offset="72%" stopColor={tong.suong} stopOpacity={0} />
        </linearGradient>
        <linearGradient id={`${id}-dat`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="68%" stopColor="#140E12" stopOpacity={0} />
          <stop offset="100%" stopColor="#140E12" stopOpacity={0.24} />
        </linearGradient>
        <radialGradient id={`${id}-vig`} cx="50%" cy="48%" r="72%">
          <stop offset="58%" stopColor="#120D14" stopOpacity={0} />
          <stop offset="100%" stopColor="#120D14" stopOpacity={tong.vignette} />
        </radialGradient>
      </defs>
      {/* 1. Giam bao hoa nhe: bot mau choi, dua ve bang mau Editorial tram am */}
      <rect x={0} y={0} width={1920} height={1080} fill="#808080" opacity={tong.giamBaoHoa} style={{ mixBlendMode: 'saturation' }} />
      {/* 2. Phu tong nhan (multiply) hop nhat hau - trung - tien canh */}
      <rect x={0} y={0} width={1920} height={1080} fill={tong.tint} opacity={tong.doTint} style={{ mixBlendMode: 'multiply' }} />
      {/* 3. Suong chieu sau quanh duong chan troi (atmospheric perspective) */}
      <rect x={0} y={0} width={1920} height={1080} fill={`url(#${id}-suong)`} />
      {/* 4. Mat dat dam dan ve phia ong kinh (tien canh) + vignette goc */}
      <rect x={0} y={0} width={1920} height={1080} fill={`url(#${id}-dat)`} />
      <rect x={0} y={0} width={1920} height={1080} fill={`url(#${id}-vig)`} />
    </g>
  );
});
LopPhanLoaiMauEditorial.displayName = 'LopPhanLoaiMauEditorial';
