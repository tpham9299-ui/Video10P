import React from 'react';
import { bamTatDinh } from '../vfx/tat_dinh';

/**
 * Lop TIEN CANH Parallax Anime v4.0 cho nen minh hoa AI:
 * tia nang xien + la roi lon gan ong kinh truot nhanh hon nen theo panX may quay (chieu sau 2.5D).
 * 100% tat dinh theo frame, vector phang, KHONG lam mo.
 */
export const LopTienCanhParallax: React.FC<{
  frame: number;
  panX: number;
  laTrongNha: boolean;
  coNang: boolean;
  laKhungTranhDacTa?: boolean;
  maId: string;
}> = ({ frame, panX, laTrongNha, coNang, laKhungTranhDacTa = false, maId }) => {
  // Tien canh dich nguoc chieu va manh hon nen (he so 0.45) -> parallax
  const lechTienCanh = -Math.max(-180, Math.min(180, panX)) * 0.45;
  const nhip = 0.8 + 0.2 * Math.sin(frame * 0.05);
  const soLa = laTrongNha || laKhungTranhDacTa ? 0 : 6;
  const soBui = laTrongNha ? 9 : 4;
  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <defs>
        <linearGradient id={`${maId}-tia`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0%" stopColor="#FFF4C7" stopOpacity={0.3 * nhip} />
          <stop offset="100%" stopColor="#FFF4C7" stopOpacity={0} />
        </linearGradient>
      </defs>
      {coNang && (
        <g transform={`translate(${(lechTienCanh * 0.6).toFixed(1)}, 0)`}>
          <polygon points="-120,-20 120,-20 760,1100 380,1100" fill={`url(#${maId}-tia)`} />
          <polygon points="1500,-20 1600,-20 1960,760 1780,760" fill={`url(#${maId}-tia)`} opacity={0.6} />
        </g>
      )}
      {/* Hat bui lon gan ong kinh (tien canh) */}
      {Array.from({ length: soBui }).map((_, i) => {
        const x0 = bamTatDinh(i * 71 + 5) * 1920;
        const y0 = bamTatDinh(i * 43 + 17) * 1080;
        const y = (((y0 - frame * (0.6 + (i % 3) * 0.3)) % 1100) + 1100) % 1100 - 10;
        const x = (((x0 + lechTienCanh + Math.sin(frame * 0.03 + i) * 30) % 1980) + 1980) % 1980 - 30;
        return (
          <circle key={`bui-tc-${i}`} cx={x.toFixed(1)} cy={y.toFixed(1)} r={4 + (i % 3) * 2.5} fill="#FFF6D8" fillOpacity={0.22 + 0.18 * Math.abs(Math.sin(frame * 0.06 + i))} />
        );
      })}
      {/* La roi lon tien canh */}
      {Array.from({ length: soLa }).map((_, i) => {
        const x0 = bamTatDinh(i * 37 + 3) * 1920;
        const y0 = bamTatDinh(i * 59 + 11) * 1080;
        const y = ((y0 + frame * (3.2 + (i % 3))) % 1240) - 80;
        const x = (((x0 + lechTienCanh + Math.sin(frame * 0.06 + i * 1.3) * 70 + frame * 1.6) % 2120) + 2120) % 2120 - 100;
        const xoay = (frame * (3 + (i % 4)) + i * 53) % 360;
        const s = 1.8 + (i % 3) * 0.6;
        const mau = i % 2 === 0 ? '#D97706' : '#B45309';
        return (
          <g key={`la-tc-${i}`} transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${xoay.toFixed(1)}) scale(${s})`}>
            <path d="M -12 0 Q 0 -10 14 0 Q 0 10 -12 0 Z" fill={mau} stroke="#7C2D12" strokeWidth={1.2} />
            <path d="M -10 0 L 12 0" stroke="#7C2D12" strokeWidth={0.9} />
          </g>
        );
      })}
    </svg>
  );
};
