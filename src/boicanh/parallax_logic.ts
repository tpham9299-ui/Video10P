/**
 * Logic thuan Parallax tien canh da tang (khong React) - tat dinh 100%.
 * Tang cang gan ong kinh truot cang nhanh, NGUOC chieu panX may quay.
 */

/** He so lech parallax cua 3 tang tien canh: bui (cham) < la (vua) < khung toi (nhanh) */
export const HE_SO_PARALLAX_TIEN_CANH = { bui: 0.25, la: 0.45, khungToi: 0.9 } as const;

/** Do lech ngang (px) cua 1 tang tien canh theo panX (gioi han bien do +-180px) */
export function tinhLechParallax(panX: number, heSo: number): number {
  const p = Number.isFinite(panX) ? Math.max(-180, Math.min(180, panX)) : 0;
  return -p * heSo;
}
