import React from 'react';
import { Freeze } from 'remotion';
import {
  layDoDaiChuyenCanhAnime,
  tinhChuyenCanhAnime,
  type ChuyenCanhAnime,
} from './cu_may_anime';
import { bamTatDinh } from './tat_dinh';

/**
 * 3 CHUYEN CANH ANIME KICH TINH v4.0 (8-10 frame, KHONG lam mo, tat dinh 100%):
 * - anime_flash_cut: 3 vet cat sang xeo (trang / vang / vien den) quet qua canh truoc
 *   -> bung trang + tia nổ toa tam tat nhanh tren canh moi.
 * - whip_pan_toc_do: lia ngang cuc nhanh + nghieng skew theo quan tinh + vach toc do ngang 2 lop.
 * - iris_dong_mo: iris dong tren canh truoc, mo ra tren canh moi; vanh iris vien den + vang mong.
 */
export const ChuyenCanhAnimeKhung: React.FC<{
  loai: ChuyenCanhAnime;
  frame: number;
  noiDungMoi: React.ReactNode;
  noiDungTruoc?: React.ReactNode;
  frameCuoiCanhTruoc: number;
}> = ({ loai, frame, noiDungMoi, noiDungTruoc, frameCuoiCanhTruoc }) => {
  if (frame >= layDoDaiChuyenCanhAnime(loai)) {
    return <>{noiDungMoi}</>;
  }
  const tt = tinhChuyenCanhAnime(loai, frame);
  const canhTruoc = noiDungTruoc ? (
    <Freeze frame={Math.max(0, frameCuoiCanhTruoc)}>{noiDungTruoc}</Freeze>
  ) : null;

  if (loai === 'anime_flash_cut') {
    if (tt.hienCanhTruoc && canhTruoc) {
      const x = -500 + tt.giaTri * 2900;
      const vet = (dx: number, rong: number, mau: string) => (
        <polygon points={`${x + dx - rong},1080 ${x + dx + rong},1080 ${x + dx + 420 + rong},0 ${x + dx + 420 - rong},0`} fill={mau} />
      );
      return (
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', isolation: 'isolate' }}>
          {canhTruoc}
          <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, zIndex: 40 }}>
            {vet(-260, 14, '#0A0A12')}
            {vet(-220, 26, '#FDE68A')}
            {vet(0, 170, '#0A0A12')}
            {vet(0, 150, '#FFFFFF')}
            {vet(240, 10, '#FFFFFF')}
          </svg>
        </div>
      );
    }
    const doTrang = tt.hienCanhTruoc ? 1 : tt.giaTri;
    return (
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', isolation: 'isolate' }}>
        {noiDungMoi}
        <div style={{ position: 'absolute', inset: 0, backgroundColor: '#FFFFFF', opacity: doTrang, zIndex: 40 }} />
        {/* Tia no toa tam mo dan cung lop trang */}
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, zIndex: 41, opacity: doTrang }}>
          {Array.from({ length: 28 }).map((_, i) => {
            const goc = (i / 28) * Math.PI * 2 + bamTatDinh(i * 7) * 0.1;
            const r0 = 260 + bamTatDinh(i * 13 + 3) * 200;
            const rong = 0.012 + bamTatDinh(i * 5) * 0.012;
            return (
              <polygon
                key={`no-${i}`}
                points={`${960 + Math.cos(goc - rong) * 1400},${540 + Math.sin(goc - rong) * 1400} ${960 + Math.cos(goc + rong) * 1400},${540 + Math.sin(goc + rong) * 1400} ${960 + Math.cos(goc) * r0},${540 + Math.sin(goc) * r0}`}
                fill="#FDE68A"
                fillOpacity={0.8}
              />
            );
          })}
        </svg>
      </div>
    );
  }

  if (loai === 'whip_pan_toc_do') {
    const dich = tt.giaTri;
    // Quan tinh: nghieng skew lon nhat o giua cu lia
    const skew = -10 * Math.sin(tt.tienDo * Math.PI);
    return (
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', isolation: 'isolate', backgroundColor: '#0B0B12' }}>
        {canhTruoc && (
          <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(-dich).toFixed(1)}px) skewX(${skew.toFixed(2)}deg)` }}>{canhTruoc}</div>
        )}
        <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(1920 - dich).toFixed(1)}px) skewX(${skew.toFixed(2)}deg)` }}>{noiDungMoi}</div>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, zIndex: 40 }}>
          {Array.from({ length: 40 }).map((_, i) => {
            const y = bamTatDinh(i * 13 + frame * 7) * 1080;
            const dai = 500 + bamTatDinh(i * 31 + frame) * 1100;
            const x = bamTatDinh(i * 17 + frame * 3) * 1920 - dai / 2;
            const day = 2 + (i % 4) * 2;
            return (
              <g key={`whip-${i}`}>
                <rect x={x} y={y - 1} width={dai} height={day + 2} fill="#05050A" fillOpacity={0.5} />
                <rect x={x} y={y} width={dai} height={day} fill={i % 5 === 0 ? '#FDE68A' : '#FFFFFF'} fillOpacity={0.7} />
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  // iris_dong_mo
  const r = Math.max(0, tt.giaTri);
  const d = `M 0 0 H 1920 V 1080 H 0 Z M ${960 - r} 540 a ${r} ${r} 0 1 0 ${r * 2} 0 a ${r} ${r} 0 1 0 ${-r * 2} 0 Z`;
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', isolation: 'isolate', backgroundColor: '#05050A' }}>
      {tt.hienCanhTruoc ? canhTruoc : noiDungMoi}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, zIndex: 40 }}>
        <path d={d} fill="#05050A" fillRule="evenodd" />
        {r > 4 && r < 1100 && (
          <g fill="none">
            <circle cx={960} cy={540} r={r} stroke="#05050A" strokeWidth={18} />
            <circle cx={960} cy={540} r={r + 4} stroke="#F5C542" strokeWidth={4} />
          </g>
        )}
      </svg>
    </div>
  );
};
