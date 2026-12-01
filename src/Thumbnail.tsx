import React from 'react';
import { AbsoluteFill, Img, getStaticFiles, staticFile } from 'remotion';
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
import { KHUNG_ANH_AI, chuanHoaBoAnhAi } from './nhanvat/anh_ai_logic';
import { CongThucMath } from './daocu/CongThucMath';
import { DaoCu } from './daocu/DaoCu';
import { bamTatDinh } from './vfx/tat_dinh';
import { VfxHaiAnime } from './vfx/KhungAnime';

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

/** Tap file public/ co san (loc anh AI thieu -> fallback SVG, khong crash) */
function layTapFilePublic(): Set<string> | null {
  try {
    return new Set(getStaticFiles().map((f) => f.name.replace(/^\/+/, '')));
  } catch {
    return null;
  }
}

/**
 * v4.1: khung dat chan dung AI tren Poster 1280x720: be ngang anh = `tiLeRong` (50-58%) khung,
 * dinh toc cach mep tren `leTren` px. Tra ve tam dau (x, y) + tiLe cho NhanVatAnime (he toa do KHUNG_ANH_AI).
 */
export function tinhKhungChanDungPoster(
  xTam: number,
  tiLeRong = 0.55,
  leTren = 16,
  rongKhung = 1280,
): { x: number; y: number; tiLe: number; rongPx: number } {
  const rongPx = rongKhung * Math.max(0.5, Math.min(0.58, tiLeRong));
  const tiLe = rongPx / KHUNG_ANH_AI.rong;
  return { x: xTam, y: leTren - KHUNG_ANH_AI.yTren * tiLe, tiLe: Number(tiLe.toFixed(4)), rongPx };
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

/** Tia lap lanh 4 canh tren poster (tat dinh) */
const TiaSangLapLanhPoster: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => (
  <polygon
    points={`${x},${y - r} ${x + r * 0.2},${y - r * 0.2} ${x + r},${y} ${x + r * 0.2},${y + r * 0.2} ${x},${y + r} ${x - r * 0.2},${y + r * 0.2} ${x - r},${y} ${x - r * 0.2},${y - r * 0.2}`}
    fill="#FFFFFF"
  />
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
 * - bien_the = 1 (A): Bi an / Kich tinh — nen dem tim-do, vach toc do, nhan vat can canh ~55% khung ben phai
 * - bien_the = 2 (B): Tuong phan / Hai huoc — nua pop-art vang-hong + nhan vat giat minh (giot mo hoi, tia set, ?!) | nua toi tieu de vang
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
  // v4.1: bo anh chan dung AI nhan vat chinh (uu tien), thieu -> NhanVatAnime SVG
  const boAnhAi = chuanHoaBoAnhAi(props.anhNhanVatAi, layTapFilePublic());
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

  const veNhanVat = (
    x: number,
    y: number,
    tiLe: number,
    huong: 'trai' | 'phai',
    chinhDien: boolean,
    gioNgon = false,
    mauRim = '#FFE38A',
    cuongDoRim = 1,
    bieuCamRieng?: LoaiBieuCam,
    thaTay = false,
    bieuCamAi?: LoaiBieuCam,
  ) => {
    const bc = bieuCamRieng ?? bieuCam;
    if (boAnhAi) {
      // Chan dung Anime AI co lon chiem 50-58% be ngang poster + vien sang sac net + bong cung (KHONG lam mo)
      const k = tinhKhungChanDungPoster(x, 0.55, 14);
      return (
        <NhanVatAnime
          thongTin={nhanVat}
          x={k.x}
          y={k.y}
          tiLe={k.tiLe}
          huongMat="nghieng_3_4"
          huong={huong}
          khung="ban_than"
          bieuCam={bieuCamAi ?? bc}
          frame={0}
          maId={`thumb-ai-${bienThe}`}
          boAnhAi={boAnhAi}
          vienSangAi={{ mau: mauRim, doDay: 5, bongCung: 12 }}
        />
      );
    }
    return (
      <NhanVatAnime
        thongTin={nhanVat}
        x={x}
        y={y}
        tiLe={tiLe}
        huongMat={chinhDien ? 'chinh_dien' : 'nghieng_3_4'}
        huong={huong}
        khung="ban_than"
        bieuCam={bc}
        khauHinhMieng={bc === 'ngac_nhien' ? 3 : bc === 'vui_tuoi' ? 2 : 0}
        frame={30}
        tuTheTay={gioNgon ? 'gio_ngon' : thaTay ? 'tha_long' : chonTuTheTayAnime(props.hanhDong, null)}
        maId={`thumb-${bienThe}`}
        cuongDoGio={0}
        mauRim={mauRim}
        cuongDoRim={cuongDoRim}
      />
    );
  };

  // =========================================================================
  // BIEN THE 1 (A — BI AN / KICH TINH): nen dem tim-do, vach toc do toa tu nhan vat,
  // nhan vat Anime can canh chiem ~55% khung ben phai (rim light do ruc), tieu de cuc lon ben trai.
  // =========================================================================
  if (bienThe === 1) {
    return (
      <AbsoluteFill style={{ width: 1280, height: 720, overflow: 'hidden', backgroundColor: mauNen }}>
        {renderNenThumbnail()}
        <svg width={1280} height={720} viewBox="0 0 1280 720" style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <radialGradient id="thumbA-quang" cx={900} cy={300} r={620} gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF4D3D" stopOpacity={0.75} />
              <stop offset="45%" stopColor="#7A1030" stopOpacity={0.55} />
              <stop offset="100%" stopColor="#0A0612" stopOpacity={0} />
            </radialGradient>
            <radialGradient id="thumbA-vgn" cx="50%" cy="50%" r="75%">
              <stop offset="55%" stopColor="#05030A" stopOpacity={0} />
              <stop offset="100%" stopColor="#05030A" stopOpacity={0.92} />
            </radialGradient>
            <linearGradient id="thumbA-trai" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#05030A" stopOpacity={0.94} />
              <stop offset="70%" stopColor="#05030A" stopOpacity={0.7} />
              <stop offset="100%" stopColor="#05030A" stopOpacity={0} />
            </linearGradient>
          </defs>
          <rect x={0} y={0} width={1280} height={720} fill="#0A0612" fillOpacity={anhBoiCanhAI ? 0.55 : 0.82} />
          <rect x={0} y={0} width={1280} height={720} fill="url(#thumbA-quang)" />
          <VachTocDoPoster cx={900} cy={300} seed={101} mau="#FFB3A1" />
          {/* Dau hoi bi an khong lo mo phia sau */}
          <text x={1150} y={300} textAnchor="middle" fontSize={420} fontWeight={900} fontFamily='"Segoe UI", Arial, sans-serif' fill={mauNhan} fillOpacity={0.16} stroke="#05030A" strokeOpacity={0.4} strokeWidth={10}>
            ?
          </text>
          {veNhanVat(900, 300, 1.78, 'trai', false, false, '#FF6B4A', 1, undefined, true, 'ngac_nhien')}
          <rect x={0} y={0} width={760} height={720} fill="url(#thumbA-trai)" />
          <rect x={0} y={0} width={1280} height={720} fill="url(#thumbA-vgn)" />
          <TiaSangLapLanhPoster x={1012} y={258} r={30} />
          <TiaSangLapLanhPoster x={1180} y={130} r={18} />
          <g transform="translate(96, 612)">
            <circle cx={0} cy={0} r={58} fill="#07070C" stroke={mauNhan} strokeWidth={6} />
            <DaoCu daoCu={{ loai: daoCuNoiBat, x: 0, y: 0, tiLe: 0.68, mau: mauNhan }} />
          </g>
        </svg>
        <div style={{ position: 'absolute', top: 64, left: 44, width: 640, display: 'flex', flexDirection: 'column', gap: 26, alignItems: 'flex-start' }}>
          <NhanPhuPoster text={nhanPhu} mauNen={mauNhan} />
          <TieuDePoster text={tieuDeLon} chieuRongToiDa={600} coGoc={138} mauDong2={mauNhan} />
        </div>
        {/* POSTER ANIME: khung vien phim mong */}
        <div style={{ position: 'absolute', inset: 10, border: `4px solid ${mauNhan}`, opacity: 0.55, pointerEvents: 'none' }} />
      </AbsoluteFill>
    );
  }

  // =========================================================================
  // BIEN THE 2 (B — TUONG PHAN / HAI HUOC): nua trai pop-art vang-hong ruc, nhan vat chinh dien
  // giat minh (giot mo hoi + tia set + "?!") chiem ~55% khung; nua phai toi dam voi tieu de vang cuc lon.
  // =========================================================================
  if (bienThe === 2) {
    return (
      <AbsoluteFill style={{ width: 1280, height: 720, overflow: 'hidden', backgroundColor: '#07070C' }}>
        <svg width={1280} height={720} viewBox="0 0 1280 720" style={{ position: 'absolute', inset: 0 }}>
          <rect x={0} y={0} width={1280} height={720} fill="#FFE45C" />
          <TiaPoster cx={380} cy={330} soTia={22} mau="#FF8FB8" doMo={0.75} />
          {/* Cham halftone pop-art */}
          {Array.from({ length: 7 }).map((_, hang) =>
            Array.from({ length: 9 }).map((__, cot) => {
              const x = 30 + cot * 84 + (hang % 2) * 42;
              const y = 30 + hang * 110;
              const r = Math.max(0, (Math.hypot(x - 380, y - 330) - 260) / 26);
              return r > 0.6 ? <circle key={`htB-${hang}-${cot}`} cx={x} cy={y} r={Math.min(12, r)} fill="#FFFFFF" fillOpacity={0.6} /> : null;
            }),
          )}
          {veNhanVat(400, 300, 1.72, 'phai', true, false, '#FFFFFF', 0.7, 'ngac_nhien', true, boAnhAi?.vui_ve ? 'vui_tuoi' : 'tram_tu')}
          <VfxHaiAnime loai="giot_mo_hoi" x={620} y={170} frame={12} tiLe={1.3} />
          <VfxHaiAnime loai="tia_set" x={140} y={150} frame={9} tiLe={1.2} />
          <g transform="translate(640, 120) rotate(12)">
            <text x={0} y={0} textAnchor="middle" fontSize={120} fontWeight={900} fontFamily='"Segoe UI", Arial, sans-serif' fill="#EF4444" stroke="#07070C" strokeWidth={10} paintOrder="stroke">
              ?!
            </text>
          </g>
          {/* Nua phai toi dam - duong cat cheo tuong phan */}
          <polygon points="800,0 1280,0 1280,720 700,720" fill="#0B0B18" />
          <line x1={800} y1={0} x2={700} y2={720} stroke="#07070C" strokeWidth={22} />
          <line x1={800} y1={0} x2={700} y2={720} stroke="#FFFFFF" strokeWidth={8} />
        </svg>
        <div style={{ position: 'absolute', top: 70, left: 770, width: 480, display: 'flex', flexDirection: 'column', gap: 24, alignItems: 'flex-start' }}>
          <NhanPhuPoster text={nhanPhu} mauNen="#FF8FB8" />
          <TieuDePoster text={tieuDeLon} chieuRongToiDa={470} coGoc={118} mauChu="#FFFFFF" mauDong2="#FFE45C" xoay={-4} />
        </div>
        <div
          style={{
            position: 'absolute',
            right: 34,
            bottom: 34,
            backgroundColor: 'rgba(7,7,12,0.92)',
            border: '5px solid #FFE45C',
            boxShadow: '7px 7px 0 #000000',
            padding: '10px 22px',
            transform: 'rotate(-3deg)',
          }}
        >
          <CongThucMath latex={congThucLatex} fontSize={44} mau="#FEF9C3" />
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
        {veNhanVat(930, 310, 1.28, 'phai', true, true, '#FFE38A', 1, undefined, false, 'ngac_nhien')}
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
