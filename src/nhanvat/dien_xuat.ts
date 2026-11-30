import type {
  BieuCamTheoMoc,
  Canh,
  HuongNhanVat,
  KieuPhatNgon,
  LoaiBieuCam,
  LuotThoai,
  NhanVatTrongCanh,
} from '../kieu_dai';
import { kepGiaTri } from '../xuong/duong_cong.ts';
import { ID_MASCOT_KENH } from './mascot_kenh.ts';

export type KetQuaHuongNhin = {
  huongHieuLuc: HuongNhanVat;
  nhinThangOngKinh: boolean;
  lechNhinX: number;
  lechNhinY: number;
};

export type TrangThaiNhanVatDaGiai = NhanVatTrongCanh & {
  /** Frame bat dau cua bong bong thoai hien tai de lo xo bat lai muot khi doi luot */
  frameBatDauThoai: number;
  /** Co nhin thang vao ong kinh / khan gia hay khong */
  nhinThangOngKinh: boolean;
  /** Huong anh mat bo sung tinh tu tuongTacVoi / nguoi dang noi */
  lechNhinX: number;
  lechNhinY: number;
  /** Kieu phat ngon hieu luc cua canh (v3.6): 'dan_chuyen' | 'doi_thoai' */
  kieuPhatNgonHieuLuc?: KieuPhatNgon;
  /** ID nhan vat dang noi hieu luc tai frame (null khi dan_chuyen khong co Mascot) */
  nguoiDangNoiHieuLuc?: string | null;
};

/** Kiem tra nhan vat co phai Mascot Giao Su Pi dang dan chuyen truc tiep hay khong */
export function laMascotDanChuyen(
  nhanVatId: string,
  mascotId: string = ID_MASCOT_KENH,
): boolean {
  const idSach = (nhanVatId || '').trim().toLowerCase();
  const mascotSach = (mascotId || ID_MASCOT_KENH).trim().toLowerCase();
  return (
    idSach === mascotSach ||
    idSach === ID_MASCOT_KENH ||
    idSach === 'giao_su_pi'
  );
}

/**
 * Xac dinh kieu phat ngon hieu luc cua canh (v3.6):
 * - Uu tien truong kieuPhatNgon neu khai bao ro ('dan_chuyen' | 'doi_thoai').
 * - Neu chua khai bao: 'doi_thoai' khi co luotThoai[], boCuc='doi_thoai', loaiCanh='doi_thoai' hoac vaiNoi='nhan_vat'.
 * - Mac dinh: 'dan_chuyen' (loi ke ngoi thu 3).
 */
export function xacDinhKieuPhatNgon(
  canh: Pick<
    Canh,
    'kieuPhatNgon' | 'luotThoai' | 'boCuc' | 'loaiCanh' | 'vaiNoi'
  >,
): KieuPhatNgon {
  if (
    canh.kieuPhatNgon === 'dan_chuyen' ||
    canh.kieuPhatNgon === 'doi_thoai' ||
    canh.kieuPhatNgon === 'noi_tam'
  ) {
    return canh.kieuPhatNgon;
  }
  if (Array.isArray(canh.luotThoai) && canh.luotThoai.length > 0) {
    return 'doi_thoai';
  }
  if (
    canh.boCuc === 'doi_thoai' ||
    canh.loaiCanh === 'doi_thoai' ||
    canh.vaiNoi === 'nhan_vat'
  ) {
    return 'doi_thoai';
  }
  return 'dan_chuyen';
}

/**
 * Tim luot thoai dang hoat dong tai frame cuc bo trong canh.
 */
export function timLuotThoaiTaiFrame(
  luotThoai: readonly LuotThoai[] | undefined,
  frame: number,
): LuotThoai | null {
  if (!luotThoai || luotThoai.length === 0) {
    return null;
  }
  const f = Number.isFinite(frame) ? frame : 0;
  for (const lt of luotThoai) {
    if (f >= lt.batDauFrame && f < lt.ketThucFrame) {
      return lt;
    }
  }
  return null;
}

/**
 * Giai bieu cam hien tai cua nhan vat tai frame tu bieuCamTheoMoc[] (ho tro ca tuFrame lan tienDo [0..1]).
 */
export function giaiBieuCamTheoMoc(
  bieuCamMacDinh: LoaiBieuCam,
  bieuCamTheoMoc: readonly BieuCamTheoMoc[] | undefined,
  frame: number,
  thoiLuongCanh: number,
): { bieuCam: LoaiBieuCam; mocFrameGanNhat: number } {
  if (!bieuCamTheoMoc || bieuCamTheoMoc.length === 0) {
    return { bieuCam: bieuCamMacDinh, mocFrameGanNhat: -1 };
  }

  const f = Number.isFinite(frame) ? frame : 0;
  const tong = Math.max(1, Number.isFinite(thoiLuongCanh) ? thoiLuongCanh : 60);

  const daChuanHoa = bieuCamTheoMoc
    .map((m) => ({
      mocFrame:
        typeof m.tuFrame === 'number' && Number.isFinite(m.tuFrame)
          ? m.tuFrame
          : Math.round(kepGiaTri(m.tienDo ?? 0, 0, 1) * tong),
      bieuCam: m.bieuCam,
    }))
    .sort((a, b) => a.mocFrame - b.mocFrame);

  let ketQua = bieuCamMacDinh;
  let mocGanNhat = -1;
  for (const item of daChuanHoa) {
    if (f >= item.mocFrame) {
      ketQua = item.bieuCam;
      mocGanNhat = item.mocFrame;
    }
  }

  return { bieuCam: ketQua, mocFrameGanNhat: mocGanNhat };
}

/**
 * Tinh huong quay mat va anh mat tuong tac cho nhan vat:
 * - Khi canh la tuong_tac_khan_gia, hanhDong="quay_nhin_khan_gia", hoac tuongTacVoi="khan_gia": nhin thang ong kinh.
 * - Khi co tuongTacVoi (ID nhan vat khac) hoac dang nghe nguoi khac noi trong doi thoai: tu dong quay mat/anh mat ve phia doi phuong.
 */
export function tinhHuongNhinTuongTac(
  nv: NhanVatTrongCanh,
  danhSachNhanVat: readonly NhanVatTrongCanh[],
  tuyChon?: {
    loaiCanh?: Canh['loaiCanh'];
    nguoiDangNoiId?: string | null;
  },
): KetQuaHuongNhin {
  const laTuongTacKhanGia =
    tuyChon?.loaiCanh === 'tuong_tac_khan_gia' ||
    nv.hanhDong === 'quay_nhin_khan_gia' ||
    nv.tuongTacVoi === 'khan_gia';

  if (laTuongTacKhanGia) {
    return {
      huongHieuLuc: nv.huong,
      nhinThangOngKinh: true,
      lechNhinX: 0,
      lechNhinY: 0,
    };
  }

  // Uu tien tuongTacVoi duoc khai bao; neu khong co va co nguoi khac dang noi trong canh, nhin ve nguoi dang noi
  const idMucTieu =
    nv.tuongTacVoi ??
    (tuyChon?.nguoiDangNoiId && tuyChon.nguoiDangNoiId !== nv.id
      ? tuyChon.nguoiDangNoiId
      : undefined);

  if (idMucTieu && idMucTieu !== nv.id) {
    const doiTuong = danhSachNhanVat.find((item) => item.id === idMucTieu);
    if (doiTuong) {
      const dx = doiTuong.x - nv.x;
      const dy = doiTuong.y - nv.y;
      const huongMoi: HuongNhanVat =
        Math.abs(dx) > 24 ? (dx < 0 ? 'trai' : 'phai') : nv.huong;
      const dirMoi = huongMoi === 'trai' ? -1 : 1;
      const khoangCach = Math.max(1, Math.hypot(dx, dy));
      // Anh mat huong mem ve phia mat doi phuong
      const lechNhinX = kepGiaTri(((dx / khoangCach) * dirMoi) * 1.4, -1.6, 1.8);
      const lechNhinY = kepGiaTri((dy / khoangCach) * 1.2, -1.1, 1.1);
      return {
        huongHieuLuc: huongMoi,
        nhinThangOngKinh: false,
        lechNhinX,
        lechNhinY,
      };
    }
  }

  return {
    huongHieuLuc: nv.huong,
    nhinThangOngKinh: false,
    lechNhinX: 0,
    lechNhinY: 0,
  };
}

/**
 * Chong nhan doi cung 1 nhanVatId dung 2 lan trong cung 1 canh.
 * Giu ban ghi dau tien; neu ban trung phia sau co dangNoi=true thi gop dangNoi.
 */
export function khuTrungLapNhanVatTrongCanh(
  danhSach?: readonly NhanVatTrongCanh[],
): NhanVatTrongCanh[] {
  if (!Array.isArray(danhSach) || danhSach.length === 0) {
    return [];
  }
  const ketQua: NhanVatTrongCanh[] = [];
  const chiSoTheoId = new Map<string, number>();

  for (const nv of danhSach) {
    if (!nv || !nv.id) continue;
    const daCo = chiSoTheoId.get(nv.id);
    if (daCo !== undefined) {
      if (nv.dangNoi && !ketQua[daCo].dangNoi) {
        ketQua[daCo] = { ...ketQua[daCo], dangNoi: true };
      }
      continue;
    }
    chiSoTheoId.set(nv.id, ketQua.length);
    ketQua.push(nv);
  }
  return ketQua;
}

/**
 * Giai trang thai dong cua tat ca nhan vat trong canh tai frame (v3.6):
 * - Neu kieuPhatNgon === 'dan_chuyen' (loi ke ngoi thu 3): KHOA CUNG dangNoi=false cho toan bo nhan vat lich su
 *   (chi giu bieu cam tinh theo tam trang, tuyet doi khong nhep mieng theo RMS). Chi cho phep Mascot Giao Su Pi
 *   nhep mieng khi Mascot dang la nguoi dan truc tiep tren khung hinh.
 * - Neu kieuPhatNgon === 'doi_thoai': CHI duy nhat nhan vat co id === nguoiDangNoi moi duoc nhep mieng theo RMS
 *   va hien bong bong thoai; cac nhan vat con lai ngam mieng va thuc hien phan ung lang nghe.
 */
export function giaiTrangThaiNhanVatTrongCanh(
  canh: Pick<
    Canh,
    | 'nhanVat'
    | 'luotThoai'
    | 'loaiCanh'
    | 'boCuc'
    | 'vaiNoi'
    | 'kieuPhatNgon'
    | 'nguoiDangNoi'
  >,
  frame: number,
  thoiLuongCanh: number,
  mascotId: string = ID_MASCOT_KENH,
): TrangThaiNhanVatDaGiai[] {
  const ds = khuTrungLapNhanVatTrongCanh(canh.nhanVat);
  const kieuPhatNgon = xacDinhKieuPhatNgon(canh);
  const coLuotThoai = Boolean(canh.luotThoai && canh.luotThoai.length > 0);
  const luotHienTai = timLuotThoaiTaiFrame(canh.luotThoai, frame);

  // Xac dinh duy nhat nguoiDangNoiId hop le theo quy tac v3.6
  let nguoiDangNoiId: string | null = null;
  if (kieuPhatNgon === 'noi_tam') {
    nguoiDangNoiId =
      typeof canh.nguoiDangNoi === 'string' && canh.nguoiDangNoi.trim().length > 0
        ? canh.nguoiDangNoi.trim()
        : null;
  } else if (kieuPhatNgon === 'doi_thoai') {
    if (coLuotThoai) {
      nguoiDangNoiId = luotHienTai?.nhanVatId ?? null;
    } else if (
      typeof canh.nguoiDangNoi === 'string' &&
      canh.nguoiDangNoi.trim().length > 0
    ) {
      nguoiDangNoiId = canh.nguoiDangNoi.trim();
    } else {
      nguoiDangNoiId = ds.find((n) => Boolean(n.dangNoi))?.id ?? null;
    }
  } else {
    // kieuPhatNgon === 'dan_chuyen': chi cho phep Mascot Giao Su Pi nhep mieng neu dang hien dien
    const mascotTrenSanKhau = ds.find((n) => laMascotDanChuyen(n.id, mascotId));
    nguoiDangNoiId = mascotTrenSanKhau ? mascotTrenSanKhau.id : null;
  }

  return ds.map((nv) => {
    const laMascot = laMascotDanChuyen(nv.id, mascotId);
    const laNguoiNoiLuot = Boolean(
      luotHienTai && luotHienTai.nhanVatId === nv.id,
    );
    const laNguoiNoiDoiThoai =
      kieuPhatNgon === 'doi_thoai' &&
      (coLuotThoai
        ? laNguoiNoiLuot
        : nguoiDangNoiId !== null && nv.id === nguoiDangNoiId);

    // 1. Giai bieu cam (bieuCamTheoMoc uu tien neu moc moi hon luot thoai, nguoc lai dung luotThoai.bieuCam -> nv.bieuCam)
    const { bieuCam: bieuCamMoc, mocFrameGanNhat } = giaiBieuCamTheoMoc(
      nv.bieuCam,
      nv.bieuCamTheoMoc,
      frame,
      thoiLuongCanh,
    );
    let bieuCamHieuLuc: LoaiBieuCam = bieuCamMoc;
    if (laNguoiNoiLuot && luotHienTai?.bieuCam) {
      if (mocFrameGanNhat < luotHienTai.batDauFrame) {
        bieuCamHieuLuc = luotHienTai.bieuCam;
      }
    }

    // 2. Khoa cung dangNoi & bongBongThoai theo kieuPhatNgon (v3.6)
    const hanhDongHieuLuc =
      laNguoiNoiLuot && luotHienTai?.dongTac ? luotHienTai.dongTac : nv.hanhDong;

    // Anime v4.0: noi_tam = suy nghi trong dau -> KHOA mieng toan bo nhan vat
    const dangNoiHieuLuc =
      kieuPhatNgon === 'noi_tam'
        ? false
        : kieuPhatNgon === 'dan_chuyen'
          ? laMascot && (nv.dangNoi ?? true)
          : laNguoiNoiDoiThoai && luotHienTai?.kieuPhatNgon !== 'noi_tam';

    const bongBongThoaiHieuLuc =
      kieuPhatNgon === 'noi_tam'
        ? nguoiDangNoiId !== null && nv.id === nguoiDangNoiId
          ? nv.bongBongThoai
          : undefined
        : kieuPhatNgon === 'dan_chuyen'
        ? laMascot
          ? nv.bongBongThoai
          : undefined
        : coLuotThoai
          ? laNguoiNoiLuot
            ? luotHienTai?.noiDung
            : undefined
          : laNguoiNoiDoiThoai
            ? nv.bongBongThoai
            : undefined;

    const kieuBongBongHieuLuc =
      laNguoiNoiLuot && luotHienTai?.kieuBongBong
        ? luotHienTai.kieuBongBong
        : nv.kieuBongBong;
    const bienDoAmThanhHieuLuc = dangNoiHieuLuc
      ? laNguoiNoiLuot && luotHienTai?.bienDoAmThanh
        ? luotHienTai.bienDoAmThanh
        : nv.bienDoAmThanh
      : undefined;
    const frameBatDauThoai =
      laNguoiNoiLuot && luotHienTai ? luotHienTai.batDauFrame : 0;

    // 3. Giai huong mat & anh mat tuong tac (nhan vat con lai trong doi thoai nhin ve nguoi dang noi de lang nghe)
    const huongNhin = tinhHuongNhinTuongTac(
      { ...nv, hanhDong: hanhDongHieuLuc },
      ds,
      {
        loaiCanh: canh.loaiCanh,
        nguoiDangNoiId,
      },
    );

    return {
      ...nv,
      huong: huongNhin.huongHieuLuc,
      hanhDong: hanhDongHieuLuc,
      bieuCam: bieuCamHieuLuc,
      dangNoi: dangNoiHieuLuc,
      bongBongThoai: bongBongThoaiHieuLuc,
      kieuBongBong: kieuBongBongHieuLuc,
      bienDoAmThanh: bienDoAmThanhHieuLuc,
      frameBatDauThoai,
      nhinThangOngKinh: huongNhin.nhinThangOngKinh,
      lechNhinX: huongNhin.lechNhinX,
      lechNhinY: huongNhin.lechNhinY,
      kieuPhatNgonHieuLuc: kieuPhatNgon,
      nguoiDangNoiHieuLuc: nguoiDangNoiId,
    };
  });
}
