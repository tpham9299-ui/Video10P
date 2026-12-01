import React from 'react';
import { useCurrentFrame } from 'remotion';
import type { Canh, ThongTinNhanVat } from '../kieu_dai';
import { tinhPhuDeAnime } from './phu_de_logic';
import { kepGiaTri } from '../xuong/duong_cong';

/**
 * PHU DE PHIM ANIME v4.0: nam gon day man hinh, vach mau nhan dien + the ten nhan vat tinh gon
 * kieu phu de anime Nhat, chu sac net vien cung (paint-order stroke, KHONG lam mo),
 * in nghieng tinh te cho doc thoai noi tam. Dai toi gradient day giup doc ro tren moi nen.
 */
export const PhuDeAnime: React.FC<{
  canh: Canh;
  banDoNhanVat: Record<string, ThongTinNhanVat>;
}> = ({ canh, banDoNhanVat }) => {
  const frame = useCurrentFrame();
  const pd = tinhPhuDeAnime(canh, frame, banDoNhanVat);
  if (!pd) return null;
  const doMo = kepGiaTri((frame - pd.batDauFrame + 1) / 4, 0, 1);
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 30 }}>
      {/* Dai gradient toi day man hinh (phang, khong lam mo) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 250,
          background: 'linear-gradient(180deg, rgba(6,7,14,0) 0%, rgba(6,7,14,0.38) 55%, rgba(6,7,14,0.62) 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 200,
          right: 200,
          bottom: 52,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
          opacity: doMo,
          transform: `translateY(${((1 - doMo) * 8).toFixed(1)}px)`,
          fontFamily: '"Segoe UI", Arial, sans-serif',
        }}
      >
        {pd.ten && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 34, height: 6, backgroundColor: pd.mauNhanDien, borderRadius: 3, boxShadow: '0 0 0 2px rgba(8,8,12,0.85)' }} />
            <div
              style={{
                color: '#FFFFFF',
                fontSize: 24,
                fontWeight: 800,
                letterSpacing: 3,
                textTransform: 'uppercase',
                WebkitTextStroke: '4px rgba(8,8,12,0.9)',
                paintOrder: 'stroke fill',
              }}
            >
              {pd.ten}
              {pd.inNghieng ? ' (suy nghĩ)' : ''}
            </div>
            <div style={{ width: 34, height: 6, backgroundColor: pd.mauNhanDien, borderRadius: 3, boxShadow: '0 0 0 2px rgba(8,8,12,0.85)' }} />
          </div>
        )}
        <div
          style={{
            color: pd.inNghieng ? '#E6ECFF' : '#FFFFFF',
            fontSize: 40,
            fontWeight: pd.inNghieng ? 600 : 700,
            fontStyle: pd.inNghieng ? 'italic' : 'normal',
            lineHeight: 1.3,
            textAlign: 'center',
            maxWidth: 1480,
            letterSpacing: 0.3,
            WebkitTextStroke: '7px rgba(8, 8, 12, 0.94)',
            paintOrder: 'stroke fill',
            textShadow: '0 3px 0 rgba(8, 8, 12, 0.9)',
          }}
        >
          {pd.inNghieng ? `“${pd.noiDung}”` : pd.noiDung}
        </div>
      </div>
    </div>
  );
};
