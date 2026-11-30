import React from 'react';
import { useCurrentFrame } from 'remotion';
import type { BangMau, Canh, NhanVatTrongCanh, ThongTinNhanVat } from '../kieu_dai';
import { BoiCanhHoatHinh } from '../boicanh/BoiCanhHoatHinh';
import {
  chuanHoaBoiCanhTheoNguCanh,
  locDaoCuKhongTrungLap,
  locVatCamTayHopLy,
  trichVanBanNguCanhCanh,
} from '../boicanh/moi_truong_logic';
import { NguoiQueDong } from '../nhanvat/NguoiQueDong';
import {
  giaiTrangThaiNhanVatTrongCanh,
  type TrangThaiNhanVatDaGiai,
} from '../nhanvat/dien_xuat';
import { ID_MASCOT_KENH } from '../nhanvat/mascot_kenh';
import { DaoCu } from '../daocu/DaoCu';
import { HieuUngHoatHinh } from '../vfx/HieuUngHoatHinh';
import { LopCauHoiTuongTac } from './LopCauHoiTuongTac';
import { bocCucChiaDoiManHinh, type NuaKhungChiaDoi } from './tuong_tac';
import { kepGiaTri, noiSuy, springTatDinh } from '../xuong/duong_cong';

type Props = {
  canh: Canh;
  bangMau: BangMau;
  banDoNhanVat: Record<string, ThongTinNhanVat>;
};

const TI_LE_NHAN_VAT_CHIA_DOI = 1.3;

/**
 * Canh chia doi man hinh (gocQuay = "chia_doi_man_hinh") - Flat Editorial v4.0:
 * - Moi nua 960px la mot <svg> doc lap co <clipPath> rieng (chuan 50/50), boi canh/dao cu/nhan vat
 *   chi ve trong nua cua minh -> khong con dao cu (tach tra...) lo lung o mep cat.
 * - 2 nhan vat KHAC NHAU khoa cung vao tam moi nua (480 / 1440); neu canh chi co 1 nhan vat,
 *   nua con lai tu dong dua Mascot dan chuyen (hoac nhan vat khac) vao lang nghe -> het nua trong tron.
 * - Bong bong thoai bi gioi han trong nua khung cua nguoi noi, tu xuong dong / co chu -> khong cut chu.
 */
export const CanhChiaDoiManHinh: React.FC<Props> = ({
  canh,
  bangMau,
  banDoNhanVat,
}) => {
  const frame = useCurrentFrame();
  const thoiLuong = Math.max(1, canh.denFrame - canh.tuFrame);
  const tatCaNhanVat = giaiTrangThaiNhanVatTrongCanh(canh, frame, thoiLuong).map((nv) =>
    locVatCamTayHopLy(nv, canh),
  );

  // Nhan vat bo sung khi canh chi co 1 nguoi: uu tien Mascot kenh, sau do nhan vat khac trong tap
  const idDaCo = new Set(tatCaNhanVat.map((nv) => nv.id));
  const idBoSung =
    tatCaNhanVat.length >= 2
      ? undefined
      : [ID_MASCOT_KENH, ...Object.keys(banDoNhanVat)].find((id) => banDoNhanVat[id] && !idDaCo.has(id));
  const nhanVatBoSung: TrangThaiNhanVatDaGiai | undefined =
    idBoSung !== undefined
      ? {
          id: idBoSung,
          x: 1440,
          y: 820,
          huong: 'trai',
          hanhDong: 'gat_gu_dong_tinh',
          bieuCam: 'tinh_quai',
          dangNoi: false,
          frameBatDauThoai: 0,
          nhinThangOngKinh: false,
          lechNhinX: 0,
          lechNhinY: 0,
        }
      : undefined;

  const boCuc = bocCucChiaDoiManHinh<TrangThaiNhanVatDaGiai>(
    nhanVatBoSung ? [...tatCaNhanVat, nhanVatBoSung] : tatCaNhanVat,
  );
  const boiCanhHieuLuc = chuanHoaBoiCanhTheoNguCanh(
    canh.boiCanh,
    trichVanBanNguCanhCanh(canh),
  );

  const traiDangNoi = boCuc.trai.nhanVat.some((nv) => Boolean(nv.dangNoi));
  const phaiDangNoi = boCuc.phai.nhanVat.some((nv) => Boolean(nv.dangNoi));
  const batTuDongFocus = Boolean(canh.mayQuay?.tuDongFocusNguoiNoi);

  const vaoKhung = kepGiaTri(springTatDinh(frame, 13, 190), 0, 1);
  const daoCuHopLe = locDaoCuKhongTrungLap(canh.daoCu, tatCaNhanVat, canh);
  const danhSachCanTrongNua = (canh.nhanVat ?? []) as NhanVatTrongCanh[];

  const veNuaManHinh = (nua: NuaKhungChiaDoi<TrangThaiNhanVatDaGiai>, laBenTrai: boolean, dangNoiBenNay: boolean) => {
    const xTrai = laBenTrai ? 0 : 960;
    const zoomNua =
      batTuDongFocus && dangNoiBenNay && !(laBenTrai ? phaiDangNoi : traiDangNoi)
        ? noiSuy(1, 1.06, vaoKhung)
        : 1;
    // Dao cu chi giu lai neu nam tron trong nua nay, cach mep cat >= 120px (khong lo lung o mep)
    const daoCuNua = daoCuHopLe.filter((dc) => dc.x >= xTrai + 120 && dc.x <= xTrai + 840);
    const hieuUngNua = (canh.hieuUngHoatHinh ?? []).filter((hu) =>
      laBenTrai ? hu.x < 960 : hu.x >= 960,
    );
    const idClip = `chia-doi-${canh.id}-${laBenTrai ? 'trai' : 'phai'}`;
    const gioiHanBongBong = { trai: xTrai + 36, phai: xTrai + 924, tren: 64, duoi: 880 };

    return (
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: xTrai,
          width: 960,
          overflow: 'hidden',
          clipPath: 'inset(0px 0px 0px 0px)',
        }}
      >
        {/* Boi canh: dich the gioi 1920 sao cho nua nay hien dung vung cua minh */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: -xTrai,
            width: 1920,
            height: 1080,
            transformOrigin: `${xTrai + 480}px 560px`,
            transform: `scale(${zoomNua.toFixed(4)})`,
          }}
        >
          <BoiCanhHoatHinh
            loai={boiCanhHieuLuc}
            thoiTiet={canh.thoiTiet}
            vatTheXungQuanh={canh.vatTheXungQuanh}
            bienSoXe={canh.bienSoXe}
            nhanVat={danhSachCanTrongNua}
            daoCu={daoCuNua}
            anhBoiCanh={canh.anhBoiCanh}
            anhSangMoiTruong={canh.anhSangMoiTruong}
            thoiLuongCanh={thoiLuong}
          />
          <svg
            width={1920}
            height={1080}
            viewBox="0 0 1920 1080"
            style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}
          >
            <defs>
              <clipPath id={idClip}>
                <rect x={xTrai} y={0} width={960} height={1080} />
              </clipPath>
            </defs>
            <g clipPath={`url(#${idClip})`}>
              {daoCuNua.map((dc, idx) => (
                <DaoCu key={`dc-${laBenTrai ? 'L' : 'R'}-${idx}`} daoCu={dc} />
              ))}
              {nua.nhanVat.map((nv, idx) => {
                const tt = banDoNhanVat[nv.id];
                if (!tt) return null;
                return (
                  <NguoiQueDong
                    key={`${nv.id}-${idx}`}
                    thongTin={tt}
                    trangThai={{ ...nv, x: nua.viTriX[idx], diChuyenDenX: undefined }}
                    tiLe={TI_LE_NHAN_VAT_CHIA_DOI}
                    thoiLuongCanh={thoiLuong}
                    bienDoAmThanh={canh.bienDoAmThanh}
                    anhSangMoiTruong={canh.anhSangMoiTruong}
                    gioiHanBongBong={gioiHanBongBong}
                  />
                );
              })}
              <HieuUngHoatHinh
                thoiLuongCanh={thoiLuong}
                danhSach={hieuUngNua}
                nhanVat={nua.nhanVat.map((nv, idx) => ({ ...nv, x: nua.viTriX[idx], diChuyenDenX: undefined }))}
                tiLeNhanVat={TI_LE_NHAN_VAT_CHIA_DOI}
              />
            </g>
          </svg>
        </div>
        {/* Vien sang khi den luot noi (tu dong focus) */}
        {batTuDongFocus && dangNoiBenNay && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              boxSizing: 'border-box',
              border: `5px solid ${bangMau.nhanManh || '#F2B544'}`,
              pointerEvents: 'none',
            }}
          />
        )}
      </div>
    );
  };

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', backgroundColor: '#0E1118' }}>
      {veNuaManHinh(boCuc.trai, true, traiDangNoi)}
      {veNuaManHinh(boCuc.phai, false, phaiDangNoi)}

      {/* Vach chia toi gian o giua (x = 960) */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 957,
          width: 6,
          backgroundColor: '#0E1118',
          boxShadow: `inset 0 0 0 1.5px ${bangMau.nhanManh || '#F2B544'}`,
          pointerEvents: 'none',
          zIndex: 18,
          transform: `scaleY(${vaoKhung.toFixed(3)})`,
          transformOrigin: 'center center',
        }}
      />

      {canh.cauHoiTuongTac && (
        <LopCauHoiTuongTac
          cauHoi={canh.cauHoiTuongTac}
          bangMau={bangMau}
          thoiLuongCanh={thoiLuong}
        />
      )}
    </div>
  );
};
