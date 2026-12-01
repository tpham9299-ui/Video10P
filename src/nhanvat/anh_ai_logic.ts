import type { BoAnhNhanVatAi, KieuPhatNgon, LoaiAnhNhanVatAi } from '../kieu_dai';
import { kepGiaTri } from '../xuong/duong_cong.ts';

/**
 * Logic thuan (khong React) cua nhan vat Anime HYBRID v4.1 (Phan B2):
 * - Chon 1 trong 5 anh chan dung AI tach nen (4 bieu cam + bong_lung) theo cam xuc kich ban & goc mat.
 * - Khoa quy tac 180 do: anh AI goc nhin sang PHAI; huong 'trai' -> lat guong scaleX(-1).
 * - Dien xuat song dong tat dinh 100% theo frame + RMS 30fps: nhip tho, nhip nhan khi noi, ha sang nguoi nghe,
 *   cu nhun dan hoi 5 frame khi doi bieu cam. KHONG ham ngau nhien, KHONG lam mo.
 */

export const DANH_SACH_ANH_NHAN_VAT_AI: readonly LoaiAnhNhanVatAi[] = [
  'binh_thuong',
  'vui_ve',
  'suy_tu',
  'bat_ngo',
  'bong_lung',
] as const;

/** 4 anh bieu cam (khong gom bong_lung) */
export type LoaiAnhBieuCamAi = Exclude<LoaiAnhNhanVatAi, 'bong_lung'>;

/**
 * Khung anh AI 640x720 trong he toa do nhan vat (tam dau = 0,0): phu tu dinh toc (-200) den eo (560),
 * can giua theo tam than -> khop vi tri dau / vai cua nhan vat SVG o moi cu may.
 */
export const KHUNG_ANH_AI = {
  rongAnh: 640,
  caoAnh: 720,
  yTren: -200,
  yDuoi: 560,
  get cao(): number {
    return this.yDuoi - this.yTren;
  },
  get rong(): number {
    return (this.cao * this.rongAnh) / this.caoAnh;
  },
} as const;

/** Dai mat trong anh AI: 22% - 42% chieu cao tinh tu dinh anh (dung cho eye_cut_in) */
export const DAI_MAT_ANH_AI = { tu: 0.22, den: 0.42 } as const;

/** v4.2: gioi han duong mat do duoc (ti le chieu cao PNG) - dong bo TAM_MAT_MIN/MAX ben Python */
export const GIOI_HAN_TAM_MAT_AI = { min: 0.14, max: 0.48 } as const;

/** Duong mat mac dinh = tam dai 22%-42% */
export const TAM_MAT_AI_MAC_DINH = (DAI_MAT_ANH_AI.tu + DAI_MAT_ANH_AI.den) / 2;

/** Lam sach 1 gia tri tamMat tu JSON: so huu han trong [0.14, 0.48], nguoc lai mac dinh 0.32 */
export function chuanHoaTamMatAi(giaTri: unknown): number {
  const so = typeof giaTri === 'number' ? giaTri : Number.NaN;
  if (!Number.isFinite(so) || so < GIOI_HAN_TAM_MAT_AI.min || so > GIOI_HAN_TAM_MAT_AI.max) return TAM_MAT_AI_MAC_DINH;
  return so;
}

/** Lam sach ban do tamMatNhanVatAi (id -> ti le duong mat) */
export function chuanHoaBanDoTamMatAi(banDo: unknown): Record<string, number> {
  const ketQua: Record<string, number> = {};
  if (!banDo || typeof banDo !== 'object') return ketQua;
  for (const [id, v] of Object.entries(banDo as Record<string, unknown>)) {
    if (typeof v === 'number' && Number.isFinite(v)) ketQua[id] = chuanHoaTamMatAi(v);
  }
  return ketQua;
}

/** Do sang nguoi dang noi: noi nhe bang anh sang (KHONG vien sticker) */
export const DO_SANG_NGUOI_NOI = 1.04;

/** Nguong RMS de coi la dang phat am (dong bo lip_sync NGUONG_RMS_KHEP_MIENG) */
export const NGUONG_RMS_NHAN_NHIP = 0.08;

/** Ha sang nguoi nghe / nguoi nen de noi bat nguoi dang noi */
export const DO_SANG_NGUOI_NGHE = 0.86;

/** Thoi luong cu nhun dan hoi khi doi bieu cam (frame) */
export const SO_FRAME_NHUN_DOI_BIEU_CAM = 5;

/**
 * Anh xa cam xuc kich ban -> 4 anh chuan:
 * binh_thuong | vui_ve (vui_tuoi/tinh_quai/tu_man) | suy_tu (tram_tu/nghi_ngo/met_moi/hoang_mang/tuc_gian/can_loi_mat_do)
 * | bat_ngo (ngac_nhien/hoang_hot). Chap nhan ca ten anh goc.
 */
export function anhXaCamXucSangAnhAi(camXuc: string | null | undefined): LoaiAnhBieuCamAi {
  switch (String(camXuc ?? '').trim()) {
    case 'vui_ve':
    case 'vui_tuoi':
    case 'tinh_quai':
    case 'tu_man':
      return 'vui_ve';
    case 'suy_tu':
    case 'tram_tu':
    case 'nghi_ngo':
    case 'met_moi':
    case 'hoang_mang':
    case 'tuc_gian':
    case 'can_loi_mat_do':
      return 'suy_tu';
    case 'bat_ngo':
    case 'ngac_nhien':
    case 'hoang_hot':
      return 'bat_ngo';
    default:
      return 'binh_thuong';
  }
}

/** Lam sach bo anh tu JSON: chi giu duong dan chuoi hop le; can it nhat binh_thuong. Rong -> null (fallback SVG). */
export function chuanHoaBoAnhAi(bo: unknown, tapFileCoSan?: ReadonlySet<string> | null): BoAnhNhanVatAi | null {
  if (!bo || typeof bo !== 'object') return null;
  const ketQua: BoAnhNhanVatAi = {};
  for (const loai of DANH_SACH_ANH_NHAN_VAT_AI) {
    const giaTri = (bo as Record<string, unknown>)[loai];
    if (typeof giaTri !== 'string') continue;
    const duong = giaTri.trim().replace(/^\/+/, '');
    if (!duong || !/\.(png|webp)$/i.test(duong)) continue;
    if (tapFileCoSan && !tapFileCoSan.has(duong)) continue;
    ketQua[loai] = duong;
  }
  return ketQua.binh_thuong ? ketQua : null;
}

/** Lam sach ban do anhNhanVatAi theo id nhan vat */
export function chuanHoaBanDoAnhAi(
  banDo: unknown,
  tapFileCoSan?: ReadonlySet<string> | null,
): Record<string, BoAnhNhanVatAi> {
  const ketQua: Record<string, BoAnhNhanVatAi> = {};
  if (!banDo || typeof banDo !== 'object') return ketQua;
  for (const [id, bo] of Object.entries(banDo as Record<string, unknown>)) {
    const sach = chuanHoaBoAnhAi(bo, tapFileCoSan);
    if (sach) ketQua[id] = sach;
  }
  return ketQua;
}

/**
 * Chon tep anh AI: bong_lung khi goc mat bong_lung_sau_vai (thieu -> null de dung SVG bong lung),
 * nguoc lai anh bieu cam (thieu -> binh_thuong).
 */
export function chonTepAnhAi(
  bo: BoAnhNhanVatAi | null | undefined,
  camXuc: string | null | undefined,
  huongMat: string | null | undefined,
): { loai: LoaiAnhNhanVatAi; tep: string } | null {
  if (!bo || !bo.binh_thuong) return null;
  if (huongMat === 'bong_lung_sau_vai') {
    return bo.bong_lung ? { loai: 'bong_lung', tep: bo.bong_lung } : null;
  }
  const loai = anhXaCamXucSangAnhAi(camXuc);
  const tep = bo[loai];
  return tep ? { loai, tep } : { loai: 'binh_thuong', tep: bo.binh_thuong };
}

/** Khoa quy tac 180 do cho anh AI (goc nhin PHAI): 'trai' -> lat guong scaleX(-1) */
export function tinhLatAnhAi(huong: 'trai' | 'phai' | null | undefined): { lat: 1 | -1; transform: string } {
  return huong === 'trai' ? { lat: -1, transform: 'scaleX(-1)' } : { lat: 1, transform: 'none' };
}

export type DienXuatAnhAi = {
  /** Phong ngang / doc tong hop (neo o eo) */
  scaleX: number;
  scaleY: number;
  /** Dich doc (px he toa do nhan vat) */
  translateY: number;
  /** Nghieng nhe (do) */
  xoay: number;
  /** Do sang CSS brightness (1 = goc, 0.86 nguoi nghe) */
  doSang: number;
  /** 0..1: do dam vien sang nguoi dang noi */
  vienSang: number;
  /** Dang nhan nhip theo RMS */
  dangNhanNhip: boolean;
};

/**
 * Dien xuat anh AI tat dinh:
 * - Nhip tho lien tuc: scaleY 1.000..1.012, translateY +-2px (sin(frame), chu ky ~3s).
 * - doi_thoai + nguoi dang noi + RMS > nguong: scale 1.000..1.025 theo bien do + nghieng +-1.2 do + vien sang.
 * - noi_tam: dung tinh diu (nhip tho giam mot nua, khong nhan nhip); nguoi nghe: brightness 0.86.
 * - tienDoNhun (0..1 tu spring 5 frame khi doi bieu cam): nhun dan hoi squash-stretch nhanh.
 */
export function tinhDienXuatAnhAi(tuyChon: {
  frame: number;
  seed: number;
  kieuPhatNgon?: KieuPhatNgon | null;
  laNguoiDangNoi?: boolean;
  dangNghe?: boolean;
  cuongDoGiong?: number | null;
  /** Tien do spring cu nhun (null/undefined = khong nhun) */
  tienDoNhun?: number | null;
}): DienXuatAnhAi {
  const f = Number.isFinite(tuyChon.frame) ? Math.max(0, tuyChon.frame) : 0;
  const pha = (Math.abs(Math.floor(tuyChon.seed || 0)) % 360) * (Math.PI / 180);
  const noiTam = tuyChon.kieuPhatNgon === 'noi_tam';
  const heSoTho = noiTam || tuyChon.dangNghe ? 0.5 : 1;
  const song = Math.sin((f / 90) * Math.PI * 2 + pha);
  let scaleY = 1 + 0.006 * (1 + song) * heSoTho;
  let scaleX = 1;
  const translateY = 2 * Math.sin((f / 90) * Math.PI * 2 + pha + Math.PI / 2) * heSoTho;
  let xoay = 0;

  const dangNoiThoai = tuyChon.kieuPhatNgon === 'doi_thoai' && Boolean(tuyChon.laNguoiDangNoi);
  const rms = kepGiaTri(Number(tuyChon.cuongDoGiong ?? 0) || 0, 0, 1);
  const dangNhanNhip = dangNoiThoai && rms > NGUONG_RMS_NHAN_NHIP;
  if (dangNhanNhip) {
    const k = kepGiaTri((rms - NGUONG_RMS_NHAN_NHIP) / (1 - NGUONG_RMS_NHAN_NHIP), 0, 1);
    const nhan = 1 + 0.025 * k;
    scaleX *= nhan;
    scaleY *= nhan;
    xoay = 1.2 * k * Math.sin(f * 0.37 + pha * 3);
  }

  const t = tuyChon.tienDoNhun;
  if (typeof t === 'number' && Number.isFinite(t)) {
    const tt = kepGiaTri(t, 0, 1.2);
    // Squash luc cham (doan dau) -> stretch vuot nhe -> on dinh 1
    const bien = Math.sin(Math.PI * kepGiaTri(tt, 0, 1)) * (1 - kepGiaTri(tt - 1, 0, 1));
    scaleY *= 1 - 0.05 * bien;
    scaleX *= 1 + 0.04 * bien;
  }

  return {
    scaleX: Number(kepGiaTri(scaleX, 0.9, 1.08).toFixed(5)),
    scaleY: Number(kepGiaTri(scaleY, 0.9, 1.08).toFixed(5)),
    translateY: Number(translateY.toFixed(3)),
    xoay: Number(kepGiaTri(xoay, -1.2, 1.2).toFixed(3)),
    doSang: tuyChon.dangNghe && !tuyChon.laNguoiDangNoi ? DO_SANG_NGUOI_NGHE : 1,
    vienSang: dangNoiThoai ? 1 : 0,
    dangNhanNhip,
  };
}

/**
 * Chuoi CSS filter vien sang SAC NET cho anh tach nen (drop-shadow ban kinh 0 theo 4 huong, KHONG lam mo)
 * + do sang. Tra '' neu khong can.
 */
export function taoFilterAnhAi(
  doSang: number,
  vien?: { mau: string; doDay: number; bongCung?: number } | null,
): string {
  const phan: string[] = [];
  if (vien && vien.doDay > 0) {
    const d = Number(vien.doDay.toFixed(2));
    phan.push(
      `drop-shadow(${d}px 0 0 ${vien.mau})`,
      `drop-shadow(-${d}px 0 0 ${vien.mau})`,
      `drop-shadow(0 ${d}px 0 ${vien.mau})`,
      `drop-shadow(0 -${d}px 0 ${vien.mau})`,
    );
    // Bong cung poster (offset dac, ban kinh 0) tach nhan vat khoi nen
    if (vien.bongCung && vien.bongCung > 0) {
      const b = Number(vien.bongCung.toFixed(2));
      phan.push(`drop-shadow(${b}px ${b}px 0 #07070C)`);
    }
  }
  if (Number.isFinite(doSang) && Math.abs(doSang - 1) > 1e-3) {
    phan.push(`brightness(${Number(doSang.toFixed(3))})`);
  }
  return phan.join(' ');
}

/**
 * v4.2: filter hoa tron anh sang tu nhien cho anh AI trong VIDEO: nguoi noi noi nhe (brightness 1.04 + saturate
 * + contrast nhe), nguoi nghe toi 0.86. TUYET DOI khong drop-shadow / stroke -> khong lo vien trang kieu sticker.
 */
export function taoFilterHoaSangAnhAi(doSang: number, noiBat: boolean): string {
  const phan: string[] = [];
  const sang = noiBat ? Math.max(doSang, 0) * DO_SANG_NGUOI_NOI : doSang;
  if (Number.isFinite(sang) && Math.abs(sang - 1) > 1e-3) phan.push(`brightness(${Number(sang.toFixed(3))})`);
  if (noiBat) phan.push('saturate(1.06)', 'contrast(1.03)');
  return phan.join(' ');
}

/** Tra ve so frame ke tu lan doi anh bieu cam gan nhat trong cua so `cuaSo` frame (null neu khong doi) */
export function timFrameTuKhiDoiAnh(
  layLoaiAnh: (frame: number) => string,
  frame: number,
  cuaSo = SO_FRAME_NHUN_DOI_BIEU_CAM + 1,
): number | null {
  const f = Math.floor(Math.max(0, frame));
  let hienTai = layLoaiAnh(f);
  for (let d = 1; d <= cuaSo && f - d >= 0; d++) {
    const truoc = layLoaiAnh(f - d);
    if (truoc !== hienTai) return d - 1;
    hienTai = truoc;
  }
  return null;
}

/**
 * eye_cut_in: chon anh AI de phong can dai mat. Uu tien dung cam xuc neu la suy_tu/bat_ngo,
 * nguoc lai bat_ngo -> suy_tu. Khong co -> null (dung can mat SVG).
 */
export function chonAnhCanMatAi(
  bo: BoAnhNhanVatAi | null | undefined,
  camXuc: string | null | undefined,
): { loai: 'suy_tu' | 'bat_ngo'; tep: string } | null {
  if (!bo) return null;
  const loai = anhXaCamXucSangAnhAi(camXuc);
  if ((loai === 'suy_tu' || loai === 'bat_ngo') && bo[loai]) return { loai, tep: bo[loai] as string };
  if (bo.bat_ngo) return { loai: 'bat_ngo', tep: bo.bat_ngo };
  if (bo.suy_tu) return { loai: 'suy_tu', tep: bo.suy_tu };
  return null;
}

/**
 * Khung dat anh AI (px man hinh 1920x1080) sao cho dai mat 22%-42% chieu cao anh lap day dai cat
 * cao `caoDai` px quanh tam doc 540, day vao rat cham theo tien do (0..1) de giu nhip dien anh.
 */
export function tinhKhungCanMatAi(
  caoDai: number,
  tienDo = 0,
  rongKhung = 1920,
  caoKhung = 1080,
  /** v4.2: duong mat do tu anh (ti le chieu cao PNG); thieu -> tam dai 22%-42% */
  tamMat?: number | null,
): { x: number; y: number; w: number; h: number } {
  const dai = DAI_MAT_ANH_AI.den - DAI_MAT_ANH_AI.tu;
  const day = 1 + 0.05 * kepGiaTri(tienDo, 0, 1);
  const h = (Math.max(120, caoDai) / dai) * day;
  const w = (h * KHUNG_ANH_AI.rongAnh) / KHUNG_ANH_AI.caoAnh;
  // v4.2: dat DUONG MAT THAT vao dung tam doc dai cat (540) -> mat khong tut sat mep duoi
  const tamDai = tamMat == null ? TAM_MAT_AI_MAC_DINH : chuanHoaTamMatAi(tamMat);
  return {
    x: Number((rongKhung / 2 - w / 2).toFixed(2)),
    y: Number((caoKhung / 2 - tamDai * h).toFixed(2)),
    w: Number(w.toFixed(2)),
    h: Number(h.toFixed(2)),
  };
}
