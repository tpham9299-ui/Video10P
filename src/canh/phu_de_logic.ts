import type { Canh, ThongTinNhanVat } from '../kieu_dai';
import { timLuotThoaiTaiFrame, xacDinhKieuPhatNgon } from '../nhanvat/dien_xuat.ts';
import { easeInOutCubic, kepGiaTri } from '../xuong/duong_cong.ts';

/** Thoi luong hien thi the ten Hoi o dau moi chuong: 2.8 giay (84 frame @ 30fps) */
export const THOI_LUONG_THE_TEN_HOI_GIAY = 2.8;

export type TrangThaiTheTenHoi = {
  dangHien: boolean;
  opacity: number;
  dichY: number;
};

/**
 * Tinh trang thai truot/mo bien mat hoan toan cua the ten Hoi trong 2.8s dau moi hoi.
 * Sau 2.8s (84 frame @ 30fps): dangHien=false, opacity=0 -> nhuong 100% khung hinh cho hoat hinh.
 */
export function tinhTrangThaiTheTenHoi(
  frameTrongHoi: number,
  fps = 30,
): TrangThaiTheTenHoi {
  const f = Number.isFinite(frameTrongHoi) ? frameTrongHoi : -1;
  const tongFrames = Math.round(THOI_LUONG_THE_TEN_HOI_GIAY * Math.max(1, fps));
  if (f < 0 || f >= tongFrames) {
    return { dangHien: false, opacity: 0, dichY: -36 };
  }

  const vaoFrames = 14;
  const raFrames = 16;

  if (f < vaoFrames) {
    const e = easeInOutCubic(kepGiaTri(f / vaoFrames, 0, 1));
    return {
      dangHien: true,
      opacity: Number(e.toFixed(3)),
      dichY: Number(((1 - e) * -28).toFixed(2)),
    };
  }

  if (f >= tongFrames - raFrames) {
    const e = easeInOutCubic(
      kepGiaTri((tongFrames - f) / raFrames, 0, 1),
    );
    return {
      dangHien: e > 0.01,
      opacity: Number(e.toFixed(3)),
      dichY: Number(((1 - e) * -32).toFixed(2)),
    };
  }

  return { dangHien: true, opacity: 1, dichY: 0 };
}

function chuanHoaSoSanhThoai(s: string): string {
  return (s || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[“”"'.,!?;:…-]+/g, '');
}

/**
 * Kiem tra dong phu de day man hinh co trung lap voi cau thoai ngan dang hien tren
 * bong bong chat cua nhan vat hay khong -> tu an phu de trung lap de khung hinh sach dep
 * (file .srt van duoc xuat day du boi chuanbi_dai.py).
 */
export function coAnPhuDeTrungBongBong(
  canh: Pick<Canh, 'nhanVat' | 'luotThoai' | 'laKhungTranhDacTa'>,
  frameCucBo: number,
  noiDungPhuDe: string,
): boolean {
  if (canh.laKhungTranhDacTa) {
    return false;
  }
  const pdSach = chuanHoaSoSanhThoai(noiDungPhuDe);
  if (!pdSach) {
    return true;
  }

  const dsNv = canh.nhanVat ?? [];
  if (dsNv.length === 0) {
    return false;
  }

  // 1. Truong hop canh co luotThoai[]: luot dang noi duoc hien truc tiep tren bong bong chat cua nhan vat do
  const luot = timLuotThoaiTaiFrame(canh.luotThoai, frameCucBo);
  if (luot && luot.noiDung && dsNv.some((nv) => nv.id === luot.nhanVatId)) {
    const ndLuot = chuanHoaSoSanhThoai(luot.noiDung);
    if (ndLuot.length > 0 && ndLuot.length <= 140) {
      if (pdSach === ndLuot || pdSach.endsWith(ndLuot) || ndLuot.includes(pdSach)) {
        return true;
      }
    }
  }

  // 2. Truong hop nhan vat co bongBongThoai ngan trung noi dung dang hien o phu de
  for (const nv of dsNv) {
    if (!nv.bongBongThoai) continue;
    const ndBb = chuanHoaSoSanhThoai(nv.bongBongThoai);
    if (ndBb.length > 0 && ndBb.length <= 140) {
      if (pdSach === ndBb || ndBb.includes(pdSach) || pdSach.includes(ndBb)) {
        return true;
      }
    }
  }

  return false;
}

// ============================================================================
// ANIME v4.0: PHU DE PHIM ANIME (vach mau nhan dien + the ten nhan vat, in nghieng cho noi tam)
// ============================================================================

export type PhuDeAnimeDaGiai = {
  noiDung: string;
  /** Ten nhan vat dang noi/nghi (null = loi dan chuyen) */
  ten: string | null;
  /** Mau vach nhan dien nhan vat */
  mauNhanDien: string;
  /** In nghieng tinh te cho doc thoai noi tam */
  inNghieng: boolean;
  /** Frame cuc bo bat dau dong phu de hien tai (de mo dan 4 frame) */
  batDauFrame: number;
};

/**
 * Giai noi dung Phu de Phim Anime tai frame cuc bo cua canh co gocMayAnime.
 * Canh nghiem tuc KHONG con bong bong -> phu de luon hien; rieng chibi_reaction tu an neu trung bong bong.
 */
export function tinhPhuDeAnime(
  canh: Canh,
  frameCucBo: number,
  banDoNhanVat: Record<string, ThongTinNhanVat>,
): PhuDeAnimeDaGiai | null {
  const tong = Math.max(1, canh.denFrame - canh.tuFrame);
  const f = Number.isFinite(frameCucBo) ? Math.max(0, frameCucBo) : 0;
  const luot = timLuotThoaiTaiFrame(canh.luotThoai, f);
  const kieuPhatNgon =
    canh.gocMayAnime === 'inner_monologue' ? 'noi_tam' : xacDinhKieuPhatNgon(canh);
  let noiDung = '';
  let idNoi: string | null = null;
  let batDau = 0;
  let inNghieng = kieuPhatNgon === 'noi_tam';
  if (luot && luot.noiDung) {
    noiDung = luot.noiDung;
    idNoi = luot.nhanVatId;
    batDau = luot.batDauFrame;
    inNghieng = inNghieng || luot.kieuPhatNgon === 'noi_tam';
  } else {
    const ds = canh.phuDe && canh.phuDe.length > 0 ? canh.phuDe : [canh.loiThoai];
    const chiSo = Math.min(ds.length - 1, Math.floor((f / tong) * ds.length));
    noiDung = ds[chiSo] ?? '';
    batDau = Math.round((chiSo / ds.length) * tong);
    if (kieuPhatNgon !== 'dan_chuyen') {
      idNoi = canh.nguoiNoi ?? canh.nguoiDangNoi ?? canh.nhanVat?.find((nv) => nv.dangNoi)?.id ?? null;
    }
  }
  noiDung = (noiDung || '').trim();
  if (!noiDung) return null;
  if (canh.gocMayAnime === 'chibi_reaction') {
    const sach = chuanHoaSoSanhThoai(noiDung);
    const bong = [canh.loiBinhHaiHuoc?.noiDung, ...(canh.nhanVat ?? []).map((nv) => nv.bongBongThoai)]
      .map((x) => chuanHoaSoSanhThoai(x ?? ''))
      .filter((x) => x.length > 0);
    if (bong.some((b) => b === sach)) return null;
  }
  const thongTin = idNoi ? banDoNhanVat[idNoi] : undefined;
  return {
    noiDung,
    ten: thongTin?.ten ?? null,
    mauNhanDien: thongTin?.mauChuDao || '#F5C542',
    inNghieng,
    batDauFrame: batDau,
  };
}

/** Noi dung the moc dia diem/thoi gian cho establishing_pan: "Bletchley Park • 1939" */
export function taoNoiDungTheDiaDiem(canh: Pick<Canh, 'tieuDeNho' | 'namMoc'>): string {
  const phan = [canh.tieuDeNho, canh.namMoc]
    .map((x) => (typeof x === 'string' ? x.trim() : ''))
    .filter((x) => x.length > 0);
  if (phan.length === 0) return '';
  if (phan.length === 2 && phan[0].includes(phan[1])) return phan[0];
  return phan.join(' • ');
}
