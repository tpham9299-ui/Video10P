import type { HuongNhanVat, LoaiHanhDong } from '../kieu_dai';
import type { DieuKhienDiBo } from './dong_tac.ts';
import { easeInOutSine, kepGiaTri, noiSuy } from './duong_cong.ts';

/**
 * Van toc tham chieu (px cuc bo / frame) khi buoc het bien do voi chu ky 24 frame:
 * 2 buoc x ~94px (dui 46 + cang chan 45, goc dui +-31 do) / 24 frame ~= 7.8px.
 * Toc do ban chan tren mat dat trung binh = van toc than -> ban chan KHONG truot tai cho.
 */
export const VAN_TOC_THAM_CHIEU_DI_BO = 7.8;
const CHU_KY_BUOC_FRAME = 24;
/** Khoang di vao vi tri mac dinh (px cuc bo) khi di_bo khong khai bao diChuyenDenX */
export const QUANG_DUONG_DI_VAO_MAC_DINH = 230;

export type KeHoachDiChuyen = {
  x0: number;
  x1: number;
  frameBatDau: number;
  soFrame: number;
};

/**
 * Lap ke hoach dich ngang cho nhan vat (v4.0):
 * - Co diChuyenDenX: di tu x -> diChuyenDenX trong ca canh (easeInOutSine).
 * - hanhDong 'di_bo' ma KHONG co diChuyenDenX: tu dong "di vao vi tri" mot doan ngan theo huong nhin
 *   roi dung lai dung moc x (thay vi buoc tai cho truot chan).
 */
export function lapKeHoachDiChuyen(
  trangThai: { x: number; diChuyenDenX?: number; hanhDong: LoaiHanhDong },
  huong: HuongNhanVat,
  tongFrame: number,
  tiLeTong: number,
): KeHoachDiChuyen | null {
  const T = Math.max(1, Number.isFinite(tongFrame) ? tongFrame : 1);
  if (typeof trangThai.diChuyenDenX === 'number' && Number.isFinite(trangThai.diChuyenDenX)) {
    return { x0: trangThai.x, x1: trangThai.diChuyenDenX, frameBatDau: 0, soFrame: T };
  }
  if (trangThai.hanhDong !== 'di_bo') {
    return null;
  }
  const tl = Math.max(0.2, Number.isFinite(tiLeTong) ? tiLeTong : 1);
  const dir = huong === 'trai' ? -1 : 1;
  const D = QUANG_DUONG_DI_VAO_MAC_DINH * tl;
  // easeInOutSine: van toc dinh = pi/2 * D/T -> chon T = 2D/V de dinh ~0.78V (buoc tu nhien)
  const soFrameLyTuong = Math.round((2 * QUANG_DUONG_DI_VAO_MAC_DINH) / VAN_TOC_THAM_CHIEU_DI_BO);
  const soFrame = kepGiaTri(soFrameLyTuong, 24, Math.max(24, Math.floor(T * 0.7)));
  return { x0: trangThai.x - dir * D, x1: trangThai.x, frameBatDau: 0, soFrame };
}

export function viTriTheoKeHoach(kh: KeHoachDiChuyen, frame: number): number {
  const t = kepGiaTri((frame - kh.frameBatDau) / Math.max(1, kh.soFrame), 0, 1);
  return noiSuy(kh.x0, kh.x1, easeInOutSine(t));
}

/**
 * Tich phan pha buoc chan theo quang duong thuc (tat dinh 100%):
 * nhip buoc giam khi cham (toi thieu 50%), bien do = van toc / (V_ref * nhip) -> khong truot chan.
 */
export function tinhDieuKhienDiBo(
  kh: KeHoachDiChuyen,
  frame: number,
  tiLeTong: number,
): DieuKhienDiBo {
  const tl = Math.max(0.2, Number.isFinite(tiLeTong) ? tiLeTong : 1);
  const f = Number.isFinite(frame) ? frame : 0;
  const vanTocCucBo = (i: number) =>
    Math.abs(viTriTheoKeHoach(kh, i) - viTriTheoKeHoach(kh, i - 1)) / tl;
  // Sai buoc muc tieu theo van toc (toi da 66px, trong tam voi chan 91px)
  const saiBuocMucTieu = (v: number) => kepGiaTri((v * 12) / 0.8, 0, 66);
  // Nhip buoc suy ra tu sai buoc CO DINH cua pha tru: chan tru lui dung bang van toc than => khong truot
  const nhip = (v: number, S: number) => (v < 0.02 ? 0 : Math.min(1.4, (v * 12) / Math.max(S, 4)));
  const buocPha = (Math.PI * 2) / CHU_KY_BUOC_FRAME;

  let pha = 0;
  // Pha tru dau tien: chot sai buoc theo van toc lon nhat 12 frame toi (khong bat dau bang buoc ti hon)
  let vDauMax = 0;
  for (let i = 1; i <= 12; i++) {
    vDauMax = Math.max(vDauMax, vanTocCucBo(i));
  }
  let S = saiBuocMucTieu(vDauMax);
  let STruoc = S;
  const fNguyen = Math.floor(Math.max(0, f));
  const tienMotBuoc = (v: number, phan: number) => {
    const phaMoi = pha + nhip(v, S) * buocPha * phan;
    if (Math.floor(phaMoi / Math.PI) > Math.floor(pha / Math.PI)) {
      // Bat dau pha tru moi (chan con lai vua dat xuong): chot sai buoc moi cho ca pha tru
      STruoc = S;
      S = saiBuocMucTieu(v);
    }
    pha = phaMoi;
  };
  for (let i = 1; i <= fNguyen; i++) {
    tienMotBuoc(vanTocCucBo(i), 1);
  }
  if (f > fNguyen) {
    tienMotBuoc(vanTocCucBo(fNguyen + 1), f - fNguyen);
  }
  if (f < 0) {
    pha = 0;
  }
  const v = vanTocCucBo(Math.max(f, 0));
  const bienDo = kepGiaTri(v / (VAN_TOC_THAM_CHIEU_DI_BO * 0.75), 0, 1);
  // Dang di: chan IK 100%; sau khi dung han: tron ve tu the dung trong 10 frame (dat chan vung xuong)
  const fDung = kh.frameBatDau + kh.soFrame;
  const tronIK = f <= fDung ? 1 : kepGiaTri(1 - (f - fDung) / 10, 0, 1);
  return { pha, bienDo, saiBuoc: S, saiBuocTruoc: STruoc, saiBuocTiep: saiBuocMucTieu(v), tronIK };
}
