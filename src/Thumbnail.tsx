import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import type {
  BienTheThumbnail,
  DuLieuThumbnail,
  LoaiBieuCam,
  LoaiBoiCanh,
  LoaiDaoCu,
  ThongTinNhanVat,
} from './kieu_dai';
import { BoiCanhHoatHinh } from './boicanh/BoiCanhHoatHinh';
import { NhanVatAnime } from './nhanvat/NhanVatAnime';
import { chonTuTheTayAnime } from './nhanvat/anime_logic';
import { CongThucMath } from './daocu/CongThucMath';
import { DaoCu } from './daocu/DaoCu';
import { bamTatDinh } from './vfx/tat_dinh';

export const THUMBNAIL_MAC_DINH: DuLieuThumbnail = {
  bien_the: 1,
  tieuDeLon: 'CON SỐ BỊ CẤM!',
  nhanPhu: 'BÍ MẬT TOÁN HỌC',
  congThucLatex: '\\sqrt{2} \\notin \\mathbb{Q}',
  daoCuNoiBat: 'compa_co',
  boiCanh: 'quang_truong_hy_lap',
  thoiTiet: 'nang_dep',
  nhanVat: {
    id: 'pythagoras',
    ten: 'Pythagoras',
    mauThan: '#0F172A',
    mauChuDao: '#EA580C',
    mauDa: '#F6D7BF',
    phuKien: 'vong_nguyet_que',
    trangPhuc: 'ao_choang_hy_lap',
    coRau: 'rau_quai_non',
  },
  bieuCam: 'ngac_nhien',
  hanhDong: 'giat_minh_nhay_dung',
  vatCamTay: 'cuon_giay',
  mauNhan: '#FACC15',
  mauNen: '#0F172A',
  tieuDeVideo: 'Số Vô Tỉ √2 Và Bí Mật Trường Phái Pythagoras',
};

const NHAN_VAT_DU_PHONG: ThongTinNhanVat = {
  id: 'nha_toan_hoc',
  ten: 'Nhà Toán Học',
  mauThan: '#0F172A',
  mauChuDao: '#2563EB',
  mauDa: '#F6D7BF',
  phuKien: 'kinh_tron',
};

/** Rut gon dong chu lon 3-5 tu de doc ro o kich thuoc thu nho 320x180 */
export function chuanHoaTieuDeThumbnail(vanBan: string): string {
  const tu = (vanBan || '').trim().split(/\s+/).filter(Boolean);
  if (tu.length === 0) return 'BÍ ẨN TOÁN HỌC';
  return tu.slice(0, 5).join(' ').toUpperCase();
}

/**
 * Chia tieu de 2-5 tu thanh 1-2 dong CAN BANG theo ranh gioi tu (tat dinh, v3.6.1):
 * chon diem cat lam chieu dai dong dai nhat nho nhat.
 */
export function chiaDongTieuDeCanBang(text: string, kyTuToiDaMotDong = 11): string[] {
  const tu = (text || '').trim().split(/\s+/).filter(Boolean);
  if (tu.length <= 1 || tu.join(' ').length <= kyTuToiDaMotDong) {
    return [tu.join(' ')];
  }
  let tot: string[] = [tu.join(' ')];
  let dinhTot = Infinity;
  for (let i = 1; i < tu.length; i++) {
    const a = tu.slice(0, i).join(' ');
    const b = tu.slice(i).join(' ');
    const dinh = Math.max(a.length, b.length);
    if (dinh < dinhTot) {
      dinhTot = dinh;
      tot = [a, b];
    }
  }
  return tot;
}

/** Tu co co chu theo dong dai nhat de vua khung (uoc luong chu in hoa dam ~0.66em), khong vuot co goc */
export function tinhCoChuVuaKhung(
  cacDong: readonly string[],
  coGoc: number,
  chieuRongNoiDung: number,
): number {
  const dai = cacDong.reduce((m, d) => Math.max(m, d.length), 1);
  return Math.max(44, Math.min(coGoc, Math.floor(chieuRongNoiDung / (dai * 0.66))));
}

/** Tia sang poster toa tu tam (tat dinh, khong lam mo) */
const TiaPoster: React.FC<{ cx: number; cy: number; soTia: number; mau: string; doMo: number }> = ({
  cx,
  cy,
  soTia,
  mau,
  doMo,
}) => (
  <g transform={`translate(${cx}, ${cy})`} opacity={doMo}>
    {Array.from({ length: soTia }).map((_, i) => {
      const a1 = (i / soTia) * Math.PI * 2;
      const a2 = ((i + 0.42) / soTia) * Math.PI * 2;
      const R = 1500;
      return (
        <polygon
          key={`tp-${i}`}
          points={`0,0 ${(Math.cos(a1) * R).toFixed(1)},${(Math.sin(a1) * R).toFixed(1)} ${(Math.cos(a2) * R).toFixed(1)},${(Math.sin(a2) * R).toFixed(1)}`}
          fill={mau}
        />
      );
    })}
  </g>
);

/** Vach toc do manga quanh nhan vat (tat dinh) */
const VachTocDoPoster: React.FC<{ cx: number; cy: number; seed: number; mau: string }> = ({ cx, cy, seed, mau }) => (
  <g>
    {Array.from({ length: 46 }).map((_, i) => {
      const r = bamTatDinh(seed * 7 + i * 13);
      const goc = ((i + r * 0.5) / 46) * Math.PI * 2;
      const rong = 0.008 + r * 0.012;
      const rTrong = 300 + r * 120;
      return (
        <polygon
          key={`vtp-${i}`}
          points={`${(cx + Math.cos(goc - rong) * 1300).toFixed(1)},${(cy + Math.sin(goc - rong) * 1300).toFixed(1)} ${(cx + Math.cos(goc + rong) * 1300).toFixed(1)},${(cy + Math.sin(goc + rong) * 1300).toFixed(1)} ${(cx + Math.cos(goc) * rTrong).toFixed(1)},${(cy + Math.sin(goc) * rTrong).toFixed(1)}`}
          fill={mau}
          fillOpacity={0.35 + r * 0.4}
        />
      );
    })}
  </g>
);

/** Tieu de Poster Anime: chu cuc lon vien den day + bong cung (khong lam mo), doc ro o 320x180 */
const TieuDePoster: React.FC<{
  text: string;
  chieuRongToiDa: number;
  coGoc?: number;
  mauChu?: string;
  mauDong2?: string;
  canLe?: 'left' | 'center' | 'right';
  xoay?: number;
}> = ({ text, chieuRongToiDa, coGoc = 128, mauChu = '#FFFFFF', mauDong2 = '#FACC15', canLe = 'left', xoay = -3 }) => {
  const cacDong = chiaDongTieuDeCanBang(text);
  const coChu = tinhCoChuVuaKhung(cacDong, coGoc, chieuRongToiDa);
  return (
    <div
      style={{
        transform: `rotate(${xoay}deg)`,
        transformOrigin: 'left center',
        textAlign: canLe,
        fontFamily: '"Segoe UI", Arial, sans-serif',
        fontWeight: 900,
        fontSize: coChu,
        lineHeight: cacDong.length > 1 ? 1.12 : 1.02,
        letterSpacing: -1.5,
        whiteSpace: 'nowrap',
      }}
    >
      {cacDong.map((dong, i) => (
        <div
          key={`td-${i}`}
          style={{
            color: i === cacDong.length - 1 && cacDong.length > 1 ? mauDong2 : mauChu,
            WebkitTextStroke: '14px #07070C',
            paintOrder: 'stroke fill',
            textShadow: '8px 9px 0 #07070C',
          }}
        >
          {dong}
        </div>
      ))}
    </div>
  );
};

/** Nhan phu dang the nghieng kieu poster anime */
const NhanPhuPoster: React.FC<{ text: string; mauNen: string; mauChu?: string }> = ({ text, mauNen, mauChu = '#07070C' }) => (
  <div
    style={{
      display: 'inline-block',
      backgroundColor: mauNen,
      color: mauChu,
      fontSize: 30,
      fontWeight: 900,
      letterSpacing: 2,
      padding: '6px 22px',
      transform: 'skewX(-12deg)',
      border: '4px solid #07070C',
      boxShadow: '6px 6px 0 #07070C',
      fontFamily: '"Segoe UI", Arial, sans-serif',
    }}
  >
    {text}
  </div>
);

/**
 * Composition Still 1280x720 — 3 bien the Thumbnail A/B phong cach POSTER ANIME doi dau / dau tri:
 * - bien_the = 1: Doi dau — nhan vat Anime ban than lon ben trai, tieu de cuc lon ben phai, anh sang tuong phan manh
 * - bien_the = 2: Dau tri — chia cheo toi/sang, nhan vat ben phai + the cong thuc KaTeX nho ben trai
 * - bien_the = 3: Eureka — vach toc do manga, nhan vat chinh dien gio ngon + cong thuc lon phia sau
 * Phong nen uu tien anhBoiCanh AI (staticFile), fallback BoiCanhHoatHinh SVG. KHONG lam mo, KHONG ngau nhien.
 */
export const ThumbnailToanHoc: React.FC<DuLieuThumbnail> = (props) => {
  const bienThe: BienTheThumbnail =
    props.bien_the === 2 || props.bien_the === 3 ? props.bien_the : 1;
  const tieuDeLon = chuanHoaTieuDeThumbnail(props.tieuDeLon || 'BÍ ẨN TOÁN HỌC');
  const nhanPhu = (props.nhanPhu || 'LỊCH SỬ TOÁN HỌC').trim().toUpperCase();
  const congThucLatex = (props.congThucLatex || 'a^2 + b^2 = c^2').trim();
  const daoCuNoiBat: LoaiDaoCu = props.daoCuNoiBat ?? 'compa_co';
  const boiCanh: LoaiBoiCanh = props.boiCanh ?? 'quang_truong_hy_lap';
  const nhanVat: ThongTinNhanVat = props.nhanVat ?? NHAN_VAT_DU_PHONG;
  const bieuCam: LoaiBieuCam =
    props.bieuCam ?? (bienThe === 1 ? 'ngac_nhien' : bienThe === 2 ? 'tinh_quai' : 'vui_tuoi');
  const mauNhan = props.mauNhan ?? '#FACC15';
  const mauNen = props.mauNen ?? '#0F172A';
  const anhBoiCanhAI =
    typeof props.anhBoiCanh === 'string' && props.anhBoiCanh.trim().length > 0
      ? props.anhBoiCanh.trim()
      : null;

  /** Phong nen uu tien anh minh hoa AI cua tap, fallback BoiCanhHoatHinh SVG (KHONG lam mo) */
  const renderNenThumbnail = () => {
    if (anhBoiCanhAI) {
      return (
        <Img
          src={staticFile(anhBoiCanhAI)}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
        />
      );
    }
    return (
      <div style={{ position: 'absolute', top: 0, left: 0, width: 1920, height: 1080, transform: 'scale(0.666667)', transformOrigin: 'top left' }}>
        <BoiCanhHoatHinh loai={boiCanh} thoiTiet={props.thoiTiet ?? 'nang_dep'} />
      </div>
    );
  };

  const veNhanVat = (x: number, y: number, tiLe: number, huong: 'trai' | 'phai', chinhDien: boolean, gioNgon = false) => (
    <NhanVatAnime
      thongTin={nhanVat}
      x={x}
      y={y}
      tiLe={tiLe}
      huongMat={chinhDien ? 'chinh_dien' : 'nghieng_3_4'}
      huong={huong}
      khung="ban_than"
      bieuCam={bieuCam}
      khauHinhMieng={bieuCam === 'ngac_nhien' || bieuCam === 'vui_tuoi' ? 2 : 0}
      frame={30}
      tuTheTay={gioNgon ? 'gio_ngon' : chonTuTheTayAnime(props.hanhDong, null)}
      maId={`thumb-${bienThe}`}
      cuongDoGio={0}
    />
  );

  // =========================================================================
  // BIEN THE 1: Doi dau — nhan vat Anime lon ben trai | tieu de cuc lon ben phai
  // =========================================================================
  if (bienThe === 1) {
    return (
      <AbsoluteFill style={{ width: 1280, height: 720, overflow: 'hidden', backgroundColor: mauNen }}>
        {renderNenThumbnail()}
        <svg width={1280} height={720} viewBox="0 0 1280 720" style={{ position: 'absolute', inset: 0 }}>
          <rect x={0} y={0} width={1280} height={720} fill="#07070C" fillOpacity={0.5} />
          {/* Mang sang nong phia nhan vat, mang toi lanh phia chu */}
          <polygon points="0,0 640,0 500,720 0,720" fill="#B91C1C" fillOpacity={0.55} />
          <TiaPoster cx={300} cy={330} soTia={18} mau={mauNhan} doMo={0.3} />
          <polygon points="560,0 1280,0 1280,720 420,720" fill="#07070C" fillOpacity={0.78} />
          <line x1={560} y1={0} x2={420} y2={720} stroke={mauNhan} strokeWidth={10} />
          {veNhanVat(300, 300, 1.32, 'phai', false)}
          <g transform="translate(1175, 610)">
            <circle cx={0} cy={0} r={66} fill="#07070C" stroke={mauNhan} strokeWidth={6} />
            <DaoCu daoCu={{ loai: daoCuNoiBat, x: 0, y: 0, tiLe: 0.78, mau: mauNhan }} />
          </g>
        </svg>
        <div style={{ position: 'absolute', top: 54, left: 600, right: 40, display: 'flex', flexDirection: 'column', gap: 30, alignItems: 'flex-start' }}>
          <NhanPhuPoster text={nhanPhu} mauNen={mauNhan} />
          <TieuDePoster text={tieuDeLon} chieuRongToiDa={620} coGoc={132} />
        </div>
      </AbsoluteFill>
    );
  }

  // =========================================================================
  // BIEN THE 2: Dau tri — chia cheo, nhan vat phai, the cong thuc ben trai
  // =========================================================================
  if (bienThe === 2) {
    return (
      <AbsoluteFill style={{ width: 1280, height: 720, overflow: 'hidden', backgroundColor: '#07070C' }}>
        {renderNenThumbnail()}
        <svg width={1280} height={720} viewBox="0 0 1280 720" style={{ position: 'absolute', inset: 0 }}>
          <rect x={0} y={0} width={1280} height={720} fill="#07070C" fillOpacity={anhBoiCanhAI ? 0.55 : 0.7} />
          <polygon points="760,0 1280,0 1280,720 640,720" fill="#1D4ED8" fillOpacity={0.75} />
          <TiaPoster cx={1000} cy={320} soTia={16} mau="#93C5FD" doMo={0.28} />
          <line x1={760} y1={0} x2={640} y2={720} stroke="#FFFFFF" strokeWidth={12} />
          <line x1={760} y1={0} x2={640} y2={720} stroke="#07070C" strokeWidth={4} />
          {veNhanVat(1010, 300, 1.32, 'trai', false)}
        </svg>
        <div style={{ position: 'absolute', top: 48, left: 44, width: 640, display: 'flex', flexDirection: 'column', gap: 26, alignItems: 'flex-start' }}>
          <NhanPhuPoster text={nhanPhu} mauNen="#FFFFFF" />
          <TieuDePoster text={tieuDeLon} chieuRongToiDa={600} coGoc={124} mauDong2={mauNhan} />
          <div
            style={{
              backgroundColor: 'rgba(7,7,12,0.88)',
              border: `5px solid ${mauNhan}`,
              boxShadow: '8px 8px 0 #07070C',
              padding: '14px 26px',
              transform: 'rotate(-2deg)',
            }}
          >
            <CongThucMath latex={congThucLatex} fontSize={50} mau="#FEF9C3" />
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // =========================================================================
  // BIEN THE 3: Eureka — vach toc do manga + cong thuc lon + nhan vat chinh dien
  // =========================================================================
  return (
    <AbsoluteFill style={{ width: 1280, height: 720, overflow: 'hidden', backgroundColor: '#0B0B18' }}>
      {anhBoiCanhAI && renderNenThumbnail()}
      <svg width={1280} height={720} viewBox="0 0 1280 720" style={{ position: 'absolute', inset: 0 }}>
        <rect x={0} y={0} width={1280} height={720} fill="#0B0B18" fillOpacity={anhBoiCanhAI ? 0.72 : 1} />
        <VachTocDoPoster cx={900} cy={330} seed={303} mau="#FDE68A" />
        {veNhanVat(930, 310, 1.28, 'phai', true, true)}
      </svg>
      <div
        style={{
          position: 'absolute',
          top: 40,
          left: 40,
          backgroundColor: 'rgba(7,7,12,0.9)',
          border: '5px solid #FDE68A',
          boxShadow: '8px 8px 0 #07070C',
          padding: '12px 26px',
          transform: 'rotate(-3deg)',
        }}
      >
        <CongThucMath latex={congThucLatex} fontSize={54} mau="#FEF9C3" />
      </div>
      <div style={{ position: 'absolute', left: 44, bottom: 50, width: 700 }}>
        <div style={{ marginBottom: 18 }}>
          <NhanPhuPoster text={nhanPhu} mauNen={mauNhan} />
        </div>
        <TieuDePoster text={tieuDeLon} chieuRongToiDa={680} coGoc={124} />
      </div>
    </AbsoluteFill>
  );
};
