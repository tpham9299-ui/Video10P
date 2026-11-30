import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import type { BangMau, Canh, ThongTinNhanVat } from '../kieu_dai';
import { BoiCanhHoatHinh } from '../boicanh/BoiCanhHoatHinh';
import {
  chuanHoaBoiCanhTheoNguCanh,
  locDaoCuKhongTrungLap,
  locVatCamTayHopLy,
  trichVanBanNguCanhCanh,
} from '../boicanh/moi_truong_logic';
import { NguoiQueDong } from '../nhanvat/NguoiQueDong';
import { giaiTrangThaiNhanVatTrongCanh } from '../nhanvat/dien_xuat';
import { DaoCu } from '../daocu/DaoCu';
import { MayQuayDong } from '../vfx/MayQuayDong';
import { HieuUngHoatHinh } from '../vfx/HieuUngHoatHinh';

type Props = {
  canh: Canh;
  tieuDeVideo: string;
  /** So frame lui the tieu de (khi canh mo dau trung the ten Hoi 2.8s, v4.0) */
  treTieuDe?: number;
  chuDeVideo: string;
  bangMau: BangMau;
  banDoNhanVat: Record<string, ThongTinNhanVat>;
};

export const CanhMoDau: React.FC<Props> = ({
  canh,
  tieuDeVideo,
  treTieuDe = 0,
  chuDeVideo,
  banDoNhanVat,
}) => {
  const frame = useCurrentFrame();
  const thoiLuong = Math.max(1, canh.denFrame - canh.tuFrame);
  const danhSachNhanVat = giaiTrangThaiNhanVatTrongCanh(canh, frame, thoiLuong).map((nv) =>
    locVatCamTayHopLy(nv, canh),
  );
  // The mo man giay da hien 2.8s dau (84 frame) roi truot/mo bien mat sach se (Clean Cinema UI v3.0)
  // v4.0: lui sau the ten Hoi neu trung thoi diem de 2 lop chu khong bao gio chong len nhau
  const fTieuDe = frame - Math.max(0, treTieuDe);
  const doMoVao = interpolate(fTieuDe, [2, 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const doMoRa = interpolate(fTieuDe, [68, 84], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const doMoTieuDe = doMoVao * doMoRa;
  const dichTieuDeY =
    fTieuDe < 68
      ? interpolate(fTieuDe, [2, 16], [-24, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : interpolate(fTieuDe, [68, 84], [0, -28], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
  const daoCuHienThi = locDaoCuKhongTrungLap(canh.daoCu, danhSachNhanVat, canh);
  const boiCanhHieuLuc = chuanHoaBoiCanhTheoNguCanh(
    canh.boiCanh,
    trichVanBanNguCanhCanh(canh),
  );

  const lopHud =
    doMoTieuDe > 0.01 ? (
      <div
        style={{
          position: 'absolute',
          top: 48,
          left: 60,
          right: 60,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          opacity: doMoTieuDe,
          transform: `translateY(${dichTieuDeY.toFixed(1)}px)`,
          pointerEvents: 'none',
        }}
      >
        {canh.namMoc && (
          <div
            style={{
              padding: '5px 18px',
              borderRadius: 4,
              backgroundColor: '#F2B544',
              color: '#1B1510',
              fontSize: 18,
              fontWeight: 900,
              letterSpacing: 3,
              marginBottom: 10,
            }}
          >
            {canh.namMoc}
          </div>
        )}

        <div
          style={{
            position: 'relative',
            padding: '16px 44px 18px',
            borderRadius: 6,
            // The dien anh Flat Editorial: nen toi ban trong suot (khong blur) + vach nhan mau
            backgroundColor: 'rgba(14, 17, 24, 0.8)',
            borderBottom: '4px solid #F2B544',
            maxWidth: 1320,
            textAlign: 'center',
          }}
        >
          <h1
            style={{
              margin: 0,
              color: '#F7F2E8',
              fontSize: 48,
              fontWeight: 900,
              lineHeight: 1.15,
            }}
          >
            {canh.tieuDeNho ?? tieuDeVideo}
          </h1>
          <p
            style={{
              margin: '8px 0 0',
              color: '#D9D2C3',
              fontSize: 22,
              fontWeight: 600,
            }}
          >
            {canh.phuDeHoi ?? chuDeVideo}
          </p>
        </div>
      </div>
    ) : undefined;

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <MayQuayDong
        camera={canh.camera}
        mayQuay={canh.mayQuay}
        luotThoai={canh.luotThoai}
        daoCu={daoCuHienThi}
        chuyenCanh={canh.chuyenCanh}
        nhanVat={canh.nhanVat}
        thoiLuongCanh={thoiLuong}
        anhSangMoiTruong={canh.anhSangMoiTruong}
        hud={lopHud}
      >
        <BoiCanhHoatHinh
          loai={boiCanhHieuLuc}
          thoiTiet={canh.thoiTiet}
          vatTheXungQuanh={canh.vatTheXungQuanh}
          bienSoXe={canh.bienSoXe}
          nhanVat={canh.nhanVat}
          daoCu={daoCuHienThi}
          anhBoiCanh={canh.anhBoiCanh}
          anhSangMoiTruong={canh.anhSangMoiTruong}
          laKhungTranhDacTa={canh.laKhungTranhDacTa}
          thoiLuongCanh={thoiLuong}
        />

        {!canh.laKhungTranhDacTa && (
          <svg
            width={1920}
            height={1080}
            viewBox="0 0 1920 1080"
            style={{ position: 'absolute', inset: 0 }}
          >
            {daoCuHienThi.map((dc, idx) => (
              <DaoCu key={`${dc.loai}-${idx}`} daoCu={dc} />
            ))}
            {danhSachNhanVat.map((nv, idx) => {
              const tt = banDoNhanVat[nv.id];
              if (!tt) return null;
              return (
                <NguoiQueDong
                  key={`${nv.id}-${idx}`}
                  thongTin={tt}
                  trangThai={nv}
                  tiLe={1.2}
                  thoiLuongCanh={thoiLuong}
                  bienDoAmThanh={canh.bienDoAmThanh}
                  anhSangMoiTruong={canh.anhSangMoiTruong}
                />
              );
            })}
            <HieuUngHoatHinh
              thoiLuongCanh={thoiLuong}
              danhSach={canh.hieuUngHoatHinh}
              nhanVat={danhSachNhanVat}
              tiLeNhanVat={1.2}
            />
          </svg>
        )}
      </MayQuayDong>
    </div>
  );
};
