import React from 'react';
import { useCurrentFrame } from 'remotion';
import type { Canh, ThongTinNhanVat } from '../kieu_dai';
import { tinhPhuDeAnime } from './phu_de_logic';
import { kepGiaTri } from '../xuong/duong_cong';

/**
 * PHU DE PHIM ANIME DIEN ANH v4.0: dan day man hinh (thay bong bong o canh nghiem tuc).
 * - Nhan ten gon: the nghieng mau nhan dien nhan vat + vet mau doc ben trai khoi chu.
 * - Chu trang dam vien toi sac (paint-order stroke) + bong cung lech xuong (KHONG lam mo).
 * - Doc thoai noi tam: in nghieng, ngoac kep, tong lam nhat.
 * Dai gradient toi day giup doc ro tren moi nen.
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
          height: 260,
          background: 'linear-gradient(180deg, rgba(6,7,14,0) 0%, rgba(6,7,14,0.42) 55%, rgba(6,7,14,0.7) 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 180,
          right: 180,
          bottom: 50,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          opacity: doMo,
          transform: `translateY(${((1 - doMo) * 10).toFixed(1)}px)`,
          fontFamily: '"Segoe UI", Arial, sans-serif',
        }}
      >
        {pd.ten && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              backgroundColor: pd.inNghieng ? 'rgba(10,14,30,0.85)' : pd.mauNhanDien,
              border: '3px solid #08080C',
              boxShadow: '4px 4px 0 #08080C',
              padding: '3px 18px 3px 12px',
              transform: 'skewX(-12deg)',
            }}
          >
            <div style={{ width: 8, height: 22, backgroundColor: pd.inNghieng ? pd.mauNhanDien : '#FFFFFF', transform: 'skewX(12deg)' }} />
            <div
              style={{
                color: pd.inNghieng ? '#DCE6FF' : '#FFFFFF',
                fontSize: 23,
                fontWeight: 900,
                letterSpacing: 3,
                textTransform: 'uppercase',
                WebkitTextStroke: '3px rgba(8,8,12,0.9)',
                paintOrder: 'stroke fill',
                transform: 'skewX(12deg)',
              }}
            >
              {pd.ten}
              {pd.inNghieng ? ' (suy nghĩ)' : ''}
            </div>
          </div>
        )}
        <div style={{ display: 'flex', alignItems: 'stretch', gap: 16, maxWidth: 1500 }}>
          {/* Vet mau nhan vat dang noi */}
          {pd.ten && <div style={{ width: 7, borderRadius: 3, backgroundColor: pd.mauNhanDien, boxShadow: '0 0 0 3px rgba(8,8,12,0.9)', flexShrink: 0 }} />}
          <div
            style={{
              color: pd.inNghieng ? '#E6ECFF' : '#FFFFFF',
              fontSize: 42,
              fontWeight: pd.inNghieng ? 600 : 800,
              fontStyle: pd.inNghieng ? 'italic' : 'normal',
              lineHeight: 1.28,
              textAlign: 'center',
              letterSpacing: 0.3,
              WebkitTextStroke: '8px rgba(6, 6, 10, 0.95)',
              paintOrder: 'stroke fill',
              textShadow: '0 4px 0 rgba(6, 6, 10, 0.95), 3px 5px 0 rgba(6, 6, 10, 0.6)',
            }}
          >
            {pd.inNghieng ? `“${pd.noiDung}”` : pd.noiDung}
          </div>
        </div>
      </div>
    </div>
  );
};
