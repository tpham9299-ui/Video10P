import type { HieuUngHoatHinhItem, LoaiHieuUngHoatHinh, NhanVatTrongCanh } from '../kieu_dai';
import { kepGiaTri } from '../xuong/duong_cong.ts';
import { tinhKhungXuongCoBan } from '../xuong/he_xuong.ts';
import { lapKeHoachDiChuyen, viTriTheoKeHoach } from '../xuong/buoc_chan.ts';
import { giaiTuTheHieuLuc } from '../nhanvat/bieu_cam_mat.ts';
import { tinhTiLeTamKhung } from '../nhanvat/hoa_trang_va_anh_sang.ts';

/** Khoang dem an toan toi thieu giua day VFX va dinh toc/mu nhan vat (px man hinh, v4.0) */
export const DEM_AN_TOAN_VFX_PX = 36;
/** Do cao toc/mu toi da phia tren tam dau (px cuc bo) + bien nhun squash 5% */
const DO_CAO_TOC_TREN_TAM_DAU = 48;

/** Nua chieu cao phan duoi (tu tam neo xuong day) cua tung VFX noi tren dau, da gom quang sang (px VFX) */
const DAY_VFX_DUOI_TAM: Partial<Record<LoaiHieuUngHoatHinh, number>> = {
  bong_den_nay_so: 40,
  bong_den_y_tuong: 40,
  cham_hoi_nay: 34,
  dau_cham_hoi: 34,
  soc_set_danh: 24,
};
/** Nua be ngang VFX (px VFX) de dat sang ben dau khi khong du cho phia tren */
const NUA_NGANG_VFX: Partial<Record<LoaiHieuUngHoatHinh, number>> = {
  bong_den_nay_so: 54,
  bong_den_y_tuong: 56,
  cham_hoi_nay: 50,
  dau_cham_hoi: 50,
  soc_set_danh: 64,
};

export type ViTriDauNhanVat = {
  /** Tam dau tren khung 1920x1080 */
  x: number;
  yTam: number;
  /** Dinh toc/mu cao nhat (da gom bien nhun) */
  yDinhToc: number;
  /** Ban kinh dau tren man hinh */
  banKinh: number;
  tiLeTong: number;
  dir: number;
};

/**
 * Tinh vi tri dau THUC TE cua nhan vat tu chinh khung xuong FK (v4.0) thay vi hang so uoc luong:
 * gom tuThe hieu luc (ngoi tu dong co ghe), tamKhung, tiLe va vi tri dang di (di_bo / diChuyenDenX).
 */
export function tinhViTriDauNhanVat(
  nv: Pick<
    NhanVatTrongCanh,
    'x' | 'y' | 'tiLe' | 'doTuoi' | 'tuThe' | 'hanhDong' | 'huong' | 'tamKhung' | 'diChuyenDenX'
  >,
  tiLeCanh = 1.25,
  frame = 30,
  thoiLuongCanh = 9999,
): ViTriDauNhanVat {
  const tamKhung = tinhTiLeTamKhung(nv.tamKhung);
  const tiLeTong = Math.max(0.4, (nv.tiLe ?? 1) * tiLeCanh * tamKhung.heSoTiLe);
  const dir = nv.huong === 'trai' ? -1 : 1;
  const hanhDong = nv.hanhDong ?? 'dung_tho';
  const tuThe = giaiTuTheHieuLuc(nv.tuThe, hanhDong);
  const banKinhCucBo = nv.doTuoi === 'thieu_nien' ? 24.5 : 26;

  let dauX = 0;
  let dauY = -188;
  let dichNgang = 0;
  if (nv.doTuoi === 'so_sinh') {
    dauX = -20 * dir;
    dauY = -58;
  } else {
    const xg = tinhKhungXuongCoBan(hanhDong, frame, nv.huong ?? 'phai', {
      doTuoi: nv.doTuoi,
      tuThe,
    });
    dauX = xg.dau.x;
    dauY = xg.dau.y;
    dichNgang = xg.dichNgangNoiBo;
  }

  let xGoc = nv.x;
  if (nv.doTuoi !== 'so_sinh' && (tuThe === 'dung' || tuThe === 'mac_ao_khoac')) {
    const kh = lapKeHoachDiChuyen(
      { x: nv.x, diChuyenDenX: nv.diChuyenDenX, hanhDong },
      nv.huong ?? 'phai',
      thoiLuongCanh,
      tiLeTong,
    );
    if (kh) {
      xGoc = viTriTheoKeHoach(kh, frame);
    }
  }

  const yTam = nv.y + tamKhung.dichY + dauY * tiLeTong;
  return {
    x: xGoc + (dauX + dichNgang) * tiLeTong,
    yTam,
    yDinhToc: yTam - DO_CAO_TOC_TREN_TAM_DAU * tiLeTong,
    banKinh: banKinhCucBo * tiLeTong,
    tiLeTong,
    dir,
  };
}

/**
 * Uoc tinh toa do Y tam dau nhan vat tren khung 1920x1080 (tuong thich nguoc API cu,
 * v4.0 tinh tu khung xuong FK thuc te).
 */
export function tinhDauNhanVatY(
  nv: Pick<NhanVatTrongCanh, 'y' | 'tiLe' | 'doTuoi' | 'tuThe'> &
    Partial<Pick<NhanVatTrongCanh, 'x' | 'hanhDong' | 'huong' | 'tamKhung'>>,
  tiLeCanh = 1.25,
): number {
  return tinhViTriDauNhanVat(
    {
      x: nv.x ?? 960,
      y: nv.y,
      tiLe: nv.tiLe,
      doTuoi: nv.doTuoi,
      tuThe: nv.tuThe,
      hanhDong: nv.hanhDong ?? 'dung_tho',
      huong: nv.huong ?? 'phai',
      tamKhung: nv.tamKhung,
    },
    tiLeCanh,
  ).yTam;
}

function timNhanVatNeoGanNhat(
  item: HieuUngHoatHinhItem,
  ds: readonly NhanVatTrongCanh[],
): NhanVatTrongCanh {
  let nvMucTieu = ds[0];
  let diemTot = Infinity;
  for (const nv of ds) {
    const dist = Math.abs(nv.x - item.x) - (nv.dangNoi ? 90 : 0);
    if (dist < diemTot) {
      diemTot = dist;
      nvMucTieu = nv;
    }
  }
  return nvMucTieu;
}

export type GioiHanVfx = {
  yMin?: number;
  xMin?: number;
  xMax?: number;
};

/**
 * Neo VFX noi phia tren dau (bong den, dau cham hoi, tia set...) theo DINH TOC THUC TE + dem an toan >= 36px:
 * day VFX (gom quang sang & do nay lo xo) luon cao hon dinh toc/mu; neu sat mep tren -> dat sang ben dau.
 */
export function tinhNeoVfxTrenDau(
  loai: LoaiHieuUngHoatHinh,
  dau: ViTriDauNhanVat,
  tiLeVfx = 1,
  gioiHan?: GioiHanVfx,
): { x: number; y: number } {
  const day = (DAY_VFX_DUOI_TAM[loai] ?? 34) * tiLeVfx * 1.2;
  const nuaNgang = (NUA_NGANG_VFX[loai] ?? 50) * tiLeVfx;
  const yMin = gioiHan?.yMin ?? 110;
  const xMin = gioiHan?.xMin ?? 90;
  const xMax = gioiHan?.xMax ?? 1830;
  const yTren = dau.yDinhToc - DEM_AN_TOAN_VFX_PX - day;
  if (yTren >= yMin) {
    return { x: kepGiaTri(dau.x, xMin, xMax), y: Math.round(yTren) };
  }
  // Khong du cho phia tren: dat sang ben dau (uu tien phia truoc mat), cach vien dau >= 36px
  const lech = dau.banKinh + DEM_AN_TOAN_VFX_PX + nuaNgang;
  const xTruoc = dau.x + dau.dir * lech;
  const xSau = dau.x - dau.dir * lech;
  const x = xTruoc >= xMin && xTruoc <= xMax ? xTruoc : xSau;
  return {
    x: kepGiaTri(Math.round(x), xMin, xMax),
    y: Math.round(Math.max(yMin, dau.yTam - dau.banKinh * 0.6)),
  };
}

/**
 * Tinh toa do hien thi an toan cho cac VFX hoat hinh (v4.0):
 * - bong_den_nay_so / bong_den_y_tuong / cham_hoi_nay / dau_cham_hoi / soc_set_danh: noi tren DINH TOC thuc te + dem >= 36px.
 * - mo_hoi_lon / giot_mo_hoi: ben thai duong, ngoai vien dau (khong de len mat).
 * - khoi_boc_tai / mat_xoan_oc / tia_toc_do: neo chuan quanh tam dau.
 * - nhan_chu_hai_huoc ("Ua khoan da?!"): tu dong day ra khoi vung mat/than nhan vat (dac biet khi ngoi ban).
 */
export function tinhToaDoHieuUngAnToan(
  item: HieuUngHoatHinhItem,
  nhanVat?: readonly NhanVatTrongCanh[],
  tiLeCanh = 1.25,
  frame = 30,
  gioiHan?: GioiHanVfx,
  thoiLuongCanh = 9999,
): { x: number; y: number } {
  const ds = nhanVat ?? [];
  if (ds.length === 0) {
    return { x: item.x, y: item.y };
  }
  const tiLeVfx = item.tiLe ?? 1;

  if (
    item.loai === 'bong_den_nay_so' ||
    item.loai === 'bong_den_y_tuong' ||
    item.loai === 'cham_hoi_nay' ||
    item.loai === 'dau_cham_hoi' ||
    item.loai === 'soc_set_danh'
  ) {
    const nvMucTieu = timNhanVatNeoGanNhat(item, ds);
    const dau = tinhViTriDauNhanVat(nvMucTieu, tiLeCanh, frame, thoiLuongCanh);
    return tinhNeoVfxTrenDau(item.loai, dau, tiLeVfx, gioiHan);
  }

  if (item.loai === 'mo_hoi_lon' || item.loai === 'giot_mo_hoi') {
    const nvMucTieu = timNhanVatNeoGanNhat(item, ds);
    const dau = tinhViTriDauNhanVat(nvMucTieu, tiLeCanh, frame, thoiLuongCanh);
    return {
      x: kepGiaTri(Math.round(dau.x - dau.dir * (dau.banKinh + 14 * tiLeVfx)), 90, 1830),
      y: kepGiaTri(Math.round(dau.yTam - dau.banKinh * 0.45), 110, 720),
    };
  }

  if (
    item.loai === 'khoi_boc_tai' ||
    item.loai === 'mat_xoan_oc' ||
    item.loai === 'tia_toc_do'
  ) {
    const nvMucTieu = timNhanVatNeoGanNhat(item, ds);
    const dau = tinhViTriDauNhanVat(nvMucTieu, tiLeCanh, frame, thoiLuongCanh);
    return {
      x: kepGiaTri(dau.x, 120, 1800),
      y: kepGiaTri(Math.round(dau.yTam - 4), 110, 720),
    };
  }

  if (item.loai === 'nhan_chu_hai_huoc') {
    const chu = item.chuHienThi ?? 'Ủa khoan đã?!';
    const tiLe = item.tiLe ?? 1;
    const nuaRong = (Math.max(190, Math.min(430, chu.length * 17 + 62)) / 2) * tiLe;
    const nuaCao = 34 * tiLe;

    let x = item.x;
    let y = item.y;

    for (const nv of ds) {
      const tiLeTong = Math.max(0.5, (nv.tiLe ?? 1) * tiLeCanh);
      const headY = tinhDauNhanVatY(nv, tiLeCanh);
      const nvLeft = nv.x - (nv.tuThe === 'ngoi_ban' ? 125 : 90) * tiLeTong;
      const nvRight = nv.x + (nv.tuThe === 'ngoi_ban' ? 125 : 90) * tiLeTong;
      const nvTop = headY - 46;
      const nvBottom = nv.y + 18;

      const chongNgang = x + nuaRong > nvLeft && x - nuaRong < nvRight;
      const chongDoc = y + nuaCao > nvTop && y - nuaCao < nvBottom;

      if (chongNgang && chongDoc) {
        // Uu tien day len phia tren dau nhan vat (cach dinh dau an toan)
        const yTrenDau = Math.round(headY - 105 - nuaCao * 0.4);
        if (yTrenDau >= 125) {
          y = yTrenDau;
        } else {
          // Neu khong du khong gian tren dau -> day sang khoang trong ngang ben trai/phai
          const benPhaiX = nvRight + nuaRong + 32;
          const benTraiX = nvLeft - nuaRong - 32;
          if (benPhaiX + nuaRong <= 1860) {
            x = benPhaiX;
          } else if (benTraiX - nuaRong >= 60) {
            x = benTraiX;
          } else {
            y = 125;
          }
        }
      }
    }

    return {
      x: kepGiaTri(x, nuaRong + 40, 1880 - nuaRong),
      y: kepGiaTri(y, 118, 860),
    };
  }

  return { x: item.x, y: item.y };
}
