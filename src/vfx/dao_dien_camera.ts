import type {
  CauHinhCamera,
  CauHinhMayQuay,
  DaoCuTrongCanh,
  GocQuayCamera,
  LuotThoai,
  NhanVatTrongCanh,
} from '../kieu_dai';
import {
  easeInOutCubic,
  easeInOutSine,
  easeOutBack,
  kepGiaTri,
  noiSuy,
  springTatDinh,
} from '../xuong/duong_cong.ts';

export type KetQuaBienDoiCamera = {
  zoom: number;
  panX: number;
  panY: number;
  rot: number;
  gocQuayHieuLuc?: GocQuayCamera;
  nhanVatDangFocus?: string | null;
  laChiaDoiManHinh?: boolean;
  /** Bat vien tia toc do SVG phang cho goc quay can_mat_kich_tinh (v3.0) */
  hienTiaTocDo?: boolean;
};

export const CAMERA_MAC_DINH: KetQuaBienDoiCamera = {
  zoom: 1,
  panX: 0,
  panY: 0,
  rot: 0,
  gocQuayHieuLuc: 'toan_canh',
  nhanVatDangFocus: null,
  laChiaDoiManHinh: false,
  hienTiaTocDo: false,
};

const KHUNG_RONG = 1920;
const KHUNG_CAO = 1080;
const TAM_X = KHUNG_RONG / 2;
const TAM_Y = KHUNG_CAO / 2;
const THOI_LUONG_CHUYEN_FOCUS = 16;
const NGUONG_RMS_NOI = 0.075;
const NHIP_DOI_CO_CANH_FRAMES = 110; // ~3.67 giay (trong khoang 3-5 giay)
const THOI_LUONG_PUNCH_IN_FRAMES = 6;

export type TuyChonTinhCamera = {
  fps?: number;
  /** Gia tri spring() 6 frame truyen tu Remotion MayQuayDong (fallback springTatDinh o Node) */
  punchSpring?: number;
  /** Tat/bat dao co canh dong moi 3-5s cho canh dai (mac dinh true) */
  batNhipCoCanhDong?: boolean;
};

/**
 * Tinh co canh dong thay doi moi 3-5 giay (90-150 frame) cho canh dai khong khoa camera (v3.6):
 * Luan phien linh hoat giua toan_canh (1.0->1.06) -> trung_canh (1.35) -> can_mat (1.75-1.95).
 */
export function tinhCoCanhTheoNhip(
  frame: number,
  thoiLuongCanh: number,
  nhipFrames = NHIP_DOI_CO_CANH_FRAMES,
): {
  gocQuay: 'toan_canh' | 'trung_canh' | 'can_mat';
  frameTrongNhip: number;
  chiSoNhip: number;
} {
  const nhipAnToan = kepGiaTri(Math.round(nhipFrames), 90, 150);
  const f = Math.max(0, Math.floor(Number.isFinite(frame) ? frame : 0));
  const chiSoNhip = Math.floor(f / nhipAnToan);
  const frameTrongNhip = f - chiSoNhip * nhipAnToan;
  const chuoi: readonly ('toan_canh' | 'trung_canh' | 'can_mat')[] =
    thoiLuongCanh >= nhipAnToan * 2
      ? ['toan_canh', 'trung_canh', 'can_mat', 'trung_canh']
      : ['toan_canh', 'trung_canh'];
  return {
    gocQuay: chuoi[chiSoNhip % chuoi.length],
    frameTrongNhip,
    chiSoNhip,
  };
}

/** Tinh punch-in nhanh 6 frame bang spring tat dinh (dong bo voi Remotion spring()) */
export function tinhLoXoPunchIn6Frame(
  frameCucBo: number,
  punchSpring?: number,
): number {
  if (typeof punchSpring === 'number' && Number.isFinite(punchSpring)) {
    return kepGiaTri(punchSpring, 0, 1.08);
  }
  const f = Math.max(0, Number.isFinite(frameCucBo) ? frameCucBo : 0);
  if (f >= THOI_LUONG_PUNCH_IN_FRAMES) {
    return 1;
  }
  // Lo xo nhanh dat dinh trong 6 frame (dong bo voi Remotion spring durationInFrames=6)
  const sp = springTatDinh(f * 3.0, 14, 340);
  return kepGiaTri(sp, 0, 1.06);
}

/** Tinh vi tri thuc cua nhan vat tai frame (ho tro diChuyenDenX tat dinh) */
export function tinhViTriNhanVatTaiFrame(
  nv: NhanVatTrongCanh,
  frame: number,
  thoiLuongCanh: number,
): { x: number; y: number } {
  if (typeof nv.diChuyenDenX === 'number') {
    const t = easeInOutSine(
      kepGiaTri(frame / Math.max(1, thoiLuongCanh), 0, 1),
    );
    return {
      x: noiSuy(nv.x, nv.diChuyenDenX, t),
      y: nv.y,
    };
  }
  return { x: nv.x, y: nv.y };
}

/**
 * Tinh panX, panY an toan sao cho khung hinh 1920x1080 sau khi scale khong bao gio lo vien den.
 * Voi transformOrigin: center center va transform: translate3d(panX, panY, 0) scale(zoom),
 * gioi han bien tuyet doi la |panX| <= 960 * (zoom - 1) va |panY| <= 540 * (zoom - 1).
 */
export function tinhPanAnToan(
  tamX: number,
  tamY: number,
  zoom: number,
  heSoBam = 0.9,
): { panX: number; panY: number } {
  const z = Math.max(1, Number.isFinite(zoom) ? zoom : 1);
  const maxPanX = Math.max(0, TAM_X * (z - 1));
  const maxPanY = Math.max(0, TAM_Y * (z - 1));
  const rawX = (TAM_X - tamX) * z * heSoBam;
  const rawY = (TAM_Y - tamY) * z * heSoBam;
  return {
    panX: kepGiaTri(rawX, -maxPanX, maxPanX),
    panY: kepGiaTri(rawY, -maxPanY, maxPanY),
  };
}

/**
 * Khoa diem mat nhan vat (worldX, worldY) vao dung vi tri quy tac 1/3 tren man hinh (dichManHinhX, dichManHinhY)
 * va kẹp an toan trong bien [ -960*(z-1), +960*(z-1) ] de KHONG bao gio lo vien den.
 */
export function tinhPanQuyTacMotPhanBa(
  worldX: number,
  worldY: number,
  zoom: number,
  dichManHinhX: number,
  dichManHinhY: number,
): { panX: number; panY: number } {
  const z = Math.max(1, Number.isFinite(zoom) ? zoom : 1);
  const maxPanX = Math.max(0, TAM_X * (z - 1));
  const maxPanY = Math.max(0, TAM_Y * (z - 1));
  const rawX = dichManHinhX - TAM_X - (worldX - TAM_X) * z;
  const rawY = dichManHinhY - TAM_Y - (worldY - TAM_Y) * z;
  return {
    panX: kepGiaTri(rawX, -maxPanX, maxPanX),
    panY: kepGiaTri(rawY, -maxPanY, maxPanY),
  };
}

function uocLuongToaDoMatY(nv: NhanVatTrongCanh): number {
  const tiLe = Math.max(0.5, (nv.tiLe ?? 1) * 1.25);
  const lechDau =
    nv.doTuoi === 'so_sinh'
      ? -62
      : nv.tuThe === 'ngoi_ban'
        ? -136
        : nv.tuThe === 'nam_giuong'
          ? -130
          : nv.doTuoi === 'thieu_nien'
            ? -144
            : -172;
  return nv.y + lechDau * tiLe;
}

/** Tinh trung binh bien do RMS trong cua so truot [frame - 10 .. frame] tat dinh 100% */
function tinhNangLuongRmsCuaSo(
  rms: readonly number[] | undefined,
  frame: number,
  cuaSo = 10,
): number {
  if (!rms || rms.length === 0) {
    return 0;
  }
  const fCuoi = Math.min(rms.length - 1, Math.floor(frame));
  if (fCuoi < 0) {
    return 0;
  }
  const fDau = Math.max(0, fCuoi - cuaSo);
  let tong = 0;
  let dem = 0;
  for (let i = fDau; i <= fCuoi; i++) {
    const v = rms[i];
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      tong += v;
      dem++;
    }
  }
  return dem > 0 ? tong / dem : 0;
}

/** Xac dinh nhanh ID nhan vat dang noi tai frame (uu tien luotThoai -> RMS rieng -> dangNoi) */
export function xacDinhNguoiDangNoiTaiFrame(
  frame: number,
  nhanVat?: readonly NhanVatTrongCanh[],
  luotThoai?: readonly LuotThoai[],
): string | null {
  if (luotThoai && luotThoai.length > 0) {
    for (const lt of luotThoai) {
      if (frame >= lt.batDauFrame && frame < lt.ketThucFrame) {
        return lt.nhanVatId;
      }
    }
    return null;
  }

  if (nhanVat && nhanVat.length > 0) {
    let idRmsMax: string | null = null;
    let rmsMax = NGUONG_RMS_NOI;
    for (const nv of nhanVat) {
      const e = tinhNangLuongRmsCuaSo(nv.bienDoAmThanh, frame, 10);
      if (e > rmsMax) {
        rmsMax = e;
        idRmsMax = nv.id;
      }
    }
    if (idRmsMax) {
      return idRmsMax;
    }

    const nvNoi = nhanVat.find((nv) => Boolean(nv.dangNoi));
    if (nvNoi) {
      return nvNoi.id;
    }
  }

  return null;
}

/** Tinh goc quay co so (truoc khi ap dung tuDongFocusNguoiNoi) cho du 13 kieu gocQuay (v3.6) */
function tinhGocQuayCoSo(
  gocQuay: GocQuayCamera,
  f: number,
  tong: number,
  mayQuay: CauHinhMayQuay,
  nhanVat?: readonly NhanVatTrongCanh[],
  daoCu?: readonly DaoCuTrongCanh[],
  punchSpring?: number,
): { zoom: number; panX: number; panY: number; rot: number } {
  const tienDo = kepGiaTri(f / tong, 0, 1);
  const vaoMuot = easeInOutCubic(kepGiaTri(f / 18, 0, 1));
  const coDiem = mayQuay.diemTieuCu;
  const dsNv = nhanVat ?? [];

  const timTamNhanVat = (): { x: number; y: number } => {
    if (coDiem) return coDiem;
    if (dsNv.length === 0) return { x: TAM_X, y: TAM_Y };
    let sx = 0;
    let sy = 0;
    for (const nv of dsNv) {
      const p = tinhViTriNhanVatTaiFrame(nv, f, tong);
      sx += p.x;
      sy += p.y - 148;
    }
    return { x: sx / dsNv.length, y: sy / dsNv.length };
  };

  switch (gocQuay) {
    case 'toan_canh': {
      // v3.6: scale 1.0 -> 1.06 muot ma (neu doPhong=1 thi giu khoa 1.0x cho bang Toan/End-Screen)
      const zoomDich = kepGiaTri(mayQuay.doPhong ?? 1.06, 1.0, 1.25);
      const zoom = noiSuy(1, zoomDich, easeInOutSine(tienDo));
      const tam = coDiem ?? { x: TAM_X, y: TAM_Y };
      const { panX, panY } = tinhPanAnToan(tam.x, tam.y, zoom, 0.5);
      return { zoom, panX, panY, rot: 0 };
    }

    case 'trung_canh': {
      // v3.6: scale 1.35 bam nua than tren nhan vat (ke chuyen, giang bai)
      const zoomGoc = kepGiaTri(mayQuay.doPhong ?? 1.35, 1.12, 1.6);
      const zoom = noiSuy(1.08, zoomGoc, vaoMuot) + easeInOutSine(tienDo) * 0.025;
      const tam = timTamNhanVat();
      const { panX, panY } = tinhPanAnToan(tam.x, tam.y, zoom, 0.9);
      return { zoom, panX, panY, rot: 0 };
    }

    case 'can_mat': {
      // v3.6: scale 1.75 - 1.95 khoa muot vao mat nhan vat + punch-in nhanh 6 frame bang spring()
      const zoomGoc = kepGiaTri(mayQuay.doPhong ?? 1.85, 1.75, 1.95);
      const loXo = tinhLoXoPunchIn6Frame(f, punchSpring);
      const zoom = kepGiaTri(noiSuy(1.24, zoomGoc, loXo), 1.24, 1.98);
      let tam = coDiem;
      if (!tam) {
        const nvChinh = dsNv.find((nv) => nv.dangNoi) ?? dsNv[0];
        if (nvChinh) {
          const p = tinhViTriNhanVatTaiFrame(nvChinh, f, tong);
          tam = { x: p.x, y: uocLuongToaDoMatY(nvChinh) };
        } else {
          tam = { x: TAM_X, y: TAM_Y - 60 };
        }
      }
      const { panX, panY } = tinhPanAnToan(tam.x, tam.y, zoom, 0.96);
      return { zoom, panX, panY, rot: 0 };
    }

    case 'shot_reverse_shot': {
      // v3.6: scale 1.42 day camera sang trai (bam A) khi A noi, cat muot sang phai (bam B) khi B dap loi
      const zoomDich = kepGiaTri(mayQuay.doPhong ?? 1.42, 1.32, 1.56);
      const nvChinh = dsNv.find((nv) => nv.dangNoi) ?? dsNv[0];
      if (!nvChinh) {
        return { zoom: zoomDich, panX: 0, panY: 0, rot: 0 };
      }
      const pos = tinhViTriNhanVatTaiFrame(nvChinh, f, tong);
      const { panX, panY } = tinhPanAnToan(pos.x, pos.y - 148, zoomDich, 0.92);
      return { zoom: zoomDich, panX, panY, rot: 0 };
    }

    case 'focus_trai': {
      const zoomGoc = kepGiaTri(mayQuay.doPhong ?? 1.34, 1.12, 1.75);
      const zoom = noiSuy(1.05, zoomGoc, vaoMuot) + easeInOutSine(tienDo) * 0.025;
      let tam = coDiem;
      if (!tam) {
        const traiNhat =
          dsNv.length > 0
            ? [...dsNv].sort((a, b) => a.x - b.x)[0]
            : undefined;
        if (traiNhat) {
          const p = tinhViTriNhanVatTaiFrame(traiNhat, f, tong);
          tam = { x: p.x, y: p.y - 140 };
        } else {
          tam = { x: 520, y: 540 };
        }
      }
      const { panX, panY } = tinhPanAnToan(tam.x, tam.y, zoom, 0.92);
      return { zoom, panX, panY, rot: 0 };
    }

    case 'focus_phai': {
      const zoomGoc = kepGiaTri(mayQuay.doPhong ?? 1.34, 1.12, 1.75);
      const zoom = noiSuy(1.05, zoomGoc, vaoMuot) + easeInOutSine(tienDo) * 0.025;
      let tam = coDiem;
      if (!tam) {
        const phaiNhat =
          dsNv.length > 0
            ? [...dsNv].sort((a, b) => b.x - a.x)[0]
            : undefined;
        if (phaiNhat) {
          const p = tinhViTriNhanVatTaiFrame(phaiNhat, f, tong);
          tam = { x: p.x, y: p.y - 140 };
        } else {
          tam = { x: 1400, y: 540 };
        }
      }
      const { panX, panY } = tinhPanAnToan(tam.x, tam.y, zoom, 0.92);
      return { zoom, panX, panY, rot: 0 };
    }

    case 'zoom_dao_cu': {
      const zoomGoc = kepGiaTri(mayQuay.doPhong ?? 1.44, 1.15, 1.85);
      const tienDoZoom = easeInOutCubic(kepGiaTri(f / 22, 0, 1));
      const zoom = noiSuy(1.02, zoomGoc, tienDoZoom) + Math.sin(tienDo * Math.PI) * 0.02;
      let tam = coDiem;
      if (!tam) {
        if (daoCu && daoCu.length > 0) {
          tam = { x: daoCu[0].x, y: daoCu[0].y };
        } else {
          tam = { x: TAM_X, y: TAM_Y - 30 };
        }
      }
      const { panX, panY } = tinhPanAnToan(tam.x, tam.y, zoom, 0.92);
      return { zoom, panX, panY, rot: 0 };
    }

    case 'pan_ngang': {
      const zoom = kepGiaTri(mayQuay.doPhong ?? 1.16, 1.12, 1.45);
      const maxPanX = Math.max(24, TAM_X * (zoom - 1) * 0.88);
      const panTheoPhai = !coDiem || coDiem.x >= TAM_X;
      const e = easeInOutSine(tienDo);
      const panX = panTheoPhai
        ? noiSuy(maxPanX, -maxPanX, e)
        : noiSuy(-maxPanX, maxPanX, e);
      const panY = coDiem
        ? tinhPanAnToan(coDiem.x, coDiem.y, zoom, 0.45).panY
        : Math.sin(e * Math.PI) * -6;
      return { zoom, panX, panY, rot: 0 };
    }

    case 'can_mat_trai': {
      // Zoom 1.85x-2.1x khoa mat nhan vat ben trai gan quy tac 1/3 (x=700, y=380; v3.6.1 can hon 2.06x)
      const zoomDich = kepGiaTri(mayQuay.doPhong ?? 2.06, 1.85, 2.1);
      const loXo = kepGiaTri(springTatDinh(f, 14, 185), 0, 1.04);
      const zoom = noiSuy(1.22, zoomDich, loXo) + easeInOutSine(tienDo) * 0.03;
      const zoomKep = kepGiaTri(zoom, 1.2, 2.12);
      const traiNhat =
        dsNv.length > 0 ? [...dsNv].sort((a, b) => a.x - b.x)[0] : undefined;
      const tam = coDiem
        ? coDiem
        : traiNhat
          ? {
              x: tinhViTriNhanVatTaiFrame(traiNhat, f, tong).x,
              y: uocLuongToaDoMatY(traiNhat),
            }
          : { x: 520, y: 560 };
      const { panX, panY } = tinhPanQuyTacMotPhanBa(tam.x, tam.y, zoomKep, 700, 380);
      return { zoom: zoomKep, panX, panY, rot: 0 };
    }

    case 'can_mat_phai': {
      // Zoom 1.85x-2.1x khoa mat nhan vat ben phai gan quy tac 2/3 (x=1220, y=380; v3.6.1 can hon 2.06x)
      const zoomDich = kepGiaTri(mayQuay.doPhong ?? 2.06, 1.85, 2.1);
      const loXo = kepGiaTri(springTatDinh(f, 14, 185), 0, 1.04);
      const zoom = noiSuy(1.22, zoomDich, loXo) + easeInOutSine(tienDo) * 0.03;
      const zoomKep = kepGiaTri(zoom, 1.2, 2.12);
      const phaiNhat =
        dsNv.length > 0 ? [...dsNv].sort((a, b) => b.x - a.x)[0] : undefined;
      const tam = coDiem
        ? coDiem
        : phaiNhat
          ? {
              x: tinhViTriNhanVatTaiFrame(phaiNhat, f, tong).x,
              y: uocLuongToaDoMatY(phaiNhat),
            }
          : { x: 1400, y: 560 };
      const { panX, panY } = tinhPanQuyTacMotPhanBa(tam.x, tam.y, zoomKep, 1220, 380);
      return { zoom: zoomKep, panX, panY, rot: 0 };
    }

    case 'can_mat_kich_tinh': {
      // Zoom nay manh 2.2x kieu kich tinh + rung nhe luc bat vao + bat vien tia toc do SVG
      const zoomDich = kepGiaTri(mayQuay.doPhong ?? 2.2, 2.05, 2.35);
      const sp = kepGiaTri(springTatDinh(f, 10, 250), 0, 1.14);
      const zoom = kepGiaTri(noiSuy(1.14, zoomDich, sp), 1.14, 2.42);
      const nvChinh = dsNv.find((nv) => nv.dangNoi) ?? dsNv[0];
      const tam = coDiem
        ? coDiem
        : nvChinh
          ? {
              x: tinhViTriNhanVatTaiFrame(nvChinh, f, tong).x,
              y: uocLuongToaDoMatY(nvChinh),
            }
          : { x: TAM_X, y: TAM_Y - 40 };
      const { panX: pxGoc, panY: pyGoc } = tinhPanQuyTacMotPhanBa(
        tam.x,
        tam.y,
        zoom,
        TAM_X,
        420,
      );
      const suyGiam = f <= 16 ? 1 - f / 16 : 0;
      const maxPanX = Math.max(0, TAM_X * (zoom - 1));
      const maxPanY = Math.max(0, TAM_Y * (zoom - 1));
      const panX = kepGiaTri(pxGoc + Math.sin(f * 2.2) * 8 * suyGiam, -maxPanX, maxPanX);
      const panY = kepGiaTri(pyGoc + Math.cos(f * 2.6) * 6 * suyGiam, -maxPanY, maxPanY);
      const rot = Math.sin(f * 1.9) * 1.1 * suyGiam;
      return { zoom, panX, panY, rot };
    }

    case 'dao_goc_can_mat': {
      // Shot-Reverse-Shot tu dong dao goc can mat qua lai giua nguoi noi A va B
      const zoomDich = kepGiaTri(mayQuay.doPhong ?? 1.92, 1.85, 2.1);
      const nvChinh = dsNv.find((nv) => nv.dangNoi) ?? dsNv[0];
      if (!nvChinh) {
        return { zoom: 1.08, panX: 0, panY: 0, rot: 0 };
      }
      const pos = tinhViTriNhanVatTaiFrame(nvChinh, f, tong);
      const dichX = pos.x < TAM_X ? 660 : 1260;
      const { panX, panY } = tinhPanQuyTacMotPhanBa(
        pos.x,
        uocLuongToaDoMatY(nvChinh),
        zoomDich,
        dichX,
        385,
      );
      return { zoom: zoomDich, panX, panY, rot: 0 };
    }

    case 'chia_doi_man_hinh':
    default:
      return { zoom: 1, panX: 0, panY: 0, rot: 0 };
  }
}

/** Hop an toan ngang (toa do the gioi, truoc camera) cua 1 nhan vat + the ten (Nameplate) */
export type HopAnToanTheGioi = {
  trai: number;
  phai: number;
};

/** Vung an toan ngang tren MAN HINH sau camera: >= 14.2% moi ben (273px .. 1647px) */
export const KHUNG_AN_TOAN_MAN_HINH_X_MIN = 273;
export const KHUNG_AN_TOAN_MAN_HINH_X_MAX = KHUNG_RONG - 273;

/**
 * Ap khung an toan SAU khi camera da zoom/pan (v3.6.1):
 * - Gioi han zoom toi da sao cho TAT CA hop nhan vat + Nameplate vua trong [273..1647] tren man hinh.
 * - Kep panX vao giao cua (a) vung an toan Nameplate va (b) vung khong lo vien den |panX| <= 960*(z-1).
 * - Giu nguyen y do khung hinh goc (pan duoc chon gan nhat voi pan dao dien mong muon).
 * Cong thuc man hinh: xManHinh = 960 + panX + (xTheGioi - 960) * zoom (transformOrigin center, bo qua rot nho).
 */
export function apKhungAnToanNameplate(
  bienDoi: KetQuaBienDoiCamera,
  danhSachHop: readonly HopAnToanTheGioi[],
  xMin = KHUNG_AN_TOAN_MAN_HINH_X_MIN,
  xMax = KHUNG_AN_TOAN_MAN_HINH_X_MAX,
): KetQuaBienDoiCamera {
  if (!danhSachHop || danhSachHop.length === 0 || bienDoi.laChiaDoiManHinh) {
    return bienDoi;
  }
  let L = Infinity;
  let R = -Infinity;
  for (const h of danhSachHop) {
    if (Number.isFinite(h.trai)) L = Math.min(L, h.trai);
    if (Number.isFinite(h.phai)) R = Math.max(R, h.phai);
  }
  if (!Number.isFinite(L) || !Number.isFinite(R) || R <= L) {
    return bienDoi;
  }
  const rongAnToan = xMax - xMin;
  const zoomGoc = Math.max(1, Number.isFinite(bienDoi.zoom) ? bienDoi.zoom : 1);
  const zoomToiDa = Math.max(1, rongAnToan / (R - L));
  const zoom = Math.min(zoomGoc, zoomToiDa);

  // Khi zoom bi ha, giu nguyen diem nhin cua dao dien bang cach quy doi pan theo ti le zoom
  const heSoPan = zoomGoc > 1 ? (zoom - 1) / (zoomGoc - 1) : 1;
  const panXMongMuon = (Number.isFinite(bienDoi.panX) ? bienDoi.panX : 0) * heSoPan;
  const panYMongMuon = (Number.isFinite(bienDoi.panY) ? bienDoi.panY : 0) * heSoPan;

  const maxPanX = TAM_X * (zoom - 1);
  const maxPanY = TAM_Y * (zoom - 1);
  const panXMinAnToan = xMin - TAM_X - (L - TAM_X) * zoom;
  const panXMaxAnToan = xMax - TAM_X - (R - TAM_X) * zoom;
  const duoi = Math.max(-maxPanX, panXMinAnToan);
  const tren = Math.min(maxPanX, panXMaxAnToan);
  const panX =
    duoi <= tren
      ? kepGiaTri(panXMongMuon, duoi, tren)
      : kepGiaTri((panXMinAnToan + panXMaxAnToan) / 2, -maxPanX, maxPanX);
  const panY = kepGiaTri(panYMongMuon, -maxPanY, maxPanY);

  return { ...bienDoi, zoom, panX, panY };
}

/**
 * Tinh bien doi camera tat dinh 100% theo frame (v2.0 + tuong thich nguoc 100% voi camera cu):
 * - Neu truyen mayQuay (v2.0): ho tro du 8 gocQuay + doPhong + diemTieuCu + tuDongFocusNguoiNoi (1.2x-1.45x).
 * - Neu chi truyen camera (v0.4): giu nguyen toan bo hanh vi tinh / pan_nhe / zoom_cham / zoom_hai_huoc.
 */
export function tinhBienDoiCamera(
  frame: number,
  thoiLuongCanh: number,
  camera?: CauHinhCamera,
  nhanVat?: NhanVatTrongCanh[],
  mayQuay?: CauHinhMayQuay,
  luotThoai?: readonly LuotThoai[],
  daoCu?: readonly DaoCuTrongCanh[],
  tuyChon?: TuyChonTinhCamera,
): KetQuaBienDoiCamera {
  const f = Number.isFinite(frame) ? frame : 0;
  const tong = Math.max(1, Number.isFinite(thoiLuongCanh) ? thoiLuongCanh : 60);
  const batNhipDong = tuyChon?.batNhipCoCanhDong !== false;

  // Che do dao dien v2.0 / v3.6 khi co khai bao mayQuay
  if (mayQuay) {
    let gocQuay: GocQuayCamera = mayQuay.gocQuay ?? 'toan_canh';
    let fCoSo = f;
    let punchSpringDung = tuyChon?.punchSpring;
    const nguoiDangNoi = xacDinhNguoiDangNoiTaiFrame(f, nhanVat, luotThoai);

    // Tu dong thay doi co canh moi 3-5 giay cho canh toan_canh dai (> 135 frame) khong bi khoa doPhong=1
    const laToanCanhKhongKhoa =
      gocQuay === 'toan_canh' &&
      mayQuay.doPhong === undefined &&
      !mayQuay.tuDongFocusNguoiNoi &&
      batNhipDong &&
      tong > 135 &&
      Boolean(nhanVat && nhanVat.length > 0);
    if (laToanCanhKhongKhoa) {
      const nhip = tinhCoCanhTheoNhip(f, tong);
      gocQuay = nhip.gocQuay;
      fCoSo = nhip.frameTrongNhip;
      if (nhip.chiSoNhip > 0) {
        punchSpringDung = undefined;
      }
    }

    if (gocQuay === 'chia_doi_man_hinh') {
      return {
        zoom: 1,
        panX: 0,
        panY: 0,
        rot: 0,
        gocQuayHieuLuc: 'chia_doi_man_hinh',
        nhanVatDangFocus: nguoiDangNoi,
        laChiaDoiManHinh: true,
      };
    }

    const coSo = tinhGocQuayCoSo(
      gocQuay,
      fCoSo,
      tong,
      mayQuay,
      nhanVat,
      daoCu,
      punchSpringDung,
    );
    let { zoom, panX, panY, rot } = coSo;
    const hienTiaTocDo = gocQuay === 'can_mat_kich_tinh';

    // Che do Shot-Reverse-Shot (v3.6: scale 1.42 bam sat A ben trai <-> cat muot sang B ben phai)
    if (gocQuay === 'shot_reverse_shot' && nhanVat && nhanVat.length > 0) {
      const zoomSrs = kepGiaTri(mayQuay.doPhong ?? 1.42, 1.32, 1.56);
      const tinhShotSrs = (nvId: string | null) => {
        const nv = (nvId ? nhanVat.find((it) => it.id === nvId) : null) ?? nhanVat[0];
        const pos = tinhViTriNhanVatTaiFrame(nv, f, tong);
        const { panX: px, panY: py } = tinhPanAnToan(
          pos.x,
          pos.y - 148,
          zoomSrs,
          0.92,
        );
        return { zoom: zoomSrs, panX: px, panY: py };
      };

      if (luotThoai && luotThoai.length > 0) {
        const dsSapXep = [...luotThoai].sort((a, b) => a.batDauFrame - b.batDauFrame);
        const idxCur = dsSapXep.findIndex((lt) => f >= lt.batDauFrame && f < lt.ketThucFrame);
        if (idxCur >= 0) {
          const cur = dsSapXep[idxCur];
          const prev = idxCur > 0 ? dsSapXep[idxCur - 1] : null;
          const dich = tinhShotSrs(cur.nhanVatId);
          // Cat muot trong 8 frame tu nhan vat A sang nhan vat B
          if (prev && prev.nhanVatId !== cur.nhanVatId && f - cur.batDauFrame < 8) {
            const truoc = tinhShotSrs(prev.nhanVatId);
            const tCut = easeInOutCubic(kepGiaTri((f - cur.batDauFrame) / 8, 0, 1));
            zoom = noiSuy(truoc.zoom, dich.zoom, tCut);
            panX = noiSuy(truoc.panX, dich.panX, tCut);
            panY = noiSuy(truoc.panY, dich.panY, tCut);
          } else {
            const vaoDau = easeInOutCubic(kepGiaTri(f / 10, 0, 1));
            zoom = idxCur === 0 && f < 10 ? noiSuy(1.12, dich.zoom, vaoDau) : dich.zoom;
            panX = dich.panX;
            panY = dich.panY;
          }
        } else {
          const ganNhat =
            dsSapXep.find((lt) => lt.batDauFrame >= f) ?? dsSapXep[dsSapXep.length - 1];
          const dich = tinhShotSrs(ganNhat.nhanVatId);
          zoom = dich.zoom;
          panX = dich.panX;
          panY = dich.panY;
        }
      } else if (nguoiDangNoi) {
        const dich = tinhShotSrs(nguoiDangNoi);
        const vaoDau = easeInOutCubic(kepGiaTri(f / 12, 0, 1));
        zoom = noiSuy(1.1, dich.zoom, vaoDau);
        panX = noiSuy(0, dich.panX, vaoDau);
        panY = noiSuy(0, dich.panY, vaoDau);
      }
    }

    // Che do Shot-Reverse-Shot can mat (dao_goc_can_mat): tu dong dao can mat (1.85x-2.1x) theo dung luotThoai[]
    if (gocQuay === 'dao_goc_can_mat' && nhanVat && nhanVat.length > 0) {
      const zoomShot = kepGiaTri(mayQuay.doPhong ?? 1.94, 1.85, 2.1);
      const tinhShotChoNv = (nvId: string | null) => {
        const nv = (nvId ? nhanVat.find((it) => it.id === nvId) : null) ?? nhanVat[0];
        const pos = tinhViTriNhanVatTaiFrame(nv, f, tong);
        const dichX = pos.x < TAM_X ? 660 : 1260;
        const { panX: px, panY: py } = tinhPanQuyTacMotPhanBa(
          pos.x,
          uocLuongToaDoMatY(nv),
          zoomShot,
          dichX,
          385,
        );
        return { zoom: zoomShot, panX: px, panY: py };
      };

      if (luotThoai && luotThoai.length > 0) {
        const dsSapXep = [...luotThoai].sort((a, b) => a.batDauFrame - b.batDauFrame);
        const idxCur = dsSapXep.findIndex((lt) => f >= lt.batDauFrame && f < lt.ketThucFrame);
        if (idxCur >= 0) {
          const cur = dsSapXep[idxCur];
          const prev = idxCur > 0 ? dsSapXep[idxCur - 1] : null;
          const dich = tinhShotChoNv(cur.nhanVatId);
          // Chuyen goc can mat sac gon trong 6 frame kieu Shot-Reverse-Shot dien anh
          if (prev && prev.nhanVatId !== cur.nhanVatId && f - cur.batDauFrame < 6) {
            const truoc = tinhShotChoNv(prev.nhanVatId);
            const tCut = easeInOutCubic(kepGiaTri((f - cur.batDauFrame) / 6, 0, 1));
            zoom = noiSuy(truoc.zoom, dich.zoom, tCut);
            panX = noiSuy(truoc.panX, dich.panX, tCut);
            panY = noiSuy(truoc.panY, dich.panY, tCut);
          } else {
            zoom = dich.zoom;
            panX = dich.panX;
            panY = dich.panY;
          }
        } else {
          // Khoang nghi giua luot: giu khung cua nguoi vua noi hoac nguoi sap noi
          const ganNhat =
            dsSapXep.find((lt) => lt.batDauFrame >= f) ?? dsSapXep[dsSapXep.length - 1];
          const dich = tinhShotChoNv(ganNhat.nhanVatId);
          zoom = dich.zoom;
          panX = dich.panX;
          panY = dich.panY;
        }
      } else if (nguoiDangNoi) {
        const dich = tinhShotChoNv(nguoiDangNoi);
        zoom = dich.zoom;
        panX = dich.panX;
        panY = dich.panY;
      }
    }

    // Tu dong lia & zoom nhe (1.2x - 1.45x) sang nhan vat dang noi / co bien do RMS, tra may muot khi doi nguoi
    if (
      gocQuay !== 'dao_goc_can_mat' &&
      gocQuay !== 'shot_reverse_shot' &&
      gocQuay !== 'can_mat_trai' &&
      gocQuay !== 'can_mat_phai' &&
      gocQuay !== 'can_mat_kich_tinh' &&
      mayQuay.tuDongFocusNguoiNoi &&
      nhanVat &&
      nhanVat.length > 0
    ) {
      const zoomFocus = kepGiaTri(mayQuay.doPhong ?? 1.32, 1.2, 1.45);

      const tinhMucTieuFocus = (nvId: string | null) => {
        if (!nvId) {
          return { zoom: coSo.zoom, panX: coSo.panX, panY: coSo.panY };
        }
        const nv = nhanVat.find((item) => item.id === nvId);
        if (!nv) {
          return { zoom: coSo.zoom, panX: coSo.panX, panY: coSo.panY };
        }
        const pos = tinhViTriNhanVatTaiFrame(nv, f, tong);
        const { panX: px, panY: py } = tinhPanAnToan(
          pos.x,
          pos.y - 145,
          zoomFocus,
          0.9,
        );
        return { zoom: zoomFocus, panX: px, panY: py };
      };

      if (luotThoai && luotThoai.length > 0) {
        const danhSachSapXep = [...luotThoai].sort(
          (a, b) => a.batDauFrame - b.batDauFrame,
        );
        const idxHienTai = danhSachSapXep.findIndex(
          (lt) => f >= lt.batDauFrame && f < lt.ketThucFrame,
        );

        if (idxHienTai >= 0) {
          const luotCur = danhSachSapXep[idxHienTai];
          const luotTruoc = idxHienTai > 0 ? danhSachSapXep[idxHienTai - 1] : null;
          const ganLuotTruoc =
            luotTruoc !== null &&
            luotCur.batDauFrame - luotTruoc.ketThucFrame <= 24;
          const diemXuatPhat = ganLuotTruoc
            ? tinhMucTieuFocus(luotTruoc.nhanVatId)
            : { zoom: coSo.zoom, panX: coSo.panX, panY: coSo.panY };
          const diemDich = tinhMucTieuFocus(luotCur.nhanVatId);
          const tChuyen = easeInOutCubic(
            kepGiaTri((f - luotCur.batDauFrame) / THOI_LUONG_CHUYEN_FOCUS, 0, 1),
          );
          zoom = noiSuy(diemXuatPhat.zoom, diemDich.zoom, tChuyen);
          panX = noiSuy(diemXuatPhat.panX, diemDich.panX, tChuyen);
          panY = noiSuy(diemXuatPhat.panY, diemDich.panY, tChuyen);
        } else {
          // Khoang lang giua cac luot hoac sau luot cuoi: tra may muot ve khung co so
          let luotVuaXong: LuotThoai | null = null;
          for (const lt of danhSachSapXep) {
            if (lt.ketThucFrame <= f) {
              luotVuaXong = lt;
            }
          }
          if (
            luotVuaXong &&
            f - luotVuaXong.ketThucFrame < THOI_LUONG_CHUYEN_FOCUS
          ) {
            const diemCu = tinhMucTieuFocus(luotVuaXong.nhanVatId);
            const tTra = easeInOutCubic(
              kepGiaTri(
                (f - luotVuaXong.ketThucFrame) / THOI_LUONG_CHUYEN_FOCUS,
                0,
                1,
              ),
            );
            zoom = noiSuy(diemCu.zoom, coSo.zoom, tTra);
            panX = noiSuy(diemCu.panX, coSo.panX, tTra);
            panY = noiSuy(diemCu.panY, coSo.panY, tTra);
          }
        }
      } else {
        // Ho tro focus tu dong theo bien do RMS rieng cua nhan vat (khong giat nho cua so truot)
        let nvRmsMax: NhanVatTrongCanh | null = null;
        let eMax = 0;
        for (const nv of nhanVat) {
          const e = tinhNangLuongRmsCuaSo(nv.bienDoAmThanh, f, 12);
          if (e > eMax) {
            eMax = e;
            nvRmsMax = nv;
          }
        }

        if (nvRmsMax && eMax > 0.05) {
          const mucTieu = tinhMucTieuFocus(nvRmsMax.id);
          const trongSo = easeInOutCubic(
            kepGiaTri((eMax - 0.05) / 0.16, 0, 1),
          );
          zoom = noiSuy(coSo.zoom, mucTieu.zoom, trongSo);
          panX = noiSuy(coSo.panX, mucTieu.panX, trongSo);
          panY = noiSuy(coSo.panY, mucTieu.panY, trongSo);
        } else if (nguoiDangNoi) {
          const mucTieu = tinhMucTieuFocus(nguoiDangNoi);
          const tVao = easeInOutCubic(
            kepGiaTri(f / THOI_LUONG_CHUYEN_FOCUS, 0, 1),
          );
          zoom = noiSuy(coSo.zoom, mucTieu.zoom, tVao);
          panX = noiSuy(coSo.panX, mucTieu.panX, tVao);
          panY = noiSuy(coSo.panY, mucTieu.panY, tVao);
        }
      }
    }

    if (mayQuay.rungNhe || camera?.rungNhe) {
      panX += Math.sin(f * 2.15) * 4.2;
      panY += Math.cos(f * 2.75) * 3.2;
      rot += Math.sin(f * 1.8) * 0.35;
    }

    return {
      zoom,
      panX,
      panY,
      rot,
      gocQuayHieuLuc: gocQuay,
      nhanVatDangFocus: nguoiDangNoi,
      laChiaDoiManHinh: false,
      hienTiaTocDo,
    };
  }

  // Che do tuong thich nguoc 100% voi CauHinhCamera (v0.4)
  const kieu = camera?.kieu ?? 'tinh';

  let zoom = camera?.zoom ?? 1;
  let panX = camera?.panX ?? 0;
  let panY = camera?.panY ?? 0;
  let rot = 0;

  let tamX = camera?.mucTieuX ?? TAM_X;
  let tamY = camera?.mucTieuY ?? TAM_Y;
  if (camera?.theoDoiNhanVat && nhanVat && nhanVat.length > 0) {
    const nv = nhanVat.find((item) => item.id === camera.theoDoiNhanVat);
    if (nv) {
      const pos = tinhViTriNhanVatTaiFrame(nv, f, tong);
      tamX = pos.x;
      tamY = pos.y - 135;
    }
  } else if (
    kieu === 'zoom_hai_huoc' &&
    camera?.mucTieuX === undefined &&
    nhanVat &&
    nhanVat.length > 0
  ) {
    tamX = nhanVat[0].x;
    tamY = nhanVat[0].y - 135;
  }

  switch (kieu) {
    case 'pan_nhe': {
      const tienDo = easeInOutSine(kepGiaTri(f / tong, 0, 1));
      zoom = Math.max(1.06, camera?.zoom ?? 1.07);
      panX += noiSuy(-38, 38, tienDo);
      panY += Math.sin(tienDo * Math.PI) * -4;
      break;
    }

    case 'zoom_cham': {
      const tienDo = easeInOutCubic(kepGiaTri(f / tong, 0, 1));
      const zoomDich = camera?.zoom ?? 1.09;
      zoom = noiSuy(1, zoomDich, tienDo);
      panX += (TAM_X - tamX) * (zoom - 1) * 0.45;
      panY += (TAM_Y - tamY) * (zoom - 1) * 0.45;
      break;
    }

    case 'zoom_hai_huoc': {
      const zoomMucTieu = camera?.zoom ?? 1.46;
      const t = kepGiaTri(f / 13, 0, 1);
      const back = easeOutBack(t, 1.85);
      zoom = 1 + (zoomMucTieu - 1) * back;
      panX += (TAM_X - tamX) * (zoom - 1) * 0.85;
      panY += (TAM_Y - tamY) * (zoom - 1) * 0.85;
      if (f >= 4 && f <= 16) {
        const suyGiam = 1 - (f - 4) / 12;
        rot = Math.sin((f - 4) * 1.6) * 1.35 * suyGiam;
      }
      break;
    }

    case 'tinh':
    default:
      if (camera?.theoDoiNhanVat) {
        panX += (TAM_X - tamX) * 0.2;
        panY += (TAM_Y - tamY) * 0.14;
      }
      break;
  }

  if (camera?.rungNhe) {
    panX += Math.sin(f * 2.15) * 4.2;
    panY += Math.cos(f * 2.75) * 3.2;
    rot += Math.sin(f * 1.8) * 0.35;
  }

  return {
    zoom,
    panX,
    panY,
    rot,
    gocQuayHieuLuc: 'toan_canh',
    nhanVatDangFocus: camera?.theoDoiNhanVat ?? null,
    laChiaDoiManHinh: false,
  };
}

// Anime v4.0: 8 cu may dao dien Anime + 3 chuyen canh Anime (logic tach rieng, re-export tai day)
export * from './cu_may_anime.ts';
