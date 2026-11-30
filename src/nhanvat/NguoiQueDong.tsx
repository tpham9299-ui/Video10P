import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type {
  AnhSangMoiTruong,
  DoTuoiNhanVat,
  KieuPhatNgon,
  LoaiBieuCam,
  LoaiPhuKien,
  LoaiVatCamTay,
  NhanVatTrongCanh,
  ThongTinNhanVat,
  TuTheNhanVat,
} from '../kieu_dai';
import {
  tinhKhungXuongCoBan,
  type Diem2D,
  type DoTrePhuKien,
} from '../xuong/he_xuong';
import { kepGiaTri, noiSuy } from '../xuong/duong_cong';
import { bamChuoiTatDinh, bamTatDinh } from '../vfx/tat_dinh';
import {
  HUD_BOTTOM_SAFE,
  useAnhSangMoiTruong,
  useCameraParallax,
} from '../vfx/MayQuayDong';
import { tinhLipSyncChoFrame } from './lip_sync';
import { tinhThongSoHopTen } from './ten_nhan_vat';
import { BongBongChat } from '../canh/BongBongChat';
import {
  giaiBieuCamTheoMoc,
  laMascotDanChuyen,
  tinhHuongNhinTuongTac,
  type TrangThaiNhanVatDaGiai,
} from './dien_xuat';
import {
  chuanHoaMauDaTuNhien,
  giaiTrangPhucHieuLuc,
  tinhBoMauDa,
  tinhBongTiepDat,
  tinhThamSoAnhSangNhanVat,
  tinhTiLeTamKhung,
  tinhVienDongTong,
} from './hoa_trang_va_anh_sang';
import {
  chonKieuGheTheoBoiCanh,
  giaiTuTheHieuLuc,
  phanElipDuoiDuongNgang,
  tinhThamSoBoMat,
  type KieuGheNgoi,
} from './bieu_cam_mat';
import { useBoiCanhHienTai, useTreTheTenNhanVat } from './ngu_canh_boi_canh';
import {
  lapKeHoachDiChuyen,
  tinhDieuKhienDiBo,
  viTriTheoKeHoach,
} from '../xuong/buoc_chan';
import {
  veCanhTayMacAo,
  veChanMacQuan,
  veKieuTocNhanVat,
  veRauNhanVat,
  veTrangPhucThan,
} from './TrangPhucVaToc';

type NguoiQueDongProps = {
  thongTin: ThongTinNhanVat;
  trangThai: NhanVatTrongCanh | TrangThaiNhanVatDaGiai;
  tiLe?: number;
  thoiLuongCanh?: number;
  bienDoAmThanh?: readonly number[];
  /** Ep nhin thang vao ong kinh (canh tuong_tac_khan_gia) */
  nhinThangOngKinh?: boolean;
  /** Danh sach nhan vat cung canh (tuy chon, de tu tinh tuongTacVoi khi goi truc tiep) */
  danhSachNhanVatTrongCanh?: readonly NhanVatTrongCanh[];
  /** Thong so anh sang moi truong tu canh (v3.0, neu bo trong tu doc tu AnhSangCanhContext) */
  anhSangMoiTruong?: AnhSangMoiTruong;
  /** Kieu phat ngon cua canh (v3.6): khoa cung dangNoi=false cho nhan vat lich su khi 'dan_chuyen' */
  kieuPhatNgon?: KieuPhatNgon;
  /** ID nhan vat dang noi truc tiep khi kieuPhatNgon='doi_thoai' (v3.6) */
  nguoiDangNoi?: string | null;
  /** ID Mascot kenh duoc phep nhep mieng khi dan chuyen (mac dinh 'mascot_pi') */
  mascotId?: string;
  /** Vung mat cac nhan vat khac (toa do the gioi) de bong bong thoai khong che mat (v3.6.1) */
  vungMatCanTranh?: readonly { x: number; y: number; r: number }[];
  /** An the ten trong SVG (canh can mat dac ta tu ve Nameplate HUD rieng, v3.6.1) */
  anTheTen?: boolean;
  /** Gioi han the gioi rieng cho bong bong thoai (vd: tung nua khung chia doi man hinh, v4.0) */
  gioiHanBongBong?: { trai: number; phai: number; tren: number; duoi: number };
};

/** Thoi luong hien the ten dien anh (~2.5s @30fps) khi vao canh hoac doi nguoi noi (v4.0) */
export const SO_FRAME_HIEN_THE_TEN = 75;

// Chu ky chop mat khong deu tu nhien (co xen nhip chop doi 34 frame)
const CHU_KY_CHOP_MAT = [74, 118, 62, 34, 108, 86];
const TONG_CHU_KY_CHOP = CHU_KY_CHOP_MAT.reduce((tong, v) => tong + v, 0);

/** Tinh muc khep mi mat tat dinh (0 = mo han, 1 = nham han) theo nhip khong deu tu nhien */
function tinhMucChopMat(frame: number, seedId: number): number {
  const fLech = ((frame + (seedId % TONG_CHU_KY_CHOP)) % TONG_CHU_KY_CHOP + TONG_CHU_KY_CHOP) % TONG_CHU_KY_CHOP;
  let moc = 0;
  for (const khoang of CHU_KY_CHOP_MAT) {
    moc += khoang;
    const cachMoc = moc - fLech;
    if (cachMoc >= 0 && cachMoc < 5) {
      // 5 frame chop muot: 0.45 -> 0.95 -> 1 -> 0.85 -> 0.35
      const bang = [0.35, 0.85, 1, 0.95, 0.45];
      return bang[Math.floor(cachMoc)] ?? 0;
    }
  }
  return 0;
}

type BoMauMat = {
  da: string;
  daBong: string;
  daSang: string;
  vienDa: string;
  maUng: string;
};

const MAU_TRONG_MAT = '#FFFDF8';
const MAU_CON_NGUOI = '#3A2418';
const MAU_TRONG_MIENG = '#6E2525';
const MAU_LUOI = '#E07A72';

/**
 * Ve khuon mat Flat Editorial 2.5D (v4.0): da am tu nhien, 6 bo mat co mi & long may ro rang
 * (binh thuong / cuoi cong / nheo di dom / mo to bat ngo co diem sang / nhiu suy tu / met moi),
 * ma ung theo cam xuc, mui & mieng vien dong tong. Lip-sync 4 khau hinh uu tien RMS that.
 */
const veBieuCam = (
  bieuCam: LoaiBieuCam,
  dir: number,
  boMau: BoMauMat,
  mauLongMay: string,
  dangNoi: boolean,
  frame: number,
  seedId: number,
  huongNhinX: number,
  huongNhinY: number,
  bienDoAmThanh?: readonly number[],
  nhinThangOngKinh = false,
  laSoSinh = false,
) => {
  const ts = tinhThamSoBoMat(bieuCam);
  const mauNet = boMau.vienDa;
  const matTraiX = nhinThangOngKinh ? -8 : 2.5 * dir;
  const matPhaiX = nhinThangOngKinh ? 8 : 13.5 * dir;
  const matY = laSoSinh ? -2 : -3.2;
  const miengX = nhinThangOngKinh ? 0 : 8 * dir;
  const miengY = laSoSinh ? 9 : 9.4;
  const giuaMatX = (matTraiX + matPhaiX) * 0.5;

  const lip = dangNoi
    ? tinhLipSyncChoFrame(frame, seedId, bienDoAmThanh)
    : { cuongDo: 0, khauHinh: 0 as const, nguon: 'du_phong' as const };

  const mucChop = ts.bo === 'mo_to_bat_ngo' ? 0 : tinhMucChopMat(frame, seedId);
  const dangNhamMat = mucChop >= 0.8;

  // Con nguoi liec nhe theo huong nhin + dao mat vi mo tat dinh
  const liecViMoX = Math.sin(frame * 0.055 + seedId * 0.17) * (nhinThangOngKinh ? 0.28 : 0.6);
  const liecViMoY = Math.cos(frame * 0.043 + seedId * 0.29) * (nhinThangOngKinh ? 0.2 : 0.3);
  const nguoiX = nhinThangOngKinh
    ? kepGiaTri(liecViMoX, -0.8, 0.8)
    : kepGiaTri((huongNhinX + liecViMoX) * dir, -1.6, 1.6);
  const nguoiY = nhinThangOngKinh
    ? kepGiaTri(liecViMoY, -0.6, 0.6)
    : kepGiaTri(huongNhinY + liecViMoY, -1.2, 1.2);

  // Long may nhun theo nhip noi va nhip tho
  const nhunMay = dangNoi
    ? -lip.cuongDo * 2.2 - Math.sin(frame * 0.24) * 0.5
    : Math.sin(frame * 0.09 + seedId * 0.1) * 0.4;

  const veMotMat = (cx: number, laMatSau: boolean) => {
    const rx = laSoSinh ? ts.rx * 1.1 : ts.rx;
    const ry = laSoSinh ? ts.ry * 1.05 : ts.ry;
    if (ts.matCuoiCong && !dangNhamMat) {
      return (
        <g key={`mat-${laMatSau ? 's' : 't'}`}>
          <path
            d={`M ${(cx - rx - 0.4).toFixed(2)} ${(matY + 1.2).toFixed(2)} Q ${cx.toFixed(2)} ${(matY - ry - 0.6).toFixed(2)} ${(cx + rx + 0.4).toFixed(2)} ${(matY + 1.2).toFixed(2)}`}
            fill="none"
            stroke={mauNet}
            strokeWidth={2.6}
            strokeLinecap="round"
          />
          <path
            d={`M ${(cx - rx * 0.7).toFixed(2)} ${(matY + 3.6).toFixed(2)} Q ${cx.toFixed(2)} ${(matY + 2.6).toFixed(2)} ${(cx + rx * 0.7).toFixed(2)} ${(matY + 3.6).toFixed(2)}`}
            fill="none"
            stroke={boMau.daBong}
            strokeWidth={1.5}
            strokeLinecap="round"
          />
        </g>
      );
    }
    if (dangNhamMat) {
      return (
        <path
          key={`mat-nham-${laMatSau ? 's' : 't'}`}
          d={`M ${(cx - rx).toFixed(2)} ${(matY + 0.6).toFixed(2)} Q ${cx.toFixed(2)} ${(matY + 3.2).toFixed(2)} ${(cx + rx).toFixed(2)} ${(matY + 0.6).toFixed(2)}`}
          fill="none"
          stroke={mauNet}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
      );
    }
    const phuMi = Math.max(ts.phuMiTren, mucChop * 0.9);
    const yMi = matY - ry + 2 * ry * phuMi;
    const ngX = cx + nguoiX * 0.7;
    const ngY = Math.max(matY + nguoiY * 0.6, yMi + ts.rNguoi * 0.5);
    const dTrong = phanElipDuoiDuongNgang(cx, matY, rx, ry, yMi);
    const dNguoi = phanElipDuoiDuongNgang(ngX, ngY, ts.rNguoi, ts.rNguoi, yMi);
    const nuaMi = rx * Math.sqrt(Math.max(0, 1 - ((yMi - matY) / ry) ** 2));
    const xMiTrai = phuMi > 0.02 ? cx - nuaMi : cx - rx;
    const xMiPhai = phuMi > 0.02 ? cx + nuaMi : cx + rx;
    const yMiVe = phuMi > 0.02 ? yMi : matY - ry * 0.35;
    const yMiDuoi = matY + ry - 2 * ry * ts.nangMiDuoi;
    return (
      <g key={`mat-${laMatSau ? 's' : 't'}`}>
        {dTrong && <path d={dTrong} fill={MAU_TRONG_MAT} stroke={mauNet} strokeWidth={0.9} />}
        {dNguoi && <path d={dNguoi} fill={MAU_CON_NGUOI} />}
        {/* Diem sang mat (co hon, khong tron vo hon) */}
        {ngY - ts.rNguoi * 0.45 > yMi && (
          <circle cx={ngX - ts.rNguoi * 0.38} cy={ngY - ts.rNguoi * 0.42} r={ts.rDiemSang} fill="#FFFFFF" />
        )}
        {ts.bo === 'mo_to_bat_ngo' && (
          <circle cx={ngX + ts.rNguoi * 0.45} cy={ngY + ts.rNguoi * 0.4} r={ts.rDiemSang * 0.5} fill="#FFFFFF" fillOpacity={0.85} />
        )}
        {/* Mi tren day ro rang (lash line) */}
        <path
          d={`M ${(xMiTrai - 0.6).toFixed(2)} ${(yMiVe + 0.4).toFixed(2)} Q ${cx.toFixed(2)} ${(yMiVe - (phuMi > 0.02 ? 0.9 : ry * 0.75)).toFixed(2)} ${(xMiPhai + 0.6).toFixed(2)} ${(yMiVe + 0.4).toFixed(2)}`}
          fill="none"
          stroke={mauNet}
          strokeWidth={2.3}
          strokeLinecap="round"
        />
        {/* Mi duoi nang khi nheo mat */}
        {ts.nangMiDuoi > 0.05 && (
          <path
            d={`M ${(cx - rx * 0.85).toFixed(2)} ${(yMiDuoi + 0.4).toFixed(2)} Q ${cx.toFixed(2)} ${(yMiDuoi - 1.2).toFixed(2)} ${(cx + rx * 0.85).toFixed(2)} ${(yMiDuoi + 0.4).toFixed(2)}`}
            fill="none"
            stroke={mauNet}
            strokeWidth={1.4}
            strokeLinecap="round"
          />
        )}
        {ts.quangTham && (
          <path
            d={`M ${(cx - rx * 0.8).toFixed(2)} ${(matY + ry + 1.6).toFixed(2)} Q ${cx.toFixed(2)} ${(matY + ry + 3).toFixed(2)} ${(cx + rx * 0.8).toFixed(2)} ${(matY + ry + 1.6).toFixed(2)}`}
            fill="none"
            stroke={boMau.daBong}
            strokeWidth={1.4}
            strokeLinecap="round"
          />
        )}
      </g>
    );
  };

  const veLongMay = (cx: number, laMatSau: boolean) => {
    const dauTrong = Math.sign(giuaMatX - cx) || (laMatSau ? dir : -dir);
    const yGoc = matY - ts.ry - 3.4 + ts.mayNang + nhunMay + (laMatSau ? ts.mayLechSau : 0);
    const xTrong = cx + dauTrong * 4.2;
    const xNgoai = cx - dauTrong * 4.6;
    const yTrong = yGoc + ts.mayTrong;
    const yNgoai = yGoc + ts.mayNgoai;
    return (
      <path
        key={`may-${laMatSau ? 's' : 't'}`}
        d={`M ${xNgoai.toFixed(2)} ${yNgoai.toFixed(2)} Q ${cx.toFixed(2)} ${(Math.min(yTrong, yNgoai) - ts.mayCong).toFixed(2)} ${xTrong.toFixed(2)} ${yTrong.toFixed(2)}`}
        fill="none"
        stroke={mauLongMay}
        strokeWidth={laSoSinh ? 1.6 : 2.8}
        strokeLinecap="round"
      />
    );
  };

  const veMiengKhiNoi = () => {
    const laNghiem = bieuCam === 'tuc_gian' || bieuCam === 'hoang_mang';
    switch (lip.khauHinh) {
      case 0:
        return laNghiem ? (
          <line x1={miengX - 4.6} y1={miengY + 0.6} x2={miengX + 4.6} y2={miengY + 0.6} stroke={mauNet} strokeWidth={2.2} strokeLinecap="round" />
        ) : (
          <path
            d={`M ${miengX - 4.8} ${miengY - 0.3} Q ${miengX} ${miengY + 3} ${miengX + 4.8} ${miengY - 0.3}`}
            fill="none"
            stroke={mauNet}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        );
      case 1: {
        const ry = noiSuy(2.1, 3.3, kepGiaTri((lip.cuongDo - 0.08) / 0.24, 0, 1));
        return <ellipse cx={miengX} cy={miengY + 0.4} rx={4.2} ry={ry} fill={MAU_TRONG_MIENG} stroke={mauNet} strokeWidth={1.8} />;
      }
      case 2: {
        const ty = kepGiaTri((lip.cuongDo - 0.32) / 0.3, 0, 1);
        const rx = noiSuy(3.8, 4.6, ty);
        const ry = noiSuy(4.3, 5.4, ty);
        return (
          <g>
            <ellipse cx={miengX} cy={miengY + 0.6} rx={rx} ry={ry} fill={MAU_TRONG_MIENG} stroke={mauNet} strokeWidth={1.9} />
            <ellipse cx={miengX} cy={miengY + 2.4} rx={rx * 0.52} ry={1.4} fill={MAU_LUOI} />
          </g>
        );
      }
      case 3:
      default: {
        const doMoRong = noiSuy(6, 8, kepGiaTri((lip.cuongDo - 0.62) / 0.38, 0, 1));
        return laNghiem ? (
          <g>
            <ellipse cx={miengX} cy={miengY + 0.8} rx={5.6} ry={doMoRong * 0.66} fill={MAU_TRONG_MIENG} stroke={mauNet} strokeWidth={1.9} />
            <ellipse cx={miengX} cy={miengY + 2.8} rx={3.1} ry={1.4} fill={MAU_LUOI} />
          </g>
        ) : (
          <g>
            <path
              d={`M ${miengX - 6.6} ${miengY - 1.8} Q ${miengX} ${miengY - 0.4} ${miengX + 6.6} ${miengY - 1.8} Q ${miengX + 5.6} ${miengY + doMoRong} ${miengX} ${miengY + doMoRong} Q ${miengX - 5.6} ${miengY + doMoRong} ${miengX - 6.6} ${miengY - 1.8} Z`}
              fill={MAU_TRONG_MIENG}
              stroke={mauNet}
              strokeWidth={1.8}
              strokeLinejoin="round"
            />
            <path
              d={`M ${miengX - 4.4} ${miengY - 1.2} Q ${miengX} ${miengY - 0.3} ${miengX + 4.4} ${miengY - 1.2}`}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={1.6}
              strokeLinecap="round"
            />
            <ellipse cx={miengX} cy={miengY + doMoRong * 0.58} rx={3.3} ry={1.5} fill={MAU_LUOI} />
          </g>
        );
      }
    }
  };

  const veMiengTinh = () => {
    switch (ts.bo) {
      case 'cuoi_cong':
        return (
          <g>
            <path
              d={`M ${miengX - 6.4} ${miengY - 1.6} Q ${miengX} ${miengY + 7} ${miengX + 6.4} ${miengY - 1.6} Q ${miengX} ${miengY + 0.6} ${miengX - 6.4} ${miengY - 1.6} Z`}
              fill={MAU_TRONG_MIENG}
              stroke={mauNet}
              strokeWidth={1.8}
              strokeLinejoin="round"
            />
            <path
              d={`M ${miengX - 4.6} ${miengY - 0.6} Q ${miengX} ${miengY + 1.4} ${miengX + 4.6} ${miengY - 0.6}`}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={1.5}
              strokeLinecap="round"
            />
          </g>
        );
      case 'nheo_di_dom':
        return (
          <path
            d={`M ${miengX - 5.2} ${miengY + 1} Q ${miengX + 1 * dir} ${miengY + 4.2} ${miengX + 6.2 * dir} ${miengY - 2.2}`}
            fill="none"
            stroke={mauNet}
            strokeWidth={2.3}
            strokeLinecap="round"
          />
        );
      case 'mo_to_bat_ngo':
        return bieuCam === 'hoang_mang' ? (
          <path
            d={`M ${miengX - 5.6} ${miengY + 1} Q ${miengX - 2.8} ${miengY - 1.8} ${miengX} ${miengY + 1} Q ${miengX + 2.8} ${miengY + 3.8} ${miengX + 5.6} ${miengY + 1}`}
            fill="none"
            stroke={mauNet}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        ) : (
          <ellipse cx={miengX} cy={miengY + 1} rx={3.6} ry={4.6} fill={MAU_TRONG_MIENG} stroke={mauNet} strokeWidth={1.9} />
        );
      case 'nhiu_suy_tu':
        return bieuCam === 'tuc_gian' ? (
          <path
            d={`M ${miengX - 5.6} ${miengY + 3} Q ${miengX} ${miengY - 2.4} ${miengX + 5.6} ${miengY + 3}`}
            fill="none"
            stroke={mauNet}
            strokeWidth={2.3}
            strokeLinecap="round"
          />
        ) : (
          <path
            d={`M ${miengX - 4} ${miengY + 0.6} Q ${miengX} ${miengY - 0.2} ${miengX + 4.2} ${miengY - 0.8}`}
            fill="none"
            stroke={mauNet}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        );
      case 'met_moi':
        return (
          <path
            d={`M ${miengX - 4.6} ${miengY + 1.6} Q ${miengX} ${miengY - 0.4} ${miengX + 4.6} ${miengY + 1.6}`}
            fill="none"
            stroke={mauNet}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        );
      case 'binh_thuong':
      default:
        return (
          <path
            d={`M ${miengX - 4.8} ${miengY - 0.4} Q ${miengX} ${miengY + 3.6} ${miengX + 4.8} ${miengY - 0.4}`}
            fill="none"
            stroke={mauNet}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        );
    }
  };

  const doDamMa = laSoSinh ? 0.62 : ts.maUng;
  const maX1 = nhinThangOngKinh ? matTraiX - 4.6 : matTraiX - 3.2 * dir;
  const maX2 = nhinThangOngKinh ? matPhaiX + 4.6 : matPhaiX + 3.4 * dir;

  return (
    <g>
      {/* Ma ung nhe tuy cam xuc (phang, khong blur) */}
      <ellipse cx={maX1} cy={matY + 8.2} rx={laSoSinh ? 5.4 : 4.4} ry={laSoSinh ? 3.2 : 2.5} fill={boMau.maUng} fillOpacity={doDamMa} />
      <ellipse cx={maX2} cy={matY + 8.2} rx={laSoSinh ? 5.4 : 4.4} ry={laSoSinh ? 3.2 : 2.5} fill={boMau.maUng} fillOpacity={doDamMa} />

      {/* Mui nho gon vien dong tong */}
      {!laSoSinh &&
        (nhinThangOngKinh ? (
          <path d="M -2.2 5.2 Q 0 7.4 2.2 5.2" fill="none" stroke={boMau.daBong} strokeWidth={1.8} strokeLinecap="round" />
        ) : (
          <path
            d={`M ${(17.5 * dir).toFixed(1)} 1.4 Q ${(22.4 * dir).toFixed(1)} 5.4 ${(17.2 * dir).toFixed(1)} 6.8`}
            fill={boMau.da}
            stroke={mauNet}
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}

      {/* 6 bo mat co mi + long may */}
      {veMotMat(matTraiX, !nhinThangOngKinh)}
      {veMotMat(matPhaiX, false)}
      {veLongMay(matTraiX, !nhinThangOngKinh)}
      {veLongMay(matPhaiX, false)}
      {ts.nepNhan && !laSoSinh && (
        <path
          d={`M ${(giuaMatX - 0.6).toFixed(2)} ${(matY - ts.ry - 2.2).toFixed(2)} L ${(giuaMatX + 0.4).toFixed(2)} ${(matY - ts.ry + 0.6).toFixed(2)}`}
          stroke={boMau.daBong}
          strokeWidth={1.3}
          strokeLinecap="round"
        />
      )}

      {/* Mieng: lip-sync 4 khau hinh khi dangNoi, hoac 6 bo bieu cam */}
      {dangNoi ? veMiengKhiNoi() : veMiengTinh()}
    </g>
  );
};

/** 8 phu kien nhan vat sac net, co chuyen dong thu cap tre theo quan tinh (doTrePhuKien & vanTocThan) */
const vePhuKien = (
  phuKien: LoaiPhuKien,
  dauX: number,
  dauY: number,
  coX: number,
  coY: number,
  dir: number,
  mauChuDao: string,
  frame: number,
  doTre: DoTrePhuKien,
  vanToc: Diem2D,
) => {
  const gio1 = Math.sin(frame * 0.16) * 5;
  const gio2 = Math.cos(frame * 0.14) * 4;
  // Quan tinh bay nguoc chieu di chuyen + do tre tu frame - 3
  const bayX = kepGiaTri(doTre.dx * 1.15 - vanToc.x * 2.4, -26, 26);
  const bayY = kepGiaTri(doTre.dy * 0.9 - vanToc.y * 1.8, -18, 18);
  const lacGoc = kepGiaTri(doTre.gocTre * 0.75 - vanToc.x * 1.1, -16, 16);

  switch (phuKien) {
    case 'vong_nguyet_que':
      return (
        <g transform={`translate(${dauX}, ${dauY - 20}) rotate(${(lacGoc * 0.25).toFixed(1)})`}>
          <path d="M -22 5 Q 0 -9 22 5" fill="none" stroke="#B45309" strokeWidth={3.2} strokeLinecap="round" />
          {[-18, -11, -4, 4, 11, 18].map((lx, idx) => {
            const rungLa = Math.sin(frame * 0.2 + idx * 0.9) * 2.2 + lacGoc * 0.35;
            const goc = (idx < 3 ? -32 + idx * 10 : 32 - (5 - idx) * 10) + rungLa;
            const ly = Math.abs(lx) * 0.18 - 2;
            return (
              <ellipse
                key={`la-${lx}`}
                cx={lx}
                cy={ly}
                rx={6.4}
                ry={3.2}
                fill="#22C55E"
                stroke="#14532D"
                strokeWidth={1.2}
                transform={`rotate(${goc.toFixed(1)}, ${lx}, ${ly})`}
              />
            );
          })}
          <circle cx={0} cy={-4} r={3.5} fill="#FACC15" stroke="#854D0E" strokeWidth={1.2} />
        </g>
      );

    case 'toc_gia_17': {
      // Lon toc ben dung dua va tre nhip theo quan tinh quay dau/di chuyen
      const lonDX = kepGiaTri(bayX * 0.28 + doTre.doRung * 1.4, -7, 7);
      const lonDY = kepGiaTri(bayY * 0.22, -5, 5);
      return (
        <g transform={`translate(${dauX}, ${dauY}) rotate(${(lacGoc * 0.28).toFixed(1)})`}>
          <path
            d={`M ${-26 + lonDX * 0.6} ${14 + lonDY} Q -32 -12 -18 -26 Q 0 -33 18 -26 Q 32 -12 ${26 + lonDX * 0.6} ${14 + lonDY} Q 20 ${22 + lonDY} 15 14 Q 21 -6 14 -16 Q 0 -22 -14 -16 Q -21 -6 -15 14 Q -20 ${22 + lonDY} ${-26 + lonDX * 0.6} ${14 + lonDY} Z`}
            fill="#F1F5F9"
            stroke="#64748B"
            strokeWidth={2.2}
          />
          <circle cx={-23 + lonDX * 0.5} cy={-3 + lonDY * 0.4} r={7} fill="#FFFFFF" stroke="#94A3B8" strokeWidth={1.6} />
          <circle cx={-23 + lonDX} cy={8 + lonDY} r={6.5} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={1.6} />
          <circle cx={23 + lonDX * 0.5} cy={-3 + lonDY * 0.4} r={7} fill="#FFFFFF" stroke="#94A3B8" strokeWidth={1.6} />
          <circle cx={23 + lonDX} cy={8 + lonDY} r={6.5} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={1.6} />
        </g>
      );
    }

    case 'kinh_tron':
      return (
        <g transform={`translate(${dauX}, ${dauY})`}>
          <circle cx={3 * dir} cy={-4} r={6.4} fill="#E0F2FE" fillOpacity={0.35} stroke="#2E2433" strokeWidth={2.3} />
          <circle cx={14.8 * dir} cy={-4} r={6.4} fill="#E0F2FE" fillOpacity={0.35} stroke="#2E2433" strokeWidth={2.3} />
          <line x1={8.8 * dir} y1={-4} x2={9.4 * dir} y2={-4} stroke="#2E2433" strokeWidth={2.2} />
          <line x1={-3.2 * dir} y1={-4} x2={-19 * dir} y2={-6} stroke="#334155" strokeWidth={2} />
          <line x1={1 * dir} y1={-7} x2={4.5 * dir} y2={-3.5} stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" />
          <line x1={12.8 * dir} y1={-7} x2={16.3 * dir} y2={-3.5} stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" />
        </g>
      );

    case 'mu_noi_phap': {
      // Chop mu noi Phap lac mem theo quan tinh
      const chopX = 2 * dir + kepGiaTri(bayX * 0.35 + doTre.doRung * 1.2, -9, 9);
      const chopY = -17 + kepGiaTri(bayY * 0.25, -5, 5);
      return (
        <g transform={`translate(${dauX - 2 * dir}, ${dauY - 22}) rotate(${(-10 * dir + lacGoc * 0.35).toFixed(1)})`}>
          <ellipse cx={0} cy={0} rx={24} ry={10} fill={mauChuDao} stroke="#2E2433" strokeWidth={2.5} />
          <path
            d={`M 0 -10 Q ${(chopX * 0.5).toFixed(1)} -14 ${chopX.toFixed(1)} ${chopY.toFixed(1)}`}
            fill="none"
            stroke="#2E2433"
            strokeWidth={3.2}
            strokeLinecap="round"
          />
        </g>
      );
    }

    case 'mu_tham_tu':
      return (
        <g transform={`translate(${dauX}, ${dauY - 20}) rotate(${(lacGoc * 0.22).toFixed(1)})`}>
          <path d="M -28 2 Q 0 -2 28 2 Q 0 9 -28 2 Z" fill="#92400E" stroke="#2E2433" strokeWidth={2.2} />
          <path d="M -18 0 Q -14 -20 0 -20 Q 14 -20 18 0 Z" fill="#B45309" stroke="#2E2433" strokeWidth={2.2} />
          <line x1={-16} y1={-5} x2={16} y2={-5} stroke="#78350F" strokeWidth={3.5} />
        </g>
      );

    case 'ao_choang': {
      // Ta ao choang phap phoi nguoc huong di chuyen va do tre tu frame - 3
      const duoiNgoaiX = coX - (46 + gio1) * dir + bayX * 1.1;
      const duoiNgoaiY = coY + 90 + bayY * 0.7 - Math.abs(bayX) * 0.35;
      const duoiTrongX = coX - (15 + gio2 * 0.5) * dir + bayX * 0.65;
      const duoiTrongY = coY + 86 + bayY * 0.5;
      const uonX = coX - 22 * dir + bayX * 0.55;
      const uonY = coY + 44 + bayY * 0.35;
      return (
        <g>
          <path
            d={`M ${coX.toFixed(1)} ${(coY + 2).toFixed(1)} Q ${uonX.toFixed(1)} ${uonY.toFixed(1)} ${duoiNgoaiX.toFixed(1)} ${duoiNgoaiY.toFixed(1)} L ${duoiTrongX.toFixed(1)} ${duoiTrongY.toFixed(1)} Q ${(coX - 6 * dir + bayX * 0.25).toFixed(1)} ${(coY + 42).toFixed(1)} ${(coX + 4 * dir).toFixed(1)} ${(coY + 4).toFixed(1)} Z`}
            fill={mauChuDao}
            stroke="#2E2433"
            strokeWidth={2.8}
            strokeLinejoin="round"
          />
          <circle cx={coX + 2 * dir} cy={coY + 4} r={4.5} fill="#FACC15" stroke="#2E2433" strokeWidth={1.6} />
        </g>
      );
    }

    case 'khan_choang': {
      // Dai khan choang luon song va keo nguoc theo quan tinh
      const giuaX = coX - 28 * dir + bayX * 0.65;
      const giuaY = coY + 14 + gio1 + bayY * 0.55;
      const cuoiX = coX - (58 - gio2) * dir + bayX * 1.2;
      const cuoiY = coY + 4 + gio1 * 0.8 + bayY * 0.9;
      const d = `M ${(coX - 2 * dir).toFixed(1)} ${(coY + 4).toFixed(1)} Q ${giuaX.toFixed(1)} ${giuaY.toFixed(1)} ${cuoiX.toFixed(1)} ${cuoiY.toFixed(1)}`;
      return (
        <g>
          <path d={d} fill="none" stroke="#2E2433" strokeWidth={12} strokeLinecap="round" />
          <path d={d} fill="none" stroke={mauChuDao} strokeWidth={7.5} strokeLinecap="round" />
          <rect x={coX - 12} y={coY - 2} width={24} height={11} rx={5} fill={mauChuDao} stroke="#2E2433" strokeWidth={2.2} />
        </g>
      );
    }

    case 'khong':
    default:
      return null;
  }
};

/** 8 vat cam tay hoat hinh sac net */
const veVatCamTay = (
  vat: LoaiVatCamTay | undefined,
  x: number,
  y: number,
  dir: number,
  frame: number,
  gocCangTay: number,
) => {
  if (!vat || vat === 'khong') {
    return null;
  }

  // Nghieng nhe vat cam tay theo chuyen dong cang tay (co gioi han de luon dep mat)
  const nghiengMem = kepGiaTri((gocCangTay * dir - 90) * 0.16, -16, 16);

  switch (vat) {
    case 'cuon_giay':
      return (
        <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${dir}, 1) rotate(${(-14 + nghiengMem * 0.5).toFixed(1)})`}>
          <rect x={-6} y={-24} width={28} height={38} rx={5} fill="#FEF3C7" stroke="#92400E" strokeWidth={2.5} />
          <ellipse cx={8} cy={-24} rx={14} ry={4.5} fill="#FDE68A" stroke="#92400E" strokeWidth={2} />
          <line x1={0} y1={-12} x2={16} y2={-12} stroke="#92400E" strokeWidth={2} strokeLinecap="round" />
          <line x1={0} y1={-4} x2={14} y2={-4} stroke="#92400E" strokeWidth={2} strokeLinecap="round" />
          <line x1={0} y1={4} x2={15} y2={4} stroke="#92400E" strokeWidth={2} strokeLinecap="round" />
        </g>
      );

    case 'qua_tao':
      return (
        <g transform={`translate(${(x + 4 * dir).toFixed(1)}, ${(y - 6).toFixed(1)})`}>
          <circle cx={0} cy={0} r={12.5} fill="#EF4444" stroke="#7F1D1D" strokeWidth={2.2} />
          <ellipse cx={-3.5} cy={-3.5} rx={3.5} ry={2} fill="#FCA5A5" />
          <line x1={0} y1={-12} x2={2} y2={-18} stroke="#78350F" strokeWidth={2.5} strokeLinecap="round" />
          <path d="M 1 -14 Q 8 -20 12 -15 Q 7 -11 1 -14 Z" fill="#22C55E" />
        </g>
      );

    case 'kinh_lup':
      return (
        <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${dir}, 1) rotate(${(-24 + nghiengMem).toFixed(1)})`}>
          <line x1={0} y1={4} x2={16} y2={-14} stroke="#78350F" strokeWidth={6} strokeLinecap="round" />
          <circle cx={26} cy={-24} r={15} fill="#BAE6FD" fillOpacity={0.55} stroke="#334155" strokeWidth={4} />
          <path d="M 19 -30 Q 25 -34 31 -28" fill="none" stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round" />
        </g>
      );

    case 'but_long_ngong':
      return (
        <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${dir}, 1) rotate(${(-20 + nghiengMem).toFixed(1)})`}>
          <path d="M -2 6 L 26 -34 Q 32 -16 14 -4 Q 6 2 -2 6 Z" fill="#FFFBEB" stroke="#64748B" strokeWidth={2} />
          <line x1={-4} y1={9} x2={25} y2={-32} stroke="#D97706" strokeWidth={2.4} strokeLinecap="round" />
        </g>
      );

    case 'que_chi_bang':
      return (
        <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${dir}, 1) rotate(${(-22 - nghiengMem * 1.2).toFixed(1)})`}>
          <line x1={-6} y1={0} x2={74} y2={0} stroke="#2E2433" strokeWidth={6.5} strokeLinecap="round" />
          <line x1={-5} y1={0} x2={73} y2={0} stroke="#D97706" strokeWidth={3.5} strokeLinecap="round" />
          <circle cx={74} cy={0} r={4.2} fill="#EF4444" stroke="#2E2433" strokeWidth={1.5} />
        </g>
      );

    case 'den_long': {
      const chapChon = 0.8 + 0.2 * Math.sin(frame * 0.26);
      return (
        <g transform={`translate(${(x + 6 * dir).toFixed(1)}, ${(y + 8).toFixed(1)})`}>
          <circle cx={0} cy={14} r={34 * chapChon} fill="#FACC15" fillOpacity={0.18} />
          <line x1={0} y1={-8} x2={0} y2={2} stroke="#334155" strokeWidth={2.5} />
          <rect x={-11} y={2} width={22} height={24} rx={5} fill="#FEF08A" stroke="#78350F" strokeWidth={2.8} />
          <rect x={-14} y={0} width={28} height={5} rx={2} fill="#78350F" />
          <rect x={-14} y={24} width={28} height={5} rx={2} fill="#78350F" />
          <ellipse cx={0} cy={14} rx={4} ry={7} fill="#F97316" />
        </g>
      );
    }

    case 'ly_ca_phe': {
      const khoi1 = Math.sin(frame * 0.14) * 3;
      const khoi2 = Math.cos(frame * 0.14) * 3;
      return (
        <g transform={`translate(${(x + 4 * dir).toFixed(1)}, ${(y - 2).toFixed(1)}) scale(${dir}, 1)`}>
          <path
            d={`M -4 -14 Q ${-8 + khoi1} -24 -2 -32 Q ${4 - khoi1} -40 -2 -48`}
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity={0.78}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
          <path
            d={`M 5 -14 Q ${9 + khoi2} -23 4 -31 Q ${-2 - khoi2} -38 5 -45`}
            fill="none"
            stroke="#E2E8F0"
            strokeOpacity={0.72}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
          <path d="M 10 -6 Q 20 -6 20 2 Q 20 9 10 9" fill="none" stroke="#2E2433" strokeWidth={3} />
          <rect x={-11} y={-11} width={22} height={24} rx={5} fill="#FFFFFF" stroke="#2E2433" strokeWidth={2.6} />
          <ellipse cx={0} cy={-11} rx={10} ry={3} fill="#78350F" />
        </g>
      );
    }

    default:
      return null;
  }
};

/** Vet bui nho duoi got chan khi chay voi va / bat nhay dap dat (tat dinh 100%) */
const veVetBuiDuoiGot = (frame: number, dir: number, seedId: number) => {
  return (
    <g pointerEvents="none">
      {[0, 1, 2, 3].map((i) => {
        const pha = ((frame + i * 4 + (seedId % 7)) % 14) / 14;
        const dx = (-16 - pha * 48 - bamTatDinh(seedId + i * 11) * 14) * dir;
        const dy = -4 - pha * 16 - (i % 2) * 5;
        const r = (5 + (i % 3) * 2.5) * (0.6 + pha * 0.75);
        const op = Math.max(0, (1 - pha) * 0.72);
        return (
          <circle
            key={`bui-chay-${i}`}
            cx={dx.toFixed(1)}
            cy={dy.toFixed(1)}
            r={r.toFixed(1)}
            fill="#F8FAFC"
            stroke="#CBD5E1"
            strokeWidth={1.6}
            fillOpacity={op}
            strokeOpacity={op}
          />
        );
      })}
    </g>
  );
};

/** Ve chi tiet toc / kinh / rau theo doTuoi tren dau nhan vat (v2.0 + tuong thich v3.0) */
const veChiTietDauTheoDoTuoi = (
  doTuoi: DoTuoiNhanVat,
  dir: number,
  nhinThangOngKinh: boolean,
  phuKien: LoaiPhuKien,
  mauChuDao: string,
  daCoKieuTocRieng = false,
  daCoRauRieng = false,
) => {
  if (doTuoi === 'thieu_nien' && !daCoKieuTocRieng) {
    // Chom toc nang dong tuoi thieu nien
    return (
      <g>
        <path
          d={`M ${-14 * dir} -20 Q ${-4 * dir} -34 ${5 * dir} -24 Q ${12 * dir} -34 ${18 * dir} -20 Q ${8 * dir} -24 0 -22 Q ${-8 * dir} -24 ${-14 * dir} -20 Z`}
          fill="#2E2433"
          stroke="#4A2E24"
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
      </g>
    );
  }

  if (doTuoi === 'gia') {
    const matTraiX = nhinThangOngKinh ? -7.5 : 3 * dir;
    const matPhaiX = nhinThangOngKinh ? 7.5 : 12.5 * dir;
    const miengX = nhinThangOngKinh ? 0 : 7.5 * dir;
    return (
      <g>
        {/* Mai toc bac hai ben thai duong va dinh dau (chi ve neu chua chi dinh kieuToc v3.0) */}
        {!daCoKieuTocRieng && (
          <>
            <path
              d="M -24 -6 Q -27 -24 -12 -27 Q 0 -30 12 -27 Q 27 -24 24 -6 Q 18 -18 0 -20 Q -18 -18 -24 -6 Z"
              fill="#E2E8F0"
              stroke="#4A2E24"
              strokeWidth={2}
              strokeLinejoin="round"
            />
            <circle cx={-21} cy={-4} r={5.5} fill="#F1F5F9" stroke="#4A2E24" strokeWidth={1.6} />
            <circle cx={21} cy={-4} r={5.5} fill="#F1F5F9" stroke="#4A2E24" strokeWidth={1.6} />
          </>
        )}
        {/* Chom rau bac hien hau o cam (chi ve neu chua chi dinh coRau v3.0) */}
        {!daCoRauRieng && (
          <path
            d={`M ${miengX - 7} 15 Q ${miengX} 26 ${miengX + 7} 15 Q ${miengX} 19 ${miengX - 7} 15 Z`}
            fill="#F1F5F9"
            stroke="#4A2E24"
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
        )}
        {/* Kinh lao tron (tu dong ve neu nhan vat chua deo kinh_tron) */}
        {phuKien !== 'kinh_tron' && (
          <g>
            <circle
              cx={matTraiX}
              cy={-4}
              r={5.8}
              fill="#E0F2FE"
              fillOpacity={0.32}
              stroke="#4A2E24"
              strokeWidth={2}
            />
            <circle
              cx={matPhaiX}
              cy={-4}
              r={5.8}
              fill="#E0F2FE"
              fillOpacity={0.32}
              stroke="#4A2E24"
              strokeWidth={2}
            />
            <line
              x1={matTraiX + (nhinThangOngKinh ? 5.8 : 4.5 * dir)}
              y1={-4}
              x2={matPhaiX - (nhinThangOngKinh ? 5.8 : 4.5 * dir)}
              y2={-4}
              stroke="#4A2E24"
              strokeWidth={2}
            />
          </g>
        )}
        {/* Cham nhan nho tren vong co/ao */}
        <circle cx={0} cy={27} r={2.2} fill={mauChuDao} />
      </g>
    );
  }

  return null;
};

/** Ve em be so sinh nam trong noi go / ta quan co ma hong (v2.0) */
const veEmBeSoSinh = (
  bieuCam: LoaiBieuCam,
  dir: number,
  mauNet: string,
  mauChuDao: string,
  mauDa: string,
  dangNoi: boolean,
  frame: number,
  seedId: number,
  nhinThangOngKinh: boolean,
  bienDoAmThanh?: readonly number[],
) => {
  const lacNoi = Math.sin(frame * 0.09 + seedId * 0.1) * 3.4;
  const vayTay = Math.sin(frame * 0.24) * 5;
  return (
    <g transform={`translate(0, -18) rotate(${lacNoi.toFixed(2)}, 0, 18)`}>
      {/* Khung noi go em ai */}
      <path
        d="M -66 12 Q 0 34 66 12"
        fill="none"
        stroke="#92400E"
        strokeWidth={7}
        strokeLinecap="round"
      />
      <rect
        x={-54}
        y={-34}
        width={108}
        height={44}
        rx={16}
        fill="#FEF3C7"
        stroke="#78350F"
        strokeWidth={4}
      />
      {/* Goi mem trong noi */}
      <ellipse
        cx={-18 * dir}
        cy={-26}
        rx={26}
        ry={13}
        fill="#FFFFFF"
        stroke="#CBD5E1"
        strokeWidth={2.2}
      />
      {/* Than ta quan em be */}
      <path
        d={`M ${-34 * dir} -24 Q ${4 * dir} -36 ${38 * dir} -16 Q ${32 * dir} 4 ${-10 * dir} 2 Q ${-36 * dir} -4 ${-34 * dir} -24 Z`}
        fill={mauChuDao}
        fillOpacity={0.26}
        stroke={mauChuDao}
        strokeWidth={3.2}
      />
      <path
        d={`M ${-16 * dir} -26 Q ${8 * dir} -10 ${24 * dir} -22`}
        fill="none"
        stroke={mauChuDao}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
      {/* Hai ban tay ti hon vay nhe */}
      <circle cx={-4 * dir} cy={-28 + vayTay * 0.5} r={6} fill={mauDa} stroke={mauNet} strokeWidth={2.5} />
      <circle cx={14 * dir} cy={-24 - vayTay * 0.5} r={6} fill={mauDa} stroke={mauNet} strokeWidth={2.5} />
      {/* Dau em be tron trinh ma hong + chom toc xoan */}
      <g transform={`translate(${(-20 * dir).toFixed(1)}, -40)`}>
        <circle cx={0} cy={0} r={24} fill={mauDa} stroke={mauNet} strokeWidth={5} />
        <path
          d="M -3 -24 Q 4 -36 10 -27 Q 4 -24 2 -23"
          fill="none"
          stroke={mauNet}
          strokeWidth={2.8}
          strokeLinecap="round"
        />
        {veBieuCam(
          bieuCam,
          dir,
          tinhBoMauDa(mauDa),
          '#5A3A2A',
          dangNoi,
          frame,
          seedId,
          0,
          0,
          bienDoAmThanh,
          nhinThangOngKinh || true,
          true,
        )}
      </g>
      {/* Thanh lan can phia truoc noi */}
      {[-34, -17, 0, 17, 34].map((sx) => (
        <line
          key={`nan-${sx}`}
          x1={sx}
          y1={-28}
          x2={sx}
          y2={6}
          stroke="#B45309"
          strokeWidth={3}
          strokeLinecap="round"
        />
      ))}
      <line x1={-56} y1={-28} x2={56} y2={-28} stroke="#78350F" strokeWidth={5} strokeLinecap="round" />
    </g>
  );
};

/**
 * Ve do vat nen phia sau cho tuThe (v4.0): tu the ngoi_ban LUON co ghe phu hop boi canh
 * (go co dien / ghe hien dai / tang da ngoai troi) - cam ngoi lo lung; nam_giuong co giuong + goi.
 */
const veNenTuThePhiaSau = (
  tuThe: TuTheNhanVat,
  kieuGhe: KieuGheNgoi,
  dir: number,
  mauChuDao: string,
) => {
  if (tuThe === 'ngoi_ban') {
    const xLung = dir > 0 ? -44 : 14;
    const xMat = dir > 0 ? -40 : -18;
    if (kieuGhe === 'tang_da_ngoai_troi') {
      // Tang da / goc cay bang phang lam cho ngoi ngoai troi
      const cx = -10 * dir;
      return (
        <g>
          <path
            d={`M ${cx - 40} 0 Q ${cx - 46} -34 ${cx - 26} -54 Q ${cx} -64 ${cx + 26} -54 Q ${cx + 46} -34 ${cx + 40} 0 Z`}
            fill="#8E8A7E"
            stroke="#4D4A42"
            strokeWidth={2.4}
            strokeLinejoin="round"
          />
          <path
            d={`M ${cx - 26 * dir} -50 Q ${cx + 6 * dir} -58 ${cx + 28 * dir} -48 Q ${cx + 40 * dir} -26 ${cx + 36 * dir} 0 L ${cx + 14 * dir} 0 Q ${cx + 20 * dir} -30 ${cx - 26 * dir} -50 Z`}
            fill="#6F6B61"
            fillOpacity={0.75}
          />
          <path d={`M ${cx - 20} -50 Q ${cx} -56 ${cx + 18} -51`} fill="none" stroke="#B9B4A6" strokeWidth={2.4} strokeLinecap="round" />
        </g>
      );
    }
    if (kieuGhe === 'hien_dai') {
      return (
        <g>
          {/* Ghe hien dai: lung cong boc ni + chan kim loai */}
          <rect x={xLung} y={-118} width={30} height={66} rx={12} fill="#3E5560" stroke="#22323A" strokeWidth={2.4} />
          <rect x={xLung + (dir > 0 ? 4 : 14)} y={-110} width={8} height={50} rx={4} fill="#567480" />
          <rect x={xMat} y={-58} width={58} height={13} rx={6.5} fill="#4A6672" stroke="#22323A" strokeWidth={2.4} />
          <line x1={-11 * dir} y1={-45} x2={-11 * dir} y2={-10} stroke="#9AA5AE" strokeWidth={4.5} strokeLinecap="round" />
          <path d={`M ${-34} 0 Q ${-11 * dir} -16 ${12} 0`} fill="none" stroke="#9AA5AE" strokeWidth={4} strokeLinecap="round" />
        </g>
      );
    }
    return (
      <g>
        {/* Ghe go co dien phia sau: lung tua + mat ghe + 2 chan */}
        <rect x={xLung} y={-116} width={28} height={64} rx={7} fill="#8A5A3B" stroke="#4A2E1F" strokeWidth={2.4} />
        <rect x={xLung + 6} y={-108} width={16} height={6} rx={3} fill="#A9744E" />
        <rect x={xMat} y={-57} width={56} height={12} rx={5} fill="#A06A45" stroke="#4A2E1F" strokeWidth={2.4} />
        <line x1={dir > 0 ? -34 : 34} y1={-45} x2={dir > 0 ? -34 : 34} y2={0} stroke="#5E3B26" strokeWidth={5} strokeLinecap="round" />
        <line x1={dir > 0 ? 10 : -10} y1={-45} x2={dir > 0 ? 10 : -10} y2={0} stroke="#5E3B26" strokeWidth={5} strokeLinecap="round" />
      </g>
    );
  }

  if (tuThe === 'nam_giuong') {
    return (
      <g>
        {/* Khung giuong go + dau giuong */}
        <rect
          x={dir > 0 ? -64 : -92}
          y={-56}
          width={156}
          height={42}
          rx={10}
          fill="#92400E"
          stroke="#451A03"
          strokeWidth={3.5}
        />
        <rect
          x={dir > 0 ? -66 : 44}
          y={-146}
          width={22}
          height={146}
          rx={8}
          fill="#78350F"
          stroke="#451A03"
          strokeWidth={3.5}
        />
        <rect
          x={dir > 0 ? 78 : -94}
          y={-76}
          width={16}
          height={76}
          rx={6}
          fill="#78350F"
          stroke="#451A03"
          strokeWidth={3.5}
        />
        {/* Nem trang em ai */}
        <rect
          x={dir > 0 ? -50 : -80}
          y={-64}
          width={130}
          height={20}
          rx={9}
          fill="#FFFDF7"
          stroke="#CBD5E1"
          strokeWidth={2.5}
        />
        {/* Goi trang phong sau lung va dau */}
        <ellipse
          cx={-26 * dir}
          cy={-114}
          rx={24}
          ry={32}
          fill="#FFFFFF"
          stroke="#94A3B8"
          strokeWidth={3}
          transform={`rotate(${(-14 * dir).toFixed(1)}, ${(-26 * dir).toFixed(1)}, -114)`}
        />
        <circle cx={-26 * dir} cy={-114} r={3} fill={mauChuDao} fillOpacity={0.3} />
      </g>
    );
  }

  return null;
};

/** Ve lop phia truoc cua tuThe (ban viet bai / chan giuong / em be om / ao khoac mua dong) */
const veLopTuThePhiaTruoc = (
  tuThe: TuTheNhanVat,
  kieuGhe: KieuGheNgoi,
  dir: number,
  mauNet: string,
  mauChuDao: string,
  mauDa: string,
  frame: number,
  hong: Diem2D,
  diemUonThan: Diem2D,
  co: Diem2D,
  banTayTrai: Diem2D,
  banTayPhai: Diem2D,
) => {
  if (tuThe === 'ngoi_ban') {
    if (kieuGhe === 'tang_da_ngoai_troi') {
      // Ngoi ngoai troi: khong co ban, chi cuon so tay dat tren dui
      return null;
    }
    const xBan = dir > 0 ? 6 : -106;
    const xVo = dir > 0 ? 22 : -76;
    const laHienDai = kieuGhe === 'hien_dai';
    const mauMatBan = laHienDai ? '#E7E2D6' : '#9A6440';
    const mauVienBan = laHienDai ? '#8C877C' : '#4A2E1F';
    const mauChanBan = laHienDai ? '#9AA5AE' : '#5E3B26';
    return (
      <g>
        {/* Mat ban & chan ban (go co dien hoac ban hien dai mat sang chan kim loai) */}
        <rect x={xBan} y={-74} width={100} height={laHienDai ? 10 : 15} rx={laHienDai ? 4 : 5} fill={mauMatBan} stroke={mauVienBan} strokeWidth={2.4} />
        {!laHienDai && <rect x={xBan + 4} y={-71} width={92} height={4} rx={2} fill="#B47B52" />}
        <line x1={xBan + 12} y1={laHienDai ? -64 : -59} x2={xBan + 12} y2={0} stroke={mauChanBan} strokeWidth={laHienDai ? 4 : 6} strokeLinecap="round" />
        <line x1={xBan + 88} y1={laHienDai ? -64 : -59} x2={xBan + 88} y2={0} stroke={mauChanBan} strokeWidth={laHienDai ? 4 : 6} strokeLinecap="round" />
        {/* Quyen vo mo & lo muc / coc but */}
        <rect x={xVo} y={-84} width={54} height={11} rx={3} fill="#FBF6EA" stroke="#5B4A3E" strokeWidth={1.8} />
        <line x1={xVo + 27} y1={-84} x2={xVo + 27} y2={-73} stroke="#B9AE9C" strokeWidth={1.8} />
        <rect x={xVo + (dir > 0 ? 58 : -16)} y={-90} width={12} height={16} rx={3} fill={laHienDai ? '#3E5560' : '#2E2433'} />
        <path
          d={`M ${xVo + (dir > 0 ? 64 : -10)} -90 L ${xVo + (dir > 0 ? 74 : -20)} -108`}
          stroke="#F3EADB"
          strokeWidth={3}
          strokeLinecap="round"
        />
      </g>
    );
  }

  if (tuThe === 'nam_giuong') {
    const xDauChan = dir > 0 ? -16 : -84;
    return (
      <g>
        {/* Chan bong am ap phu len than duoi & chan */}
        <path
          d={`M ${xDauChan} -78 Q ${xDauChan + 50} -92 ${xDauChan + 100} -74 L ${xDauChan + 100} -40 L ${xDauChan} -40 Z`}
          fill={mauChuDao}
          stroke="#2E2433"
          strokeWidth={3.4}
          strokeLinejoin="round"
        />
        {/* Mep chan gap trang sach se */}
        <path
          d={`M ${xDauChan} -78 Q ${xDauChan + 18} -84 ${xDauChan + 26} -76 L ${xDauChan + 22} -64 Q ${xDauChan + 12} -70 ${xDauChan} -64 Z`}
          fill="#FFFDF7"
          stroke="#2E2433"
          strokeWidth={2.4}
          strokeLinejoin="round"
        />
        <path
          d={`M ${xDauChan + 36} -66 Q ${xDauChan + 62} -72 ${xDauChan + 88} -62`}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity={0.45}
          strokeWidth={3}
          strokeLinecap="round"
        />
      </g>
    );
  }

  if (tuThe === 'om_em_be') {
    const cx = (banTayTrai.x + banTayPhai.x) * 0.5 + 4 * dir;
    const cy = (banTayTrai.y + banTayPhai.y) * 0.5 - 2;
    const ru = Math.sin(frame * 0.12) * 3;
    return (
      <g transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${(ru - 12 * dir).toFixed(1)})`}>
        {/* Bo ta quan em be */}
        <ellipse cx={0} cy={6} rx={24} ry={13} fill="#FEF08A" stroke="#2E2433" strokeWidth={2.6} />
        <path d="M -16 4 Q 0 13 16 4" fill="none" stroke="#F59E0B" strokeWidth={2.2} strokeLinecap="round" />
        {/* Dau em be nho xinh voi ma hong */}
        <circle cx={-12 * dir} cy={-2} r={11.5} fill={mauDa} stroke={mauNet} strokeWidth={2.6} />
        <ellipse cx={-16 * dir} cy={1} rx={2.5} ry={1.5} fill="#FB7185" fillOpacity={0.6} />
        <ellipse cx={-8 * dir} cy={1} rx={2.5} ry={1.5} fill="#FB7185" fillOpacity={0.6} />
        <path d={`M ${-15 * dir} -3 Q ${-13 * dir} -1 ${-11 * dir} -3`} fill="none" stroke={mauNet} strokeWidth={1.6} strokeLinecap="round" />
        <path d={`M ${-9 * dir} -3 Q ${-7 * dir} -1 ${-5 * dir} -3`} fill="none" stroke={mauNet} strokeWidth={1.6} strokeLinecap="round" />
      </g>
    );
  }

  if (tuThe === 'mac_ao_khoac') {
    // Ao khoac mua dong bam theo cot song hong -> diemUonThan -> co
    const xCo = co.x;
    const yCo = co.y + 4;
    const xHong = hong.x;
    const yHong = hong.y + 18;
    const xGiua = diemUonThan.x;
    const yGiua = diemUonThan.y + 8;
    return (
      <g>
        <path
          d={`M ${(xCo - 14).toFixed(1)} ${yCo.toFixed(1)} Q ${(xGiua - 21).toFixed(1)} ${yGiua.toFixed(1)} ${(xHong - 22).toFixed(1)} ${yHong.toFixed(1)} L ${(xHong + 22).toFixed(1)} ${yHong.toFixed(1)} Q ${(xGiua + 21).toFixed(1)} ${yGiua.toFixed(1)} ${(xCo + 14).toFixed(1)} ${yCo.toFixed(1)} Z`}
          fill={mauChuDao}
          stroke="#2E2433"
          strokeWidth={3.2}
          strokeLinejoin="round"
        />
        {/* Co ao long am ap */}
        <rect
          x={xCo - 17}
          y={yCo - 6}
          width={34}
          height={12}
          rx={6}
          fill="#F8FAFC"
          stroke="#2E2433"
          strokeWidth={2.4}
        />
        {/* Hang cuc ao & ve ao */}
        <line
          x1={xCo + 2 * dir}
          y1={yCo + 6}
          x2={xHong + 2 * dir}
          y2={yHong - 2}
          stroke="#0F172A"
          strokeOpacity={0.45}
          strokeWidth={2.2}
        />
        {[0.28, 0.54, 0.78].map((t) => (
          <circle
            key={`cuc-${t}`}
            cx={noiSuy(xCo, xHong, t) + 6 * dir}
            cy={noiSuy(yCo + 6, yHong, t)}
            r={2.8}
            fill="#FEF08A"
            stroke="#2E2433"
            strokeWidth={1.3}
          />
        ))}
      </g>
    );
  }

  return null;
};

export const NguoiQueDong: React.FC<NguoiQueDongProps> = ({
  thongTin,
  trangThai,
  tiLe = 1,
  thoiLuongCanh,
  bienDoAmThanh,
  nhinThangOngKinh: nhinThangProp,
  danhSachNhanVatTrongCanh,
  anhSangMoiTruong: anhSangProp,
  kieuPhatNgon: kieuPhatNgonProp,
  nguoiDangNoi: nguoiDangNoiProp,
  mascotId,
  vungMatCanTranh,
  anTheTen = false,
  gioiHanBongBong,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  const boiCanhHienTai = useBoiCanhHienTai();
  const treTheTen = useTreTheTenNhanVat();
  const kieuGhe = chonKieuGheTheoBoiCanh(boiCanhHienTai);
  const cam = useCameraParallax();
  const anhSangContext = useAnhSangMoiTruong();
  const anhSangHieuLuc = anhSangProp ?? anhSangContext;
  const thamSoAnhSang = tinhThamSoAnhSangNhanVat(anhSangHieuLuc);
  const tongFrame = Math.max(1, thoiLuongCanh ?? durationInFrames);

  const daGiai = trangThai as Partial<TrangThaiNhanVatDaGiai>;
  const doTuoi: DoTuoiNhanVat =
    trangThai.doTuoi ?? thongTin.doTuoi ?? 'truong_thanh';
  // Luat san khau v4.0: dong tac ngoi tu dong co ghe/ban (cam ngoi lo lung)
  const tuThe: TuTheNhanVat = giaiTuTheHieuLuc(trangThai.tuThe, trangThai.hanhDong);
  const hoaTrang = giaiTrangPhucHieuLuc(thongTin, trangThai);
  const tamKhungTransform = tinhTiLeTamKhung(hoaTrang.tamKhung);

  // Giai huong mat & anh mat tuong tac (ho tro ca khi goi qua giaiTrangThaiNhanVatTrongCanh lan goi truc tiep)
  const huongTuongTac =
    typeof daGiai.nhinThangOngKinh === 'boolean'
      ? {
          huongHieuLuc: trangThai.huong,
          nhinThangOngKinh: daGiai.nhinThangOngKinh,
          lechNhinX: daGiai.lechNhinX ?? 0,
          lechNhinY: daGiai.lechNhinY ?? 0,
        }
      : tinhHuongNhinTuongTac(
          trangThai,
          danhSachNhanVatTrongCanh ?? [trangThai],
          undefined,
        );

  const nhinThangOngKinh = Boolean(
    nhinThangProp ?? huongTuongTac.nhinThangOngKinh,
  );
  const huongHieuLuc = huongTuongTac.huongHieuLuc;
  const dir = huongHieuLuc === 'trai' ? -1 : 1;
  const seedId = bamChuoiTatDinh(thongTin.id);

  // Giai bieu cam theo moc frame (bieuCamTheoMoc[])
  const bieuCamHieuLuc =
    typeof daGiai.frameBatDauThoai === 'number'
      ? trangThai.bieuCam
      : giaiBieuCamTheoMoc(
          trangThai.bieuCam,
          trangThai.bieuCamTheoMoc,
          frame,
          tongFrame,
        ).bieuCam;

  // Tinh vi tri ngang muot & van toc di chuyen (v4.0: di_bo dong bo chu ky buoc chan voi dich ngang,
  // tu "di vao vi tri" khi khong co diChuyenDenX -> het truot chan tai cho)
  const tiLeTongDuKien = tiLe * (trangThai.tiLe ?? 1) * tamKhungTransform.heSoTiLe;
  const keHoachDiChuyen =
    doTuoi === 'so_sinh' || (tuThe !== 'dung' && tuThe !== 'mac_ao_khoac')
      ? null
      : lapKeHoachDiChuyen(trangThai, huongHieuLuc, tongFrame, tiLeTongDuKien);
  let xHienTai = trangThai.x;
  let vanTocDiChuyenX = 0;
  if (keHoachDiChuyen) {
    xHienTai = viTriTheoKeHoach(keHoachDiChuyen, frame);
    vanTocDiChuyenX = xHienTai - viTriTheoKeHoach(keHoachDiChuyen, frame - 1);
  }
  const dieuKhienDiBo =
    keHoachDiChuyen && trangThai.hanhDong === 'di_bo'
      ? (f: number) => tinhDieuKhienDiBo(keHoachDiChuyen, f, tiLeTongDuKien)
      : undefined;

  // Khoa cung quy tac lip-sync v3.6 ngay trong NguoiQueDong (phong ve kep):
  // - dan_chuyen: CHI Mascot Giao Su Pi duoc phep nhep mieng; nhan vat lich su KHOA dangNoi = false.
  // - doi_thoai: CHI nhan vat co id === nguoiDangNoi moi duoc nhep mieng va hien bong bong thoai.
  const kieuPhatNgonHieuLuc: KieuPhatNgon | undefined =
    kieuPhatNgonProp ?? daGiai.kieuPhatNgonHieuLuc;
  const nguoiDangNoiHieuLuc =
    nguoiDangNoiProp !== undefined ? nguoiDangNoiProp : daGiai.nguoiDangNoiHieuLuc;
  const laMascot = laMascotDanChuyen(thongTin.id, mascotId);
  const dangNoiHieuLuc =
    kieuPhatNgonHieuLuc === 'noi_tam'
      ? false
      : kieuPhatNgonHieuLuc === 'dan_chuyen'
      ? laMascot && Boolean(trangThai.dangNoi)
      : kieuPhatNgonHieuLuc === 'doi_thoai' && nguoiDangNoiHieuLuc !== undefined
        ? thongTin.id === nguoiDangNoiHieuLuc && Boolean(trangThai.dangNoi)
        : Boolean(trangThai.dangNoi);
  const bongBongHieuLuc =
    kieuPhatNgonHieuLuc === 'dan_chuyen' && !laMascot
      ? undefined
      : kieuPhatNgonHieuLuc === 'doi_thoai' &&
          nguoiDangNoiHieuLuc !== undefined &&
          thongTin.id !== nguoiDangNoiHieuLuc
        ? undefined
        : trangThai.bongBongThoai;

  const xuong = tinhKhungXuongCoBan(trangThai.hanhDong, frame, huongHieuLuc, {
    dangNoi: dangNoiHieuLuc,
    vanTocDiChuyenX,
    doTuoi,
    tuThe,
    dieuKhienDiBo,
  });

  // Nhip tho nguc & cu chi tay linh hoat bam bien do RMS khi noi (100% tat dinh)
  const rmsHienTai = dangNoiHieuLuc
    ? tinhLipSyncChoFrame(frame, seedId, trangThai.bienDoAmThanh ?? bienDoAmThanh).cuongDo
    : 0;
  const thoNguc = 1 + Math.sin(frame * 0.11 + seedId * 0.13) * 0.024 + rmsHienTai * 0.022;
  const nhunVaiNoiY = dangNoiHieuLuc ? -rmsHienTai * 2.4 : Math.sin(frame * 0.11 + seedId * 0.13) * 0.8;
  const tayNoiOffsetY = dangNoiHieuLuc ? -rmsHienTai * 4.5 : 0;

  const vaiTraiHieuLuc: Diem2D = {
    x: xuong.vaiTrai.x - 10 * thoNguc,
    y: xuong.vaiTrai.y + nhunVaiNoiY,
  };
  const vaiPhaiHieuLuc: Diem2D = {
    x: xuong.vaiPhai.x + 10 * thoNguc,
    y: xuong.vaiPhai.y + nhunVaiNoiY,
  };
  const banTayPhaiHieuLuc: Diem2D = {
    x: xuong.banTayPhai.x + (dangNoiHieuLuc ? rmsHienTai * 3.5 * dir : 0),
    y: xuong.banTayPhai.y + tayNoiOffsetY,
  };
  const banTayTraiHieuLuc: Diem2D = {
    x: xuong.banTayTrai.x,
    y: xuong.banTayTrai.y + tayNoiOffsetY * 0.55,
  };

  const xTong = xHienTai + xuong.dichNgangNoiBo;
  const yTong = trangThai.y + tamKhungTransform.dichY;
  const tiLeTong = tiLe * (trangThai.tiLe ?? 1) * tamKhungTransform.heSoTiLe;

  const mauChuDao = hoaTrang.mauAoChinh;
  // Flat Editorial v4.0: da am tu nhien (doi mat trang bech cu) + vien dong tong
  const mauDa = chuanHoaMauDaTuNhien(thongTin.mauDa, seedId);
  const boMauDa = tinhBoMauDa(mauDa);
  const mauNet = boMauDa.vienDa;
  const mauLongMay = doTuoi === 'gia' ? '#9C958C' : '#3B2A22';

  // Bong tiep dat (ground shadow) elip ban trong suot tu co gian khi nhay & khi buoc di
  const doCaoBay = Math.max(xuong.doCaoNhay, Math.max(0, -xuong.offsetY));
  const doRongBuocChan = Math.abs(xuong.banChanPhai.x - xuong.banChanTrai.x);
  const bongDat = tinhBongTiepDat(
    doCaoBay,
    doTuoi,
    tuThe,
    doRongBuocChan,
    anhSangHieuLuc,
  );

  // Co gian dau nhe theo squash & stretch de tang cam giac hoat hinh dan hoi
  const dauScaleX = 1 + (xuong.squashX - 1) * 0.42;
  const dauScaleY = 1 + (xuong.squashY - 1) * 0.42;
  const banKinhDau = doTuoi === 'thieu_nien' ? 24.5 : 26;
  const doDayNet = doTuoi === 'thieu_nien' ? 8.2 : 9.4;

  const frameBatDauThoai = daGiai.frameBatDauThoai ?? 0;

  // Squash & Stretch v4.0: nhun dan hoi 3-5% bang spring() khi xuat hien, doi bieu cam/tu the hoac bat dau cau thoai
  const cacMocNhun: number[] = [0];
  if (dangNoiHieuLuc && frameBatDauThoai > 0) {
    cacMocNhun.push(frameBatDauThoai);
  }
  for (const moc of trangThai.bieuCamTheoMoc ?? []) {
    const fMoc =
      typeof moc.tuFrame === 'number'
        ? moc.tuFrame
        : typeof moc.tienDo === 'number'
          ? moc.tienDo * tongFrame
          : NaN;
    if (Number.isFinite(fMoc) && fMoc > 0) {
      cacMocNhun.push(Math.round(fMoc));
    }
  }
  const mocNhun = cacMocNhun.filter((m) => m <= frame).reduce((a, b) => Math.max(a, b), 0);
  const loXoNhun = spring({
    frame: Math.max(0, frame - mocNhun),
    fps,
    config: { damping: 7, stiffness: 170, mass: 0.7 },
  });
  const khongNhun = doTuoi === 'so_sinh' || tuThe === 'nam_giuong';
  const nhunY = khongNhun ? 1 : kepGiaTri(1 + 0.05 * (loXoNhun - 1), 0.95, 1.05);
  const nhunX = 1 / nhunY;

  // The ten dien anh: chi hien ~2.5s dau khi vao canh hoac khi nhan vat bat dau luot noi (doi thoai)
  const mocTheTen =
    kieuPhatNgonHieuLuc === 'doi_thoai' && dangNoiHieuLuc && frameBatDauThoai > 0
      ? Math.max(frameBatDauThoai, treTheTen)
      : treTheTen;
  const tTheTen = frame - mocTheTen;
  const doMoTheTen =
    tTheTen < 0 || tTheTen >= SO_FRAME_HIEN_THE_TEN
      ? 0
      : tTheTen < 9
        ? tTheTen / 9
        : tTheTen > SO_FRAME_HIEN_THE_TEN - 14
          ? (SO_FRAME_HIEN_THE_TEN - tTheTen) / 14
          : 1;
  const dichTheTen = (1 - kepGiaTri(tTheTen / 9, 0, 1)) * -10;

  // Hop nhan ten nhan vat tu co gian + rang buoc luon nam TREN vung phu de (>= 150px tu mep duoi)
  // va KHONG BAO GIO bi cat o mep trai/phai man hinh ngay ca khi camera zoom
  const hopTen = tinhThongSoHopTen(thongTin.ten);
  const zoomCam = Math.max(1, Number.isFinite(cam.zoom) ? cam.zoom : 1);
  const panXCam = Number.isFinite(cam.panX) ? cam.panX : 0;
  const panYCam = Number.isFinite(cam.panY) ? cam.panY : 0;
  const gioiHanDuoiManHinh = 1080 - HUD_BOTTOM_SAFE - 10; // 920px (tren han vung phu de 150px)
  const gioiHanDuoiTheGioi = 540 + (gioiHanDuoiManHinh - 540 - panYCam) / zoomCam;
  const maxLocalTenY =
    (gioiHanDuoiTheGioi - trangThai.y) / Math.max(0.2, tiLeTong) -
    hopTen.height / 2;
  const viTriTenY = Math.max(-36, Math.min(28, maxLocalTenY));

  const leAnToanMepX = 36;
  const gioiHanTraiTheGioi = 960 + (leAnToanMepX - 960 - panXCam) / zoomCam;
  const gioiHanPhaiTheGioi = 960 + (1920 - leAnToanMepX - 960 - panXCam) / zoomCam;
  const nuaRongTenTheGioi = (hopTen.width * 0.5) * Math.max(0.2, tiLeTong);
  const minTamTenTheGioi = gioiHanTraiTheGioi + nuaRongTenTheGioi;
  const maxTamTenTheGioi = gioiHanPhaiTheGioi - nuaRongTenTheGioi;
  const tamTenTheGioiAnToan =
    minTamTenTheGioi <= maxTamTenTheGioi
      ? kepGiaTri(xTong, minTamTenTheGioi, maxTamTenTheGioi)
      : (gioiHanTraiTheGioi + gioiHanPhaiTheGioi) * 0.5;
  const viTriTenX = (tamTenTheGioiAnToan - xTong) / Math.max(0.2, tiLeTong);

  const huongNhinTongX = xuong.huongNhinX + huongTuongTac.lechNhinX;
  const huongNhinTongY = xuong.huongNhinY + huongTuongTac.lechNhinY;

  return (
    <g transform={`translate(${xTong.toFixed(1)}, ${yTong.toFixed(1)}) scale(${tiLeTong.toFixed(3)})`}>
      {/* Bong tiep dat (ground shadow) elip ban trong suot tu co gian theo nhay/buoc di & dong bo anh sang */}
      <ellipse
        cx={doTuoi === 'so_sinh' ? 0 : (xuong.banChanTrai.x + xuong.banChanPhai.x) * 0.5}
        cy={4}
        rx={bongDat.rx}
        ry={bongDat.ry}
        fill={bongDat.fill}
        fillOpacity={bongDat.opacity}
      />
      {/* Lop bong tiep dat trong dam hon nhe o chinh tam giup chan dung chac tren mat dat 2.5D */}
      <ellipse
        cx={doTuoi === 'so_sinh' ? 0 : (xuong.banChanTrai.x + xuong.banChanPhai.x) * 0.5}
        cy={4}
        rx={(bongDat.rx * 0.62).toFixed(1)}
        ry={(bongDat.ry * 0.64).toFixed(1)}
        fill={bongDat.fill}
        fillOpacity={(bongDat.opacity * 0.65).toFixed(3)}
      />

      <g transform={`scale(${nhunX.toFixed(4)}, ${nhunY.toFixed(4)})`}>
      {doTuoi === 'so_sinh' ? (
        veEmBeSoSinh(
          bieuCamHieuLuc,
          dir,
          mauNet,
          mauChuDao,
          mauDa,
          dangNoiHieuLuc,
          frame,
          seedId,
          nhinThangOngKinh,
          dangNoiHieuLuc ? (trangThai.bienDoAmThanh ?? bienDoAmThanh) : undefined,
        )
      ) : (
        <>
          {/* Vet bui nho duoi got chan khi chay voi va / bat nhay dap dat */}
          {xuong.coVetBui && veVetBuiDuoiGot(frame, dir, seedId)}

          {/* Do vat nen phia sau cho tuThe (ghe ngoi ban / giuong + goi) */}
          {veNenTuThePhiaSau(tuThe, kieuGhe, dir, mauChuDao)}

          {/* Phu kien sau lung (ao choang / khan choang) co do tre quan tinh */}
          {(thongTin.phuKien === 'ao_choang' || thongTin.phuKien === 'khan_choang') &&
            vePhuKien(
              thongTin.phuKien,
              xuong.dau.x,
              xuong.dau.y,
              xuong.co.x,
              xuong.co.y,
              dir,
              mauChuDao,
              frame,
              xuong.doTrePhuKien,
              xuong.vanTocThan,
            )}

          {/* Lop sau: chan sau & tay sau mac quan/ao 2 sac do vien muc den #1A1A1A */}
          {veChanMacQuan(
            xuong.hong,
            xuong.goiTrai,
            xuong.banChanTrai,
            dir,
            hoaTrang.mauQuanChinh,
            hoaTrang.mauQuanBong,
            doDayNet,
            true,
            thamSoAnhSang,
          )}
          {veCanhTayMacAo(
            vaiTraiHieuLuc,
            xuong.khuyuTrai,
            banTayTraiHieuLuc,
            hoaTrang.mauAoChinh,
            hoaTrang.mauAoBong,
            mauDa,
            doDayNet * 0.9,
            true,
            thamSoAnhSang,
          )}

          {/* Chan truoc mac quan + giay co dien */}
          {veChanMacQuan(
            xuong.hong,
            xuong.goiPhai,
            xuong.banChanPhai,
            dir,
            hoaTrang.mauQuanChinh,
            hoaTrang.mauQuanBong,
            doDayNet,
            false,
            thamSoAnhSang,
          )}

          {/* Than mac trang phuc truyen tranh chi tiet 2 sac do SVG phang theo trangPhuc */}
          {veTrangPhucThan(
            hoaTrang,
            { x: xuong.co.x, y: xuong.co.y + nhunVaiNoiY * 0.5 },
            xuong.diemUonThan,
            xuong.hong,
            dir,
            thoNguc,
            thamSoAnhSang,
          )}

          {/* Huy hieu π tren nguc ao: nhan dien Mascot dan chuyen cua kenh o moi canh (v3.6.1) */}
          {laMascot && (
            <g
              transform={`translate(${(noiSuy(xuong.co.x, xuong.hong.x, 0.3) + 7 * dir).toFixed(1)}, ${(noiSuy(xuong.co.y, xuong.hong.y, 0.3) + nhunVaiNoiY * 0.5).toFixed(1)})`}
            >
              <circle cx={0} cy={0} r={8.6} fill="#FACC15" stroke="#8A5A0E" strokeWidth={2} />
              <path
                d="M -4.6 -2.6 H 4.8 M -2.2 -2.6 C -2.2 1.2, -2.6 3.4, -3.8 4.6 M 2 -2.6 V 3.2 C 2 4.4, 2.8 4.8, 3.9 4.2"
                fill="none"
                stroke="#6B3F0A"
                strokeWidth={1.9}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          )}

          {/* Ao khoac mua dong them chi tiet co long khi dung tuThe mac_ao_khoac */}
          {tuThe === 'mac_ao_khoac' &&
            veLopTuThePhiaTruoc(
              tuThe,
              kieuGhe,
              dir,
              mauNet,
              mauChuDao,
              mauDa,
              frame,
              xuong.hong,
              xuong.diemUonThan,
              xuong.co,
              banTayTraiHieuLuc,
              banTayPhaiHieuLuc,
            )}

          {/* Tay truoc mac tay ao & ban tay tron trang vien muc den #1A1A1A */}
          {veCanhTayMacAo(
            vaiPhaiHieuLuc,
            xuong.khuyuPhai,
            banTayPhaiHieuLuc,
            hoaTrang.mauAoChinh,
            hoaTrang.mauAoBong,
            mauDa,
            doDayNet * 0.9,
            false,
            thamSoAnhSang,
          )}

          {/* Gay go cho bien the tuoi gia (khi khong cam vat khac) */}
          {doTuoi === 'gia' && (!trangThai.vatCamTay || trangThai.vatCamTay === 'khong') && (
            <g>
              <path
                d={`M ${(banTayPhaiHieuLuc.x - 4 * dir).toFixed(1)} ${(banTayPhaiHieuLuc.y - 6).toFixed(1)} Q ${(banTayPhaiHieuLuc.x + 8 * dir).toFixed(1)} ${(banTayPhaiHieuLuc.y - 16).toFixed(1)} ${(banTayPhaiHieuLuc.x + 12 * dir).toFixed(1)} ${(banTayPhaiHieuLuc.y - 2).toFixed(1)} L ${(banTayPhaiHieuLuc.x + 14 * dir).toFixed(1)} 0`}
                fill="none"
                stroke="#78350F"
                strokeWidth={5.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          )}

          {/* Khan quang gon cho thieu_nien */}
          {doTuoi === 'thieu_nien' && (
            <polygon
              points={`${xuong.co.x - 9},${xuong.co.y + 1} ${xuong.co.x + 9},${xuong.co.y + 1} ${xuong.co.x + 2 * dir},${xuong.co.y + 15}`}
              fill={mauChuDao}
              stroke={tinhVienDongTong(mauChuDao)}
              strokeWidth={1.8}
              strokeLinejoin="round"
            />
          )}

          {/* Dau tron trang vien muc den #1A1A1A sac net + bong 2 sac do + bieu cam RMS + rau + toc */}
          <g
            transform={`translate(${xuong.dau.x.toFixed(1)}, ${(xuong.dau.y + nhunVaiNoiY * 0.5).toFixed(1)}) rotate(${xuong.gocDau.toFixed(1)}) scale(${dauScaleX.toFixed(3)}, ${dauScaleY.toFixed(3)})`}
          >
            {/* Tai 2 ben khi nhin thang ong kinh (ve truoc nen dau) */}
            {nhinThangOngKinh && (
              <>
                <ellipse cx={-banKinhDau + 1} cy={2} rx={4.6} ry={6.2} fill={boMauDa.da} stroke={boMauDa.vienDa} strokeWidth={1.8} />
                <ellipse cx={banKinhDau - 1} cy={2} rx={4.6} ry={6.2} fill={boMauDa.da} stroke={boMauDa.vienDa} strokeWidth={1.8} />
              </>
            )}
            {/* Nen dau da am tu nhien + vien dong tong mong (colored lineart) */}
            <circle cx={0} cy={0} r={banKinhDau} fill={boMauDa.da} stroke={boMauDa.vienDa} strokeWidth={2.6} />
            {/* Mang bong cel-shading cung 2 sac do phia sau dau (mau da toi, khong phai xam) */}
            <path
              d={
                dir > 0
                  ? `M -3 ${-banKinhDau + 1.6} A ${banKinhDau - 1.4} ${banKinhDau - 1.4} 0 0 0 -3 ${banKinhDau - 1.6} Q -14 0 -3 ${-banKinhDau + 1.6} Z`
                  : `M 3 ${-banKinhDau + 1.6} A ${banKinhDau - 1.4} ${banKinhDau - 1.4} 0 0 1 3 ${banKinhDau - 1.6} Q 14 0 3 ${-banKinhDau + 1.6} Z`
              }
              fill={boMauDa.daBong}
              fillOpacity={nhinThangOngKinh ? 0.45 : 0.85}
            />
            {/* Bong cam duoi ham (do sau 2.5D) */}
            <path
              d={`M ${-banKinhDau * 0.55} ${banKinhDau * 0.78} Q 0 ${banKinhDau + 0.6} ${banKinhDau * 0.55} ${banKinhDau * 0.78}`}
              fill="none"
              stroke={boMauDa.daBong}
              strokeOpacity={0.55}
              strokeWidth={2}
              strokeLinecap="round"
            />
            {/* Tai 3/4 phia sau dau */}
            {!nhinThangOngKinh && (
              <g>
                <ellipse cx={-15.5 * dir} cy={4} rx={3.8} ry={5.2} fill={boMauDa.da} stroke={boMauDa.vienDa} strokeWidth={1.5} />
                <path
                  d={`M ${(-14.6 * dir).toFixed(1)} 1.4 Q ${(-17.2 * dir).toFixed(1)} 4 ${(-14.8 * dir).toFixed(1)} 6.8`}
                  fill="none"
                  stroke={boMauDa.daBong}
                  strokeWidth={1.5}
                  strokeLinecap="round"
                />
              </g>
            )}
            {/* Diem sang nho tren tran (Flat Editorial highlight) */}
            <path
              d={
                dir > 0
                  ? `M 8 ${-banKinhDau + 5} Q 15 ${-banKinhDau + 6.5} 19 ${-banKinhDau + 11}`
                  : `M -8 ${-banKinhDau + 5} Q -15 ${-banKinhDau + 6.5} -19 ${-banKinhDau + 11}`
              }
              fill="none"
              stroke={boMauDa.daSang}
              strokeOpacity={0.8}
              strokeWidth={2.4}
              strokeLinecap="round"
            />
            {/* Dong bo anhSangMoiTruong len dau bang lop phu mau phang do mo 0.08..0.22 */}
            {thamSoAnhSang.coPhuMau && (
              <>
                <circle
                  cx={0}
                  cy={0}
                  r={banKinhDau - 1.4}
                  fill={thamSoAnhSang.mauPhu}
                  fillOpacity={thamSoAnhSang.doMoPhu}
                />
                {thamSoAnhSang.doMoVienSang > 0.01 && (
                  <path
                    d={
                      dir > 0
                        ? `M 6 ${-banKinhDau + 4} A ${banKinhDau - 4} ${banKinhDau - 4} 0 0 1 ${banKinhDau - 4} 5`
                        : `M -6 ${-banKinhDau + 4} A ${banKinhDau - 4} ${banKinhDau - 4} 0 0 0 ${-(banKinhDau - 4)} 5`
                    }
                    fill="none"
                    stroke={thamSoAnhSang.mauVienSang}
                    strokeOpacity={thamSoAnhSang.doMoVienSang}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                  />
                )}
              </>
            )}

            {veBieuCam(
              bieuCamHieuLuc,
              dir,
              boMauDa,
              mauLongMay,
              dangNoiHieuLuc,
              frame,
              seedId,
              huongNhinTongX,
              huongNhinTongY,
              dangNoiHieuLuc ? (trangThai.bienDoAmThanh ?? bienDoAmThanh) : undefined,
              nhinThangOngKinh,
              false,
            )}

            {/* 4 kieu rau lich su (khong che mieng lip-sync) */}
            {veRauNhanVat(hoaTrang.coRau, doTuoi, dir, nhinThangOngKinh)}

            {/* Chi tiet doTuoi (toc/rau mac dinh neu chua chi dinh v3.0 + kinh lao) */}
            {veChiTietDauTheoDoTuoi(
              doTuoi,
              dir,
              nhinThangOngKinh,
              thongTin.phuKien,
              mauChuDao,
              hoaTrang.kieuToc !== null,
              hoaTrang.coRau !== 'khong',
            )}

            {/* 7 kieu toc & mu lich su v3.0 */}
            {veKieuTocNhanVat(
              hoaTrang.kieuToc,
              doTuoi,
              dir,
              mauChuDao,
              thamSoAnhSang,
            )}

            {/* Phu kien tren dau */}
            {thongTin.phuKien !== 'ao_choang' &&
              thongTin.phuKien !== 'khan_choang' &&
              vePhuKien(
                thongTin.phuKien,
                0,
                0,
                0,
                28,
                dir,
                mauChuDao,
                frame,
                xuong.doTrePhuKien,
                xuong.vanTocThan,
              )}

          </g>

          {/* Vat cam tay (tu dong ve phong bi thu dep mat neu dang trao_thu ma chua chon vatCamTay) */}
          {trangThai.hanhDong === 'trao_thu' &&
          (!trangThai.vatCamTay || trangThai.vatCamTay === 'khong') ? (
            <g
              transform={`translate(${(xuong.diemCamVat.x + 6 * dir).toFixed(1)}, ${(xuong.diemCamVat.y + tayNoiOffsetY - 4).toFixed(1)}) scale(${dir}, 1) rotate(-8)`}
            >
              <rect x={-4} y={-14} width={30} height={21} rx={3} fill="#FEF3C7" stroke="#92400E" strokeWidth={2.4} />
              <path d="M -4 -14 L 11 -2 L 26 -14" fill="none" stroke="#92400E" strokeWidth={2.2} strokeLinejoin="round" />
              <circle cx={11} cy={-2} r={3} fill="#DC2626" />
            </g>
          ) : (
            veVatCamTay(
              trangThai.vatCamTay,
              xuong.diemCamVat.x,
              xuong.diemCamVat.y + tayNoiOffsetY,
              dir,
              frame,
              xuong.gocCangTayPhai,
            )
          )}

          {/* Lop truoc cua tuThe (ban viet, chan giuong, em be om) */}
          {tuThe !== 'mac_ao_khoac' &&
            veLopTuThePhiaTruoc(
              tuThe,
              kieuGhe,
              dir,
              mauNet,
              mauChuDao,
              mauDa,
              frame,
              xuong.hong,
              xuong.diemUonThan,
              xuong.co,
              banTayTraiHieuLuc,
              banTayPhaiHieuLuc,
            )}
        </>
      )}
      </g>

      {/* The ten dien anh toi gian (v4.0): nen toi ban trong suot (khong blur), vach nhan mong dong tong mau nhan vat,
          chi hien ~2.5s khi vao canh / doi nguoi noi roi an muot; luon nam trong vung an toan ngang/doc */}
      {hopTen.text.length > 0 && !anTheTen && doMoTheTen > 0.01 && (
        <g
          transform={`translate(${(viTriTenX + dichTheTen).toFixed(1)}, ${viTriTenY.toFixed(1)})`}
          opacity={Number(doMoTheTen.toFixed(3))}
        >
          <rect
            x={-hopTen.width / 2}
            y={-hopTen.height / 2}
            width={hopTen.width}
            height={hopTen.height}
            rx={4}
            fill="#0E1118"
            fillOpacity={0.74}
          />
          <rect
            x={-hopTen.width / 2}
            y={-hopTen.height / 2}
            width={4}
            height={hopTen.height}
            rx={1.5}
            fill={mauChuDao}
          />
          <line
            x1={-hopTen.width / 2 + 12}
            y1={hopTen.height / 2 - 2}
            x2={-hopTen.width / 2 + 12 + Math.min(46, hopTen.width * 0.3)}
            y2={hopTen.height / 2 - 2}
            stroke={mauChuDao}
            strokeOpacity={0.9}
            strokeWidth={1.6}
          />
          <text
            x={2}
            y={hopTen.fontSize * 0.36}
            textAnchor="middle"
            fill="#F5F1E8"
            fontSize={hopTen.fontSize}
            fontWeight={700}
            letterSpacing={0.6}
            fontFamily="Segoe UI, Arial, sans-serif"
          >
            {hopTen.text}
          </text>
        </g>
      )}

      {/* Bong bong chat hoat hinh ve net muc dong bo truyen tranh 4 kieu (v3.0 + khoa v3.6) */}
      {bongBongHieuLuc && (
        <BongBongChat
          noiDung={bongBongHieuLuc}
          kieu={trangThai.kieuBongBong ?? 'thuong'}
          frameBatDau={frameBatDauThoai}
          nhanVatWorldX={xTong}
          nhanVatWorldY={yTong}
          tiLeNhanVat={tiLeTong}
          dauLocalX={doTuoi === 'so_sinh' ? -20 * dir : xuong.dau.x}
          dauLocalY={doTuoi === 'so_sinh' ? -58 : xuong.dau.y}
          dir={dir}
          banKinhDau={banKinhDau}
          vungMatCanTranh={vungMatCanTranh}
          gioiHanTheGioi={gioiHanBongBong ?? {
            trai: 960 + (34 - 960 - panXCam) / zoomCam,
            phai: 960 + (1886 - 960 - panXCam) / zoomCam,
            tren: 540 + (60 - 540 - panYCam) / zoomCam,
            duoi: 540 + (900 - 540 - panYCam) / zoomCam,
          }}
        />
      )}
    </g>
  );
};
