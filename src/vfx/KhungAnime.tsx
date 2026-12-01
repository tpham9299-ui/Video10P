import React from 'react';
import { bamTatDinh } from './tat_dinh';

/**
 * Bo lop phu khung hinh Anime v4.0 (100% vector phang, KHONG lam mo, KHONG ham ngau nhien):
 * - TheMocDiaDiem: the moc dia diem/thoi gian goc tren (establishing_pan)
 * - VachTocDoToaTam: vach toc do manga toa tam (dramatic_zoom_speedlines, eye_cut_in)
 * - DaiCatCanMat: dai cat ngang xeo phong can doi mat (eye_cut_in)
 * - VienToiNoiTam: vien toi 4 goc bang radialGradient + tong mau diu (inner_monologue)
 * - NenPopArtPastel: nen tia pastel pop-art + cham halftone (chibi_reaction)
 * - VfxHaiAnime: giot mo hoi, dau cham hoi, tia set, dau gian (chibi_reaction)
 */

const W = 1920;
const H = 1080;

export const TheMocDiaDiem: React.FC<{ noiDung: string; doMo: number; mauNhan?: string; tenHoi?: string }> = ({
  noiDung,
  doMo,
  tenHoi,
  mauNhan = '#F5C542',
}) => {
  if (!noiDung || doMo <= 0.001) return null;
  const truot = (1 - doMo) * -40;
  const [diaDiem, ...conLai] = noiDung.split('•').map((s) => s.trim());
  const thoiGian = conLai.join(' • ');
  return (
    <div
      style={{
        position: 'absolute',
        top: 64,
        left: 84,
        opacity: doMo,
        transform: `translateX(${truot.toFixed(1)}px)`,
        display: 'flex',
        alignItems: 'stretch',
        pointerEvents: 'none',
        zIndex: 24,
        fontFamily: '"Segoe UI", Arial, sans-serif',
      }}
    >
      <div style={{ width: 8, backgroundColor: mauNhan }} />
      <div
        style={{
          backgroundColor: 'rgba(10, 12, 20, 0.82)',
          padding: '14px 30px 14px 22px',
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          borderTop: '2px solid rgba(255,255,255,0.18)',
          borderBottom: '2px solid rgba(255,255,255,0.18)',
        }}
      >
        {tenHoi && (
          <div style={{ color: '#CBD5E1', fontSize: 20, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase', lineHeight: 1.2 }}>
            {tenHoi}
          </div>
        )}
        <div
          style={{
            color: '#FFFFFF',
            fontSize: 40,
            fontWeight: 800,
            letterSpacing: 1.5,
            lineHeight: 1.1,
          }}
        >
          {diaDiem}
        </div>
        {thoiGian && (
          <div
            style={{
              color: mauNhan,
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: 6,
              lineHeight: 1.1,
            }}
          >
            {thoiGian}
          </div>
        )}
      </div>
    </div>
  );
};

/** Vach toc do manga toa tam: tam giac nhon tu mep khung huong vao tam, de trong vung tam */
export const VachTocDoToaTam: React.FC<{
  frame: number;
  cuongDo: number;
  cx?: number;
  cy?: number;
  mau?: string;
  banKinhTrong?: number;
  soVach?: number;
  /**
   * v4.1: lop xep chong. Mac dinh 16 (phu tren khung). 'sau_nhan_vat' -> khong dat zIndex, ve theo thu tu DOM
   * NAM SAU lop nhan vat & bang KaTeX (dramatic_zoom_speedlines: tia khong bao gio dam xuyen mat nhan vat).
   */
  lop?: 'phu_tren' | 'sau_nhan_vat';
}> = ({ frame, cuongDo, cx = W / 2, cy = H / 2, mau = '#FFFFFF', banKinhTrong = 360, soVach = 72, lop = 'phu_tren' }) => {
  if (cuongDo <= 0.01) return null;
  const pha = Math.floor(frame / 2); // nhay vach on twos
  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: lop === 'sau_nhan_vat' ? undefined : 16 }}
    >
      {Array.from({ length: soVach }).map((_, i) => {
        const r0 = bamTatDinh(i * 17 + pha * 31);
        const r1 = bamTatDinh(i * 29 + pha * 13 + 7);
        const goc = ((i + r0 * 0.6) / soVach) * Math.PI * 2;
        const rong = 0.006 + r1 * 0.014;
        const rNgoai = 1300;
        const rTrong = banKinhTrong + r0 * 260 + (1 - cuongDo) * 260;
        const x1 = cx + Math.cos(goc - rong) * rNgoai;
        const y1 = cy + Math.sin(goc - rong) * rNgoai;
        const x2 = cx + Math.cos(goc + rong) * rNgoai;
        const y2 = cy + Math.sin(goc + rong) * rNgoai;
        const xt = cx + Math.cos(goc) * rTrong;
        const yt = cy + Math.sin(goc) * rTrong;
        return (
          <polygon
            key={`vtd-${i}`}
            points={`${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${xt.toFixed(1)},${yt.toFixed(1)}`}
            fill={mau}
            fillOpacity={(0.35 + r1 * 0.5) * cuongDo}
          />
        );
      })}
    </svg>
  );
};

/** Lop toi kich tinh phang (khong lam mo) */
export const LopToiKichTinh: React.FC<{ doToi: number; mau?: string }> = ({ doToi, mau = '#05060C' }) =>
  doToi > 0.001 ? (
    <div style={{ position: 'absolute', inset: 0, backgroundColor: mau, opacity: Math.min(0.85, doToi), pointerEvents: 'none' }} />
  ) : null;

/** Mau lop phu toi sau dai cat mat (eye_cut_in) */
export const MAU_PHU_TOI_DAI_CAT = 'rgba(8, 12, 24, 0.86)';

/**
 * v4.1: lop nen toi phu toan khung NAM SAU dai cat mat (eye_cut_in) -> khong con lo chom dau / co ao
 * cua nhan vat nen ra tren/duoi dai cat. Mo dan theo do mo dai cat.
 */
export const LopPhuToiSauDaiCat: React.FC<{ mo: number; mau?: string }> = ({ mo, mau = MAU_PHU_TOI_DAI_CAT }) => {
  const m = Math.max(0, Math.min(1, mo * 1.6));
  if (m <= 0.01) return null;
  return <div style={{ position: 'absolute', inset: 0, backgroundColor: mau, opacity: m, pointerEvents: 'none', zIndex: 15 }} />;
};

/** v4.2: be rong le ngoai (moi ben) duy nhat duoc phep co vet toc do ngang trong dai cat mat */
export const LE_VET_TOC_DO_DAI_MAT = 520;

/** Dai cat ngang xeo giua man hinh: noi dung (doi mat phong can) chi hien trong dai */
export const DaiCatCanMat: React.FC<{
  mo: number;
  frame: number;
  mauNen?: string;
  children: React.ReactNode;
  maId?: string;
}> = ({ mo, frame, mauNen = '#1B1530', children, maId = 'dai-cat-mat' }) => {
  const m = Math.max(0, Math.min(1.08, mo));
  if (m <= 0.01) return null;
  const cao = 330 * m;
  const xeo = 70;
  const yTren = 540 - cao / 2;
  const yDuoi = 540 + cao / 2;
  const diem = `0,${(yTren + xeo).toFixed(1)} ${W},${(yTren - xeo).toFixed(1)} ${W},${(yDuoi - xeo).toFixed(1)} 0,${(yDuoi + xeo).toFixed(1)}`;
  const pha = Math.floor(frame / 2);
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 18 }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <clipPath id={maId}>
            <polygon points={diem} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${maId})`}>
          <rect x={0} y={0} width={W} height={H} fill={mauNen} />
          {/*
            v4.2: vet toc do ngang ve TRUOC (nam SAU) noi dung phong can va CHI o 2 le ngoai
            [0, LE_VET_TOC_DO_DAI_MAT] + [W - LE_VET_TOC_DO_DAI_MAT, W] -> khong bao gio cat ngang trong mat.
          */}
          {Array.from({ length: 22 }).map((_, i) => {
            const r = bamTatDinh(i * 23 + pha * 11);
            const y = yTren - xeo + r * (cao + xeo * 2);
            const dai = 120 + r * (LE_VET_TOC_DO_DAI_MAT - 160);
            const lech = bamTatDinh(i * 7 + pha * 5) * (LE_VET_TOC_DO_DAI_MAT - dai);
            const x = i % 2 === 0 ? lech : W - lech - dai;
            return <rect key={`vet-${i}`} x={x} y={y} width={dai} height={2 + (i % 3)} fill="#FFFFFF" fillOpacity={0.16} />;
          })}
          {children}
        </g>
        <polygon points={diem} fill="none" stroke="#0A0A0A" strokeWidth={16} />
        <polygon points={diem} fill="none" stroke="#FFFFFF" strokeWidth={7} />
      </svg>
    </div>
  );
};

/** Tia sang lap lanh 4 canh (khong lam mo) */
export const TiaSangLapLanh: React.FC<{ x: number; y: number; r: number; frame: number; mau?: string }> = ({
  x,
  y,
  r,
  frame,
  mau = '#FFFFFF',
}) => {
  const nhip = 0.75 + 0.25 * Math.sin(frame * 0.5);
  const k = r * nhip;
  return (
    <polygon
      points={`${x},${y - k} ${x + k * 0.18},${y - k * 0.18} ${x + k},${y} ${x + k * 0.18},${y + k * 0.18} ${x},${y + k} ${x - k * 0.18},${y + k * 0.18} ${x - k},${y} ${x - k * 0.18},${y - k * 0.18}`}
      fill={mau}
    />
  );
};

/** Vien toi 4 goc bang radialGradient + phu tong mau diu cho doc thoai noi tam */
export const VienToiNoiTam: React.FC<{ doDiu: number; maId?: string }> = ({ doDiu, maId = 'vien-noi-tam' }) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 17 }}>
    <defs>
      <radialGradient id={maId} cx="50%" cy="46%" r="72%">
        <stop offset="0%" stopColor="#0B0F1E" stopOpacity={0} />
        <stop offset="55%" stopColor="#0B0F1E" stopOpacity={0.12} />
        <stop offset="82%" stopColor="#0B0F1E" stopOpacity={0.6} />
        <stop offset="100%" stopColor="#05070F" stopOpacity={0.88} />
      </radialGradient>
    </defs>
    <rect x={0} y={0} width={W} height={H} fill="#5B6B8C" fillOpacity={doDiu} />
    <rect x={0} y={0} width={W} height={H} fill={`url(#${maId})`} />
  </svg>
);

/** Nen tia pastel pop-art + vong cham halftone cho chibi_reaction */
export const NenPopArtPastel: React.FC<{ frame: number; mau1?: string; mau2?: string }> = ({
  frame,
  mau1 = '#FFD6E8',
  mau2 = '#FFF4B8',
}) => {
  const soTia = 24;
  const xoay = (frame * 0.4) % 360;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <rect x={0} y={0} width={W} height={H} fill={mau2} />
      <g transform={`translate(960, 520) rotate(${xoay.toFixed(2)})`}>
        {Array.from({ length: soTia }).map((_, i) => {
          if (i % 2 === 1) return null;
          const a1 = (i / soTia) * Math.PI * 2;
          const a2 = ((i + 1) / soTia) * Math.PI * 2;
          const R = 1500;
          return (
            <polygon
              key={`pop-${i}`}
              points={`0,0 ${(Math.cos(a1) * R).toFixed(1)},${(Math.sin(a1) * R).toFixed(1)} ${(Math.cos(a2) * R).toFixed(1)},${(Math.sin(a2) * R).toFixed(1)}`}
              fill={i % 4 === 0 ? mau1 : '#CFEFFF'}
            />
          );
        })}
      </g>
      {Array.from({ length: 9 }).map((_, hang) =>
        Array.from({ length: 16 }).map((__, cot) => {
          const x = 60 + cot * 120 + (hang % 2) * 60;
          const y = 60 + hang * 120;
          const kc = Math.hypot(x - 960, y - 520);
          const r = Math.max(0, (kc - 380) / 60);
          return r > 0.5 ? <circle key={`ht-${hang}-${cot}`} cx={x} cy={y} r={Math.min(13, r)} fill="#FFFFFF" fillOpacity={0.55} /> : null;
        }),
      )}
    </svg>
  );
};

export type LoaiVfxHaiAnime = 'giot_mo_hoi' | 'dau_hoi' | 'tia_set' | 'dau_gian' | 'cham_than';

/** VFX hai Anime gan dau nhan vat Chibi (toa do man hinh) */
export const VfxHaiAnime: React.FC<{ loai: LoaiVfxHaiAnime; x: number; y: number; frame: number; tiLe?: number }> = ({
  loai,
  x,
  y,
  frame,
  tiLe = 1,
}) => {
  const xuatHien = Math.min(1, Math.max(0, frame / 6));
  const s = tiLe * (0.6 + 0.4 * xuatHien);
  if (loai === 'giot_mo_hoi') {
    const truot = (frame % 40) * 0.6;
    return (
      <g transform={`translate(${x}, ${y + truot}) scale(${s})`}>
        <path d="M 0 -46 C 16 -18 28 0 28 16 C 28 34 14 44 0 44 C -14 44 -28 34 -28 16 C -28 0 -16 -18 0 -46 Z" fill="#8FD3FF" stroke="#1F4E79" strokeWidth={5} />
        <path d="M -10 10 Q -12 24 -2 30" fill="none" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" />
      </g>
    );
  }
  if (loai === 'dau_hoi') {
    const lac = Math.sin(frame * 0.3) * 8;
    return (
      <g transform={`translate(${x}, ${y}) rotate(${lac}) scale(${s})`}>
        <text x={0} y={0} textAnchor="middle" fontSize={130} fontWeight={900} fontFamily='"Segoe UI", Arial, sans-serif' fill="#7C3AED" stroke="#1E1033" strokeWidth={7} paintOrder="stroke">
          ?
        </text>
      </g>
    );
  }
  if (loai === 'cham_than') {
    return (
      <g transform={`translate(${x}, ${y}) scale(${s})`}>
        <text x={0} y={0} textAnchor="middle" fontSize={140} fontWeight={900} fontFamily='"Segoe UI", Arial, sans-serif' fill="#EF4444" stroke="#3B0A0A" strokeWidth={7} paintOrder="stroke">
          !
        </text>
      </g>
    );
  }
  if (loai === 'dau_gian') {
    return (
      <g transform={`translate(${x}, ${y}) scale(${s * (1 + 0.08 * Math.sin(frame * 0.8))})`} stroke="#DC2626" strokeWidth={9} strokeLinecap="round" fill="none">
        <path d="M -30 -8 Q -10 -10 -8 -30" />
        <path d="M 30 -8 Q 10 -10 8 -30" />
        <path d="M -30 8 Q -10 10 -8 30" />
        <path d="M 30 8 Q 10 10 8 30" />
      </g>
    );
  }
  // tia_set
  const nhay = Math.floor(frame / 3) % 2 === 0 ? 1 : 0.86;
  return (
    <g transform={`translate(${x}, ${y}) scale(${s * nhay})`}>
      <polygon points="10,-70 -34,6 -4,6 -18,70 36,-14 4,-14 22,-70" fill="#FDE047" stroke="#713F12" strokeWidth={6} strokeLinejoin="round" />
    </g>
  );
};

/** Bong bong thoai Anime gon (chi dung o chibi_reaction / cau tau hai) */
export const BongBongAnime: React.FC<{ noiDung: string; x: number; y: number; doMo: number; huongDuoi?: 'trai' | 'phai' }> = ({
  noiDung,
  x,
  y,
  doMo,
  huongDuoi = 'trai',
}) => {
  if (!noiDung || doMo <= 0.01) return null;
  const s = 0.7 + 0.3 * Math.min(1, doMo);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -100%) scale(${s.toFixed(3)})`,
        transformOrigin: huongDuoi === 'trai' ? '20% 100%' : '80% 100%',
        opacity: Math.min(1, doMo),
        maxWidth: 620,
        backgroundColor: '#FFFFFF',
        border: '6px solid #151515',
        borderRadius: 48,
        padding: '22px 34px',
        color: '#151515',
        fontSize: 44,
        fontWeight: 900,
        lineHeight: 1.2,
        textAlign: 'center',
        fontFamily: '"Segoe UI", Arial, sans-serif',
        boxShadow: '8px 8px 0 #151515',
        pointerEvents: 'none',
        zIndex: 26,
      }}
    >
      {noiDung}
      <div
        style={{
          position: 'absolute',
          bottom: -40,
          [huongDuoi === 'trai' ? 'left' : 'right']: 70,
          width: 0,
          height: 0,
          borderLeft: '22px solid transparent',
          borderRight: '22px solid transparent',
          borderTop: '40px solid #151515',
        }}
      />
    </div>
  );
};

// ============================================================================
// PHAN 2B: LOP ANH SANG DIEN ANH (vector + gradient, KHONG lam mo, tat dinh)
// ============================================================================

/** Vignette phu toi 4 goc toan khung (radialGradient ellipse theo ti le khung) */
export const VignetteDienAnh: React.FC<{ maId: string; doDam?: number; mau?: string }> = ({ maId, doDam = 0.78, mau = '#04050B' }) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 19 }}>
    <defs>
      <radialGradient id={maId} cx="50%" cy="48%" r="72%">
        <stop offset="0%" stopColor={mau} stopOpacity={0} />
        <stop offset="58%" stopColor={mau} stopOpacity={0.06 * doDam} />
        <stop offset="80%" stopColor={mau} stopOpacity={0.42 * doDam} />
        <stop offset="100%" stopColor={mau} stopOpacity={0.86 * doDam} />
      </radialGradient>
    </defs>
    <rect x={0} y={0} width={W} height={H} fill={`url(#${maId})`} />
  </svg>
);

/** Vung sang ven sau lung nhan vat (backlight pool) - hoa tron screen tren nen */
export const VungSangSauLung: React.FC<{ x: number; y: number; r: number; mau?: string; doMo?: number; maId: string }> = ({
  x,
  y,
  r,
  mau = '#FFE2B0',
  doMo = 0.32,
  maId,
}) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'screen' }}>
    <defs>
      <radialGradient id={maId} cx={x} cy={y} r={r} gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor={mau} stopOpacity={doMo} />
        <stop offset="45%" stopColor={mau} stopOpacity={doMo * 0.45} />
        <stop offset="100%" stopColor={mau} stopOpacity={0} />
      </radialGradient>
    </defs>
    <rect x={0} y={0} width={W} height={H} fill={`url(#${maId})`} />
  </svg>
);

/** Tia sang / luong nang cheo tu goc tren trai, dung dua cham theo frame (screen) */
export const TiaSangCheoDienAnh: React.FC<{ frame: number; maId: string; doMo?: number; mau?: string }> = ({
  frame,
  maId,
  doMo = 1,
  mau = '#FFF1C9',
}) => {
  const lac = Math.sin(frame * 0.021) * 26;
  const nhip = 0.82 + 0.18 * Math.sin(frame * 0.047 + 1.2);
  const TIA = [
    { x0: 120, rong: 150, dai: 1500, mo: 0.2 },
    { x0: 380, rong: 70, dai: 1300, mo: 0.15 },
    { x0: 560, rong: 210, dai: 1650, mo: 0.11 },
    { x0: 900, rong: 60, dai: 1200, mo: 0.09 },
  ];
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'screen', zIndex: 15 }}>
      <defs>
        <linearGradient id={maId} x1="0" y1="0" x2="0.55" y2="1">
          <stop offset="0%" stopColor={mau} stopOpacity={1} />
          <stop offset="70%" stopColor={mau} stopOpacity={0.25} />
          <stop offset="100%" stopColor={mau} stopOpacity={0} />
        </linearGradient>
      </defs>
      {TIA.map((t, i) => {
        const x = t.x0 + lac * (1 + i * 0.3);
        const xd = x + t.dai * 0.62;
        return (
          <polygon
            key={`tsc-${i}`}
            points={`${(x - 40).toFixed(1)},-20 ${(x + t.rong).toFixed(1)},-20 ${(xd + t.rong * 2.2).toFixed(1)},${t.dai} ${(xd - 40).toFixed(1)},${t.dai}`}
            fill={`url(#${maId})`}
            opacity={t.mo * nhip * doMo}
          />
        );
      })}
    </svg>
  );
};
