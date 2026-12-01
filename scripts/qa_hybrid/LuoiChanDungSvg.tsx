import React from 'react';
import { Composition, registerRoot } from 'remotion';
import type { LoaiBieuCam, ThongTinNhanVat } from '../../src/kieu_dai';
import type { KhauHinhMieng } from '../../src/nhanvat/lip_sync';
import { NhanVatAnime } from '../../src/nhanvat/NhanVatAnime';

/**
 * Entry Remotion RIENG cho QA v4.1 (khong dang ky trong src/Root.tsx):
 * ve luoi chan dung 2x2 (binh_thuong | vui_ve / suy_tu | bat_ngo) cua nhan vat SVG tren phong chroma #00FF00
 * -> dau vao "bo anh minh hoa sach" cho chinh pipeline Pillow tao_nhan_vat_ai.py (tach nen BFS + bong_lung.png)
 * khi khong co quota model tao anh. 100% tat dinh.
 */
type Props = { thongTin: ThongTinNhanVat; phong?: string };

const O: ReadonlyArray<{ bieuCam: LoaiBieuCam; mieng: KhauHinhMieng }> = [
  { bieuCam: 'binh_thuong', mieng: 0 },
  { bieuCam: 'vui_tuoi', mieng: 2 },
  { bieuCam: 'tram_tu', mieng: 0 },
  { bieuCam: 'ngac_nhien', mieng: 3 },
];

const CANH_O = 640;

const LuoiChanDung: React.FC<Props> = ({ thongTin, phong = '#00FF00' }) => (
  <svg width={CANH_O * 2} height={CANH_O * 2} viewBox={`0 0 ${CANH_O * 2} ${CANH_O * 2}`}>
    <rect x={0} y={0} width={CANH_O * 2} height={CANH_O * 2} fill={phong} />
    {O.map((o, i) => {
      const ox = (i % 2) * CANH_O;
      const oy = Math.floor(i / 2) * CANH_O;
      const tiLe = 0.8;
      return (
        <g key={o.bieuCam}>
          <defs>
            <clipPath id={`o-${i}`}>
              <rect x={ox} y={oy} width={CANH_O} height={CANH_O} />
            </clipPath>
          </defs>
          <g clipPath={`url(#o-${i})`}>
            <NhanVatAnime
              thongTin={thongTin}
              x={ox + CANH_O / 2 - 10}
              y={oy + CANH_O - 560 * tiLe + 24}
              tiLe={tiLe}
              huongMat="nghieng_3_4"
              huong="phai"
              khung="ban_than"
              bieuCam={o.bieuCam}
              khauHinhMieng={o.mieng}
              frame={40}
              tuTheTay="tha_long"
              cuongDoGio={0}
              cuongDoRim={0.35}
              maId={`luoi-${thongTin.id}-${i}`}
            />
          </g>
        </g>
      );
    })}
  </svg>
);

const NV_MAC_DINH: ThongTinNhanVat = {
  id: 'nv',
  ten: 'NV',
  mauThan: '#1E293B',
  mauChuDao: '#2F6FDE',
  phuKien: 'khong',
};

registerRoot(() => (
  <Composition
    id="LuoiChanDungSvg"
    component={LuoiChanDung}
    width={CANH_O * 2}
    height={CANH_O * 2}
    fps={30}
    durationInFrames={1}
    defaultProps={{ thongTin: NV_MAC_DINH }}
  />
));
