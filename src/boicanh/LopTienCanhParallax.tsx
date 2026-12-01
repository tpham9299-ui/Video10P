import React from 'react';
import { bamTatDinh } from '../vfx/tat_dinh';
import { HE_SO_PARALLAX_TIEN_CANH, tinhLechParallax } from './parallax_logic';

export { HE_SO_PARALLAX_TIEN_CANH, tinhLechParallax };

/**
 * Lop TIEN CANH Parallax DA TANG Anime v4.0 (chieu sau 2.5D nhu phim):
 *  tang 1 (cham, he so 0.25): bui / hat anh sang lom dom
 *  tang 2 (vua, he so 0.45): la roi lon gan ong kinh + tia nang xien
 *  tang 3 (nhanh, he so 0.9): khung cua toi / tan la toi o mep khung (silhouette tien canh)
 * Moi tang truot NGUOC chieu panX voi toc do khac nhau -> nen AI "sau" nhu phim 2.5D.
 * 100% tat dinh theo frame, vector phang + gradient, KHONG lam mo.
 */

export const LopTienCanhParallax: React.FC<{
  frame: number;
  panX: number;
  laTrongNha: boolean;
  coNang: boolean;
  laKhungTranhDacTa?: boolean;
  /** Ve silhouette khung cua / tan la toi o mep (tang nhanh nhat) */
  coKhungToi?: boolean;
  maId: string;
}> = ({ frame, panX, laTrongNha, coNang, laKhungTranhDacTa = false, coKhungToi = false, maId }) => {
  const lechBui = tinhLechParallax(panX, HE_SO_PARALLAX_TIEN_CANH.bui);
  const lechLa = tinhLechParallax(panX, HE_SO_PARALLAX_TIEN_CANH.la);
  const lechKhung = tinhLechParallax(panX, HE_SO_PARALLAX_TIEN_CANH.khungToi);
  const nhip = 0.8 + 0.2 * Math.sin(frame * 0.05);
  const soLa = laTrongNha || laKhungTranhDacTa ? 0 : 6;
  const soBui = laTrongNha ? 12 : 7;
  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <defs>
        <linearGradient id={`${maId}-tia`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0%" stopColor="#FFF4C7" stopOpacity={0.3 * nhip} />
          <stop offset="100%" stopColor="#FFF4C7" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={`${maId}-hat`}>
          <stop offset="0%" stopColor="#FFF6D8" stopOpacity={0.85} />
          <stop offset="55%" stopColor="#FFF6D8" stopOpacity={0.3} />
          <stop offset="100%" stopColor="#FFF6D8" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${maId}-khung`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#06070D" stopOpacity={0.96} />
          <stop offset="100%" stopColor="#151826" stopOpacity={0.9} />
        </linearGradient>
      </defs>
      {coNang && (
        <g transform={`translate(${(lechLa * 0.6).toFixed(1)}, 0)`}>
          <polygon points="-120,-20 120,-20 760,1100 380,1100" fill={`url(#${maId}-tia)`} />
          <polygon points="1500,-20 1600,-20 1960,760 1780,760" fill={`url(#${maId}-tia)`} opacity={0.6} />
        </g>
      )}
      {/* TANG 1: bui / hat anh sang lom dom (cham) */}
      {Array.from({ length: soBui }).map((_, i) => {
        const x0 = bamTatDinh(i * 71 + 5) * 1920;
        const y0 = bamTatDinh(i * 43 + 17) * 1080;
        const y = (((y0 - frame * (0.5 + (i % 3) * 0.25)) % 1100) + 1100) % 1100 - 10;
        const x = (((x0 + lechBui + Math.sin(frame * 0.03 + i) * 30) % 1980) + 1980) % 1980 - 30;
        const r = 5 + (i % 4) * 3;
        return (
          <circle
            key={`bui-tc-${i}`}
            cx={x.toFixed(1)}
            cy={y.toFixed(1)}
            r={r}
            fill={`url(#${maId}-hat)`}
            opacity={0.35 + 0.35 * Math.abs(Math.sin(frame * 0.06 + i))}
          />
        );
      })}
      {/* TANG 2: la roi lon tien canh (vua) */}
      {Array.from({ length: soLa }).map((_, i) => {
        const x0 = bamTatDinh(i * 37 + 3) * 1920;
        const y0 = bamTatDinh(i * 59 + 11) * 1080;
        const y = ((y0 + frame * (3.2 + (i % 3))) % 1240) - 80;
        const x = (((x0 + lechLa + Math.sin(frame * 0.06 + i * 1.3) * 70 + frame * 1.6) % 2120) + 2120) % 2120 - 100;
        const xoay = (frame * (3 + (i % 4)) + i * 53) % 360;
        const s = 1.8 + (i % 3) * 0.6;
        const mau = i % 2 === 0 ? '#D97706' : '#B45309';
        return (
          <g key={`la-tc-${i}`} transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${xoay.toFixed(1)}) scale(${s})`}>
            <path d="M -12 0 Q 0 -10 14 0 Q 0 10 -12 0 Z" fill={mau} stroke="#7C2D12" strokeWidth={1.2} />
            <path d="M -12 0 Q 0 -10 14 0 Z" fill="#000000" fillOpacity={0.18} />
            <path d="M -10 0 L 12 0" stroke="#7C2D12" strokeWidth={0.9} />
          </g>
        );
      })}
      {/* TANG 3: silhouette tien canh toi (nhanh nhat) */}
      {coKhungToi && (
        <g transform={`translate(${lechKhung.toFixed(1)}, 0)`}>
          {laTrongNha ? (
            <g>
              {/* Khung cua toi mep trai + dam tran */}
              <path d="M -200 -20 L 70 -20 L 70 1100 L -200 1100 Z" fill={`url(#${maId}-khung)`} />
              <path d="M 70 -20 L 92 -20 L 92 1100 L 70 1100 Z" fill="#2A2F45" fillOpacity={0.9} />
              <path d="M -200 -20 L 2200 -20 L 2200 34 Q 1000 58 -200 40 Z" fill="#06070D" fillOpacity={0.85} />
            </g>
          ) : (
            <g fill="#07100B" fillOpacity={0.92}>
              {/* Tan la toi goc tren phai + goc duoi trai */}
              {Array.from({ length: 9 }).map((_, i) => {
                const cx = 1720 + i * 46 + Math.sin(frame * 0.04 + i) * 6;
                const cy = -30 + (i % 3) * 52 + i * 8;
                return <ellipse key={`tan-${i}`} cx={cx} cy={cy} rx={70} ry={34} transform={`rotate(${-24 + i * 7} ${cx} ${cy})`} />;
              })}
              {Array.from({ length: 6 }).map((_, i) => {
                const cx = -40 + i * 40 + Math.sin(frame * 0.05 + i) * 5;
                const cy = 1060 - (i % 3) * 40;
                return <ellipse key={`bui-toi-${i}`} cx={cx} cy={cy} rx={64} ry={30} transform={`rotate(${20 - i * 9} ${cx} ${cy})`} />;
              })}
            </g>
          )}
        </g>
      )}
    </svg>
  );
};
