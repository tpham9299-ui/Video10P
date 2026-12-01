import type {
  GocMayAnime,
  KieuPhatNgon,
  LoaiBieuCam,
  LoaiHanhDong,
} from '../kieu_dai';
import { tinhLipSyncChoFrame, type KhauHinhMieng } from './lip_sync.ts';
import { bamTatDinh } from '../vfx/tat_dinh.ts';
import { kepGiaTri, springTatDinh } from '../xuong/duong_cong.ts';

/**
 * Logic thuan (khong React) cua nhan vat Anime Cel-Shaded v4.0:
 * 3 goc quay mat, mat Anime nhieu lop, chop mat, Limited Animation (toc/vat ao/nhip tho),
 * khoa nhep mieng theo kieuPhatNgon va nhun Chibi bang spring tat dinh.
 * 100% tat dinh theo frame + seed (KHONG ham ngau nhien).
 */

/** 3 goc quay mat nhan vat Anime */
export type HuongMatAnime = 'chinh_dien' | 'nghieng_3_4' | 'bong_lung_sau_vai';

export const DANH_SACH_HUONG_MAT_ANIME: readonly HuongMatAnime[] = [
  'chinh_dien',
  'nghieng_3_4',
  'bong_lung_sau_vai',
] as const;

/** Khung ve nhan vat: ban than (nguc/eo tro len) hoac toan than */
export type KhungNhanVatAnime = 'ban_than' | 'toan_than';

/** 4 tu the tay o khung ban than */
export type TuTheTayAnime = 'tha_long' | 'chong_cam' | 'gio_ngon' | 'giang_tay';

export type ThamSoMatAnime = {
  /** Do mo mat 0.15 (nheo) .. 1.15 (mo to) */
  moMat: number;
  /** Goc nghieng long may (do). Duong = dau trong cup xuong (tuc gian/quyet tam), am = nhuong len (lo lang/ngac nhien) */
  nghiengMay: number;
  /** Do nang long may (px, am = nang cao) */
  nangMay: number;
  /** Ti le dong tu 0.6 (soc, dong tu nho) .. 1.15 */
  tiLeDongTu: number;
  /** Do cong mieng khi khep: duong = cuoi, am = meu */
  congMieng: number;
  /** Do ma ung 0..1 */
  maUng: number;
  /** Mat cuoi cong ^ ^ (nham mat cuoi) */
  matCuoiCong: boolean;
};

/** Bang tham so mat/may/mieng Anime theo 9 bieu cam (tat dinh) */
export function tinhThamSoMatAnime(bieuCam: LoaiBieuCam | undefined): ThamSoMatAnime {
  switch (bieuCam) {
    case 'vui_tuoi':
      return { moMat: 0.95, nghiengMay: -6, nangMay: -4, tiLeDongTu: 1.05, congMieng: 0.8, maUng: 0.55, matCuoiCong: false };
    case 'ngac_nhien':
      return { moMat: 1.15, nghiengMay: -12, nangMay: -12, tiLeDongTu: 0.62, congMieng: -0.1, maUng: 0.15, matCuoiCong: false };
    case 'tuc_gian':
      return { moMat: 0.72, nghiengMay: 18, nangMay: 4, tiLeDongTu: 0.82, congMieng: -0.7, maUng: 0.3, matCuoiCong: false };
    case 'hoang_mang':
      return { moMat: 1.02, nghiengMay: -16, nangMay: -6, tiLeDongTu: 0.78, congMieng: -0.45, maUng: 0.2, matCuoiCong: false };
    case 'tinh_quai':
      return { moMat: 0.62, nghiengMay: 10, nangMay: 0, tiLeDongTu: 1.0, congMieng: 0.65, maUng: 0.1, matCuoiCong: false };
    case 'tram_tu':
      return { moMat: 0.74, nghiengMay: -9, nangMay: 2, tiLeDongTu: 1.0, congMieng: -0.12, maUng: 0, matCuoiCong: false };
    case 'can_loi_mat_do':
      return { moMat: 0.55, nghiengMay: -14, nangMay: -2, tiLeDongTu: 0.95, congMieng: -0.3, maUng: 1, matCuoiCong: false };
    case 'tu_man':
      return { moMat: 0.5, nghiengMay: 6, nangMay: -2, tiLeDongTu: 1.0, congMieng: 0.9, maUng: 0.25, matCuoiCong: true };
    case 'binh_thuong':
    default:
      return { moMat: 0.92, nghiengMay: 0, nangMay: 0, tiLeDongTu: 1.0, congMieng: 0.2, maUng: 0.2, matCuoiCong: false };
  }
}

/**
 * Do khep mi khi chop mat tu nhien 0 (mo) .. 1 (nham han).
 * Chu ky 96..143 frame theo seed, moi lan chop 6 frame (1 -> nham -> mo), tat dinh 100%.
 */
export function tinhChopMatAnime(frame: number, seed: number): number {
  const f = Number.isFinite(frame) ? Math.max(0, Math.floor(frame)) : 0;
  const s = Math.abs(Math.floor(Number.isFinite(seed) ? seed : 0));
  const chuKy = 96 + (s % 48);
  const pha = (f + (s % chuKy)) % chuKy;
  const BANG_CHOP = [0.45, 1, 1, 0.7, 0.3, 0.08];
  return pha < BANG_CHOP.length ? BANG_CHOP[pha] : 0;
}

export type ChuyenDongLimited = {
  /** Frame da luong tu hoa "animate on twos" dac trung Limited Animation */
  frameHai: number;
  /** Do lech ngon toc mai (px) theo gio */
  tocBay: number;
  /** Do lech duoi toc / toc sau (px) */
  duoiTocBay: number;
  /** Do lech vat ao (px) */
  vatAo: number;
  /** Do nhap nho vai theo nhip tho (px, am = vai nang len) */
  nhipTho: number;
  /** Do nghieng dau rat nhe (do) */
  nghiengDau: number;
};

/**
 * Chuyen dong Limited Animation: toc mai/duoi toc/vat ao rung theo gio bang sin(frame),
 * vai phap phong nhip tho chu ky ~3s. Luong tu hoa theo buoc 2 frame (on twos) nhu anime TV.
 */
export function tinhChuyenDongLimited(frame: number, seed: number, cuongDoGio = 1): ChuyenDongLimited {
  const f = Number.isFinite(frame) ? Math.max(0, frame) : 0;
  const frameHai = Math.floor(f / 2) * 2;
  const pha = (Math.abs(seed) % 360) * (Math.PI / 180);
  const gio = kepGiaTri(Number.isFinite(cuongDoGio) ? cuongDoGio : 1, 0, 2.5);
  const tocBay = (Math.sin(frameHai * 0.11 + pha) * 3.2 + Math.sin(frameHai * 0.23 + pha * 2) * 1.4) * gio;
  const duoiTocBay = (Math.sin(frameHai * 0.09 + pha + 0.8) * 5.5 + Math.sin(frameHai * 0.19 + pha) * 1.8) * gio;
  const vatAo = Math.sin(frameHai * 0.13 + pha + 1.6) * 2.6 * gio;
  const nhipTho = -Math.max(0, Math.sin((frameHai / 90) * Math.PI * 2 + pha)) * 3.4;
  const nghiengDau = Math.sin(frameHai * 0.035 + pha) * 1.2;
  return {
    frameHai,
    tocBay: Number(tocBay.toFixed(3)),
    duoiTocBay: Number(duoiTocBay.toFixed(3)),
    vatAo: Number(vatAo.toFixed(3)),
    nhipTho: Number(nhipTho.toFixed(3)),
    nghiengDau: Number(nghiengDau.toFixed(3)),
  };
}

/**
 * KHOA NHEP MIENG Anime v4.0: chi mo 4 khau hinh khop RMS 30fps khi kieuPhatNgon === 'doi_thoai'
 * VA nhan vat la nguoi dang noi. 'noi_tam' / 'dan_chuyen' -> mieng im (khau hinh 0) tuyet doi.
 */
export function tinhKhauHinhMiengAnime(tuyChon: {
  kieuPhatNgon: KieuPhatNgon;
  laNguoiDangNoi: boolean;
  frame: number;
  seed: number;
  bienDoAmThanh?: readonly number[] | null;
}): KhauHinhMieng {
  if (tuyChon.kieuPhatNgon !== 'doi_thoai' || !tuyChon.laNguoiDangNoi) {
    return 0;
  }
  return tinhLipSyncChoFrame(tuyChon.frame, tuyChon.seed, tuyChon.bienDoAmThanh).khauHinh;
}

export type NhunChibi = {
  /** Ti le phong toan bo nhan vat Chibi (bat ra bang spring) */
  tiLe: number;
  /** Co gian theo truc Y (squash & stretch bao toan dien tich) */
  coY: number;
  coX: number;
  /** Do nay len (px, am = bat len) */
  nayY: number;
  /** 0..1 da bat xong (sau 1.5-2s) */
  tienDo: number;
};

/** Thoi luong nhun Chibi 1.5 - 2s */
export const THOI_LUONG_NHUN_CHIBI_GIAY = 1.75;

/**
 * Nhun Chibi sieu bieu cam bang spring tat dinh: bat ra (pop) + 3 nhip nay tat dan trong 1.5-2s.
 */
export function tinhNhunChibi(frame: number, fps = 30): NhunChibi {
  const f = Number.isFinite(frame) ? Math.max(0, frame) : 0;
  const tongFrame = Math.round(THOI_LUONG_NHUN_CHIBI_GIAY * Math.max(1, fps));
  const pop = springTatDinh(f, 9, 220, 0.8, fps);
  const tienDo = kepGiaTri(f / tongFrame, 0, 1);
  const bao = 1 - tienDo;
  const songNay = Math.abs(Math.sin((f / Math.max(1, fps)) * Math.PI * 3.4));
  const nayY = -songNay * 46 * bao;
  // Squash khi cham dat (songNay ~ 0), stretch khi o dinh
  const coY = kepGiaTri(1 + (songNay - 0.5) * 0.16 * bao, 0.9, 1.1);
  return {
    tiLe: Number(kepGiaTri(pop, 0, 1.25).toFixed(4)),
    coY: Number(coY.toFixed(4)),
    coX: Number((1 / coY).toFixed(4)),
    nayY: Number(nayY.toFixed(3)),
    tienDo: Number(tienDo.toFixed(4)),
  };
}

/** Chibi chi bat khi cu may la chibi_reaction */
export function laCheDoChibi(goc: GocMayAnime | undefined | null): boolean {
  return goc === 'chibi_reaction';
}

/**
 * Chon goc quay mat theo cu may & vai tro (noi / nghe / tien canh qua vai).
 */
export function chonHuongMatTheoCuMay(
  goc: GocMayAnime | undefined | null,
  vaiTro: 'noi' | 'nghe' | 'tien_canh',
): HuongMatAnime {
  if (goc === 'over_the_shoulder' && vaiTro !== 'noi') {
    return 'bong_lung_sau_vai';
  }
  switch (goc) {
    case 'eye_cut_in':
    case 'dramatic_zoom_speedlines':
    case 'chibi_reaction':
      return 'chinh_dien';
    case 'shot_reverse_shot':
    case 'over_the_shoulder':
    case 'dutch_angle':
    case 'inner_monologue':
    case 'establishing_pan':
    default:
      return 'nghieng_3_4';
  }
}

/** Anh xa hanh dong FK cu sang 4 tu the tay ban than Anime */
export function chonTuTheTayAnime(
  hanhDong: LoaiHanhDong | undefined,
  goc: GocMayAnime | undefined | null,
): TuTheTayAnime {
  if (goc === 'dramatic_zoom_speedlines') return 'gio_ngon';
  if (goc === 'inner_monologue') return 'chong_cam';
  const hd = String(hanhDong ?? '');
  if (/gai_dau|nhin_len_troi|khoanh_tay|ngoi_doc_sach/.test(hd)) return 'chong_cam';
  if (/giat_minh|ho_het|nhay_dung/.test(hd)) return 'gio_ngon';
  if (/chi_tro|giai_thich|chi_bang|trao_thu|bo_tay|quay_nhin/.test(hd)) return 'giang_tay';
  return 'tha_long';
}

/** Hai diem nhin cua dong tu (px trong he toa do dau) - nhin xa xam cho noi tam */
export function tinhHuongNhinDongTu(
  nhinXaXam: boolean,
  frame: number,
  seed: number,
): { dx: number; dy: number } {
  if (nhinXaXam) {
    return { dx: 5, dy: -6 };
  }
  // Liec mat rat nhe moi ~2.5s (saccade tat dinh)
  const nhip = Math.floor(Math.max(0, frame) / 75);
  const r = bamTatDinh(nhip * 31 + (Math.abs(seed) % 97));
  return { dx: Number(((r - 0.5) * 4).toFixed(2)), dy: 0 };
}

// ---------------------------------------------------------------------------
// PHAN 2B: Manga-Webtoon cinematic (3 diem sang mat, rim light theo cu may, khung qua vai <= 25%)
// ---------------------------------------------------------------------------

export type DiemSangMat = {
  /** Vi tri theo ban kinh mong mat (-1..1), goc tam mong mat */
  x: number;
  y: number;
  /** Ban kinh theo ban kinh ngang mong mat */
  rx: number;
  ry: number;
  doMo: number;
};

/**
 * 3 diem sang (catchlights) BAT DOI XUNG: 1 vet lon oval tren-trai, 1 cham nho duoi-phai,
 * 1 hat li ti giua-phai -> than thai lap lanh tu nhien (khong doi xung guong).
 */
export const DIEM_SANG_MAT_ANIME: readonly DiemSangMat[] = [
  { x: -0.4, y: -0.42, rx: 0.36, ry: 0.28, doMo: 1 },
  { x: 0.42, y: 0.46, rx: 0.15, ry: 0.15, doMo: 0.95 },
  { x: 0.5, y: -0.12, rx: 0.08, ry: 0.08, doMo: 0.85 },
] as const;

/** Mau vien sang (rim light) theo cu may: vang am mac dinh, lam lanh cho noi tam/can mat, vang ruc cho Eureka */
export function chonMauRimTheoCuMay(goc: GocMayAnime | undefined | null): { mau: string; cuongDo: number } {
  switch (goc) {
    case 'inner_monologue':
      return { mau: '#9FCBFF', cuongDo: 0.85 };
    case 'eye_cut_in':
      return { mau: '#B8E1FF', cuongDo: 0.9 };
    case 'dramatic_zoom_speedlines':
      return { mau: '#FFE38A', cuongDo: 1 };
    case 'over_the_shoulder':
      return { mau: '#FFD99A', cuongDo: 1 };
    case 'chibi_reaction':
      return { mau: '#FFFFFF', cuongDo: 0.6 };
    default:
      return { mau: '#FFD9A0', cuongDo: 0.85 };
  }
}

/** Nua be ngang lon nhat cua than ban than (vai + vat ao) trong he toa do nhan vat */
export const NUA_RONG_THAN_ANIME = 200;

export type KhungQuaVai = { x: number; y: number; tiLe: number; chiemTiLe: number };

/**
 * over_the_shoulder: nguoi nghe sau vai dat sat mep khung, chiem <= 25% be ngang man hinh,
 * khong che khuat nguoi doi dien. benNghe = mep man hinh nguoi nghe dung.
 */
export function tinhKhungQuaVai(benNghe: 'trai' | 'phai', rongKhung = 1920): KhungQuaVai {
  const tiLe = 1.42;
  const nuaRong = NUA_RONG_THAN_ANIME * tiLe;
  const gioiHan = rongKhung * 0.25;
  // Mep trong cua than cham dung gioi han 25%
  const xTrai = Math.round(gioiHan - nuaRong - 6);
  const x = benNghe === 'trai' ? xTrai : rongKhung - xTrai;
  const mepTrong = benNghe === 'trai' ? x + nuaRong : rongKhung - (x - nuaRong);
  return { x, y: 700, tiLe, chiemTiLe: Number((mepTrong / rongKhung).toFixed(4)) };
}
