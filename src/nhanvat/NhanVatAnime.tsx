import React from 'react';
import type {
  LoaiBieuCam,
  LoaiCoRau,
  LoaiKieuToc,
  LoaiTrangPhuc,
  ThongTinNhanVat,
} from '../kieu_dai';
import type { KhauHinhMieng } from './lip_sync';
import {
  chuanHoaMauDaTuNhien,
  lamSangMauHex,
  lamToiMauHex,
  tinhBoMauDa,
  tronMauHex,
} from './hoa_trang_va_anh_sang';
import {
  tinhChopMatAnime,
  tinhChuyenDongLimited,
  tinhHuongNhinDongTu,
  tinhThamSoMatAnime,
  type HuongMatAnime,
  type KhungNhanVatAnime,
  type ThamSoMatAnime,
  type TuTheTayAnime,
} from './anime_logic';
import { bamChuoiTatDinh } from '../vfx/tat_dinh';

/**
 * NHAN VAT ANIME CEL-SHADED v4.0 (Naruto / One Piece x Dr. Stone):
 * - Ti le thanh thoat, cam gon mem, mat Anime nhieu lop (mong mat 2 tong + 2 diem sang + mi chop + long may nghieng),
 *   bong co, dai sang toc (hair highlight band), do bong cel 2 sac do.
 * - 3 goc quay mat: chinh_dien | nghieng_3_4 | bong_lung_sau_vai (tien canh qua vai, toi mau gon, KHONG lam mo).
 * - Limited Animation: toc mai/duoi toc/vat ao rung theo sin(frame), vai phap phong nhip tho.
 * - Khung ban_than (nguc/eo tro len) hoac toan_than; che do Chibi dau to.
 * Goc toa do: TAM DAU (0,0). Mat nhin sang PHAI man hinh; huong='trai' -> lat guong.
 * 100% tat dinh (frame + seed), khong lam mo, khong ham ngau nhien.
 */

export type NhanVatAnimeProps = {
  thongTin: ThongTinNhanVat;
  /** Toa do tam dau tren khung 1920x1080 */
  x: number;
  y: number;
  tiLe?: number;
  huongMat?: HuongMatAnime;
  /** Huong nhin: 'phai' (mac dinh) | 'trai' (lat guong) */
  huong?: 'trai' | 'phai';
  khung?: KhungNhanVatAnime;
  bieuCam?: LoaiBieuCam;
  khauHinhMieng?: KhauHinhMieng;
  frame: number;
  tuTheTay?: TuTheTayAnime;
  /** Nhin xa xam (doc thoai noi tam) */
  nhinXaXam?: boolean;
  /** Do toi mau tien canh qua vai 0..0.7 */
  doToi?: number;
  cheDoChibi?: boolean;
  /** Ghi de trang phuc/toc/rau/mau ao trong canh */
  trangPhuc?: LoaiTrangPhuc;
  kieuToc?: LoaiKieuToc | null;
  coRau?: LoaiCoRau;
  mauAo?: string;
  /** Tien to id duy nhat cho clipPath/gradient */
  maId?: string;
  /** Cuong do gio cho toc/vat ao */
  cuongDoGio?: number;
};

type BangMauAnime = {
  da: string;
  daBong: string;
  daSang: string;
  vienDa: string;
  maUng: string;
  toc: string;
  tocBong: string;
  tocSang: string;
  vienToc: string;
  ao: string;
  aoBong: string;
  aoSang: string;
  vienAo: string;
  quan: string;
  quanBong: string;
  nhan: string;
  nhanBong: string;
  irisToi: string;
  irisSang: string;
  muc: string;
  trongMieng: string;
  trang: string;
};

const BANG_MAU_TOC_TU_NHIEN = ['#2B211C', '#3A2A20', '#4B3324', '#232838', '#5A3B26', '#1E1A24'];

function taoBangMau(
  thongTin: ThongTinNhanVat,
  seed: number,
  laGia: boolean,
  mauAoChinh: string,
  trangPhuc: LoaiTrangPhuc,
  doToi: number,
): BangMauAnime {
  const toiHoa = (c: string): string => (doToi > 0 ? tronMauHex(c, '#0C1020', doToi) : c);
  const daGoc = chuanHoaMauDaTuNhien(thongTin.mauDa, seed);
  const boDa = tinhBoMauDa(daGoc);
  const tocGoc = laGia ? '#E3E0DA' : BANG_MAU_TOC_TU_NHIEN[seed % BANG_MAU_TOC_TU_NHIEN.length];
  const aoGoc = trangPhuc === 'ao_choang_hy_lap' ? '#EFE6D4' : trangPhuc === 'quan_phuc_co' ? '#1F2A3D' : mauAoChinh;
  const nhanGoc = thongTin.mauChuDao || '#2563EB';
  return {
    da: toiHoa(boDa.da),
    daBong: toiHoa(boDa.daBong),
    daSang: toiHoa(boDa.daSang),
    vienDa: toiHoa(boDa.vienDa),
    maUng: toiHoa(boDa.maUng),
    toc: toiHoa(tocGoc),
    tocBong: toiHoa(laGia ? '#A8A29E' : lamToiMauHex(tocGoc, 0.42)),
    tocSang: toiHoa(laGia ? '#FFFFFF' : lamSangMauHex(tocGoc, 0.42)),
    vienToc: toiHoa(laGia ? '#57534E' : lamToiMauHex(tocGoc, 0.62)),
    ao: toiHoa(aoGoc),
    aoBong: toiHoa(lamToiMauHex(aoGoc, 0.3)),
    aoSang: toiHoa(lamSangMauHex(aoGoc, 0.26)),
    vienAo: toiHoa(tronMauHex(lamToiMauHex(aoGoc, 0.66), '#1A1A1A', 0.4)),
    quan: toiHoa(trangPhuc === 'ao_co_an_do' ? '#EFE3CB' : '#2E3646'),
    quanBong: toiHoa(trangPhuc === 'ao_co_an_do' ? '#CDBE9F' : '#1D2330'),
    nhan: toiHoa(nhanGoc),
    nhanBong: toiHoa(lamToiMauHex(nhanGoc, 0.35)),
    irisToi: toiHoa(tronMauHex(lamToiMauHex(nhanGoc, 0.55), '#1B1020', 0.3)),
    irisSang: toiHoa(lamSangMauHex(tronMauHex(nhanGoc, '#B07A3A', 0.35), 0.22)),
    muc: toiHoa('#24181A'),
    trongMieng: toiHoa('#6B2228'),
    trang: toiHoa('#FFFFFF'),
  };
}

// ---------------------------------------------------------------------------
// MAT ANIME NHIEU LOP (toa do cuc bo: tam mat (0,0), phia duoi mat = +x)
// ---------------------------------------------------------------------------
const MatAnime: React.FC<{
  m: BangMauAnime;
  tham: ThamSoMatAnime;
  chop: number;
  dx: number;
  dy: number;
  laNu: boolean;
  idClip: string;
  tiLeMat?: number;
}> = ({ m, tham, chop, dx, dy, laNu, idClip, tiLeMat = 1 }) => {
  const cao = 56 * tham.moMat * (1 - chop) * tiLeMat;
  const rong = 23 * tiLeMat;
  const nham = chop >= 0.82 || cao < 7;
  if (tham.matCuoiCong) {
    return (
      <g>
        <path d={`M ${-rong} 8 Q 0 ${-14 * tiLeMat} ${rong + 3} 6`} fill="none" stroke={m.muc} strokeWidth={6} strokeLinecap="round" />
        {laNu && <path d={`M ${rong} 4 L ${rong + 9} -2`} stroke={m.muc} strokeWidth={4} strokeLinecap="round" />}
      </g>
    );
  }
  if (nham) {
    return (
      <g>
        <path d={`M ${-rong} 4 Q 0 ${12 * tiLeMat} ${rong + 3} 2`} fill="none" stroke={m.muc} strokeWidth={6} strokeLinecap="round" />
        {laNu && <path d={`M ${rong} 2 L ${rong + 9} -3`} stroke={m.muc} strokeWidth={4} strokeLinecap="round" />}
      </g>
    );
  }
  const nuaCao = cao / 2;
  const tamY = 4 + chop * 10; // mi khep keo tam mat xuong nhe
  const rIrisX = 15.5 * tiLeMat;
  const rIrisY = Math.min(nuaCao + 4, 23 * tiLeMat);
  const rDongTuX = 7 * tham.tiLeDongTu * tiLeMat;
  const rDongTuY = 10.5 * tham.tiLeDongTu * tiLeMat;
  const yTren = tamY - nuaCao;
  const yDuoi = tamY + nuaCao;
  const idGrad = `${idClip}-g`;
  return (
    <g>
      <defs>
        <clipPath id={idClip}>
          <ellipse cx={0} cy={tamY} rx={rong} ry={nuaCao} />
        </clipPath>
        <linearGradient id={idGrad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={m.irisToi} />
          <stop offset="55%" stopColor={m.irisToi} />
          <stop offset="100%" stopColor={m.irisSang} />
        </linearGradient>
      </defs>
      {/* Long trang */}
      <ellipse cx={0} cy={tamY} rx={rong} ry={nuaCao} fill={m.trang} />
      <g clipPath={`url(#${idClip})`}>
        {/* Bong mi tren do xuong long trang */}
        <rect x={-rong - 2} y={yTren - 2} width={rong * 2 + 4} height={Math.max(4, cao * 0.22)} fill={m.daBong} fillOpacity={0.55} />
        {/* Mong mat 2 tong */}
        <ellipse cx={dx} cy={tamY + 3 + dy} rx={rIrisX} ry={rIrisY} fill={`url(#${idGrad})`} stroke={m.muc} strokeWidth={2.2} />
        {/* Vanh sang day mong mat */}
        <path
          d={`M ${dx - rIrisX * 0.72} ${tamY + 3 + dy + rIrisY * 0.35} Q ${dx} ${tamY + 3 + dy + rIrisY * 0.95} ${dx + rIrisX * 0.72} ${tamY + 3 + dy + rIrisY * 0.35}`}
          fill="none"
          stroke={m.irisSang}
          strokeWidth={3}
          strokeOpacity={0.9}
        />
        {/* Dong tu */}
        <ellipse cx={dx} cy={tamY + 1 + dy} rx={rDongTuX} ry={rDongTuY} fill={m.muc} />
        {/* 2 diem sang trang */}
        <circle cx={dx - 6 * tiLeMat} cy={tamY - 6 * tiLeMat + dy} r={5.6 * tiLeMat} fill="#FFFFFF" />
        <circle cx={dx + 6.5 * tiLeMat} cy={tamY + 9 * tiLeMat + dy} r={2.6 * tiLeMat} fill="#FFFFFF" />
      </g>
      {/* Duong mi tren day + duoi mi hat ra ngoai */}
      <path
        d={`M ${-rong - 3} ${yTren + 7} Q ${-2} ${yTren - 7} ${rong + 2} ${yTren + 2} L ${rong + 9} ${yTren - 4} L ${rong + 4} ${yTren + 9} Q ${-2} ${yTren + 1} ${-rong + 1} ${yTren + 11} Z`}
        fill={m.muc}
      />
      {laNu && (
        <path d={`M ${rong + 2} ${yTren + 6} L ${rong + 12} ${yTren + 2}`} stroke={m.muc} strokeWidth={3.5} strokeLinecap="round" />
      )}
      {/* Mi duoi mong */}
      <path
        d={`M ${-rong * 0.55} ${yDuoi + 1} Q ${rong * 0.2} ${yDuoi + 4} ${rong * 0.85} ${yDuoi - 1}`}
        fill="none"
        stroke={m.muc}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeOpacity={0.85}
      />
    </g>
  );
};

const LongMay: React.FC<{ m: BangMauAnime; tham: ThamSoMatAnime; mauToc: string; tiLe?: number }> = ({
  m,
  tham,
  mauToc,
  tiLe = 1,
}) => (
  <g transform={`translate(0, ${tham.nangMay}) rotate(${-tham.nghiengMay})`}>
    {/* Vien mau da quanh long may de noi ro khi ve de len toc mai */}
    <path
      d={`M ${-22 * tiLe} 1 Q ${0} ${-9} ${24 * tiLe} 3 L ${24 * tiLe} 7 Q ${0} ${-3} ${-22 * tiLe} 6 Z`}
      fill={m.da}
      stroke={m.da}
      strokeWidth={7}
      strokeLinejoin="round"
    />
    <path
      d={`M ${-22 * tiLe} 1 Q ${0} ${-9} ${24 * tiLe} 3 L ${24 * tiLe} 7 Q ${0} ${-3} ${-22 * tiLe} 6 Z`}
      fill={mauToc}
      stroke={m.vienToc}
      strokeWidth={2.2}
      strokeLinejoin="round"
    />
  </g>
);

// ---------------------------------------------------------------------------
// MIENG 4 KHAU HINH
// ---------------------------------------------------------------------------
const MiengAnime: React.FC<{ m: BangMauAnime; khauHinh: KhauHinhMieng; cong: number; tiLe?: number }> = ({
  m,
  khauHinh,
  cong,
  tiLe = 1,
}) => {
  if (khauHinh === 0) {
    const w = 13 * tiLe;
    return (
      <path
        d={`M ${-w} 0 Q 0 ${cong * 8} ${w} ${-cong * 1.5}`}
        fill="none"
        stroke={m.muc}
        strokeWidth={3.4}
        strokeLinecap="round"
      />
    );
  }
  const rong = (khauHinh === 1 ? 10 : khauHinh === 2 ? 12 : 17) * tiLe;
  const cao = khauHinh === 1 ? 7 : khauHinh === 2 ? 17 : 25;
  return (
    <g>
      <path
        d={`M ${-rong} -2 Q 0 ${-4 + cong * 3} ${rong} -2 Q ${rong * 0.85} ${cao} 0 ${cao + 1} Q ${-rong * 0.85} ${cao} ${-rong} -2 Z`}
        fill={m.trongMieng}
        stroke={m.muc}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {khauHinh >= 2 && (
        <ellipse cx={1} cy={cao * 0.7} rx={rong * 0.55} ry={cao * 0.22} fill="#E1747C" />
      )}
      {khauHinh === 3 && (
        <path d={`M ${-rong * 0.8} 0 Q 0 3 ${rong * 0.8} 0 L ${rong * 0.7} 4 Q 0 6 ${-rong * 0.7} 4 Z`} fill="#FFFFFF" />
      )}
    </g>
  );
};

// ---------------------------------------------------------------------------
// TOC (sau dau + mai truoc) theo kieuToc / gioi tinh / do tuoi
// ---------------------------------------------------------------------------
type DinhMai = [number, number];

function taoDuongMai(
  xPhai: number,
  xTrai: number,
  yGoc: number,
  dinh: readonly DinhMai[],
  lech: number,
  yDinhDau = -154,
): string {
  let d = `M ${xPhai} ${yGoc}`;
  let truocX = xPhai;
  let truocY = yGoc;
  dinh.forEach(([tx0, ty], i) => {
    const tx = tx0 + lech * (0.6 + (i % 3) * 0.25);
    const ke = dinh[i + 1];
    const vx = ke ? (tx0 + ke[0]) / 2 + lech * 0.3 : xTrai;
    const vy = ke ? yGoc + 10 : yGoc;
    d += ` Q ${((truocX + tx) / 2 + 5).toFixed(1)} ${((truocY + ty) / 2).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`;
    d += ` Q ${((tx + vx) / 2 - 3).toFixed(1)} ${((ty + vy) / 2 - 6).toFixed(1)} ${vx.toFixed(1)} ${vy.toFixed(1)}`;
    truocX = vx;
    truocY = vy;
  });
  const giua = (xPhai + xTrai) / 2 + 6;
  d += ` C ${xTrai - 22} ${yDinhDau + 46} ${giua - 66} ${yDinhDau} ${giua} ${yDinhDau}`;
  d += ` C ${giua + 66} ${yDinhDau} ${xPhai + 22} ${yDinhDau + 46} ${xPhai} ${yGoc} Z`;
  return d;
}

const TocSau: React.FC<{
  m: BangMauAnime;
  kieu: LoaiKieuToc | 'nu_dai' | 'mac_dinh';
  laNghieng: boolean;
  laSauLung: boolean;
  duoi: number;
}> = ({ m, kieu, laNghieng, laSauLung, duoi }) => {
  if (kieu === 'hoi_hoi' || kieu === 'khan_quan') {
    return null;
  }
  const dai = kieu === 'toc_bac_dai' || kieu === 'nu_dai';
  const lx = laNghieng ? -14 : 0;
  if (dai) {
    const d = `M ${-112 + lx} -20 C ${-124 + lx} -100 -62 -146 ${lx * 0.5} -146 C 62 -146 ${122 + lx * 0.3} -100 ${114 + lx * 0.3} -20
      L ${120 + duoi * 0.6} 140 L ${132 + duoi} 250 L ${104 + duoi} 226 L ${100 + duoi * 0.8} 290 L ${72 + duoi * 0.6} 236
      L ${-70 + lx + duoi * 0.6} 236 L ${-98 + lx + duoi * 0.8} 290 L ${-104 + lx + duoi} 226 L ${-134 + lx + duoi} 250 L ${-122 + lx + duoi * 0.6} 140 Z`;
    return (
      <g>
        <path d={d} fill={m.toc} stroke={m.vienToc} strokeWidth={3.4} strokeLinejoin="round" />
        <path d={`M ${60 + duoi * 0.4} 120 L ${84 + duoi * 0.7} 240 L ${110 + duoi} 236 L ${104 + duoi * 0.6} 120 Z`} fill={m.tocBong} fillOpacity={0.7} />
      </g>
    );
  }
  if (laSauLung) {
    return null;
  }
  // Toc ngan: phan sau dau lo ra 2 ben mat + gay toc o gay
  const d = `M ${-118 + lx} 0 C ${-130 + lx} -110 -64 -160 ${lx * 0.4} -160 C 66 -160 ${130 + lx * 0.2} -110 ${120 + lx * 0.2} 0
    L ${116 + duoi * 0.4} 52 L ${100} 34 L ${92 + duoi * 0.3} 74 L ${74} 44 L ${-74 + lx} 44 L ${-92 + lx + duoi * 0.3} ${laNghieng ? 96 : 76} L ${-104 + lx} 36 L ${-120 + lx + duoi * 0.4} ${laNghieng ? 70 : 54} Z`;
  return <path d={d} fill={m.toc} stroke={m.vienToc} strokeWidth={3.4} strokeLinejoin="round" />;
};

const TocTruoc: React.FC<{
  m: BangMauAnime;
  kieu: LoaiKieuToc | 'nu_dai' | 'mac_dinh';
  laNghieng: boolean;
  bay: number;
  laNu: boolean;
}> = ({ m, kieu, laNghieng, bay, laNu }) => {
  if (kieu === 'hoi_hoi') {
    // Hoi dinh: 2 cum toc thai duong + bong dinh dau
    return (
      <g>
        <path d="M -104 30 C -112 -10 -104 -40 -88 -52 C -84 -30 -90 0 -82 34 Z" fill={m.toc} stroke={m.vienToc} strokeWidth={3} strokeLinejoin="round" />
        {!laNghieng && (
          <path d="M 104 30 C 112 -10 104 -40 88 -52 C 84 -30 90 0 82 34 Z" fill={m.toc} stroke={m.vienToc} strokeWidth={3} strokeLinejoin="round" />
        )}
        <path d="M -38 -104 Q -8 -118 26 -108" fill="none" stroke="#FFFFFF" strokeOpacity={0.7} strokeWidth={6} strokeLinecap="round" />
      </g>
    );
  }
  if (kieu === 'khan_quan') {
    return (
      <g>
        <path
          d="M -112 -26 C -126 -110 -60 -170 0 -170 C 66 -170 128 -110 112 -26 C 70 -50 -70 -50 -112 -26 Z"
          fill="#FBF3DD"
          stroke={m.vienAo}
          strokeWidth={3.4}
          strokeLinejoin="round"
        />
        <path d="M -98 -54 Q -10 -126 92 -86" fill="none" stroke="#D9A441" strokeWidth={8} strokeLinecap="round" />
        <path d="M -86 -100 Q 8 -150 98 -60" fill="none" stroke={m.vienAo} strokeWidth={3} strokeLinecap="round" strokeOpacity={0.6} />
        <circle cx={laNghieng ? 40 : 0} cy={-74} r={11} fill={m.nhan} stroke={m.vienAo} strokeWidth={2.6} />
        <circle cx={laNghieng ? 37 : -3} cy={-77} r={3.5} fill="#FFFFFF" />
      </g>
    );
  }
  const laXoan = kieu === 'xoan_co_dien';
  const dinhThang: DinhMai[] = laNghieng
    ? [[110, -22], [92, -14], [70, -10], [46, -6], [20, -14], [-8, -20], [-36, -28], [-64, -40], [-88, -52]]
    : [[100, -24], [76, -16], [50, -10], [22, -14], [-6, -8], [-34, -14], [-60, -12], [-84, -20], [-104, -28]];
  const dinhNu: DinhMai[] = laNghieng
    ? [[108, -24], [86, -14], [60, -10], [32, -12], [4, -18], [-26, -26], [-56, -36], [-84, -48]]
    : [[100, -24], [74, -14], [46, -10], [18, -12], [-12, -10], [-40, -14], [-68, -18], [-96, -26]];
  const dinh = laNu || kieu === 'nu_dai' ? dinhNu : dinhThang;
  const xPhai = laNghieng ? 118 : 116;
  const xTrai = laNghieng ? -108 : -116;
  const duongMai = taoDuongMai(xPhai, xTrai, -64, dinh, bay);
  const daiMai = kieu === 'toc_bac_dai' || kieu === 'nu_dai' ? 118 : laNu ? 96 : 52;
  const coMu = kieu === 'mu_rong_vanh' || kieu === 'mu_noi';
  return (
    <g>
      {/* Toc mai 2 ben om mat (rung theo gio) */}
      <path
        d={`M ${xPhai - 4} -50 Q ${xPhai + 4} ${daiMai * 0.4} ${xPhai - 8 + bay * 0.8} ${daiMai} Q ${xPhai - 18} ${daiMai * 0.45} ${xPhai - 26} -30 Z`}
        fill={m.toc}
        stroke={m.vienToc}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {!laNghieng && (
        <path
          d={`M ${xTrai + 4} -50 Q ${xTrai - 4} ${daiMai * 0.4} ${xTrai + 8 + bay * 0.8} ${daiMai} Q ${xTrai + 18} ${daiMai * 0.45} ${xTrai + 26} -30 Z`}
          fill={m.toc}
          stroke={m.vienToc}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      )}
      {/* Chom + mai nhon */}
      <path d={duongMai} fill={m.toc} stroke={m.vienToc} strokeWidth={3.4} strokeLinejoin="round" />
      {/* Bong cel phia phai toc */}
      <path
        d={`M ${xPhai - 2} -62 C ${xPhai + 6} -104 70 -132 30 -138 C 64 -118 76 -92 ${dinh[1][0] + bay} ${dinh[1][1]} L ${dinh[0][0] + bay} ${dinh[0][1]} Z`}
        fill={m.tocBong}
        fillOpacity={0.8}
      />
      {laXoan &&
        [-80, -48, -14, 22, 56, 86].map((cx, i) => (
          <circle key={`xoan-${i}`} cx={cx + bay * 0.4} cy={-118 + Math.abs(cx) * 0.36} r={20} fill={m.toc} stroke={m.vienToc} strokeWidth={2.8} />
        ))}
      {/* Soi toc dung (ahoge) dac trung anime cho nhan vat tre */}
      {!coMu && !laNu && kieu !== 'toc_bac_dai' && (
        <path
          d={`M ${laNghieng ? 10 : 0} -150 C ${(laNghieng ? 18 : 8) + bay} -186 ${(laNghieng ? 46 : 36) + bay * 1.4} -196 ${(laNghieng ? 58 : 48) + bay * 1.6} -186 C ${(laNghieng ? 40 : 30) + bay} -182 ${laNghieng ? 26 : 16} -170 ${laNghieng ? 24 : 14} -150 Z`}
          fill={m.toc}
          stroke={m.vienToc}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      )}
      {/* Dai sang toc (hair highlight band / angel ring) */}
      {!coMu && (
        <path
          d={`M -78 -108 Q ${laNghieng ? 14 : 0} -138 ${laNghieng ? 96 : 80} -106 L ${laNghieng ? 84 : 70} -98 L ${laNghieng ? 70 : 56} -110 L ${laNghieng ? 56 : 42} -97 L ${laNghieng ? 40 : 26} -113 L ${laNghieng ? 24 : 10} -98 L ${laNghieng ? 6 : -6} -114 L ${laNghieng ? -12 : -22} -99 L -38 -112 L -54 -98 L -64 -108 Z`}
          fill={m.tocSang}
          fillOpacity={0.7}
        />
      )}
      {/* Mu */}
      {kieu === 'mu_rong_vanh' && (
        <g transform="translate(0, -112)">
          <ellipse cx={laNghieng ? 10 : 0} cy={8} rx={150} ry={26} fill="#4A443F" stroke="#1F1B18" strokeWidth={3.4} />
          <path d="M -82 8 C -84 -64 -40 -86 4 -86 C 50 -86 88 -64 86 8 Z" fill="#5C554E" stroke="#1F1B18" strokeWidth={3.4} />
          <rect x={-84} y={-12} width={170} height={16} rx={4} fill={m.nhan} stroke="#1F1B18" strokeWidth={2.4} />
        </g>
      )}
      {kieu === 'mu_noi' && (
        <g transform="translate(-6, -118) rotate(-10)">
          <ellipse cx={0} cy={0} rx={112} ry={38} fill={m.nhan} stroke={m.vienAo} strokeWidth={3.4} />
          <path d="M -100 10 Q 0 36 100 10" fill="none" stroke={m.nhanBong} strokeWidth={6} />
          <path d="M 4 -36 Q 10 -52 18 -54" fill="none" stroke={m.vienAo} strokeWidth={6} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------------------
// RAU
// ---------------------------------------------------------------------------
const RauAnime: React.FC<{ m: BangMauAnime; coRau: LoaiCoRau; tamX: number }> = ({ m, coRau, tamX }) => {
  if (coRau === 'ria_mep') {
    return (
      <path
        d={`M ${tamX - 26} 74 Q ${tamX - 12} 62 ${tamX} 70 Q ${tamX + 12} 62 ${tamX + 26} 74 Q ${tamX + 12} 72 ${tamX} 76 Q ${tamX - 12} 72 ${tamX - 26} 74 Z`}
        fill={m.toc}
        stroke={m.vienToc}
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
    );
  }
  if (coRau === 'rau_quai_non') {
    return (
      <path
        d={`M ${tamX - 78} 52 C ${tamX - 70} 104 ${tamX - 30} 138 ${tamX} 140 C ${tamX + 30} 138 ${tamX + 66} 104 ${tamX + 72} 54 C ${tamX + 50} 96 ${tamX + 20} 104 ${tamX} 104 C ${tamX - 22} 104 ${tamX - 56} 96 ${tamX - 78} 52 Z`}
        fill={m.toc}
        stroke={m.vienToc}
        strokeWidth={2.8}
        strokeLinejoin="round"
      />
    );
  }
  if (coRau === 'rau_bac_dai') {
    return (
      <path
        d={`M ${tamX - 70} 60 C ${tamX - 64} 140 ${tamX - 30} 220 ${tamX + 4} 250 C ${tamX + 34} 216 ${tamX + 64} 140 ${tamX + 66} 60 C ${tamX + 40} 100 ${tamX + 20} 102 ${tamX} 102 C ${tamX - 22} 102 ${tamX - 46} 100 ${tamX - 70} 60 Z`}
        fill="#ECE9E2"
        stroke="#78716C"
        strokeWidth={2.8}
        strokeLinejoin="round"
      />
    );
  }
  return null;
};

// ---------------------------------------------------------------------------
// THAN TREN (ban than) + TRANG PHUC + TAY
// ---------------------------------------------------------------------------
const ThanTren: React.FC<{
  m: BangMauAnime;
  trangPhuc: LoaiTrangPhuc;
  laNghieng: boolean;
  laSauLung: boolean;
  tho: number;
  vatAo: number;
  dayY: number;
}> = ({ m, trangPhuc, laNghieng, laSauLung, tho, vatAo, dayY }) => {
  const lx = laNghieng ? 10 : 0;
  const vaiY = 160 + tho;
  const rongVai = laNghieng ? 150 : 166;
  const than = `M ${-38 + lx} ${vaiY - 8} C ${-96 + lx} ${vaiY - 2} ${-rongVai + lx} ${vaiY + 12} ${-rongVai - 14 + lx} ${vaiY + 70}
    L ${-rongVai - 22 + lx + vatAo * 0.4} ${dayY} L ${rongVai + 22 + lx + vatAo * 0.4} ${dayY}
    L ${rongVai + 14 + lx} ${vaiY + 70} C ${rongVai + lx} ${vaiY + 12} ${96 + lx} ${vaiY - 2} ${38 + lx} ${vaiY - 8} Z`;
  const coCao = trangPhuc === 'quan_phuc_co' || trangPhuc === 'ao_len_mua_dong' || trangPhuc === 'ao_co_an_do';
  const laToga = trangPhuc === 'ao_choang_hy_lap';
  return (
    <g>
      {/* Co + bong co duoi cam */}
      <path d={`M ${-25 + lx} 92 L ${25 + lx} 92 L ${27 + lx} ${vaiY + 6} L ${-27 + lx} ${vaiY + 6} Z`} fill={m.da} stroke={m.vienDa} strokeWidth={3} />
      <path d={`M ${-25 + lx} 96 L ${25 + lx} 96 L ${25 + lx} 126 Q ${lx} 142 ${-25 + lx} 120 Z`} fill={m.daBong} />
      {/* Than ao */}
      <path d={than} fill={laToga ? m.da : m.ao} stroke={m.vienAo} strokeWidth={3.6} strokeLinejoin="round" />
      {laToga && (
        <path
          d={`M ${-rongVai - 14 + lx} ${vaiY + 60} C ${-120 + lx} ${vaiY - 6} ${-60 + lx} ${vaiY - 10} ${-20 + lx} ${vaiY + 4} C ${40 + lx} ${vaiY + 70} ${110 + lx} ${vaiY + 140} ${rongVai + 20 + lx} ${vaiY + 180} L ${rongVai + 22 + lx} ${dayY} L ${-rongVai - 22 + lx} ${dayY} Z`}
          fill={m.ao}
          stroke={m.vienAo}
          strokeWidth={3.2}
          strokeLinejoin="round"
        />
      )}
      {/* Bong cel ben phai than */}
      <path
        d={`M ${rongVai * 0.45 + lx} ${vaiY + 6} C ${rongVai * 0.8 + lx} ${vaiY + 12} ${rongVai + 10 + lx} ${vaiY + 40} ${rongVai + 14 + lx} ${vaiY + 72} L ${rongVai + 21 + lx + vatAo * 0.4} ${dayY - 2} L ${rongVai * 0.62 + lx} ${dayY - 2} C ${rongVai * 0.66 + lx} ${vaiY + 120} ${rongVai * 0.6 + lx} ${vaiY + 50} ${rongVai * 0.45 + lx} ${vaiY + 6} Z`}
        fill={m.aoBong}
        fillOpacity={0.85}
      />
      {/* Duong may tay ao (vai) */}
      <path d={`M ${-rongVai + 26 + lx} ${vaiY + 30} Q ${-rongVai + 14 + lx} ${vaiY + 120} ${-rongVai + 4 + lx} ${dayY}`} fill="none" stroke={m.vienAo} strokeWidth={2.4} strokeOpacity={0.6} />
      <path d={`M ${rongVai - 26 + lx} ${vaiY + 30} Q ${rongVai - 14 + lx} ${vaiY + 120} ${rongVai - 4 + lx} ${dayY}`} fill="none" stroke={m.vienAo} strokeWidth={2.4} strokeOpacity={0.6} />
      {laSauLung ? (
        <g>
          <path d={`M ${-32 + lx} ${vaiY - 4} Q ${lx} ${vaiY + 14} ${32 + lx} ${vaiY - 4}`} fill="none" stroke={m.vienAo} strokeWidth={5} />
          <path d={`M ${lx} ${vaiY + 30} L ${lx + vatAo * 0.3} ${dayY}`} stroke={m.vienAo} strokeWidth={2.4} strokeOpacity={0.55} />
        </g>
      ) : (
        <g>
          {trangPhuc === 'ao_vest_co_dien' && (
            <g>
              <path d={`M ${-30 + lx} ${vaiY - 6} L ${lx} ${vaiY + 120} L ${30 + lx} ${vaiY - 6} Z`} fill="#F8F5EE" stroke={m.vienAo} strokeWidth={2.6} />
              <path d={`M ${-12 + lx} ${vaiY + 8} L ${12 + lx} ${vaiY + 8} L ${6 + lx} ${vaiY + 26} L ${10 + lx} ${vaiY + 96} L ${lx} ${vaiY + 110} L ${-10 + lx} ${vaiY + 96} L ${-6 + lx} ${vaiY + 26} Z`} fill={m.nhan} stroke={m.vienAo} strokeWidth={2.2} />
              <path d={`M ${-34 + lx} ${vaiY - 8} L ${-64 + lx} ${vaiY + 60} L ${-30 + lx} ${vaiY + 70} L ${-8 + lx} ${vaiY + 140}`} fill="none" stroke={m.vienAo} strokeWidth={3} strokeLinejoin="round" />
              <path d={`M ${34 + lx} ${vaiY - 8} L ${64 + lx} ${vaiY + 60} L ${30 + lx} ${vaiY + 70} L ${8 + lx} ${vaiY + 140}`} fill="none" stroke={m.vienAo} strokeWidth={3} strokeLinejoin="round" />
            </g>
          )}
          {trangPhuc === 'ao_choang_hoc_gia' && (
            <g>
              <path d={`M ${-36 + lx} ${vaiY - 8} C ${-70 + lx} ${vaiY + 40} ${-60 + lx} ${vaiY + 160} ${-46 + lx} ${dayY} L ${-18 + lx} ${dayY} C ${-26 + lx} ${vaiY + 140} ${-24 + lx} ${vaiY + 40} ${-8 + lx} ${vaiY}`} fill={m.nhan} stroke={m.vienAo} strokeWidth={2.6} />
              <path d={`M ${36 + lx} ${vaiY - 8} C ${70 + lx} ${vaiY + 40} ${60 + lx} ${vaiY + 160} ${46 + lx} ${dayY} L ${18 + lx} ${dayY} C ${26 + lx} ${vaiY + 140} ${24 + lx} ${vaiY + 40} ${8 + lx} ${vaiY}`} fill={m.nhan} stroke={m.vienAo} strokeWidth={2.6} />
              <path d={`M ${-8 + lx} ${vaiY} L ${8 + lx} ${vaiY} L ${lx} ${vaiY + 30} Z`} fill="#F8F5EE" />
            </g>
          )}
          {trangPhuc === 'ao_co_an_do' && (
            <g>
              {[0, 1, 2, 3].map((i) => (
                <circle key={`cuc-${i}`} cx={lx + 2} cy={vaiY + 34 + i * 34} r={5} fill={m.nhan} stroke={m.vienAo} strokeWidth={1.8} />
              ))}
              <path d={`M ${lx + 2} ${vaiY + 10} L ${lx + 2} ${dayY}`} stroke={m.vienAo} strokeWidth={2.2} strokeOpacity={0.6} />
            </g>
          )}
          {trangPhuc === 'quan_phuc_co' && (
            <g>
              {[0, 1, 2, 3].map((i) => (
                <circle key={`cuc-qp-${i}`} cx={lx} cy={vaiY + 40 + i * 40} r={7} fill="#E3B341" stroke="#7A5A10" strokeWidth={2} />
              ))}
              <path d={`M ${-rongVai + 20 + lx} ${vaiY + 16} L ${-rongVai + 70 + lx} ${vaiY + 8}`} stroke="#E3B341" strokeWidth={6} strokeLinecap="round" />
              <path d={`M ${rongVai - 20 + lx} ${vaiY + 16} L ${rongVai - 70 + lx} ${vaiY + 8}`} stroke="#E3B341" strokeWidth={6} strokeLinecap="round" />
            </g>
          )}
          {trangPhuc === 'ao_len_mua_dong' &&
            [-90, -45, 45, 90].map((ox, i) => (
              <path key={`len-${i}`} d={`M ${ox + lx} ${vaiY + 50} L ${ox * 1.05 + lx} ${dayY}`} stroke={m.aoBong} strokeWidth={3} strokeOpacity={0.6} />
            ))}
          {trangPhuc === 'thuong_dan' && (
            <g>
              <path d={`M ${-30 + lx} ${vaiY - 8} L ${-8 + lx} ${vaiY + 40} L ${-46 + lx} ${vaiY + 20} Z`} fill={m.aoSang} stroke={m.vienAo} strokeWidth={2.6} strokeLinejoin="round" />
              <path d={`M ${30 + lx} ${vaiY - 8} L ${8 + lx} ${vaiY + 40} L ${46 + lx} ${vaiY + 20} Z`} fill={m.aoSang} stroke={m.vienAo} strokeWidth={2.6} strokeLinejoin="round" />
              <path d={`M ${lx} ${vaiY + 40} L ${lx} ${dayY}`} stroke={m.vienAo} strokeWidth={2.2} strokeOpacity={0.55} />
            </g>
          )}
          {coCao && (
            <path
              d={`M ${-32 + lx} ${vaiY - 26} L ${32 + lx} ${vaiY - 26} L ${36 + lx} ${vaiY + 4} Q ${lx} ${vaiY + 14} ${-36 + lx} ${vaiY + 4} Z`}
              fill={trangPhuc === 'ao_len_mua_dong' ? m.aoSang : m.ao}
              stroke={m.vienAo}
              strokeWidth={3}
              strokeLinejoin="round"
            />
          )}
        </g>
      )}
    </g>
  );
};

const TayAnime: React.FC<{ m: BangMauAnime; tuThe: TuTheTayAnime; laNghieng: boolean; tho: number }> = ({
  m,
  tuThe,
  laNghieng,
  tho,
}) => {
  const lx = laNghieng ? 10 : 0;
  if (tuThe === 'tha_long') return null;
  if (tuThe === 'chong_cam') {
    // Tay phai dua len, ngon tro chong cam suy tu
    const tayX = laNghieng ? 26 : 0;
    return (
      <g>
        <path
          d={`M ${130 + lx} ${470 + tho} C ${118 + lx} ${360} ${tayX + 50} ${250} ${tayX + 10} ${170}`}
          fill="none"
          stroke={m.vienAo}
          strokeWidth={62}
          strokeLinecap="round"
        />
        <path
          d={`M ${130 + lx} ${470 + tho} C ${118 + lx} ${360} ${tayX + 50} ${250} ${tayX + 10} ${170}`}
          fill="none"
          stroke={m.ao}
          strokeWidth={55}
          strokeLinecap="round"
        />
        <ellipse cx={tayX} cy={146} rx={27} ry={22} fill={m.da} stroke={m.vienDa} strokeWidth={3} />
        <path d={`M ${tayX - 18} 138 Q ${tayX - 4} 132 ${tayX + 14} 136`} fill="none" stroke={m.vienDa} strokeWidth={2.4} strokeLinecap="round" />
        <path d={`M ${tayX - 16} 150 Q ${tayX - 2} 145 ${tayX + 16} 149`} fill="none" stroke={m.vienDa} strokeWidth={2.4} strokeLinecap="round" />
      </g>
    );
  }
  if (tuThe === 'gio_ngon') {
    // Gio ngon tro len troi canh dau - khoanh khac Eureka
    return (
      <g>
        <path d={`M ${176 + lx} ${470 + tho} C ${196 + lx} 340 ${190 + lx} 160 ${172 + lx} 40`} fill="none" stroke={m.vienAo} strokeWidth={60} strokeLinecap="round" />
        <path d={`M ${176 + lx} ${470 + tho} C ${196 + lx} 340 ${190 + lx} 160 ${172 + lx} 40`} fill="none" stroke={m.ao} strokeWidth={53} strokeLinecap="round" />
        <ellipse cx={170 + lx} cy={6} rx={26} ry={24} fill={m.da} stroke={m.vienDa} strokeWidth={3} />
        <path d={`M ${164 + lx} -8 L ${162 + lx} -62`} stroke={m.vienDa} strokeWidth={17} strokeLinecap="round" />
        <path d={`M ${164 + lx} -8 L ${162 + lx} -62`} stroke={m.da} strokeWidth={11} strokeLinecap="round" />
        <path d={`M ${182 + lx} -8 Q ${194 + lx} -2 ${190 + lx} 12`} fill="none" stroke={m.vienDa} strokeWidth={2.6} />
      </g>
    );
  }
  // giang_tay: long ban tay ngua ra giai thich
  return (
    <g>
      <path d={`M ${176 + lx} ${470 + tho} C ${180 + lx} 380 ${150 + lx} 330 ${100 + lx} 312`} fill="none" stroke={m.vienAo} strokeWidth={60} strokeLinecap="round" />
      <path d={`M ${176 + lx} ${470 + tho} C ${180 + lx} 380 ${150 + lx} 330 ${100 + lx} 312`} fill="none" stroke={m.ao} strokeWidth={53} strokeLinecap="round" />
      <path
        d={`M ${92 + lx} 300 C ${70 + lx} 296 ${44 + lx} 282 ${36 + lx} 270 C ${54 + lx} 268 ${70 + lx} 276 ${82 + lx} 282 C ${70 + lx} 262 ${74 + lx} 252 ${84 + lx} 264 C ${96 + lx} 278 ${108 + lx} 296 ${104 + lx} 316 Z`}
        fill={m.da}
        stroke={m.vienDa}
        strokeWidth={3}
        strokeLinejoin="round"
      />
    </g>
  );
};

// ---------------------------------------------------------------------------
// THAN DUOI (toan than)
// ---------------------------------------------------------------------------
const ThanDuoi: React.FC<{ m: BangMauAnime; vatAo: number; laNghieng: boolean }> = ({ m, vatAo, laNghieng }) => {
  const lx = laNghieng ? 10 : 0;
  return (
    <g>
      <path d={`M ${-100 + lx} 620 L ${-96 + lx} 1220 L ${-22 + lx} 1220 L ${lx} 720 L ${22 + lx} 1220 L ${96 + lx} 1220 L ${100 + lx} 620 Z`} fill={m.quan} stroke={m.vienAo} strokeWidth={3.4} strokeLinejoin="round" />
      <path d={`M ${50 + lx} 640 L ${96 + lx} 1218 L ${40 + lx} 1218 Z`} fill={m.quanBong} fillOpacity={0.8} />
      <path d={`M ${-108 + lx} 1210 Q ${-120 + lx} 1252 ${-60 + lx} 1256 L ${-16 + lx} 1252 L ${-20 + lx} 1210 Z`} fill="#2A211C" stroke="#120E0B" strokeWidth={3} />
      <path d={`M ${108 + lx} 1210 Q ${136 + lx} 1252 ${70 + lx} 1256 L ${18 + lx} 1252 L ${20 + lx} 1210 Z`} fill="#2A211C" stroke="#120E0B" strokeWidth={3} />
      {/* Vat ao khoac bay nhe */}
      <path d={`M ${-188 + lx} 540 L ${-196 + lx + vatAo * 1.6} 720 L ${-90 + lx} 700 L ${-80 + lx} 560 Z`} fill={m.ao} stroke={m.vienAo} strokeWidth={3.2} strokeLinejoin="round" />
      <path d={`M ${188 + lx} 540 L ${200 + lx + vatAo * 1.6} 720 L ${90 + lx} 700 L ${80 + lx} 560 Z`} fill={m.aoBong} stroke={m.vienAo} strokeWidth={3.2} strokeLinejoin="round" />
      {/* Tay buong xuoi */}
      <path d={`M ${-178 + lx} 250 C ${-196 + lx} 380 ${-200 + lx} 500 ${-190 + lx} 600`} fill="none" stroke={m.vienAo} strokeWidth={58} strokeLinecap="round" />
      <path d={`M ${-178 + lx} 250 C ${-196 + lx} 380 ${-200 + lx} 500 ${-190 + lx} 600`} fill="none" stroke={m.ao} strokeWidth={51} strokeLinecap="round" />
      <circle cx={-188 + lx} cy={636} r={24} fill={m.da} stroke={m.vienDa} strokeWidth={3} />
      <path d={`M ${178 + lx} 250 C ${196 + lx} 380 ${200 + lx} 500 ${190 + lx} 600`} fill="none" stroke={m.vienAo} strokeWidth={58} strokeLinecap="round" />
      <path d={`M ${178 + lx} 250 C ${196 + lx} 380 ${200 + lx} 500 ${190 + lx} 600`} fill="none" stroke={m.aoBong} strokeWidth={51} strokeLinecap="round" />
      <circle cx={188 + lx} cy={636} r={24} fill={m.daBong} stroke={m.vienDa} strokeWidth={3} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// KHUON MAT (chinh dien / nghieng 3/4)
// ---------------------------------------------------------------------------
const DUONG_MAT_CHINH_DIEN =
  'M -96 -24 C -96 -100 -52 -124 0 -124 C 52 -124 96 -100 96 -24 C 96 26 92 58 72 86 C 56 106 34 118 16 124 Q 0 129 -16 124 C -34 118 -56 106 -72 86 C -92 58 -96 26 -96 -24 Z';
const DUONG_MAT_NGHIENG =
  'M -94 -16 C -96 -92 -42 -124 14 -122 C 72 -120 100 -82 98 -26 C 97 2 95 22 93 36 C 96 48 97 62 90 78 C 80 100 62 114 42 123 Q 28 129 14 125 C -20 116 -52 98 -72 70 C -86 48 -94 20 -94 -16 Z';
const BONG_MAT_CHINH_DIEN =
  'M 60 -44 C 90 -14 94 40 72 86 C 58 104 40 116 22 122 Q 46 100 58 66 C 68 30 68 -8 60 -44 Z';
const BONG_MAT_NGHIENG =
  'M 74 -40 C 94 -10 96 40 88 72 C 78 94 62 110 44 122 Q 62 96 70 66 C 78 32 80 -6 74 -40 Z';

export const NhanVatAnime: React.FC<NhanVatAnimeProps> = ({
  thongTin,
  x,
  y,
  tiLe = 1,
  huongMat = 'nghieng_3_4',
  huong = 'phai',
  khung = 'ban_than',
  bieuCam = 'binh_thuong',
  khauHinhMieng = 0,
  frame,
  tuTheTay = 'tha_long',
  nhinXaXam = false,
  doToi = 0,
  cheDoChibi = false,
  trangPhuc: trangPhucProp,
  kieuToc: kieuTocProp,
  coRau: coRauProp,
  mauAo,
  maId,
  cuongDoGio = 1,
}) => {
  const seed = bamChuoiTatDinh(thongTin.id || 'nv');
  const laGia = thongTin.doTuoi === 'gia';
  const laNu = thongTin.gioiTinh === 'nu';
  const trangPhuc: LoaiTrangPhuc = trangPhucProp ?? thongTin.trangPhuc ?? (thongTin.phuKien === 'vong_nguyet_que' ? 'ao_choang_hy_lap' : thongTin.phuKien === 'ao_choang' ? 'ao_choang_hoc_gia' : 'ao_vest_co_dien');
  const kieuTocGoc = kieuTocProp !== undefined ? kieuTocProp : thongTin.kieuToc ?? null;
  const kieuToc: LoaiKieuToc | 'nu_dai' | 'mac_dinh' = kieuTocGoc ?? (laNu ? 'nu_dai' : laGia ? 'toc_bac_dai' : 'mac_dinh');
  const coRau: LoaiCoRau = coRauProp ?? thongTin.coRau ?? 'khong';
  const m = taoBangMau(thongTin, seed, laGia, mauAo ?? thongTin.mauAo ?? thongTin.mauChuDao ?? '#2563EB', trangPhuc, Math.max(0, Math.min(0.75, doToi)));
  const tham = tinhThamSoMatAnime(bieuCam);
  const chop = huongMat === 'bong_lung_sau_vai' ? 0 : tinhChopMatAnime(frame, seed);
  const ld = tinhChuyenDongLimited(frame, seed, cuongDoGio);
  const nhin = tinhHuongNhinDongTu(nhinXaXam, frame, seed);
  const laNghieng = huongMat === 'nghieng_3_4';
  const laSauLung = huongMat === 'bong_lung_sau_vai';
  const lat = huong === 'trai' ? -1 : 1;
  const id = (maId || `nva-${thongTin.id}`).replace(/[^a-zA-Z0-9_-]/g, '_');
  const dayY = khung === 'toan_than' ? 620 : 560;
  const tiLeDau = cheDoChibi ? 1.5 : 1;

  const veMat = () => {
    if (laSauLung) return null;
    const matGan = laNghieng ? { x: -2, s: 1 } : { x: -42, s: 1 };
    const matXa = laNghieng ? { x: 64, s: 0.7 } : { x: 42, s: 1 };
    const tiLeMat = cheDoChibi ? 1.18 : 1;
    const dxIris = laNghieng ? 4 + nhin.dx : nhin.dx;
    return (
      <g>
        {/* Mat gan (lat guong de duoi mat huong ra ngoai) */}
        <g transform={`translate(${matGan.x}, 10) scale(-1, 1)`}>
          <MatAnime m={m} tham={tham} chop={chop} dx={-dxIris} dy={nhin.dy} laNu={laNu} idClip={`${id}-mg`} tiLeMat={tiLeMat} />
        </g>
        <g transform={`translate(${matXa.x}, 10) scale(${matXa.s}, 1)`}>
          <MatAnime m={m} tham={tham} chop={chop} dx={dxIris} dy={nhin.dy} laNu={laNu} idClip={`${id}-mx`} tiLeMat={tiLeMat} />
        </g>
        {/* Nep nhan khoe mat nguoi gia */}
        {laGia && (
          <g stroke={m.vienDa} strokeWidth={2} strokeOpacity={0.55} fill="none" strokeLinecap="round">
            <path d={`M ${matGan.x - 30} 26 l -8 4`} />
            <path d={`M ${matXa.x + 26 * matXa.s} 26 l 8 4`} />
          </g>
        )}
      </g>
    );
  };

  // Long may ve DE LEN toc mai (ky thuat anime: cam xuc luon doc duoc qua toc)
  const veLongMay = () => {
    if (laSauLung) return null;
    const xGan = laNghieng ? -2 : -42;
    const xXa = laNghieng ? 64 : 42;
    const sXa = laNghieng ? 0.7 : 1;
    return (
      <g>
        <g transform={`translate(${xGan}, -30) scale(-1, 1)`}>
          <LongMay m={m} tham={tham} mauToc={m.vienToc} />
        </g>
        <g transform={`translate(${xXa}, ${laNghieng ? -32 : -30}) scale(${sXa}, 1)`}>
          <LongMay m={m} tham={tham} mauToc={m.vienToc} />
        </g>
      </g>
    );
  };

  const tamMiengX = laNghieng ? 48 : 0;
  const tocDaiSauLung = kieuToc === 'toc_bac_dai' || kieuToc === 'nu_dai';
  // Toc dai sau lung ve TRUOC than (nam phia sau vai), toc ngan ve cung dau
  const veTocSauDai = () =>
    tocDaiSauLung && !laSauLung ? (
      <g transform={`rotate(${ld.nghiengDau}) scale(${tiLeDau})`}>
        <TocSau m={m} kieu={kieuToc} laNghieng={laNghieng} laSauLung={laSauLung} duoi={ld.duoiTocBay} />
      </g>
    ) : null;
  const veDau = () => (
    <g transform={`rotate(${ld.nghiengDau}) scale(${tiLeDau})`}>
      {!tocDaiSauLung && (
        <TocSau m={m} kieu={kieuToc} laNghieng={laNghieng} laSauLung={laSauLung} duoi={ld.duoiTocBay} />
      )}
      {laSauLung ? (
        <g>
          {/* Tai 2 ben + gay */}
          <ellipse cx={-98} cy={18} rx={12} ry={20} fill={m.daBong} stroke={m.vienDa} strokeWidth={2.6} />
          <ellipse cx={98} cy={18} rx={12} ry={20} fill={m.daBong} stroke={m.vienDa} strokeWidth={2.6} />
          {kieuToc === 'hoi_hoi' || kieuToc === 'khan_quan' ? (
            <ellipse cx={0} cy={-6} rx={98} ry={118} fill={m.da} stroke={m.vienDa} strokeWidth={3.4} />
          ) : null}
          <path
            d={`M -106 18 C -116 -90 -58 -136 0 -136 C 58 -136 116 -90 106 18 C 102 70 74 104 42 114 L ${32 + ld.duoiTocBay * 0.4} 98 L ${20 + ld.duoiTocBay * 0.6} 122 L 2 102 L ${-18 + ld.duoiTocBay * 0.6} 122 L -30 98 L -42 114 C -74 104 -102 70 -106 18 Z`}
            fill={kieuToc === 'hoi_hoi' ? 'none' : m.toc}
            stroke={kieuToc === 'hoi_hoi' ? 'none' : m.vienToc}
            strokeWidth={3.4}
            strokeLinejoin="round"
          />
          {kieuToc === 'khan_quan' && (
            <path d="M -110 -20 C -122 -110 -56 -160 0 -160 C 60 -160 124 -110 110 -20 C 70 -40 -70 -40 -110 -20 Z" fill="#FBF3DD" stroke={m.vienAo} strokeWidth={3.4} />
          )}
          {(kieuToc === 'toc_bac_dai' || kieuToc === 'nu_dai') && (
            <path d={`M -112 0 L ${-128 + ld.duoiTocBay} 250 L ${128 + ld.duoiTocBay} 250 L 112 0 Z`} fill={m.toc} stroke={m.vienToc} strokeWidth={3.4} strokeLinejoin="round" />
          )}
          <path d="M -60 -98 Q 0 -122 64 -94" fill="none" stroke={m.tocSang} strokeOpacity={0.55} strokeWidth={9} strokeLinecap="round" />
        </g>
      ) : (
        <g>
          {/* Khuon mat cam gon mem */}
          <path d={laNghieng ? DUONG_MAT_NGHIENG : DUONG_MAT_CHINH_DIEN} fill={m.da} stroke={m.vienDa} strokeWidth={3.6} strokeLinejoin="round" />
          {/* Tai (nghieng 3/4) nam o goc ham sau */}
          {laNghieng && (
            <g>
              <path d="M -64 4 C -86 -6 -96 18 -88 36 C -82 50 -70 52 -60 44" fill={m.da} stroke={m.vienDa} strokeWidth={3} strokeLinejoin="round" />
              <path d="M -70 14 Q -84 22 -74 38" fill="none" stroke={m.daBong} strokeWidth={3.6} strokeLinecap="round" />
            </g>
          )}
          <path d={laNghieng ? BONG_MAT_NGHIENG : BONG_MAT_CHINH_DIEN} fill={m.daBong} fillOpacity={0.75} />
          {/* Bong toc mai do len tran */}
          <path d={laNghieng ? 'M -70 -66 Q 10 -40 98 -56 L 96 -36 Q 10 -22 -74 -46 Z' : 'M -90 -60 Q 0 -34 90 -60 L 92 -40 Q 0 -16 -92 -40 Z'} fill={m.daBong} fillOpacity={0.6} />
          {/* Ma ung + vach ma ung */}
          {tham.maUng > 0.05 && (
            <g opacity={Math.min(1, 0.35 + tham.maUng * 0.6)}>
              <ellipse cx={laNghieng ? -6 : -50} cy={54} rx={laNghieng ? 22 : 20} ry={9} fill={m.maUng} fillOpacity={0.55} />
              <ellipse cx={laNghieng ? 72 : 50} cy={52} rx={laNghieng ? 12 : 20} ry={8} fill={m.maUng} fillOpacity={0.55} />
              {tham.maUng > 0.5 &&
                [0, 1, 2].map((i) => (
                  <path
                    key={`vach-mu-${i}`}
                    d={`M ${(laNghieng ? -16 : -60) + i * 9} 58 l 6 -9`}
                    stroke={m.vienDa}
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeOpacity={0.6}
                  />
                ))}
            </g>
          )}
          {veMat()}
          {/* Mui */}
          {laNghieng ? (
            <path d="M 88 40 L 96 56 L 86 60" fill="none" stroke={m.vienDa} strokeWidth={2.8} strokeLinejoin="round" strokeLinecap="round" />
          ) : (
            <path d="M 4 48 L -2 60 L 6 61" fill="none" stroke={m.vienDa} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" strokeOpacity={0.8} />
          )}
          <RauAnime m={m} coRau={coRau} tamX={tamMiengX} />
          <g transform={`translate(${tamMiengX}, ${coRau === 'rau_bac_dai' || coRau === 'rau_quai_non' ? 86 : 88}) scale(${laNghieng ? 0.82 : 1}, 1)`}>
            <MiengAnime m={m} khauHinh={khauHinhMieng} cong={tham.congMieng} />
          </g>
          {/* Kinh tron */}
          {thongTin.phuKien === 'kinh_tron' && (
            <g fill="none" stroke="#3A2E24" strokeWidth={4}>
              <circle cx={laNghieng ? -2 : -42} cy={12} r={30} />
              <ellipse cx={laNghieng ? 64 : 42} cy={12} rx={laNghieng ? 21 : 30} ry={30} />
              <path d={laNghieng ? 'M 28 8 L 43 8' : 'M -12 8 L 12 8'} />
            </g>
          )}
          <TocTruoc m={m} kieu={kieuToc} laNghieng={laNghieng} bay={ld.tocBay} laNu={laNu} />
          {veLongMay()}
          {thongTin.phuKien === 'vong_nguyet_que' && (
            <g>
              {Array.from({ length: 9 }).map((_, i) => {
                const a = Math.PI * (1.08 + (i / 8) * 0.84);
                const cx = Math.cos(a) * 104;
                const cy = -40 + Math.sin(a) * 74;
                return <ellipse key={`la-nq-${i}`} cx={cx} cy={cy} rx={16} ry={7} transform={`rotate(${(a * 180) / Math.PI + 90} ${cx} ${cy})`} fill="#65A30D" stroke="#365314" strokeWidth={2} />;
              })}
            </g>
          )}
        </g>
      )}
    </g>
  );

  // Che do Chibi: dau to (1.5x), than ngan tron 2 dau
  if (cheDoChibi) {
    return (
      <g transform={`translate(${x}, ${y}) scale(${tiLe * lat}, ${tiLe})`}>
        {veTocSauDai()}
        <g transform="translate(0, 150)">
          <path d="M -90 40 Q -100 150 -80 190 L 80 190 Q 100 150 90 40 Q 0 10 -90 40 Z" fill={m.ao} stroke={m.vienAo} strokeWidth={4} strokeLinejoin="round" />
          <path d="M 30 30 Q 92 40 90 110 L 84 190 L 50 190 Z" fill={m.aoBong} fillOpacity={0.8} />
          <ellipse cx={-50} cy={214} rx={30} ry={22} fill={m.quan} stroke={m.vienAo} strokeWidth={3.4} />
          <ellipse cx={50} cy={214} rx={30} ry={22} fill={m.quan} stroke={m.vienAo} strokeWidth={3.4} />
          <ellipse cx={-112} cy={92} rx={26} ry={22} fill={m.da} stroke={m.vienDa} strokeWidth={3.4} />
          <ellipse cx={112} cy={70} rx={26} ry={22} fill={m.da} stroke={m.vienDa} strokeWidth={3.4} />
        </g>
        {veDau()}
      </g>
    );
  }

  return (
    <g transform={`translate(${x}, ${y}) scale(${tiLe * lat}, ${tiLe})`}>
      {/* Toc dai sau lung ve truoc than */}
      {veTocSauDai()}
      {khung === 'toan_than' && <ThanDuoi m={m} vatAo={ld.vatAo} laNghieng={laNghieng} />}
      <ThanTren m={m} trangPhuc={trangPhuc} laNghieng={laNghieng} laSauLung={laSauLung} tho={ld.nhipTho} vatAo={ld.vatAo} dayY={dayY} />
      {veDau()}
      {!laSauLung && <TayAnime m={m} tuThe={tuTheTay} laNghieng={laNghieng} tho={ld.nhipTho} />}
      {/* Vien sang canh vai tien canh qua vai (rim light, khong lam mo) */}
      {laSauLung && (
        <path
          d="M 40 162 C 96 168 150 180 166 236"
          fill="none"
          stroke="#FDE7B0"
          strokeOpacity={0.55}
          strokeWidth={5}
          strokeLinecap="round"
        />
      )}
    </g>
  );
};
