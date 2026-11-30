import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { tinhTrangThaiTheTenHoi } from './phu_de_logic';

type TheTenHoiProps = {
  tenChuong: string;
  phuDeHoi?: string;
  chiSoHoi: number;
};

/**
 * The ten Hoi dien anh Flat Editorial (v4.0):
 * - Lop phu toi ban trong suot TOAN KHUNG (khong blur) mo vao/ra cung the -> chu ten hoi
 *   khong bao gio de roi len chu nen phia sau (vd: bang "Can Cu Toi Mat" cua canh mo dau).
 * - Typography gon: nhan "HOI n" mau nhan, ten hoi lon, vach nhan mong, phu de nhe.
 * - Chi hien 2.8 giay dau moi Hoi roi mo bien mat hoan toan (Clean Cinema UI).
 */
export const TheTenHoi: React.FC<TheTenHoiProps> = ({
  tenChuong,
  phuDeHoi,
  chiSoHoi,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const trangThai = tinhTrangThaiTheTenHoi(frame, fps);

  if (!trangThai.dangHien || trangThai.opacity <= 0.01) {
    return null;
  }

  const mauNhan = '#F2B544';

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 38,
        opacity: trangThai.opacity,
      }}
    >
      {/* Lop phu toi toan khung (gradient phang, khong blur) dim noi dung phia sau */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(10, 11, 18, 0.78) 0%, rgba(10, 11, 18, 0.7) 50%, rgba(10, 11, 18, 0.8) 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          bottom: 150,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `translate3d(0, ${(trangThai.dichY * 0.5).toFixed(2)}px, 0)`,
          fontFamily: 'Segoe UI, Arial, sans-serif',
          textAlign: 'center',
          padding: '0 180px',
        }}
      >
        <div
          style={{
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: 6,
            color: mauNhan,
            textTransform: 'uppercase',
            marginBottom: 14,
          }}
        >
          Hồi {chiSoHoi + 1}
        </div>
        <div
          style={{
            fontSize: 58,
            fontWeight: 900,
            lineHeight: 1.16,
            color: '#F7F2E8',
            maxWidth: 1400,
            textShadow: '0 4px 0 rgba(0, 0, 0, 0.45)',
          }}
        >
          {tenChuong}
        </div>
        <div
          style={{
            width: 120,
            height: 4,
            borderRadius: 2,
            backgroundColor: mauNhan,
            marginTop: 22,
            marginBottom: phuDeHoi ? 18 : 0,
          }}
        />
        {phuDeHoi && (
          <div
            style={{
              fontSize: 26,
              fontWeight: 600,
              lineHeight: 1.35,
              color: '#D9D2C3',
              maxWidth: 1200,
            }}
          >
            {phuDeHoi}
          </div>
        )}
      </div>
    </div>
  );
};
