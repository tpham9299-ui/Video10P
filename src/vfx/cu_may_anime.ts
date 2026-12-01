import type { Canh, GocMayAnime, LuotThoai } from '../kieu_dai';
import {
  easeInOutSine,
  kepGiaTri,
  noiSuy,
  springTatDinh,
} from '../xuong/duong_cong.ts';

// ============================================================================
// ANIME v4.0: 8 CU MAY DAO DIEN ANIME (establishing_pan, over_the_shoulder, shot_reverse_shot,
// eye_cut_in, dutch_angle, dramatic_zoom_speedlines, inner_monologue, chibi_reaction).
// 100% tat dinh theo frame + spring giai tich, KHONG lam mo, KHONG ham ngau nhien.
// Duoc re-export qua dao_dien_camera.ts.
// ============================================================================

const KHUNG_RONG_ANIME = 1920;
const KHUNG_CAO_ANIME = 1080;

export type CuMayAnime = GocMayAnime;

export const DANH_SACH_CU_MAY_ANIME: readonly CuMayAnime[] = [
  'establishing_pan',
  'over_the_shoulder',
  'shot_reverse_shot',
  'eye_cut_in',
  'dutch_angle',
  'dramatic_zoom_speedlines',
  'inner_monologue',
  'chibi_reaction',
] as const;

/** 4 cu may doi thoai nghiem tuc: AN bong bong thoai, dung Phu de Phim Anime day man hinh */
export const CU_MAY_ANIME_NGHIEM_TUC: ReadonlySet<CuMayAnime> = new Set<CuMayAnime>([
  'over_the_shoulder',
  'shot_reverse_shot',
  'dutch_angle',
  'inner_monologue',
]);

export function laCuMayAnimeHopLe(goc: unknown): goc is CuMayAnime {
  return typeof goc === 'string' && (DANH_SACH_CU_MAY_ANIME as readonly string[]).includes(goc);
}

export function laCuMayAnimeNghiemTuc(goc: unknown): boolean {
  return laCuMayAnimeHopLe(goc) && CU_MAY_ANIME_NGHIEM_TUC.has(goc);
}

/** Chi giu bong bong thoai o chibi_reaction hoac khi nhan cau tau hai */
export function coHienBongBongAnime(goc: unknown, laCauHai = false): boolean {
  if (!laCuMayAnimeHopLe(goc)) return true;
  if (goc === 'chibi_reaction') return true;
  if (CU_MAY_ANIME_NGHIEM_TUC.has(goc)) return false;
  return laCauHai;
}

export type KetQuaCuMayAnime = {
  cuMay: CuMayAnime;
  /** Ti le phong lop the gioi (nen + nhan vat) */
  zoom: number;
  panX: number;
  panY: number;
  /** Goc nghieng khung (do) - dutch_angle 4-6 do */
  rot: number;
  hienTheDiaDiem: boolean;
  /** 0..1 do hien the moc dia diem/thoi gian */
  doMoTheDiaDiem: number;
  hienVachTocDo: boolean;
  /** 0..1 cuong do vach toc do toa tam */
  cuongDoVachTocDo: number;
  hienDaiCatMat: boolean;
  /** 0..1 do mo dai cat can mat */
  moDaiCatMat: number;
  hienVienToiNoiTam: boolean;
  hienNenPopArt: boolean;
  /** Do phu tong mau diu (0..0.4) cho noi tam */
  doDiuTongMau: number;
  /** Do toi nen kich tinh (0..0.7) */
  doToiNen: number;
};

/** Do dai pha quet establishing (2-3s @30fps) */
export const THOI_LUONG_QUET_ESTABLISHING = 75;

/** Phong toi thieu de khung xoay goc `rotDo` van phu kin 1920x1080 (khong lo vien den) */
export function tinhZoomPhuKinKhiXoay(rotDo: number): number {
  const a = (Math.abs(Number.isFinite(rotDo) ? rotDo : 0) * Math.PI) / 180;
  const w = KHUNG_RONG_ANIME;
  const h = KHUNG_CAO_ANIME;
  const can = (w * Math.cos(a) + h * Math.sin(a)) / w;
  const doc = (w * Math.sin(a) + h * Math.cos(a)) / h;
  return Math.max(can, doc);
}

/**
 * Tinh bien doi may quay cho 8 cu may Anime tai frame cuc bo cua canh.
 * seed: chon chieu nghieng dutch / chieu quet tat dinh.
 */
export function tinhCuMayAnime(
  goc: CuMayAnime,
  frame: number,
  thoiLuongCanh: number,
  seed = 0,
  fps = 30,
): KetQuaCuMayAnime {
  const f = Number.isFinite(frame) ? Math.max(0, frame) : 0;
  const tong = Math.max(1, Number.isFinite(thoiLuongCanh) ? thoiLuongCanh : 90);
  const chieu = Math.abs(Math.floor(Number.isFinite(seed) ? seed : 0)) % 2 === 0 ? 1 : -1;
  const kq: KetQuaCuMayAnime = {
    cuMay: goc,
    zoom: 1,
    panX: 0,
    panY: 0,
    rot: 0,
    hienTheDiaDiem: false,
    doMoTheDiaDiem: 0,
    hienVachTocDo: false,
    cuongDoVachTocDo: 0,
    hienDaiCatMat: false,
    moDaiCatMat: 0,
    hienVienToiNoiTam: false,
    hienNenPopArt: false,
    doDiuTongMau: 0,
    doToiNen: 0,
  };

  switch (goc) {
    case 'establishing_pan': {
      const doDaiQuet = Math.max(1, Math.min(tong, THOI_LUONG_QUET_ESTABLISHING));
      const t = easeInOutSine(kepGiaTri(f / doDaiQuet, 0, 1));
      kq.zoom = noiSuy(1.16, 1.08, t);
      kq.panX = noiSuy(70, -70, t) * chieu;
      kq.panY = noiSuy(10, -6, t);
      kq.hienTheDiaDiem = true;
      kq.doMoTheDiaDiem = Number(
        (kepGiaTri((f - 6) / 12, 0, 1) * kepGiaTri((tong - f) / 8, 0, 1)).toFixed(4),
      );
      break;
    }
    case 'over_the_shoulder': {
      const t = easeInOutSine(kepGiaTri(f / tong, 0, 1));
      kq.zoom = noiSuy(1.0, 1.035, t);
      kq.panX = noiSuy(8, -8, t) * chieu;
      break;
    }
    case 'shot_reverse_shot': {
      const t = easeInOutSine(kepGiaTri(f / tong, 0, 1));
      kq.zoom = noiSuy(1.0, 1.045, t);
      break;
    }
    case 'eye_cut_in': {
      const lx = springTatDinh(f, 13, 260, 0.6, fps);
      kq.zoom = 1 + 0.06 * kepGiaTri(lx, 0, 1.2);
      kq.hienDaiCatMat = true;
      kq.moDaiCatMat = Number(kepGiaTri(springTatDinh(f - 2, 14, 300, 0.55, fps), 0, 1.08).toFixed(4));
      kq.hienVachTocDo = true;
      kq.cuongDoVachTocDo = 0.75;
      kq.doToiNen = 0.45;
      break;
    }
    case 'dutch_angle': {
      // Nghieng 4-6 do, troi rat cham, luon nam trong [4, 6]
      const doLon = kepGiaTri(5 + Math.sin(f * 0.03) * 0.85, 4, 6);
      kq.rot = Number((doLon * chieu).toFixed(3));
      kq.zoom = Number((tinhZoomPhuKinKhiXoay(6) + 0.02).toFixed(4));
      kq.doToiNen = 0.12;
      break;
    }
    case 'dramatic_zoom_speedlines': {
      const lx = springTatDinh(f, 10, 210, 0.7, fps);
      kq.zoom = 1 + 0.32 * kepGiaTri(lx, 0, 1.2);
      kq.hienVachTocDo = true;
      kq.cuongDoVachTocDo = Number(kepGiaTri(0.35 + lx * 0.65, 0, 1).toFixed(4));
      kq.doToiNen = 0.62;
      break;
    }
    case 'inner_monologue': {
      const t = easeInOutSine(kepGiaTri(f / tong, 0, 1));
      kq.zoom = noiSuy(1.0, 1.06, t);
      kq.hienVienToiNoiTam = true;
      kq.doDiuTongMau = 0.28;
      break;
    }
    case 'chibi_reaction': {
      // Rung khung nhe 8 frame dau khi bat Chibi (tat dinh)
      const rung = f < 8 ? Math.sin(f * 2.4) * (8 - f) * 1.2 : 0;
      kq.panX = rung;
      kq.hienNenPopArt = true;
      break;
    }
    default:
      break;
  }
  kq.zoom = Number(kq.zoom.toFixed(4));
  kq.panX = Number(kq.panX.toFixed(2));
  kq.panY = Number(kq.panY.toFixed(2));
  return kq;
}

export type NguoiTrongKhungSRS = {
  /** id nhan vat dang chiem khung */
  nhanVatId: string | null;
  /** true neu day la khung phan ung cua nguoi nghe */
  laPhanUng: boolean;
  /** frame cuc bo bat dau cua cu cat hien tai */
  batDauCat: number;
};

/**
 * shot_reverse_shot: cat goc ban than luan phien giua nguoi noi va nguoi nghe theo dung nhip thoai.
 * - Co luotThoai: khung = nguoi noi cua luot hien tai; khoang lang sau 1 luot = phan ung nguoi con lai.
 * - Khong co luotThoai: 0..62% nguoi noi, 62..100% cat sang phan ung nguoi nghe.
 */
export function chonNguoiTrongKhungSRS(
  frame: number,
  thoiLuongCanh: number,
  luotThoai: readonly LuotThoai[] | undefined,
  nguoiNoi: string | null | undefined,
  nguoiNghe: string | null | undefined,
): NguoiTrongKhungSRS {
  const f = Number.isFinite(frame) ? Math.max(0, frame) : 0;
  const tong = Math.max(1, Number.isFinite(thoiLuongCanh) ? thoiLuongCanh : 1);
  if (Array.isArray(luotThoai) && luotThoai.length > 0) {
    const sapXep = [...luotThoai].sort((a, b) => a.batDauFrame - b.batDauFrame);
    let truoc: LuotThoai | null = null;
    for (const lt of sapXep) {
      if (f >= lt.batDauFrame && f < lt.ketThucFrame) {
        return { nhanVatId: lt.nhanVatId, laPhanUng: false, batDauCat: lt.batDauFrame };
      }
      if (lt.ketThucFrame <= f) truoc = lt;
    }
    if (truoc) {
      const idTruoc = truoc.nhanVatId;
      const khac = sapXep.find((lt) => lt.nhanVatId !== idTruoc)?.nhanVatId;
      const nguoiPhanUng =
        khac ?? (nguoiNghe && nguoiNghe !== idTruoc ? nguoiNghe : idTruoc);
      return { nhanVatId: nguoiPhanUng, laPhanUng: true, batDauCat: truoc.ketThucFrame };
    }
    return { nhanVatId: sapXep[0].nhanVatId, laPhanUng: false, batDauCat: 0 };
  }
  const moc = Math.round(tong * 0.62);
  if (f < moc || !nguoiNghe) {
    return { nhanVatId: nguoiNoi ?? nguoiNghe ?? null, laPhanUng: false, batDauCat: 0 };
  }
  return { nhanVatId: nguoiNghe, laPhanUng: true, batDauCat: moc };
}

/** 3 chuyen canh Anime tat dinh 8-10 frame */
export type ChuyenCanhAnime = 'anime_flash_cut' | 'whip_pan_toc_do' | 'iris_dong_mo';

export const DANH_SACH_CHUYEN_CANH_ANIME: readonly ChuyenCanhAnime[] = [
  'anime_flash_cut',
  'whip_pan_toc_do',
  'iris_dong_mo',
] as const;

export function laChuyenCanhAnime(loai: unknown): loai is ChuyenCanhAnime {
  return typeof loai === 'string' && (DANH_SACH_CHUYEN_CANH_ANIME as readonly string[]).includes(loai);
}

/** Do dai chuyen canh Anime: flash 8, whip-pan 9, iris 10 frame */
export function layDoDaiChuyenCanhAnime(loai: ChuyenCanhAnime): number {
  return loai === 'anime_flash_cut' ? 8 : loai === 'whip_pan_toc_do' ? 9 : 10;
}

export type TrangThaiChuyenCanhAnime = {
  /** Con hien canh truoc (frozen) */
  hienCanhTruoc: boolean;
  /** 0..1 tien do tong */
  tienDo: number;
  /** Flash: do mo lop trang; Whip: do dich ngang (px); Iris: ban kinh lo tron (px) */
  giaTri: number;
};

/** Trang thai chuyen canh Anime tai frame cuc bo cua canh moi (tat dinh 100%) */
export function tinhChuyenCanhAnime(loai: ChuyenCanhAnime, frame: number): TrangThaiChuyenCanhAnime {
  const doDai = layDoDaiChuyenCanhAnime(loai);
  const f = Number.isFinite(frame) ? Math.max(0, frame) : 0;
  const t = kepGiaTri((f + 1) / doDai, 0, 1);
  if (loai === 'anime_flash_cut') {
    // 0-2: vet cat sang quet qua canh truoc; 3-7: canh moi + lop trang tat nhanh
    const hienCanhTruoc = f < 3;
    const giaTri = hienCanhTruoc ? kepGiaTri((f + 1) / 3, 0, 1) : kepGiaTri(1 - (f - 3) / 5, 0, 1);
    return { hienCanhTruoc, tienDo: t, giaTri: Number(giaTri.toFixed(4)) };
  }
  if (loai === 'whip_pan_toc_do') {
    const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    return { hienCanhTruoc: t < 1, tienDo: t, giaTri: Number((e * KHUNG_RONG_ANIME).toFixed(2)) };
  }
  // iris_dong_mo: nua dau dong tren canh truoc, nua sau mo tren canh moi
  const nua = doDai / 2;
  const banKinhMax = 1120;
  if (f < nua) {
    const k = kepGiaTri(1 - (f + 1) / nua, 0, 1);
    return { hienCanhTruoc: true, tienDo: t, giaTri: Number((k * k * banKinhMax).toFixed(2)) };
  }
  const m = kepGiaTri((f + 1 - nua) / nua, 0, 1);
  return { hienCanhTruoc: false, tienDo: t, giaTri: Number((m * m * banKinhMax).toFixed(2)) };
}

/** Cac bo cuc chuyen biet giu component rieng (bang Toan, dong thoi gian, ban do, bao co, phan ung cam, mo dau) */
const BO_CUC_GIU_RIENG = new Set<string>([
  'mo_dau',
  'giai_thich_toan',
  'dong_thoi_gian',
  'ban_do_hanh_trinh',
  'bao_chi_co',
  'phan_ung_cam',
]);

/**
 * Canh co dung khung Anime v4.0 (CanhAnime) hay khong:
 * chi khi co gocMayAnime hop le va KHONG phai bo cuc chuyen biet / giang Toan / tuong tac / chia doi man hinh.
 * Kich ban mau cu (khong co gocMayAnime) -> false -> tuong thich nguoc 100%.
 */
export function laCanhDungKhungAnime(
  canh: Pick<Canh, 'gocMayAnime' | 'boCuc' | 'loaiCanh' | 'mayQuay'>,
): boolean {
  if (!laCuMayAnimeHopLe(canh.gocMayAnime)) return false;
  if (BO_CUC_GIU_RIENG.has(canh.boCuc)) return false;
  if (canh.loaiCanh === 'giang_toan' || canh.loaiCanh === 'tuong_tac_khan_gia') return false;
  if (canh.mayQuay?.gocQuay === 'chia_doi_man_hinh') return false;
  return true;
}

// ============================================================================
// QUY TAC 180 DO: khoa truc khong gian doi thoai 2 nguoi.
// Vai A (dung trai theo x trong kich ban) LUON o nua trai nhin sang PHAI,
// Vai B LUON o nua phai nhin sang TRAI, bat ke ai dang noi hay cat qua lai.
// ============================================================================

export type TrucDoiThoai180 = {
  /** id nhan vat giu nua trai khung (nhin sang phai) */
  benTrai: string | null;
  /** id nhan vat giu nua phai khung (nhin sang trai) */
  benPhai: string | null;
};

type NvTruc = { id: string; x: number };

/**
 * Khoa truc 180 do tu vi tri x goc cua 2 vai trong kich ban (tat dinh, khong phu thuoc frame).
 * Chi xet nguoi noi + nguoi nghe; hoa x -> so sanh id de on dinh.
 */
export function khoaTruc180(
  dsNv: readonly NvTruc[],
  idNoi: string | null | undefined,
  idNghe: string | null | undefined,
): TrucDoiThoai180 {
  const a = dsNv.find((nv) => nv.id === idNoi) ?? dsNv[0];
  const b = dsNv.find((nv) => nv.id === idNghe && nv.id !== a?.id) ?? dsNv.find((nv) => nv.id !== a?.id);
  if (!a) return { benTrai: null, benPhai: null };
  if (!b) return { benTrai: a.x <= 960 ? a.id : null, benPhai: a.x <= 960 ? null : a.id };
  const aTrai = a.x !== b.x ? a.x < b.x : a.id < b.id;
  return aTrai ? { benTrai: a.id, benPhai: b.id } : { benTrai: b.id, benPhai: a.id };
}

/** Ben man hinh & huong nhin cua 1 nhan vat theo truc 180 do da khoa */
export function layViTriTheoTruc180(
  truc: TrucDoiThoai180,
  id: string,
): { ben: 'trai' | 'phai'; huong: 'trai' | 'phai' } {
  const ben: 'trai' | 'phai' = truc.benPhai === id ? 'phai' : 'trai';
  return { ben, huong: ben === 'trai' ? 'phai' : 'trai' };
}
