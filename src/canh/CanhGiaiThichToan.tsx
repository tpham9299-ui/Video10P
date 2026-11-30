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
import { CongThucMath } from '../daocu/CongThucMath';
import { MinhHoaToan } from '../daocu/MinhHoaToan';
import { MayQuayDong } from '../vfx/MayQuayDong';
import { HieuUngHoatHinh } from '../vfx/HieuUngHoatHinh';
import { LopCauHoiTuongTac } from './LopCauHoiTuongTac';
import {
  coDuLieuMinhHoaHopLe,
  trichTuKhoaSoDoTuLoiThoai,
  layDanhSachBuocSuyLuan,
} from '../daocu/minh_hoa_hop_le';

/**
 * Hinh hoc phan trang tri tat dinh 100% theo frame (v3.6.1): vong tron + da giac doi xung + mui ten xoay
 * ve dan bang strokeDashoffset, lap day khoang trong bang khi minh hoa qua mong (<= 2 buoc).
 */
const HinhHocPhanTrangTri: React.FC<{
  frame: number;
  mauPhan: string;
  mauNhan: string;
  soDinh: number;
}> = ({ frame, mauPhan, mauNhan, soDinh }) => {
  const n = Math.max(3, Math.min(8, soDinh));
  const cx = 210;
  const cy = 120;
  const r = 92;
  const veDan = (tre: number, doDai: number) => {
    const t = Math.max(0, Math.min(1, (frame - tre) / 26));
    return { strokeDasharray: doDai, strokeDashoffset: doDai * (1 - t) };
  };
  const dinh = Array.from({ length: n }).map((_, i) => {
    const goc = -Math.PI / 2 + (i / n) * Math.PI * 2;
    return { x: cx + Math.cos(goc) * r, y: cy + Math.sin(goc) * r };
  });
  const daGiac = dinh.map((d) => `${d.x.toFixed(1)},${d.y.toFixed(1)}`).join(' ');
  const xoay = (frame * 0.6) % 360;
  return (
    <svg width="100%" height="100%" viewBox="0 0 420 240" preserveAspectRatio="xMidYMid meet">
      {/* Truc doi xung net dut */}
      {dinh.map((d, i) => (
        <line
          key={`truc-${i}`}
          x1={cx}
          y1={cy}
          x2={d.x.toFixed(1)}
          y2={d.y.toFixed(1)}
          stroke={mauPhan}
          strokeOpacity={0.35}
          strokeWidth={2}
          strokeDasharray="6 7"
        />
      ))}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke={mauPhan}
        strokeOpacity={0.75}
        strokeWidth={3.5}
        style={veDan(4, 2 * Math.PI * r)}
      />
      <polygon
        points={daGiac}
        fill="none"
        stroke={mauNhan}
        strokeWidth={4}
        strokeLinejoin="round"
        style={veDan(12, 2 * Math.PI * r)}
      />
      {dinh.map((d, i) => (
        <circle
          key={`dinh-${i}`}
          cx={d.x.toFixed(1)}
          cy={d.y.toFixed(1)}
          r={7}
          fill={i === 0 ? mauNhan : mauPhan}
          opacity={Math.max(0, Math.min(1, (frame - 18 - i * 3) / 8))}
        />
      ))}
      {/* Mui ten xoay quanh tam: bieu tuong phep doi xung */}
      <g transform={`rotate(${xoay.toFixed(1)}, ${cx}, ${cy})`}>
        <path
          d={`M ${cx + r + 18} ${cy} A ${r + 18} ${r + 18} 0 0 1 ${cx} ${cy + r + 18}`}
          fill="none"
          stroke={mauNhan}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
        <polygon
          points={`${cx - 2},${cy + r + 8} ${cx - 2},${cy + r + 28} ${cx - 18},${cy + r + 18}`}
          fill={mauNhan}
        />
      </g>
      {/* Ky hieu phan nho goc phai */}
      <path
        d="M 336 60 q 18 -26 36 0 t 36 0"
        fill="none"
        stroke={mauPhan}
        strokeOpacity={0.7}
        strokeWidth={3}
        strokeLinecap="round"
        style={veDan(20, 90)}
      />
      <path
        d="M 350 170 h 44 M 372 148 v 44"
        stroke={mauPhan}
        strokeOpacity={0.6}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
    </svg>
  );
};

type Props = {
  canh: Canh;
  bangMau: BangMau;
  banDoNhanVat: Record<string, ThongTinNhanVat>;
};

/**
 * So do khoi tu khoa rut gon tu loi thoai (v4.0): hien khi canh chua co cong thuc KaTeX
 * de bang xanh / cuon giay KHONG BAO GIO trong tron. Cac o hien lan luot noi bang mui ten phan.
 */
const SoDoTuKhoaTrenBang: React.FC<{
  tuKhoa: string[];
  frame: number;
  bangPhan: boolean;
}> = ({ tuKhoa, frame, bangPhan }) => {
  const mauChu = bangPhan ? '#F7F3E6' : '#2A1F1A';
  const mauVien = bangPhan ? 'rgba(247, 243, 230, 0.75)' : '#5B4636';
  const mauNhan = bangPhan ? '#FDE68A' : '#B45309';
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'nowrap',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 14,
        padding: '10px 6px',
      }}
    >
      {tuKhoa.map((tk, idx) => {
        const hien = interpolate(frame, [8 + idx * 16, 22 + idx * 16], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const laCuoi = idx === tuKhoa.length - 1;
        return (
          <React.Fragment key={`sdtk-${idx}`}>
            <div
              style={{
                opacity: hien,
                transform: `translateY(${((1 - hien) * 16).toFixed(1)}px)`,
                flex: '1 1 0',
                minWidth: 180,
                maxWidth: 380,
                padding: '18px 24px',
                borderRadius: 16,
                border: `3px ${idx === 0 ? 'solid' : 'dashed'} ${idx === 0 ? mauNhan : mauVien}`,
                backgroundColor: bangPhan ? 'rgba(9, 43, 25, 0.55)' : 'rgba(255, 253, 247, 0.92)',
                color: idx === 0 ? mauNhan : mauChu,
                fontSize: 30,
                fontWeight: 800,
                lineHeight: 1.25,
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 15, fontWeight: 900, letterSpacing: 2, opacity: 0.75, marginBottom: 6 }}>
                {idx === 0 ? 'Ý CHÍNH' : `BƯỚC ${idx}`}
              </div>
              {tk}
            </div>
            {!laCuoi && (
              <svg width={54} height={30} viewBox="0 0 54 30" style={{ opacity: hien, flexShrink: 0 }}>
                <path d="M 4 15 L 42 15" stroke={mauVien} strokeWidth={4} strokeLinecap="round" />
                <path d="M 32 5 L 48 15 L 32 25" fill="none" stroke={mauVien} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

/**
 * San khau giang Toan hai hoa voi phim hoat hinh (v0.2):
 * - Boi canh lop hoc bang xanh am ap
 * - Ben trai (~25%): nhan vat dung tren san go chi bang, hieu ung hoat hinh (bong den nay so...)
 * - Ben phai (~72%): bang xanh vien go chua cong thuc KaTeX tuan tu + MinhHoaToan dong
 */
export const CanhGiaiThichToan: React.FC<Props> = ({
  canh,
  bangMau,
  banDoNhanVat,
}) => {
  const frame = useCurrentFrame();
  const thoiLuong = Math.max(1, canh.denFrame - canh.tuFrame);
  const danhSachNhanVat = giaiTrangThaiNhanVatTrongCanh(canh, frame, thoiLuong).map((nv) =>
    locVatCamTayHopLy(nv, canh),
  );
  const danhSachCongThuc = canh.congThucLatex ?? [];

  let chiSoDangDoc = -1;
  for (let i = 0; i < danhSachCongThuc.length; i++) {
    const moc = danhSachCongThuc[i].tuFrame ?? i * 24;
    if (frame >= moc) {
      chiSoDangDoc = i;
    }
  }

  const coMinhHoa = coDuLieuMinhHoaHopLe(canh.minhHoaToan);
  // Minh hoa "mong" (chuoi_suy_luan <= 2 buoc) khong du lap day nua bang -> chuyen bo cuc 1 cot (v3.6.1)
  const buocMinhHoa =
    canh.minhHoaToan?.loai === 'chuoi_suy_luan'
      ? layDanhSachBuocSuyLuan(canh.minhHoaToan.thamSo)
      : [];
  const minhHoaMong =
    coMinhHoa && canh.minhHoaToan?.loai === 'chuoi_suy_luan' && buocMinhHoa.length <= 2;
  const hienMinhHoaPhai = coMinhHoa && !minhHoaMong;
  const congThucIt = danhSachCongThuc.length <= 2;
  // v4.0: chua co cong thuc & khong co minh hoa lon -> tu dung so do tu khoa tu loi thoai (cam bang trong)
  const tuKhoaSoDo =
    danhSachCongThuc.length === 0 && !hienMinhHoaPhai
      ? trichTuKhoaSoDoTuLoiThoai(
          [canh.loiThoai, ...(canh.phuDe ?? [])].filter(Boolean).join('. '),
          buocMinhHoa.length > 0 ? 3 : 4,
        )
      : [];
  const hienKhayTrangTri = !hienMinhHoaPhai && congThucIt;
  const daoCuHienThi = locDaoCuKhongTrungLap(canh.daoCu, danhSachNhanVat, canh);
  const boiCanhHieuLuc = chuanHoaBoiCanhTheoNguCanh(
    canh.boiCanh,
    trichVanBanNguCanhCanh(canh),
  );

  // Chon phong cach bang phan khung go (lop hoc / giang duong) hoac cuon giay da co mo ra (boi canh lich su/ngoai troi)
  const dungBangPhanGo =
    canh.boiCanh === 'lop_hoc_bang_xanh' ||
    canh.boiCanh === 'giang_duong_dai_hoc' ||
    canh.boiCanh === 'giang_duong_hien_dai';
  const moCuon = interpolate(frame, [0, 14], [0.92, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Cam hien thi "GOC BINH LUAN" tren bo cuc giang_toan de tranh de chu len bang Toan
  const lopHud = (
    <>
      {canh.cauHoiTuongTac && (
        <LopCauHoiTuongTac
          cauHoi={canh.cauHoiTuongTac}
          bangMau={bangMau}
          thoiLuongCanh={thoiLuong}
        />
      )}
    </>
  );

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      {/* Khoa zoom camera o 1.0x trong canh giang_toan de bang xanh + do thi luon nam gon 100% trong khung 1920x1080 */}
      <MayQuayDong
        camera={{ kieu: 'tinh', zoom: 1, panX: 0, panY: 0 }}
        mayQuay={{ gocQuay: 'toan_canh', doPhong: 1 }}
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
          thoiLuongCanh={thoiLuong}
        />

        {/* Bang phan khung go hoac cuon giay da co mo ra dat gon ben canh nhan vat (Clean Cinema v3.0, khong tran khung) */}
        <div
          style={{
            position: 'absolute',
            top: 68,
            left: 468,
            right: 48,
            bottom: 146,
            borderRadius: dungBangPhanGo ? 18 : 14,
            backgroundColor: dungBangPhanGo ? '#134429' : '#FAF2DC',
            border: dungBangPhanGo ? '11px solid #78350F' : '4px solid #1A1A1A',
            boxShadow: dungBangPhanGo
              ? '0 10px 0 #451A03, inset 0 0 0 3px #1A1A1A'
              : '8px 8px 0px rgba(26, 26, 26, 0.36)',
            padding: dungBangPhanGo ? '18px 24px 24px' : '24px 30px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            boxSizing: 'border-box',
            overflow: 'hidden',
            transform: `scale(${moCuon.toFixed(3)})`,
            transformOrigin: 'center center',
          }}
        >
          {/* Thanh cuon go tren/duoi cho cuon giay da co, hoac thanh dung phan cho bang phan */}
          {!dungBangPhanGo ? (
            <>
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 11,
                  backgroundColor: '#92400E',
                  borderBottom: '2.5px solid #1A1A1A',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: 11,
                  backgroundColor: '#92400E',
                  borderTop: '2.5px solid #1A1A1A',
                }}
              />
            </>
          ) : (
            <div
              style={{
                position: 'absolute',
                bottom: 0,
                left: 60,
                right: 60,
                height: 8,
                backgroundColor: '#B45309',
                borderTop: '2px solid #1A1A1A',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                paddingLeft: 24,
              }}
            >
              <div style={{ width: 32, height: 5, borderRadius: 2, backgroundColor: '#F8FAFC' }} />
              <div style={{ width: 24, height: 5, borderRadius: 2, backgroundColor: '#FEF08A' }} />
            </div>
          )}

          {/* Tieu de bang phan / cuon giay da */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: dungBangPhanGo
                ? '2.5px dashed rgba(254, 249, 195, 0.35)'
                : '2.5px dashed rgba(146, 64, 14, 0.35)',
              paddingBottom: 10,
              gap: 16,
            }}
          >
            <div
              style={{
                color: dungBangPhanGo ? '#FEF08A' : '#1A1A1A',
                fontSize: 31,
                fontWeight: 900,
              }}
            >
              {canh.tieuDeNho ?? 'Bảng Giải Thích Toán Học'}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
              {danhSachCongThuc.length > 0 && (
                <div
                  style={{
                    padding: '4px 14px',
                    borderRadius: 999,
                    backgroundColor: dungBangPhanGo ? '#FEF08A' : '#1A1A1A',
                    color: dungBangPhanGo ? '#14532D' : '#FAF2DC',
                    fontSize: 15,
                    fontWeight: 900,
                  }}
                >
                  Bước {Math.max(1, chiSoDangDoc + 1)} / {danhSachCongThuc.length}
                </div>
              )}
              {canh.namMoc && (
                <div
                  style={{
                    color: dungBangPhanGo ? '#BBF7D0' : '#92400E',
                    fontSize: 18,
                    fontWeight: 800,
                  }}
                >
                  {canh.namMoc}
                </div>
              )}
            </div>
          </div>

          {/* Than bang: Cong thuc KaTeX (trai) + MinhHoaToan dong (phai) */}
          <div
            style={{
              display: 'flex',
              flex: 1,
              minHeight: 0,
              minWidth: 0,
              gap: 18,
              alignItems: 'stretch',
            }}
          >
            <div
              style={{
                flex: hienMinhHoaPhai ? '1 1 51%' : '1 1 100%',
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                justifyContent: 'center',
                overflow: 'hidden',
              }}
            >
              {tuKhoaSoDo.length > 0 && (
                <SoDoTuKhoaTrenBang tuKhoa={tuKhoaSoDo} frame={frame} bangPhan={dungBangPhanGo} />
              )}
              {danhSachCongThuc.map((ct, idx) => {
                const batDau = ct.tuFrame ?? idx * 24;
                const doMo = interpolate(frame, [batDau, batDau + 12], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                });
                const dichX = interpolate(frame, [batDau, batDau + 12], [20, 0], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                });
                const dangDoc = idx === chiSoDangDoc;
                const daQua = idx < chiSoDangDoc;
                const mauHighlight = dungBangPhanGo
                  ? ct.noiBat
                    ? '#FDE047'
                    : '#7DD3FC'
                  : ct.noiBat
                    ? '#B45309'
                    : '#1D4ED8';

                return (
                  <div
                    key={`${ct.latex}-${idx}`}
                    style={{
                      position: 'relative',
                      opacity: doMo * (daQua ? 0.86 : 1),
                      transform: `translateX(${dichX}px)`,
                      padding: '12px 18px 12px 24px',
                      borderRadius: 12,
                      backgroundColor: dungBangPhanGo
                        ? dangDoc
                          ? ct.noiBat
                            ? 'rgba(250, 204, 21, 0.22)'
                            : 'rgba(125, 211, 252, 0.16)'
                          : 'rgba(9, 43, 25, 0.72)'
                        : dangDoc
                          ? 'rgba(251, 191, 36, 0.24)'
                          : 'rgba(255, 253, 247, 0.88)',
                      border: dangDoc
                        ? `2.5px solid ${mauHighlight}`
                        : dungBangPhanGo
                          ? '1.5px solid rgba(255, 255, 255, 0.18)'
                          : '1.8px solid rgba(26, 26, 26, 0.28)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        bottom: 0,
                        left: 0,
                        width: dangDoc ? 7 : 3,
                        backgroundColor: dangDoc
                          ? mauHighlight
                          : dungBangPhanGo
                            ? 'rgba(187, 247, 208, 0.4)'
                            : 'rgba(146, 64, 14, 0.4)',
                      }}
                    />

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 4,
                      }}
                    >
                      {ct.nhan && (
                        <div
                          style={{
                            color: dungBangPhanGo
                              ? dangDoc
                                ? ct.noiBat
                                  ? '#FEF08A'
                                  : '#BAE6FD'
                                : '#BBF7D0'
                              : '#78350F',
                            fontSize: 18,
                            fontWeight: 700,
                          }}
                        >
                          {ct.nhan}
                        </div>
                      )}
                      {dangDoc && (
                        <div
                          style={{
                            padding: '2px 10px',
                            borderRadius: 999,
                            backgroundColor: mauHighlight,
                            color: dungBangPhanGo ? '#14532D' : '#FFFDF7',
                            fontSize: 12,
                            fontWeight: 900,
                            letterSpacing: 0.5,
                          }}
                        >
                          ĐANG GIẢI THÍCH
                        </div>
                      )}
                    </div>

                    <CongThucMath
                      latex={ct.latex}
                      fontSize={
                        hienMinhHoaPhai
                          ? ct.noiBat
                            ? 30
                            : 26
                          : congThucIt
                            ? ct.noiBat
                              ? 58
                              : 50
                            : ct.noiBat
                              ? 38
                              : 32
                      }
                      mau={
                        dungBangPhanGo
                          ? ct.noiBat
                            ? '#FEF08A'
                            : '#FFFFFF'
                          : ct.noiBat
                            ? '#9A3412'
                            : '#1A1A1A'
                      }
                    />
                  </div>
                );
              })}
            </div>

            {hienMinhHoaPhai && canh.minhHoaToan && (
              <div
                style={{
                  flex: '0 0 47%',
                  minWidth: 0,
                  minHeight: 0,
                  overflow: 'hidden',
                  borderRadius: 12,
                  backgroundColor: dungBangPhanGo ? 'transparent' : '#0F291E',
                  border: dungBangPhanGo ? 'none' : '2.5px solid #1A1A1A',
                }}
              >
                <MinhHoaToan
                  data={canh.minhHoaToan}
                  mauNhanManh={bangMau.nhanManh || '#FDE047'}
                  congThucLatex={danhSachCongThuc}
                />
              </div>
            )}
          </div>

          {/* Khay trang tri duoi bang (v3.6.1): cac buoc suy luan dang the + hinh hoc phan ve dan, lap day khoang trong */}
          {hienKhayTrangTri && (
            <div
              style={{
                flex: '0 0 250px',
                display: 'flex',
                gap: 22,
                alignItems: 'stretch',
                borderTop: dungBangPhanGo
                  ? '2.5px dashed rgba(254, 249, 195, 0.28)'
                  : '2.5px dashed rgba(146, 64, 14, 0.3)',
                paddingTop: 14,
              }}
            >
              <div
                style={{
                  flex: '1 1 55%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  gap: 14,
                  minWidth: 0,
                }}
              >
                {canh.minhHoaToan?.tieuDe && (
                  <div
                    style={{
                      color: dungBangPhanGo ? '#FDE68A' : '#92400E',
                      fontSize: 26,
                      fontWeight: 900,
                    }}
                  >
                    {canh.minhHoaToan.tieuDe}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                  {(buocMinhHoa.length > 0
                    ? buocMinhHoa
                    : danhSachCongThuc
                        .map((ct) => ct.nhan ?? '')
                        .filter((t) => t.length > 0)
                  ).map((buoc, idx) => {
                    const hien = interpolate(frame, [10 + idx * 10, 22 + idx * 10], [0, 1], {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    });
                    return (
                      <div
                        key={`khay-buoc-${idx}`}
                        style={{
                          opacity: hien,
                          transform: `translateY(${((1 - hien) * 14).toFixed(1)}px)`,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12,
                          padding: '10px 22px 10px 12px',
                          borderRadius: 14,
                          backgroundColor: dungBangPhanGo ? 'rgba(120, 53, 15, 0.85)' : '#FFFDF7',
                          border: `3px solid ${dungBangPhanGo ? '#FACC15' : '#1A1A1A'}`,
                          color: dungBangPhanGo ? '#FEF9C3' : '#1A1A1A',
                          fontSize: 25,
                          fontWeight: 800,
                        }}
                      >
                        <span
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 999,
                            backgroundColor: '#FACC15',
                            color: '#1A1A1A',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 19,
                            fontWeight: 900,
                            flexShrink: 0,
                          }}
                        >
                          {idx + 1}
                        </span>
                        {buoc}
                      </div>
                    );
                  })}
                </div>
              </div>
              <div style={{ flex: '0 0 40%', minWidth: 0 }}>
                <HinhHocPhanTrangTri
                  frame={frame}
                  mauPhan={dungBangPhanGo ? '#E2F5E9' : '#44403C'}
                  mauNhan={dungBangPhanGo ? '#FDE047' : '#B45309'}
                  soDinh={3 + (danhSachCongThuc.length % 4) + buocMinhHoa.length}
                />
              </div>
            </div>
          )}
        </div>

        {/* Lop nhan vat + dao cu + hieu ung hoat hinh dung ben trai bang */}
        <svg
          width={1920}
          height={1080}
          viewBox="0 0 1920 1080"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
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
                tiLe={1.28}
                thoiLuongCanh={thoiLuong}
                bienDoAmThanh={canh.bienDoAmThanh}
              />
            );
          })}
          <HieuUngHoatHinh
            thoiLuongCanh={thoiLuong}
            danhSach={canh.hieuUngHoatHinh}
            nhanVat={danhSachNhanVat}
            tiLeNhanVat={1.28}
          />
        </svg>
      </MayQuayDong>
    </div>
  );
};
