import type { NhanVatTrongCanh, ThongTinNhanVat } from '../kieu_dai';

export type ThongSoHopTen = {
  text: string;
  fontSize: number;
  width: number;
  height: number;
};

/** Vung an toan ngang >= 14% hai bien trai/phai (14.2% cua 1920px = 272px) cho CanhDoiThoai (v3.6) */
export const SAFE_PADDING_NGANG_TY_LE = 0.142;
export const SAFE_PADDING_NGANG_PX = Math.ceil(1920 * SAFE_PADDING_NGANG_TY_LE); // 273px (> 14% = 268.8px)
export const SAFE_X_MIN_DOITHOAI = SAFE_PADDING_NGANG_PX;
export const SAFE_X_MAX_DOITHOAI = 1920 - SAFE_PADDING_NGANG_PX; // 1647px

const KY_TU_HEP = new Set(
  "ilIjtfr1.,:;!|'íìỉĩịÍÌỈĨỊ()[]",
);

const KY_TU_RONG = new Set(
  'WMmwGOQDHNUBRAKĐÔƠƯĂÂÀÁẢÃẠÈÉẺẼẸÒÓỎÕỌÙÚỦŨỤ',
);

/**
 * Uoc luong do rong chuoi ten nhan vat tat dinh 100% (khong dung DOM API)
 * de hop nhan ten tu co gian theo do dai chuoi, khong bao gio bi cat chu
 * (vi du: "Srinivasa Ramanujan", "Muhammad ibn Musa al-Khwarizmi").
 */
export function tinhThongSoHopTen(ten: string): ThongSoHopTen {
  const sach = (ten || '').trim();
  const fontSize = sach.length > 28 ? 14.5 : 16;
  const height = 28;

  if (!sach) {
    return { text: '', fontSize, width: 0, height };
  }

  let tongRongChu = 0;
  for (const ch of sach) {
    if (ch === ' ') {
      tongRongChu += fontSize * 0.36;
    } else if (KY_TU_HEP.has(ch)) {
      tongRongChu += fontSize * 0.44;
    } else if (KY_TU_RONG.has(ch)) {
      tongRongChu += fontSize * 0.8;
    } else if (ch === ch.toUpperCase() && ch !== ch.toLowerCase()) {
      tongRongChu += fontSize * 0.72;
    } else {
      tongRongChu += fontSize * 0.64;
    }
  }

  // Cong bien an toan 8% + padding ngang 40px (20px moi ben) de chu luon thoang & khong bao gio cham vien
  const width = Math.max(112, Math.ceil(tongRongChu * 1.08 + 40));

  return {
    text: sach,
    fontSize,
    width,
    height,
  };
}

/**
 * Tu dong xuong dong cho bong bong thoai theo ranh gioi tu, mo rong so dong vua du
 * de hien thi tron ven loi thoai ngan/trung binh, TUYET DOI KHONG cat cut bang dau "...".
 */
export function chiaDongBongBong(
  noiDung: string,
  kyTuToiDaMoiDong = 32,
): string[] {
  const sach = (noiDung || '').trim().replace(/\s+/g, ' ');
  if (!sach) {
    return [];
  }
  if (sach.length <= kyTuToiDaMoiDong) {
    return [sach];
  }

  const gioiHan =
    sach.length > 100 ? 38 : sach.length > 64 ? 34 : kyTuToiDaMoiDong;
  const cacTu = sach.split(' ');
  const ketQua: string[] = [];
  let dongHienTai = '';

  for (const tu of cacTu) {
    if (!dongHienTai) {
      dongHienTai = tu;
    } else if (dongHienTai.length + 1 + tu.length <= gioiHan) {
      dongHienTai = `${dongHienTai} ${tu}`;
    } else {
      ketQua.push(dongHienTai);
      dongHienTai = tu;
    }
  }
  if (dongHienTai) {
    ketQua.push(dongHienTai);
  }
  return ketQua;
}

/**
 * Tinh hop an toan ngang (toa do the gioi) cua tung nhan vat + Nameplate tai frame hien tai (v3.6.1)
 * de MayQuayDong ap khung an toan 14% SAU khi zoom/pan (khong de Nameplate bi day ra mep man hinh).
 */
export function tinhHopAnToanNhanVat(
  danhSachNhanVat: readonly NhanVatTrongCanh[],
  banDoNhanVat: Record<string, ThongTinNhanVat>,
  tiLeCanh: number,
  frame: number,
  thoiLuongCanh: number,
): { trai: number; phai: number }[] {
  const tong = Math.max(1, thoiLuongCanh);
  return danhSachNhanVat
    .filter((nv) => Boolean(banDoNhanVat[nv.id]))
    .map((nv) => {
      const tiLeThuc = Math.max(0.2, tiLeCanh * (nv.tiLe ?? 1));
      let x = nv.x;
      if (typeof nv.diChuyenDenX === 'number') {
        const t = Math.max(0, Math.min(1, frame / tong));
        const e = -(Math.cos(Math.PI * t) - 1) / 2;
        x = nv.x + (nv.diChuyenDenX - nv.x) * e;
      }
      const hop = tinhThongSoHopTen(banDoNhanVat[nv.id]?.ten ?? '');
      const nua = Math.max(hop.width * 0.5, 66) * tiLeThuc + 6;
      return { trai: x - nua, phai: x + nua };
    });
}

/**
 * Uoc luong vung mat (tam dau + ban kinh) cua tung nhan vat theo toa do the gioi (v3.6.1)
 * de bong bong thoai cua nguoi dang noi KHONG BAO GIO che mat nguoi nghe.
 */
export function tinhVungMatNhanVat(
  danhSachNhanVat: readonly NhanVatTrongCanh[],
  tiLeCanh: number,
): { id: string; x: number; y: number; r: number }[] {
  return danhSachNhanVat.map((nv) => {
    const tiLeThuc = Math.max(0.2, tiLeCanh * (nv.tiLe ?? 1));
    const lechDau =
      nv.doTuoi === 'so_sinh'
        ? -58
        : nv.tuThe === 'ngoi_ban'
          ? -118
          : nv.tuThe === 'nam_giuong'
            ? -110
            : nv.doTuoi === 'thieu_nien'
              ? -132
              : -150;
    return { id: nv.id, x: nv.x, y: nv.y + lechDau * tiLeThuc, r: 46 * tiLeThuc };
  });
}

/**
 * Can chinh toa do X an toan cho nhan vat va the ten (Nameplate) trong CanhDoiThoai (v3.6):
 * - Bao dam vung an toan >= 14% o ca hai bien trai/phai (x in [273..1647]) cho CA nhan vat lan toan bo hop ten.
 * - Khong bao gio bi cat chu 'Évariste Galois', 'Joseph Fourier', 'Siméon Denis Poisson' o mep man hinh.
 */
export function tinhViTriAnToanDoiThoai<T extends NhanVatTrongCanh>(
  danhSachNhanVat: readonly T[],
  banDoNhanVat: Record<string, ThongTinNhanVat>,
  tiLeCanh = 1.28,
): T[] {
  if (danhSachNhanVat.length === 0) {
    return [];
  }

  const tinhGioiHanChoNv = (nv: T): { minX: number; maxX: number } => {
    const ten = banDoNhanVat[nv.id]?.ten ?? '';
    const hop = tinhThongSoHopTen(ten);
    const tiLeThuc = tiLeCanh * (nv.tiLe ?? 1);
    const nuaRongTen = Math.ceil((hop.width * 0.5) * tiLeThuc);
    const le = Math.max(80, nuaRongTen);
    const minX = Math.min(820, SAFE_X_MIN_DOITHOAI + le);
    const maxX = Math.max(1100, SAFE_X_MAX_DOITHOAI - le);
    return { minX, maxX };
  };

  const daKep = danhSachNhanVat.map((nv) => {
    const { minX, maxX } = tinhGioiHanChoNv(nv);
    const xAnToan = Math.max(minX, Math.min(maxX, nv.x));
    const diChuyenAnToan =
      typeof nv.diChuyenDenX === 'number'
        ? Math.max(minX, Math.min(maxX, nv.diChuyenDenX))
        : nv.diChuyenDenX;
    return {
      ...nv,
      x: Number(xAnToan.toFixed(1)),
      ...(typeof diChuyenAnToan === 'number'
        ? { diChuyenDenX: Number(diChuyenAnToan.toFixed(1)) }
        : {}),
    };
  });

  // Neu co 2 nhan vat dung qua sat nhau (< 360px), dan deu hai ben trong vung an toan
  if (daKep.length === 2) {
    const [a, b] = daKep;
    if (Math.abs(b.x - a.x) < 360) {
      const laATrai = a.x <= b.x;
      const gA = tinhGioiHanChoNv(a);
      const gB = tinhGioiHanChoNv(b);
      if (laATrai) {
        a.x = Math.max(gA.minX, Math.min(680, a.x));
        b.x = Math.min(gB.maxX, Math.max(1240, b.x));
      } else {
        b.x = Math.max(gB.minX, Math.min(680, b.x));
        a.x = Math.min(gA.maxX, Math.max(1240, a.x));
      }
    }
  }

  return daKep;
}
