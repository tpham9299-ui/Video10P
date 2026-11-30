import type { KieuBongBongChat } from '../kieu_dai';
import { chiaDongBongBong } from '../nhanvat/ten_nhan_vat.ts';
import { kepGiaTri } from '../xuong/duong_cong.ts';

export type BoCucBongBongChat = {
  dong: string[];
  width: number;
  height: number;
  fontSize: number;
  lineHeight: number;
  paddingY: number;
  /** Toa do tam bong bong trong he toa do cuc bo cua nhan vat */
  localX: number;
  localY: number;
  /** Toa do tam bong bong trong he toa do the gioi 1920x1080 (da tranh tran mep & tranh che mat) */
  worldX: number;
  worldY: number;
  /** Toa do mui duoi chi ve mieng nhan vat (cuc bo theo tam bong bong) */
  duoiTargetX: number;
  duoiTargetY: number;
  /** Huong dat bong bong so voi dau: ben_trai | ben_phai | phia_tren */
  viTriTuongDoi: 'ben_trai' | 'ben_phai' | 'phia_tren';
  kieu: KieuBongBongChat;
};

/**
 * Tinh kich thuoc & vi tri an toan cho BongBongChat:
 * - Dat canh mieng nhan vat theo huong nhin (dir), tu dong lat sang phia con lai hoac len tren dau
 *   de KHONG bao gio che khuon mat va KHONG bao gio tran ra ngoai mep khung 1920x1080.
 */
export function tinhBoCucBongBongChat(thamSo: {
  noiDung: string;
  kieu?: KieuBongBongChat;
  /** Toa do goc nhan vat tren 1920x1080 */
  nhanVatWorldX: number;
  nhanVatWorldY: number;
  tiLeNhanVat: number;
  /** Toa do cuc bo tam dau & mieng nhan vat */
  dauLocalX: number;
  dauLocalY: number;
  dir: number;
  banKinhDau?: number;
  /** Vung mat cua CAC nhan vat khac (toa do the gioi) bong bong tuyet doi khong duoc che (v3.6.1) */
  vungMatCanTranh?: readonly { x: number; y: number; r: number }[];
  /** Gioi han an toan theo toa do the gioi da quy doi tu man hinh sau camera zoom/pan (v3.6.1) */
  gioiHanTheGioi?: { trai: number; phai: number; tren: number; duoi: number };
}): BoCucBongBongChat {
  const kieu: KieuBongBongChat = thamSo.kieu ?? 'thuong';
  const tiLe = Math.max(0.25, Number.isFinite(thamSo.tiLeNhanVat) ? thamSo.tiLeNhanVat : 1);
  const banKinhDau = thamSo.banKinhDau ?? 26;

  // v4.0: tu xuong dong / co chu de bong bong LUON vua be ngang vung an toan (vd: nua khung chia doi 960px)
  const ghTam = thamSo.gioiHanTheGioi;
  const beNgangKhaDung = ghTam
    ? Math.max(160, Math.min(1886, ghTam.phai) - Math.max(34, ghTam.trai) - 24)
    : 1852;
  const tinhKichThuoc = (kyTuMoiDong: number, coChu: number) => {
    const dongTam = chiaDongBongBong(thamSo.noiDung, kyTuMoiDong);
    const fs = dongTam.length >= 4 ? Math.min(coChu, 15.5) : coChu;
    const lh = dongTam.length >= 4 ? Math.round(fs * 1.36) : Math.round(fs * 1.34);
    const doDai = dongTam.reduce((m, s) => Math.max(m, s.length), 0);
    const w = Math.max(
      150,
      Math.min(430, Math.ceil(doDai * fs * 0.58 + (kieu === 'quat_thao' ? 62 : 48))),
    );
    return { dong: dongTam, fontSize: fs, lineHeight: lh, width: w };
  };
  let kt = tinhKichThuoc(32, 17.5);
  for (const [kyTu, coChu] of [
    [26, 17],
    [22, 16],
    [18, 15],
    [15, 14],
  ] as const) {
    if (kt.width * tiLe <= beNgangKhaDung) {
      break;
    }
    kt = tinhKichThuoc(kyTu, coChu);
  }
  const { dong, fontSize, lineHeight, width } = kt;
  const paddingY = kieu === 'quat_thao' ? 18 : 15;
  const height = Math.max(54, dong.length * lineHeight + paddingY * 2);

  // Toa do tam dau & mieng trong he toa do the gioi 1920x1080
  const dauWorldX = thamSo.nhanVatWorldX + thamSo.dauLocalX * tiLe;
  const dauWorldY = thamSo.nhanVatWorldY + thamSo.dauLocalY * tiLe;
  const miengWorldX = dauWorldX + 10 * thamSo.dir * tiLe;
  const miengWorldY = dauWorldY + 8 * tiLe;

  const nuaRongW = (width / 2) * tiLe;
  const nuaCaoW = (height / 2) * tiLe;
  const lechNgangTuMat = (banKinhDau + 22) * tiLe + nuaRongW;
  const caoCanhMiengY = dauWorldY - 22 * tiLe;

  const gh = thamSo.gioiHanTheGioi;
  const bienTrai = gh ? Math.max(34, gh.trai) : 34;
  const bienPhai = gh ? Math.min(1886, gh.phai) : 1886;
  const bienTren = gh ? Math.max(56, gh.tren) : 56;
  const bienDuoi = gh ? Math.min(900, gh.duoi) : 900;
  const mepTrai = bienTrai + nuaRongW;
  const mepPhai = Math.max(mepTrai, bienPhai - nuaRongW);
  const mepTren = bienTren + nuaCaoW;
  const mepDuoi = Math.max(mepTren, bienDuoi - nuaCaoW);
  const dsMatKhac = thamSo.vungMatCanTranh ?? [];

  /** Bong bong tai (x, y) co che mat nhan vat khac khong (hop chu nhat vs hinh tron mo rong) */
  const cheMatKhac = (x: number, y: number): boolean =>
    dsMatKhac.some(
      (m) =>
        Math.abs(x - m.x) < nuaRongW + m.r &&
        Math.abs(y - m.y) < nuaCaoW + m.r,
    );

  // Thu dat phia truoc mieng (theo huong nhin dir) -> neu tran mep thi lat sang phia doi dien -> cuoi cung len phia tren dau
  const ungVienTruocX = dauWorldX + thamSo.dir * lechNgangTuMat;
  const ungVienSauX = dauWorldX - thamSo.dir * lechNgangTuMat;

  let worldX: number;
  let worldY: number;
  let viTriTuongDoi: 'ben_trai' | 'ben_phai' | 'phia_tren';

  const hopLeX = (x: number) => x >= mepTrai && x <= mepPhai;
  const yCanhMieng = kepGiaTri(caoCanhMiengY, mepTren, mepDuoi);

  if (hopLeX(ungVienTruocX) && !cheMatKhac(ungVienTruocX, yCanhMieng)) {
    worldX = ungVienTruocX;
    worldY = yCanhMieng;
    viTriTuongDoi = thamSo.dir > 0 ? 'ben_phai' : 'ben_trai';
  } else if (hopLeX(ungVienSauX) && !cheMatKhac(ungVienSauX, yCanhMieng)) {
    worldX = ungVienSauX;
    worldY = yCanhMieng;
    viTriTuongDoi = thamSo.dir > 0 ? 'ben_trai' : 'ben_phai';
  } else {
    worldX = kepGiaTri(dauWorldX + 18 * thamSo.dir * tiLe, mepTrai, mepPhai);
    worldY = kepGiaTri(
      dauWorldY - (banKinhDau + 28) * tiLe - nuaCaoW,
      mepTren,
      mepDuoi,
    );
    viTriTuongDoi = 'phia_tren';
  }

  // Kiem tra chong lan khuon mat lan cuoi: neu van cham hop dau thi day len phia tren dau
  const vungMatR = (banKinhDau + 14) * tiLe;
  const chongX = Math.abs(worldX - dauWorldX) < nuaRongW + vungMatR - 6;
  const chongY = Math.abs(worldY - dauWorldY) < nuaCaoW + vungMatR - 6;
  if (chongX && chongY) {
    worldY = kepGiaTri(
      dauWorldY - vungMatR - nuaCaoW - 10,
      mepTren,
      mepDuoi,
    );
    viTriTuongDoi = 'phia_tren';
  }

  // Neu van che mat nhan vat khac: day bong bong ra xa phia doi dien mat do (giu trong bien an toan)
  for (const m of dsMatKhac) {
    const chongNgang = Math.abs(worldX - m.x) < nuaRongW + m.r;
    const chongDoc = Math.abs(worldY - m.y) < nuaCaoW + m.r;
    if (chongNgang && chongDoc) {
      const dayLen = m.y - m.r - nuaCaoW - 8;
      if (dayLen >= mepTren) {
        worldY = dayLen;
      } else {
        const huongDay = worldX >= m.x ? 1 : -1;
        worldX = kepGiaTri(m.x + huongDay * (nuaRongW + m.r + 8), mepTrai, mepPhai);
      }
    }
  }

  const localX = (worldX - thamSo.nhanVatWorldX) / tiLe;
  const localY = (worldY - thamSo.nhanVatWorldY) / tiLe;

  const duoiTargetX = kepGiaTri((miengWorldX - worldX) / tiLe, -width / 2 - 48, width / 2 + 48);
  const duoiTargetY = kepGiaTri((miengWorldY - worldY) / tiLe, -height / 2 - 42, height / 2 + 54);

  return {
    dong,
    width,
    height,
    fontSize,
    lineHeight,
    paddingY,
    localX: Number(localX.toFixed(1)),
    localY: Number(localY.toFixed(1)),
    worldX: Number(worldX.toFixed(1)),
    worldY: Number(worldY.toFixed(1)),
    duoiTargetX: Number(duoiTargetX.toFixed(1)),
    duoiTargetY: Number(duoiTargetY.toFixed(1)),
    viTriTuongDoi,
    kieu,
  };
}
