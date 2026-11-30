import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import type { BangMau, Canh, NhanVatTrongCanh, ThongTinNhanVat } from '../kieu_dai';
import { BoiCanhHoatHinh } from '../boicanh/BoiCanhHoatHinh';
import {
  chuanHoaBoiCanhTheoNguCanh,
  locDaoCuKhongTrungLap,
  trichVanBanNguCanhCanh,
} from '../boicanh/moi_truong_logic';
import { NguoiQueDong } from '../nhanvat/NguoiQueDong';
import { giaiTrangThaiNhanVatTrongCanh } from '../nhanvat/dien_xuat';
import { DaoCu } from '../daocu/DaoCu';
import { MayQuayDong } from '../vfx/MayQuayDong';
import { HieuUngHoatHinh } from '../vfx/HieuUngHoatHinh';
import {
  lamSachChuDeEndScreen,
  VUNG_END_SCREEN_YOUTUBE,
} from './ke_chuyen_v35_logic';

type Props = {
  canh: Canh;
  tieuDeVideo: string;
  bangMau: BangMau;
  banDoNhanVat: Record<string, ThongTinNhanVat>;
  /** Ho so Mascot kenh xuat hien giua 2 khung End-Screen 15s cuoi (v3.5) */
  mascot?: ThongTinNhanVat | null;
  /** Chi bat banner & khung End-Screen YouTube o canh cuoi cung cua hoi cuoi cung toan tap */
  hienBannerKetThuc?: boolean;
};

/**
 * CanhKet (v3.5):
 * - Giu nguyen tuong thich nguoc khi hienBannerKetThuc=false
 * - Khi hienBannerKetThuc=true (15s cuoi toan tap): chua san 2 khung vien 16:9 dung vung chuan
 *   YouTube End-Screen (goc trai & phai), dat Mascot o giua ra hieu moi khan gia xem tap tiep theo.
 * - Tat dinh 100%, khong dung hieu ung mo hay ngau nhien.
 */
export const CanhKet: React.FC<Props> = ({
  canh,
  tieuDeVideo,
  bangMau,
  banDoNhanVat,
  mascot,
  hienBannerKetThuc = false,
}) => {
  const frame = useCurrentFrame();
  const thoiLuong = Math.max(1, canh.denFrame - canh.tuFrame);
  const danhSachGoc = giaiTrangThaiNhanVatTrongCanh(canh, frame, thoiLuong);
  const doMo = interpolate(frame, [0, 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const daoCuHienThi = locDaoCuKhongTrungLap(canh.daoCu, canh.nhanVat, canh);
  const boiCanhHieuLuc = chuanHoaBoiCanhTheoNguCanh(
    canh.boiCanh,
    trichVanBanNguCanhCanh(canh),
  );

  const nhipMuiTen = Math.sin(frame * 0.16) * 8;
  const { khungTrai, khungPhai, vungMascotGiua } = VUNG_END_SCREEN_YOUTUBE;
  const nhanTrai = lamSachChuDeEndScreen(
    canh.endScreen?.khungTraiNhan,
    tieuDeVideo,
    'STORY MATH • TẬP TIẾP THEO',
  );
  const nhanPhai = lamSachChuDeEndScreen(
    canh.endScreen?.khungPhaiNhan,
    tieuDeVideo,
    'STORY MATH • DANH SÁCH PHÁT',
  );
  const loiDanXemTiep = lamSachChuDeEndScreen(
    canh.endScreen?.loiDanXemTiep,
    tieuDeVideo,
    'Khám phá thêm những câu chuyện Toán học kỳ thú trên kênh Story Math!',
  );

  // O che do End-Screen: uu tien Mascot dung giua khung hinh (x=960) de khong bi 2 khung End-Screen che mat
  const danhSachNhanVat: NhanVatTrongCanh[] = (() => {
    if (!hienBannerKetThuc) {
      return danhSachGoc;
    }
    const coMascotTrongCanh = mascot && danhSachGoc.some((nv) => nv.id === mascot.id);
    if (mascot && !coMascotTrongCanh) {
      return [
        {
          id: mascot.id,
          x: vungMascotGiua.x,
          y: vungMascotGiua.y,
          huong: 'phai',
          hanhDong: 'quay_nhin_khan_gia',
          bieuCam: 'vui_tuoi',
          vatCamTay: 'cuon_giay',
          dangNoi: true,
        },
      ];
    }
    if (danhSachGoc.length > 0) {
      return [
        {
          ...danhSachGoc[0],
          x: vungMascotGiua.x,
          y: vungMascotGiua.y,
          diChuyenDenX: undefined,
          hanhDong: 'quay_nhin_khan_gia',
        },
      ];
    }
    return danhSachGoc;
  })();

  // Uu tien ho so Mascot da khai bao trong danhSachNhanVat cua tap (dong bo mau ao voi moi canh khac),
  // chi dung ho so Mascot mac dinh cua kenh khi tap khong khai bao (v3.6.1: chong doi mau Mascot o End-Screen)
  const banDoHieuLuc: Record<string, ThongTinNhanVat> = mascot
    ? { ...banDoNhanVat, [mascot.id]: banDoNhanVat[mascot.id] ?? mascot }
    : banDoNhanVat;

  const lopHud = (
    <>
      {(hienBannerKetThuc || canh.tieuDeNho) && (
        <div
          style={{
            position: 'absolute',
            top: 42,
            left: 72,
            right: 72,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            opacity: doMo,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              padding: '16px 40px',
              borderRadius: 20,
              backgroundColor: 'rgba(15, 23, 42, 0.92)',
              border: `3.5px solid ${bangMau.nhanManh}`,
              textAlign: 'center',
              maxWidth: 1360,
              boxShadow: '7px 7px 0px rgba(15, 23, 42, 0.5)',
            }}
          >
            {hienBannerKetThuc && (
              <div
                style={{
                  color: bangMau.nhanManh,
                  fontSize: 19,
                  fontWeight: 900,
                  letterSpacing: 1.8,
                  marginBottom: 6,
                  textTransform: 'uppercase',
                }}
              >
                Cảm ơn bạn đã theo dõi!
              </div>
            )}
            <div
              style={{
                color: '#FFFFFF',
                fontSize: 40,
                fontWeight: 900,
                lineHeight: 1.18,
              }}
            >
              {canh.tieuDeNho ?? tieuDeVideo}
            </div>
            {hienBannerKetThuc && (
              <div
                style={{
                  marginTop: 8,
                  color: '#FEF08A',
                  fontSize: 22,
                  fontWeight: 700,
                }}
              >
                {loiDanXemTiep}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2 khung vien chuan YouTube End-Screen (trai & phai 16:9) — KHONG blur */}
      {hienBannerKetThuc && (
        <div style={{ position: 'absolute', inset: 0, opacity: doMo, pointerEvents: 'none' }}>
          {/* Khung End-Screen ben trai */}
          <div
            style={{
              position: 'absolute',
              left: khungTrai.x,
              top: khungTrai.y,
              width: khungTrai.width,
              height: khungTrai.height,
              borderRadius: 20,
              border: `5px solid ${bangMau.nhanManh}`,
              backgroundColor: 'rgba(15, 23, 42, 0.52)',
              boxShadow: '8px 8px 0px rgba(15, 23, 42, 0.55)',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: 18,
            }}
          >
            <div
              style={{
                alignSelf: 'flex-start',
                backgroundColor: bangMau.nhanManh,
                color: '#1A1A1A',
                border: '2.5px solid #1A1A1A',
                borderRadius: 10,
                padding: '5px 14px',
                fontSize: 18,
                fontWeight: 900,
                letterSpacing: 0.8,
              }}
            >
              {nhanTrai}
            </div>
            {/* Hoa van mo nut Play (khong chu) - phan tu YouTube se phu len, khong lo chu gia lap quanh vien */}
            <svg
              width={140}
              height={96}
              viewBox="0 0 140 96"
              style={{ alignSelf: 'center', marginBottom: 40, opacity: 0.32 }}
            >
              <rect x={4} y={4} width={132} height={88} rx={22} fill="none" stroke="rgb(254, 240, 138)" strokeWidth={5} strokeDasharray="12 9" />
              <polygon points="56,28 56,68 90,48" fill="rgb(254, 240, 138)" />
            </svg>
          </div>

          {/* Khung End-Screen ben phai */}
          <div
            style={{
              position: 'absolute',
              left: khungPhai.x,
              top: khungPhai.y,
              width: khungPhai.width,
              height: khungPhai.height,
              borderRadius: 20,
              border: `5px solid ${bangMau.nhanManh}`,
              backgroundColor: 'rgba(15, 23, 42, 0.52)',
              boxShadow: '8px 8px 0px rgba(15, 23, 42, 0.55)',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: 18,
            }}
          >
            <div
              style={{
                alignSelf: 'flex-end',
                backgroundColor: '#38BDF8',
                color: '#0F172A',
                border: '2.5px solid #1A1A1A',
                borderRadius: 10,
                padding: '5px 14px',
                fontSize: 18,
                fontWeight: 900,
                letterSpacing: 0.8,
              }}
            >
              {nhanPhai}
            </div>
            {/* Hoa van mo nut Play (khong chu) - phan tu YouTube se phu len, khong lo chu gia lap quanh vien */}
            <svg
              width={140}
              height={96}
              viewBox="0 0 140 96"
              style={{ alignSelf: 'center', marginBottom: 40, opacity: 0.32 }}
            >
              <rect x={4} y={4} width={132} height={88} rx={22} fill="none" stroke="rgb(186, 230, 253)" strokeWidth={5} strokeDasharray="12 9" />
              <polygon points="56,28 56,68 90,48" fill="rgb(186, 230, 253)" />
            </svg>
          </div>

          {/* 2 mui ten dan huong nhe tu Mascot o giua sang 2 khung End-Screen */}
          <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
            <g transform={`translate(${(685 - nhipMuiTen).toFixed(1)}, 470)`}>
              <polygon points="48,-20 0,0 48,20 38,0" fill={bangMau.nhanManh} stroke="#1A1A1A" strokeWidth={3} />
            </g>
            <g transform={`translate(${(1187 + nhipMuiTen).toFixed(1)}, 470)`}>
              <polygon points="0,-20 48,0 0,20 10,0" fill="#38BDF8" stroke="#1A1A1A" strokeWidth={3} />
            </g>
          </svg>
        </div>
      )}
    </>
  );

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <MayQuayDong
        camera={hienBannerKetThuc ? { kieu: 'tinh', zoom: 1, panX: 0, panY: 0 } : canh.camera}
        mayQuay={hienBannerKetThuc ? { gocQuay: 'toan_canh', doPhong: 1 } : canh.mayQuay}
        luotThoai={canh.luotThoai}
        daoCu={daoCuHienThi}
        chuyenCanh={canh.chuyenCanh}
        nhanVat={danhSachNhanVat}
        thoiLuongCanh={thoiLuong}
        anhSangMoiTruong={canh.anhSangMoiTruong}
        hud={lopHud}
      >
        <BoiCanhHoatHinh
          loai={boiCanhHieuLuc}
          thoiTiet={canh.thoiTiet}
          vatTheXungQuanh={canh.vatTheXungQuanh}
          bienSoXe={canh.bienSoXe}
          nhanVat={danhSachNhanVat}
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
              const tt = banDoHieuLuc[nv.id];
              if (!tt) return null;
              return (
                <NguoiQueDong
                  key={`${nv.id}-${idx}`}
                  thongTin={tt}
                  trangThai={nv}
                  tiLe={1.25}
                  thoiLuongCanh={thoiLuong}
                  bienDoAmThanh={canh.bienDoAmThanh}
                  nhinThangOngKinh={hienBannerKetThuc}
                  anhSangMoiTruong={canh.anhSangMoiTruong}
                />
              );
            })}
            <HieuUngHoatHinh
              thoiLuongCanh={thoiLuong}
              danhSach={canh.hieuUngHoatHinh}
              nhanVat={danhSachNhanVat}
              tiLeNhanVat={1.25}
            />
          </svg>
        )}
      </MayQuayDong>
    </div>
  );
};
