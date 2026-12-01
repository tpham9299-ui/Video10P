import React from 'react';
import { Img, spring, staticFile } from 'remotion';
import type {
  BoAnhNhanVatAi,
  KieuPhatNgon,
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
  DIEM_SANG_MAT_ANIME,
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
import {
  KHUNG_ANH_AI,
  SO_FRAME_NHUN_DOI_BIEU_CAM,
  chonTepAnhAi,
  taoFilterAnhAi,
  taoFilterHoaSangAnhAi,
  tinhDienXuatAnhAi,
  tinhKhungCanMatAi,
  tinhLatAnhAi,
} from './anh_ai_logic';

/**
 * NHAN VAT ANIME CINEMATIC MANGA-WEBTOON v4.0 (Phan 2B — Naruto / One Piece x Dr. Stone):
 * - Cel-Shading 3 LOP: mau goc (gradient nhe) -> bong toi nghieng sau (mix-blend multiply, tong tim lanh)
 *   -> Rim Light ven sang vang/lam vat qua toc, bo vai, ven ma. Bong tao bang mat na liem (mask) tat dinh.
 * - Vien offset sam mau (khong den tron deu): net day dan ve phia bong (liem vien) -> net co thon tu nhien.
 * - Manga Screentone & Hatching: <pattern> cham halftone + vach cheo dan len vung toi ao, bong gay, ke toc.
 * - Mat almond sac: mi tren day + duoi mi, mong mat 3 tang mau, 3 diem sang (catchlights) BAT DOI XUNG.
 * - Toc nhieu lop lon nhon xen ke, dai sang anh kim vat goc (hair highlight band), bong toc mai do len tran.
 * - Cam sac co mang khoi, co thon + bong co tam giac sau, vai/khuyu tay phan lop ro.
 * - 3 goc mat: chinh_dien | nghieng_3_4 | bong_lung_sau_vai (tien canh qua vai toi dam + rim light).
 * - Limited Animation on twos: toc mai/duoi toc/vat ao dung dua theo sin(frame), vai nhip tho.
 * Goc toa do: TAM DAU (0,0). Mat nhin sang PHAI; huong='trai' -> lat guong ca khoi (anh sang lat theo).
 * 100% tat dinh (frame + seed), KHONG lam mo, KHONG ham ngau nhien.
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
  /** Do toi mau tien canh qua vai 0..0.75 */
  doToi?: number;
  cheDoChibi?: boolean;
  /** Ghi de trang phuc/toc/rau/mau ao trong canh */
  trangPhuc?: LoaiTrangPhuc;
  kieuToc?: LoaiKieuToc | null;
  coRau?: LoaiCoRau;
  mauAo?: string;
  /** Tien to id duy nhat cho clipPath/gradient/pattern/mask */
  maId?: string;
  /** Cuong do gio cho toc/vat ao */
  cuongDoGio?: number;
  /** Mau rim light (ven sang) */
  mauRim?: string;
  /** Cuong do rim light 0..1 */
  cuongDoRim?: number;
  // ---------------- v4.1 HYBRID (anh chan dung AI tach nen) ----------------
  /** Bo anh AI { binh_thuong, vui_ve, suy_tu, bat_ngo, bong_lung } (staticFile). Thieu/rong -> SVG */
  boAnhAi?: BoAnhNhanVatAi | null;
  /** Kieu phat ngon hien tai cua canh/luot (khoa nhan nhip khi noi_tam / dan_chuyen) */
  kieuPhatNgon?: KieuPhatNgon;
  /** Nhan vat la nguoi dang noi */
  laNguoiDangNoi?: boolean;
  /** Nhan vat dang nghe nguoi khac noi -> ha sang brightness(0.86) */
  dangNghe?: boolean;
  /** Bien do RMS 30fps tai frame hien tai (0..1) */
  cuongDoGiong?: number;
  /** So frame ke tu lan doi anh bieu cam gan nhat (null = khong doi) -> cu nhun spring 5 frame */
  soFrameTuKhiDoiBieuCam?: number | null;
  /** Vien sang poster ep buoc (Thumbnail): mau + do day px, sac net khong lam mo */
  vienSangAi?: { mau: string; doDay: number; bongCung?: number } | null;
  fps?: number;
};

/**
 * v4.1 HYBRID: nhan vat ve bang anh chan dung AI tach nen (PNG) dat dung khung dau/vai cua nhan vat SVG.
 * Lat guong scaleX(-1) theo quy tac 180 do, nhip tho + nhan nhip RMS + nhun spring 5 frame, vien sang nguoi noi,
 * brightness(0.86) nguoi nghe. KHONG lam mo, KHONG ngau nhien.
 */
const NhanVatAnhAi: React.FC<{
  tep: string;
  x: number;
  y: number;
  tiLe: number;
  huong: 'trai' | 'phai';
  frame: number;
  seed: number;
  fps: number;
  kieuPhatNgon?: KieuPhatNgon;
  laNguoiDangNoi?: boolean;
  dangNghe?: boolean;
  cuongDoGiong?: number;
  soFrameTuKhiDoiBieuCam?: number | null;
  vienSangAi?: { mau: string; doDay: number; bongCung?: number } | null;
  doToi: number;
}> = ({ tep, x, y, tiLe, huong, frame, seed, fps, kieuPhatNgon, laNguoiDangNoi, dangNghe, cuongDoGiong, soFrameTuKhiDoiBieuCam, vienSangAi, doToi }) => {
  const K = KHUNG_ANH_AI;
  const lat = tinhLatAnhAi(huong);
  const tienDoNhun =
    typeof soFrameTuKhiDoiBieuCam === 'number' && soFrameTuKhiDoiBieuCam >= 0 && soFrameTuKhiDoiBieuCam <= SO_FRAME_NHUN_DOI_BIEU_CAM
      ? spring({ frame: soFrameTuKhiDoiBieuCam, fps, durationInFrames: SO_FRAME_NHUN_DOI_BIEU_CAM, config: { damping: 9, stiffness: 260, mass: 0.6 } })
      : null;
  const dx = tinhDienXuatAnhAi({ frame, seed, kieuPhatNgon, laNguoiDangNoi, dangNghe, cuongDoGiong, tienDoNhun });
  const doSang = dx.doSang * (1 - Math.max(0, Math.min(0.75, doToi)) * 0.35);
  // v4.2: VIDEO khong vien drop-shadow quanh PNG (het vien trang kieu sticker): nguoi noi noi nhe bang anh sang,
  // nguoi nghe toi 0.86. Chi Poster Thumbnail (vienSangAi ep buoc) moi giu vien rim sac net.
  const filter = vienSangAi ? taoFilterAnhAi(doSang, vienSangAi) : taoFilterHoaSangAnhAi(doSang, dx.vienSang > 0);
  const neo = K.yDuoi;
  return (
    <g transform={`translate(${x}, ${y}) scale(${tiLe}, ${tiLe})`}>
      <g transform={`translate(0, ${dx.translateY + neo}) rotate(${dx.xoay}) scale(${dx.scaleX}, ${dx.scaleY}) translate(0, ${-neo})`}>
        <foreignObject x={-K.rong / 2} y={K.yTren} width={K.rong} height={K.cao} style={{ overflow: 'visible' }}>
          <Img
            src={staticFile(tep)}
            style={{
              display: 'block',
              width: '100%',
              height: '100%',
              objectFit: 'fill',
              // Khoa quy tac 180 do: anh AI goc nhin PHAI -> 'trai' lat guong scaleX(-1)
              transform: lat.transform,
              filter: filter || undefined,
            }}
          />
        </foreignObject>
      </g>
    </g>
  );
};

/**
 * eye_cut_in v4.1: phong can dung DAI MAT (22%-42% chieu cao anh AI) dat trong dai cat xeo (toa do man hinh).
 */
export const CanMatAnhAi: React.FC<{ tep: string; caoDai: number; tienDo: number; huong?: 'trai' | 'phai'; tamMat?: number | null }> = ({
  tep,
  caoDai,
  tienDo,
  huong = 'phai',
  tamMat,
}) => {
  const k = tinhKhungCanMatAi(caoDai, tienDo, 1920, 1080, tamMat);
  return (
    <foreignObject x={k.x} y={k.y} width={k.w} height={k.h}>
      <Img
        src={staticFile(tep)}
        style={{ display: 'block', width: '100%', height: '100%', objectFit: 'fill', transform: tinhLatAnhAi(huong).transform }}
      />
    </foreignObject>
  );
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
  irisGiua: string;
  irisSang: string;
  muc: string;
  trongMieng: string;
  trang: string;
  /** Mau nhan (multiply) cho bong cel: tong tim lanh */
  nhanBongDa: string;
  nhanBongToc: string;
  nhanBongAo: string;
  /** Mau net screentone / hatching */
  hoaTiet: string;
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
    daSang: toiHoa(lamSangMauHex(boDa.da, 0.35)),
    // Vien offset sam mau (nau do dam theo da) thay net den tron deu
    vienDa: toiHoa(tronMauHex(lamToiMauHex(boDa.da, 0.72), '#3A1414', 0.35)),
    maUng: toiHoa(boDa.maUng),
    toc: toiHoa(tocGoc),
    tocBong: toiHoa(laGia ? '#A8A29E' : lamToiMauHex(tocGoc, 0.45)),
    tocSang: toiHoa(laGia ? '#FFFFFF' : tronMauHex(lamSangMauHex(tocGoc, 0.55), '#9CC4FF', 0.25)),
    vienToc: toiHoa(laGia ? '#57534E' : tronMauHex(lamToiMauHex(tocGoc, 0.7), '#120A18', 0.4)),
    ao: toiHoa(aoGoc),
    aoBong: toiHoa(lamToiMauHex(aoGoc, 0.32)),
    aoSang: toiHoa(lamSangMauHex(aoGoc, 0.22)),
    vienAo: toiHoa(tronMauHex(lamToiMauHex(aoGoc, 0.72), '#0E0A16', 0.45)),
    quan: toiHoa(trangPhuc === 'ao_co_an_do' ? '#EFE3CB' : '#2E3646'),
    quanBong: toiHoa(trangPhuc === 'ao_co_an_do' ? '#CDBE9F' : '#1D2330'),
    nhan: toiHoa(nhanGoc),
    nhanBong: toiHoa(lamToiMauHex(nhanGoc, 0.35)),
    irisToi: toiHoa(tronMauHex(lamToiMauHex(nhanGoc, 0.62), '#120A1C', 0.35)),
    irisGiua: toiHoa(tronMauHex(nhanGoc, '#6B4A2A', 0.25)),
    irisSang: toiHoa(lamSangMauHex(tronMauHex(nhanGoc, '#D9A25A', 0.3), 0.38)),
    muc: toiHoa('#1C1018'),
    trongMieng: toiHoa('#6B2228'),
    trang: toiHoa('#FFFFFF'),
    nhanBongDa: toiHoa('#D7A2AE'),
    nhanBongToc: toiHoa('#4E4470'),
    nhanBongAo: toiHoa('#5E5684'),
    hoaTiet: toiHoa('#1A1024'),
  };
}

/** Ngu canh ve chung cho moi bo phan (id duy nhat, rim light, co dan screentone) */
type NguCanhVe = {
  id: string;
  m: BangMauAnime;
  rim: string;
  rimDo: number;
  hoaTiet: boolean;
  /** He so do day net/rim theo co canh: can canh cuc lon -> net mong lai (giu do day tren man hinh) */
  k: number;
};

// ---------------------------------------------------------------------------
// LOP LIEM (mask): vung = hinh tru di ban sao dich (dx, dy) -> bong cel / rim light / net day phia bong.
// Tat dinh 100%, khong lam mo.
// ---------------------------------------------------------------------------
const LopLiem: React.FC<{
  id: string;
  d: string;
  dx: number;
  dy: number;
  fill: string;
  doMo?: number;
  blend?: 'multiply' | 'screen';
  fill2?: string;
  doMo2?: number;
}> = ({ id, d, dx, dy, fill, doMo = 1, blend, fill2, doMo2 = 1 }) => (
  <g style={blend ? { mixBlendMode: blend } : undefined}>
    <defs>
      <mask id={id} maskUnits="userSpaceOnUse" x={-3000} y={-3000} width={6000} height={6000}>
        <path d={d} fill="#FFFFFF" />
        <path d={d} fill="#000000" transform={`translate(${dx}, ${dy})`} />
      </mask>
    </defs>
    <path d={d} fill={fill} fillOpacity={doMo} mask={`url(#${id})`} />
    {fill2 && <path d={d} fill={fill2} fillOpacity={doMo2} mask={`url(#${id})`} />}
  </g>
);

/** 3 lop chuan cho 1 khoi: bong cel multiply (+ hatching) -> net day phia bong -> rim light */
const BaLopCel: React.FC<{
  nc: NguCanhVe;
  ma: string;
  d: string;
  nhanBong: string;
  vien: string;
  bongDx?: number;
  bongDy?: number;
  doBong?: number;
  rimDx?: number;
  rimDy?: number;
  hatch?: boolean;
  rimHeSo?: number;
  /** Dung screentone halftone thay hatching trong vung bong */
  ht?: boolean;
}> = ({ nc, ma, d, nhanBong, vien, bongDx = -34, bongDy = -10, doBong = 0.85, rimDx = -4.5, rimDy = 2, hatch = true, rimHeSo = 1, ht = false }) => (
  <g>
    <LopLiem
      id={`${nc.id}-${ma}-b`}
      d={d}
      dx={bongDx}
      dy={bongDy}
      fill={nhanBong}
      doMo={doBong}
      blend="multiply"
      fill2={hatch && nc.hoaTiet ? `url(#${nc.id}-${ht ? 'ht' : 'hc'})` : undefined}
      doMo2={ht ? 0.7 : 0.45}
    />
    <LopLiem id={`${nc.id}-${ma}-v`} d={d} dx={-3.2 * nc.k} dy={-3.2 * nc.k} fill={vien} doMo={0.95} />
    {nc.rimDo > 0.01 && (
      <LopLiem id={`${nc.id}-${ma}-r`} d={d} dx={rimDx * nc.k} dy={rimDy * nc.k} fill={nc.rim} doMo={Math.min(1, nc.rimDo * rimHeSo * 0.8)} />
    )}
  </g>
);

/** Chi thon (canh tay / cang tay): hinh vien thuoc thon dan tu (x1,y1,r1) den (x2,y2,r2) */
function taoChiThon(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dai = Math.max(1e-6, Math.hypot(dx, dy));
  const nx = -dy / dai;
  const ny = dx / dai;
  const f = (v: number) => v.toFixed(1);
  return `M ${f(x1 + nx * r1)} ${f(y1 + ny * r1)} L ${f(x2 + nx * r2)} ${f(y2 + ny * r2)} A ${r2} ${r2} 0 0 0 ${f(x2 - nx * r2)} ${f(y2 - ny * r2)} L ${f(x1 - nx * r1)} ${f(y1 - ny * r1)} A ${r1} ${r1} 0 0 0 ${f(x1 + nx * r1)} ${f(y1 + ny * r1)} Z`;
}

/** Dinh nghia screentone halftone, hatching va gradient mau goc (theo id nhan vat) */
const DinhNghiaHoaTiet: React.FC<{ nc: NguCanhVe }> = ({ nc }) => {
  const { id, m } = nc;
  return (
    <defs>
      {/* Manga screentone: cham halftone xoay 45 do */}
      <pattern id={`${id}-ht`} width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <circle cx={3.5} cy={3.5} r={1.45} fill={m.hoaTiet} fillOpacity={0.55} />
      </pattern>
      {/* Hatching: vach cheo manh */}
      <pattern id={`${id}-hc`} width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(-38)">
        <rect x={0} y={0} width={7} height={1.3} fill={m.hoaTiet} fillOpacity={0.6} />
      </pattern>
      {/* v4.1: screentone/hatching DONG TONG ao (mau vien ao toi) cho vai/than -> khong con vet va loang */}
      <pattern id={`${id}-htv`} width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <circle cx={3.5} cy={3.5} r={1.45} fill={m.vienAo} />
      </pattern>
      <pattern id={`${id}-hcv`} width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(-38)">
        <rect x={0} y={0} width={7} height={1.3} fill={m.vienAo} />
      </pattern>
      {/* Gradient mau goc: sang tren (anh sang dinh) -> goc -> tram duoi */}
      <linearGradient id={`${id}-ao`} x1="0" y1="0" x2="0.25" y2="1">
        <stop offset="0%" stopColor={m.aoSang} />
        <stop offset="38%" stopColor={m.ao} />
        <stop offset="100%" stopColor={tronMauHex(m.ao, m.aoBong, 0.55)} />
      </linearGradient>
      <linearGradient id={`${id}-toc`} x1="0" y1="0" x2="0.2" y2="1">
        <stop offset="0%" stopColor={tronMauHex(m.toc, m.tocBong, 0.35)} />
        <stop offset="45%" stopColor={m.toc} />
        <stop offset="100%" stopColor={tronMauHex(m.toc, m.tocSang, 0.18)} />
      </linearGradient>
      <linearGradient id={`${id}-da`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={m.da} />
        <stop offset="70%" stopColor={m.da} />
        <stop offset="100%" stopColor={tronMauHex(m.da, m.daBong, 0.4)} />
      </linearGradient>
    </defs>
  );
};

// ---------------------------------------------------------------------------
// MAT ANIME ALMOND (toa do cuc bo: tam mat (0,0), duoi mat ngoai = +x)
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
  const cao = 54 * tham.moMat * (1 - chop) * tiLeMat;
  const rong = 25 * tiLeMat;
  const nham = chop >= 0.82 || cao < 7;
  if (tham.matCuoiCong) {
    return (
      <g>
        <path d={`M ${-rong} 8 Q 0 ${-16 * tiLeMat} ${rong + 4} 5 L ${rong + 2} 9 Q 0 ${-8 * tiLeMat} ${-rong} 12 Z`} fill={m.muc} />
        {laNu && <path d={`M ${rong} 4 L ${rong + 10} -3`} stroke={m.muc} strokeWidth={4} strokeLinecap="round" />}
      </g>
    );
  }
  if (nham) {
    return (
      <g>
        <path d={`M ${-rong} 3 Q 0 ${14 * tiLeMat} ${rong + 5} 1 L ${rong + 3} 6 Q 0 ${19 * tiLeMat} ${-rong} 7 Z`} fill={m.muc} />
        {laNu && <path d={`M ${rong + 2} 2 L ${rong + 11} -4`} stroke={m.muc} strokeWidth={4} strokeLinecap="round" />}
      </g>
    );
  }
  const nuaCao = cao / 2;
  const tamY = 4 + chop * 10;
  const yTren = tamY - nuaCao;
  const yDuoi = tamY + nuaCao;
  const yTrong = tamY + nuaCao * 0.28; // khoe mat trong
  const yNgoai = tamY - nuaCao * 0.12; // duoi mat ngoai (xech nhe)
  const rIrisX = 15 * tiLeMat;
  const rIrisY = Math.min(nuaCao + 3, 22 * tiLeMat);
  const rDongTuX = 6.4 * tham.tiLeDongTu * tiLeMat;
  const rDongTuY = 10 * tham.tiLeDongTu * tiLeMat;
  const cyIris = tamY + 3 + dy;
  const idGrad = `${idClip}-g`;
  const duongTrang = `M ${-rong} ${yTrong} C ${-rong * 0.72} ${yTren + 1} ${rong * 0.38} ${yTren - 4} ${rong + 4} ${yNgoai} C ${rong * 0.78} ${yDuoi - 1} ${-rong * 0.22} ${yDuoi + 2} ${-rong} ${yTrong} Z`;
  const miTren = `M ${-rong - 3} ${yTrong + 1} C ${-rong * 0.74} ${yTren - 1} ${rong * 0.38} ${yTren - 7} ${rong + 6} ${yNgoai - 1} L ${rong + 15} ${yNgoai - 9} L ${rong + 9} ${yNgoai + 4} C ${rong * 0.4} ${yTren + 5} ${-rong * 0.62} ${yTren + 7} ${-rong + 1} ${yTrong + 4} Z`;
  return (
    <g>
      <defs>
        <clipPath id={idClip}>
          <path d={duongTrang} />
        </clipPath>
        {/* Mong mat 3 tang mau chuyen */}
        <linearGradient id={idGrad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={m.irisToi} />
          <stop offset="34%" stopColor={m.irisToi} />
          <stop offset="62%" stopColor={m.irisGiua} />
          <stop offset="100%" stopColor={m.irisSang} />
        </linearGradient>
      </defs>
      {/* Long trang */}
      <path d={duongTrang} fill={m.trang} />
      <g clipPath={`url(#${idClip})`}>
        {/* Bong mi tren do xuong long trang */}
        <path d={`M ${-rong - 4} ${yTren - 4} L ${rong + 6} ${yTren - 6} L ${rong + 6} ${yTren + cao * 0.26} Q 0 ${yTren + cao * 0.36} ${-rong - 4} ${yTren + cao * 0.24} Z`} fill="#8C8AB8" fillOpacity={0.55} />
        {/* Mong mat 3 tang */}
        <ellipse cx={dx} cy={cyIris} rx={rIrisX} ry={rIrisY} fill={`url(#${idGrad})`} />
        {/* Vanh toi mong mat + vong trong */}
        <ellipse cx={dx} cy={cyIris} rx={rIrisX} ry={rIrisY} fill="none" stroke={m.muc} strokeWidth={2.4} />
        <ellipse cx={dx} cy={cyIris + 1} rx={rIrisX * 0.66} ry={rIrisY * 0.7} fill="none" stroke={m.irisToi} strokeWidth={1.6} strokeOpacity={0.7} />
        {/* Vanh sang day mong mat */}
        <path
          d={`M ${dx - rIrisX * 0.74} ${cyIris + rIrisY * 0.32} Q ${dx} ${cyIris + rIrisY * 1.0} ${dx + rIrisX * 0.74} ${cyIris + rIrisY * 0.32}`}
          fill="none"
          stroke={lamSangMauHex(m.irisSang, 0.3)}
          strokeWidth={3}
          strokeOpacity={0.85}
        />
        {/* Dong tu */}
        <ellipse cx={dx} cy={cyIris - 1} rx={rDongTuX} ry={rDongTuY} fill={m.muc} />
        {/* Bong mi tren phu mong mat */}
        <rect x={dx - rIrisX - 2} y={cyIris - rIrisY - 2} width={rIrisX * 2 + 4} height={rIrisY * 0.55} fill={m.muc} fillOpacity={0.32} />
        {/* 3 diem sang bat doi xung (catchlights) */}
        {DIEM_SANG_MAT_ANIME.map((ds, i) => (
          <ellipse
            key={`cl-${i}`}
            cx={dx + ds.x * rIrisX}
            cy={cyIris + ds.y * rIrisY}
            rx={Math.max(1.2, ds.rx * rIrisX)}
            ry={Math.max(1.2, ds.ry * rIrisX)}
            fill="#FFFFFF"
            fillOpacity={ds.doMo}
          />
        ))}
      </g>
      {/* Mi tren day + duoi mi hat ra ngoai */}
      <path d={miTren} fill={m.muc} />
      {/* Nep mi tren */}
      <path d={`M ${-rong * 0.55} ${yTren - 8} Q ${rong * 0.2} ${yTren - 14} ${rong * 0.95} ${yTren - 6}`} fill="none" stroke={m.muc} strokeWidth={2} strokeLinecap="round" strokeOpacity={0.6} />
      {laNu && (
        <g stroke={m.muc} strokeLinecap="round">
          <path d={`M ${rong + 4} ${yNgoai - 4} L ${rong + 16} ${yNgoai - 4}`} strokeWidth={3.4} />
          <path d={`M ${rong} ${yNgoai - 9} L ${rong + 10} ${yNgoai - 15}`} strokeWidth={3} />
        </g>
      )}
      {/* Mi duoi manh phia ngoai */}
      <path
        d={`M ${rong * 0.05} ${yDuoi + 1} Q ${rong * 0.62} ${yDuoi} ${rong + 3} ${yNgoai + 3}`}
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
}) => {
  // Long may thon: dau trong day, duoi ngoai vuot nhon
  const d = `M ${-20 * tiLe} 3 Q ${-4} ${-8} ${26 * tiLe} 0 L ${30 * tiLe} 2 Q ${2} ${-2} ${-20 * tiLe} 8 Z`;
  return (
    <g transform={`translate(0, ${tham.nangMay}) rotate(${-tham.nghiengMay})`}>
      {/* Vien mau da quanh long may de noi ro khi ve de len toc mai */}
      <path d={d} fill={m.da} stroke={m.da} strokeWidth={2.4} strokeOpacity={0.75} strokeLinejoin="round" />
      <path d={d} fill={mauToc} stroke={m.vienToc} strokeWidth={1.6} strokeLinejoin="round" />
    </g>
  );
};

// ---------------------------------------------------------------------------
// MIENG 4 KHAU HINH (khoa im khi noi_tam / dan_chuyen do CanhAnime quyet dinh)
// ---------------------------------------------------------------------------
const MiengAnime: React.FC<{ m: BangMauAnime; khauHinh: KhauHinhMieng; cong: number; tiLe?: number }> = ({
  m,
  khauHinh,
  cong,
  tiLe = 1,
}) => {
  if (khauHinh === 0) {
    const w = 12 * tiLe;
    return (
      <g>
        <path d={`M ${-w} 0 Q 0 ${cong * 8} ${w} ${-cong * 1.5}`} fill="none" stroke={m.muc} strokeWidth={3.2} strokeLinecap="round" />
        {/* Bong moi duoi */}
        <path d={`M ${-5 * tiLe} 9 Q 0 11 ${6 * tiLe} 9`} fill="none" stroke={m.vienDa} strokeWidth={2} strokeLinecap="round" strokeOpacity={0.5} />
      </g>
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
      {khauHinh >= 2 && <ellipse cx={1} cy={cao * 0.7} rx={rong * 0.55} ry={cao * 0.22} fill="#E1747C" />}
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
  yDinhDau = -156,
): string {
  let d = `M ${xPhai} ${yGoc}`;
  let truocX = xPhai;
  let truocY = yGoc;
  dinh.forEach(([tx0, ty], i) => {
    const tx = tx0 + lech * (0.6 + (i % 3) * 0.25);
    const ke = dinh[i + 1];
    const vx = ke ? (tx0 + ke[0]) / 2 + lech * 0.3 : xTrai;
    const vy = ke ? yGoc + 6 + (i % 2) * 8 : yGoc;
    // Lon nhon: canh ngoai cong, canh trong thang -> dau mui sac
    d += ` Q ${((truocX + tx) / 2 + 7).toFixed(1)} ${((truocY + ty) / 2 - 2).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`;
    d += ` L ${((tx + vx) / 2 - 1).toFixed(1)} ${((ty + vy) / 2 - 4).toFixed(1)} L ${vx.toFixed(1)} ${vy.toFixed(1)}`;
    truocX = vx;
    truocY = vy;
  });
  const giua = (xPhai + xTrai) / 2 + 6;
  d += ` C ${xTrai - 24} ${yDinhDau + 48} ${giua - 68} ${yDinhDau} ${giua} ${yDinhDau}`;
  d += ` C ${giua + 68} ${yDinhDau} ${xPhai + 24} ${yDinhDau + 48} ${xPhai} ${yGoc} Z`;
  return d;
}

const TocSau: React.FC<{
  nc: NguCanhVe;
  kieu: LoaiKieuToc | 'nu_dai' | 'mac_dinh';
  laNghieng: boolean;
  laSauLung: boolean;
  duoi: number;
}> = ({ nc, kieu, laNghieng, laSauLung, duoi }) => {
  const { m } = nc;
  if (kieu === 'hoi_hoi' || kieu === 'khan_quan') {
    return null;
  }
  const dai = kieu === 'toc_bac_dai' || kieu === 'nu_dai';
  const lx = laNghieng ? -14 : 0;
  if (dai) {
    const d = `M ${-112 + lx} -20 C ${-124 + lx} -100 -62 -148 ${lx * 0.5} -148 C 62 -148 ${122 + lx * 0.3} -100 ${114 + lx * 0.3} -20
      L ${120 + duoi * 0.6} 140 L ${134 + duoi} 252 L ${108 + duoi} 224 L ${102 + duoi * 0.8} 296 L ${76 + duoi * 0.6} 230 L ${40 + duoi * 0.5} 262
      L ${-40 + lx + duoi * 0.5} 262 L ${-72 + lx + duoi * 0.6} 236 L ${-98 + lx + duoi * 0.8} 296 L ${-106 + lx + duoi} 224 L ${-136 + lx + duoi} 252 L ${-122 + lx + duoi * 0.6} 140 Z`;
    return (
      <g>
        <path d={d} fill={`url(#${nc.id}-toc)`} stroke={m.vienToc} strokeWidth={3} strokeLinejoin="round" />
        <BaLopCel nc={nc} ma="tsd" d={d} nhanBong={m.nhanBongToc} vien={m.vienToc} bongDx={-46} bongDy={-30} doBong={0.8} />
        {/* Soi toc doc */}
        {[-80, -40, 30, 74].map((ox, i) => (
          <path key={`soi-tsd-${i}`} d={`M ${ox + lx * 0.5} 40 Q ${ox * 1.1 + duoi * 0.5} 150 ${ox * 1.15 + duoi * 0.8} 236`} fill="none" stroke={m.vienToc} strokeWidth={2} strokeOpacity={0.45} strokeLinecap="round" />
        ))}
      </g>
    );
  }
  if (laSauLung) {
    return null;
  }
  // Toc ngan: phan sau dau lo ra 2 ben mat + gay toc o gay (lon nhon)
  const d = `M ${-118 + lx} 0 C ${-130 + lx} -112 -64 -162 ${lx * 0.4} -162 C 66 -162 ${130 + lx * 0.2} -112 ${120 + lx * 0.2} 0
    L ${118 + duoi * 0.4} 56 L ${100} 34 L ${94 + duoi * 0.3} 80 L ${74} 44 L ${-74 + lx} 44 L ${-94 + lx + duoi * 0.3} ${laNghieng ? 104 : 82} L ${-104 + lx} 36 L ${-124 + lx + duoi * 0.4} ${laNghieng ? 76 : 58} Z`;
  return (
    <g>
      <path d={d} fill={m.tocBong} stroke={m.vienToc} strokeWidth={3} strokeLinejoin="round" />
      {nc.hoaTiet && <path d={d} fill={`url(#${nc.id}-hc)`} fillOpacity={0.5} />}
    </g>
  );
};

const TocTruoc: React.FC<{
  nc: NguCanhVe;
  kieu: LoaiKieuToc | 'nu_dai' | 'mac_dinh';
  laNghieng: boolean;
  bay: number;
  laNu: boolean;
}> = ({ nc, kieu, laNghieng, bay, laNu }) => {
  const { m } = nc;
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
    const dKhan = 'M -112 -26 C -126 -110 -60 -170 0 -170 C 66 -170 128 -110 112 -26 C 70 -50 -70 -50 -112 -26 Z';
    return (
      <g>
        <path d={dKhan} fill="#FBF3DD" stroke={m.vienAo} strokeWidth={3.2} strokeLinejoin="round" />
        <BaLopCel nc={nc} ma="khan" d={dKhan} nhanBong={m.nhanBongAo} vien={m.vienAo} bongDx={-40} bongDy={-14} doBong={0.55} />
        <path d="M -98 -54 Q -10 -126 92 -86" fill="none" stroke="#D9A441" strokeWidth={8} strokeLinecap="round" />
        <path d="M -86 -100 Q 8 -150 98 -60" fill="none" stroke={m.vienAo} strokeWidth={3} strokeLinecap="round" strokeOpacity={0.6} />
        <circle cx={laNghieng ? 40 : 0} cy={-74} r={11} fill={m.nhan} stroke={m.vienAo} strokeWidth={2.6} />
        <circle cx={laNghieng ? 37 : -3} cy={-77} r={3.5} fill="#FFFFFF" />
      </g>
    );
  }
  const laXoan = kieu === 'xoan_co_dien';
  const dinhThang: DinhMai[] = laNghieng
    ? [[112, -18], [94, -6], [72, -12], [48, 2], [22, -14], [-6, -8], [-34, -26], [-62, -30], [-88, -50]]
    : [[102, -26], [78, -16], [52, -24], [26, -10], [-2, -20], [-30, -12], [-56, -26], [-82, -22], [-104, -34]];
  const dinhNu: DinhMai[] = laNghieng
    ? [[110, -20], [88, -8], [62, -14], [34, -4], [6, -18], [-24, -22], [-54, -34], [-84, -46]]
    : [[102, -28], [76, -18], [48, -22], [20, -12], [-10, -16], [-40, -22], [-68, -24], [-98, -32]];
  const dinh = laNu || kieu === 'nu_dai' ? dinhNu : dinhThang;
  // Lop lon sau xen ke (toi hon, dai hon) lo ra giua cac mui toc chinh -> toc nhieu lop co chieu sau
  const dinhLop2: DinhMai[] = dinh.slice(0, -1).map(([x0, y0], i) => [(x0 + dinh[i + 1][0]) / 2, Math.max(y0, dinh[i + 1][1]) + 14]);
  const xPhai = laNghieng ? 118 : 116;
  const xTrai = laNghieng ? -108 : -116;
  const duongMai = taoDuongMai(xPhai, xTrai, -64, dinh, bay);
  const duongMai2 = taoDuongMai(xPhai - 4, xTrai + 4, -60, dinhLop2, bay * 1.25);
  const daiMai = kieu === 'toc_bac_dai' || kieu === 'nu_dai' ? 120 : laNu ? 98 : 56;
  const coMu = kieu === 'mu_rong_vanh' || kieu === 'mu_noi';
  const maiPhai = `M ${xPhai - 4} -50 Q ${xPhai + 6} ${daiMai * 0.35} ${xPhai - 6 + bay * 0.8} ${daiMai} L ${xPhai - 14 + bay * 0.5} ${daiMai * 0.62} L ${xPhai - 20 + bay * 0.6} ${daiMai * 0.82} Q ${xPhai - 24} ${daiMai * 0.3} ${xPhai - 28} -30 Z`;
  // Lon toc mai thai duong phia gan (nghieng 3/4): tu chan toc mai xuong truoc vanh tai, 3 mui nhon
  const maiThaiDuong = `M -116 -74 C -122 -38 -114 -4 ${-100 + bay * 0.4} 22 L -94 10 L ${-88 + bay * 0.5} 32 L -82 14 C -72 -6 -64 -28 -54 -54 Z`;
  const maiTrai = `M ${xTrai + 4} -50 Q ${xTrai - 6} ${daiMai * 0.35} ${xTrai + 6 + bay * 0.8} ${daiMai} L ${xTrai + 14 + bay * 0.5} ${daiMai * 0.62} L ${xTrai + 20 + bay * 0.6} ${daiMai * 0.82} Q ${xTrai + 24} ${daiMai * 0.3} ${xTrai + 28} -30 Z`;
  return (
    <g>
      {/* Toc mai 2 ben om mat (dung dua theo gio) */}
      <path d={maiPhai} fill={`url(#${nc.id}-toc)`} stroke={m.vienToc} strokeWidth={2.6} strokeLinejoin="round" />
      <LopLiem id={`${nc.id}-maip-b`} d={maiPhai} dx={-10} dy={-6} fill={m.nhanBongToc} doMo={0.8} blend="multiply" />
      {!laNghieng && (
        <path d={maiTrai} fill={`url(#${nc.id}-toc)`} stroke={m.vienToc} strokeWidth={2.6} strokeLinejoin="round" />
      )}
      {/* v4.1: Lon toc mai thai duong (nghieng 3/4) che mang da thai duong bi "hoi" giua mai toc va tai */}
      {laNghieng && !coMu && (
        <g>
          <path d={maiThaiDuong} fill={`url(#${nc.id}-toc)`} stroke={m.vienToc} strokeWidth={2.6} strokeLinejoin="round" />
          <LopLiem id={`${nc.id}-maitd-b`} d={maiThaiDuong} dx={8} dy={-10} fill={m.nhanBongToc} doMo={0.7} blend="multiply" />
        </g>
      )}
      {/* Lop lon sau xen ke */}
      <path d={duongMai2} fill={m.tocBong} stroke={m.vienToc} strokeWidth={2.6} strokeLinejoin="round" />
      {/* Chom + mai nhon chinh */}
      <path d={duongMai} fill={`url(#${nc.id}-toc)`} stroke={m.vienToc} strokeWidth={3} strokeLinejoin="round" />
      {/* 3 lop cel: bong multiply + hatching ke toc -> net day phia bong -> rim light */}
      <BaLopCel nc={nc} ma="tt" d={duongMai} nhanBong={m.nhanBongToc} vien={m.vienToc} bongDx={-30} bongDy={-20} doBong={0.85} rimDx={-4.5} rimDy={3} />
      {/* Bong cel phia phai toc (mang lon) */}
      <path
        d={`M ${xPhai - 2} -62 C ${xPhai + 6} -104 70 -134 30 -140 C 64 -118 76 -92 ${dinh[1][0] + bay} ${dinh[1][1]} L ${dinh[0][0] + bay} ${dinh[0][1]} Z`}
        fill={m.nhanBongToc}
        fillOpacity={0.55}
        style={{ mixBlendMode: 'multiply' }}
      />
      {/* Soi toc: net tach lon tu dinh dau toa xuong mui toc */}
      {dinh.filter((_, i) => i % 2 === 0).map(([tx, ty], i) => (
        <path
          key={`soi-${i}`}
          d={`M ${(tx * 0.35).toFixed(1)} -132 Q ${(tx * 0.8 + bay * 0.3).toFixed(1)} -96 ${(tx + bay * 0.6).toFixed(1)} ${(ty - 12).toFixed(1)}`}
          fill="none"
          stroke={m.vienToc}
          strokeWidth={2}
          strokeOpacity={0.55}
          strokeLinecap="round"
        />
      ))}
      {laXoan &&
        [-80, -48, -14, 22, 56, 86].map((cx, i) => (
          <circle key={`xoan-${i}`} cx={cx + bay * 0.4} cy={-118 + Math.abs(cx) * 0.36} r={20} fill={m.toc} stroke={m.vienToc} strokeWidth={2.8} />
        ))}
      {/* Soi toc dung (ahoge) dac trung anime cho nhan vat tre */}
      {!coMu && !laNu && kieu !== 'toc_bac_dai' && (
        <path
          d={`M ${laNghieng ? 10 : 0} -152 C ${(laNghieng ? 18 : 8) + bay} -188 ${(laNghieng ? 46 : 36) + bay * 1.4} -198 ${(laNghieng ? 60 : 50) + bay * 1.6} -188 C ${(laNghieng ? 40 : 30) + bay} -184 ${laNghieng ? 26 : 16} -172 ${laNghieng ? 24 : 14} -152 Z`}
          fill={m.toc}
          stroke={m.vienToc}
          strokeWidth={2.6}
          strokeLinejoin="round"
        />
      )}
      {/* Dai sang toc anh kim vat goc (hair highlight band / angel ring) */}
      {!coMu && (
        <g>
          <path
            d={`M -82 -104 Q ${laNghieng ? 14 : 0} -136 ${laNghieng ? 98 : 84} -102 L ${laNghieng ? 88 : 74} -95 L ${laNghieng ? 74 : 60} -108 L ${laNghieng ? 62 : 48} -92 L ${laNghieng ? 44 : 30} -110 L ${laNghieng ? 30 : 16} -94 L ${laNghieng ? 10 : -4} -112 L ${laNghieng ? -6 : -20} -95 L -38 -110 L -52 -94 L -66 -106 Z`}
            fill={m.tocSang}
            fillOpacity={0.5}
          />
          {/* Vet anh kim trang manh vat cheo */}
          {/* Vet anh kim manh chay doc theo dai sang (vat goc) */}
          <path
            d={`M -60 -116 Q ${laNghieng ? 10 : -2} -134 ${laNghieng ? 70 : 58} -114 L ${laNghieng ? 66 : 54} -110 Q ${laNghieng ? 10 : -2} -127 -56 -111 Z`}
            fill="#FFFFFF"
            fillOpacity={0.55}
          />
        </g>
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
const RauAnime: React.FC<{ nc: NguCanhVe; coRau: LoaiCoRau; tamX: number }> = ({ nc, coRau, tamX }) => {
  const { m } = nc;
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
    const d = `M ${tamX - 78} 52 C ${tamX - 70} 104 ${tamX - 30} 140 ${tamX} 142 C ${tamX + 30} 140 ${tamX + 66} 104 ${tamX + 72} 54 C ${tamX + 50} 96 ${tamX + 20} 104 ${tamX} 104 C ${tamX - 22} 104 ${tamX - 56} 96 ${tamX - 78} 52 Z`;
    return (
      <g>
        <path d={d} fill={m.toc} stroke={m.vienToc} strokeWidth={2.6} strokeLinejoin="round" />
        <BaLopCel nc={nc} ma="rau" d={d} nhanBong={m.nhanBongToc} vien={m.vienToc} bongDx={-20} bongDy={-14} rimHeSo={0.6} />
      </g>
    );
  }
  if (coRau === 'rau_bac_dai') {
    const d = `M ${tamX - 70} 60 C ${tamX - 64} 140 ${tamX - 30} 220 ${tamX + 4} 250 C ${tamX + 34} 216 ${tamX + 64} 140 ${tamX + 66} 60 C ${tamX + 40} 100 ${tamX + 20} 102 ${tamX} 102 C ${tamX - 22} 102 ${tamX - 46} 100 ${tamX - 70} 60 Z`;
    return (
      <g>
        <path d={d} fill="#ECE9E2" stroke="#78716C" strokeWidth={2.6} strokeLinejoin="round" />
        <BaLopCel nc={nc} ma="raub" d={d} nhanBong="#9C93B5" vien="#57534E" bongDx={-22} bongDy={-20} rimHeSo={0.5} />
      </g>
    );
  }
  return null;
};

// ---------------------------------------------------------------------------
// THAN TREN (ban than) + TRANG PHUC: vai co co thang, delta tron, nach tach tay ro rang
// ---------------------------------------------------------------------------
function taoDuongThanTren(lx: number, vaiY: number, rv: number, dayY: number, vatAo: number): string {
  // Co thang -> co vai thang xien (trapezius) -> dau vai goc tron nho (delta) -> canh tay thang xuong
  return `M ${-28 + lx} ${vaiY - 16}
    C ${-52 + lx} ${vaiY - 6} ${-90 + lx} ${vaiY + 2} ${-rv + 14 + lx} ${vaiY + 10}
    C ${-rv - 6 + lx} ${vaiY + 13} ${-rv - 16 + lx} ${vaiY + 30} ${-rv - 17 + lx} ${vaiY + 70}
    L ${-rv - 26 + lx + vatAo * 0.4} ${dayY} L ${rv + 26 + lx + vatAo * 0.4} ${dayY}
    L ${rv + 17 + lx} ${vaiY + 70}
    C ${rv + 16 + lx} ${vaiY + 30} ${rv + 6 + lx} ${vaiY + 13} ${rv - 14 + lx} ${vaiY + 10}
    C ${90 + lx} ${vaiY + 2} ${52 + lx} ${vaiY - 6} ${28 + lx} ${vaiY - 16} Z`;
}

const ThanTren: React.FC<{
  nc: NguCanhVe;
  trangPhuc: LoaiTrangPhuc;
  laNghieng: boolean;
  laSauLung: boolean;
  tho: number;
  vatAo: number;
  dayY: number;
}> = ({ nc, trangPhuc, laNghieng, laSauLung, tho, vatAo, dayY }) => {
  const { m } = nc;
  const lx = laNghieng ? 10 : 0;
  const vaiY = 160 + tho;
  const rv = laNghieng ? 158 : 172;
  const than = taoDuongThanTren(lx, vaiY, rv, dayY, vatAo);
  const coCao = trangPhuc === 'quan_phuc_co' || trangPhuc === 'ao_len_mua_dong' || trangPhuc === 'ao_co_an_do';
  const laToga = trangPhuc === 'ao_choang_hy_lap';
  const co = `M ${-21 + lx} 86 L ${21 + lx} 86 L ${25 + lx} ${vaiY - 2} Q ${lx} ${vaiY + 10} ${-25 + lx} ${vaiY - 2} Z`;
  // bong co: tam giac sau duoi cam
  const bongCo = `M ${-23 + lx} 88 L ${23 + lx} 88 L ${24 + lx} 142 L ${4 + lx} ${vaiY - 6} L ${-12 + lx} 128 Q ${-18 + lx} 112 ${-23 + lx} 104 Z`;
  return (
    <g>
      {/* Co thon + bong co tam giac sau (multiply + hatching) */}
      <path d={co} fill={m.da} stroke={m.vienDa} strokeWidth={2.6} />
      <path d={bongCo} fill={m.nhanBongDa} fillOpacity={0.95} style={{ mixBlendMode: 'multiply' }} />
      <path d={bongCo} fill={m.nhanBongDa} fillOpacity={0.35} style={{ mixBlendMode: 'multiply' }} />
      {nc.hoaTiet && <path d={bongCo} fill={`url(#${nc.id}-hc)`} fillOpacity={0.3} />}
      {!laSauLung && (
        <path d={`M ${-14 + lx} 120 Q ${-8 + lx} 140 ${-2 + lx} ${vaiY - 4}`} fill="none" stroke={m.vienDa} strokeWidth={1.8} strokeOpacity={0.5} strokeLinecap="round" />
      )}
      {/* Than ao: gradient mau goc */}
      <path d={than} fill={laToga ? m.da : `url(#${nc.id}-ao)`} stroke={m.vienAo} strokeWidth={3} strokeLinejoin="round" />
      {laToga && (
        <path
          d={`M ${-rv - 14 + lx} ${vaiY + 60} C ${-120 + lx} ${vaiY - 6} ${-60 + lx} ${vaiY - 10} ${-20 + lx} ${vaiY + 4} C ${40 + lx} ${vaiY + 70} ${110 + lx} ${vaiY + 140} ${rv + 20 + lx} ${vaiY + 180} L ${rv + 28 + lx} ${dayY} L ${-rv - 28 + lx} ${dayY} Z`}
          fill={`url(#${nc.id}-ao)`}
          stroke={m.vienAo}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      )}
      {/* Nach / duong may tay ao: tach canh tay khoi than */}
      <path d={`M ${-rv + 34 + lx} ${vaiY + 74} Q ${-rv + 22 + lx} ${vaiY + 170} ${-rv + 14 + lx} ${dayY}`} fill="none" stroke={m.vienAo} strokeWidth={2.6} strokeOpacity={0.85} />
      <path d={`M ${rv - 34 + lx} ${vaiY + 74} Q ${rv - 22 + lx} ${vaiY + 170} ${rv - 14 + lx} ${dayY}`} fill="none" stroke={m.vienAo} strokeWidth={2.6} strokeOpacity={0.85} />
      {/* Bong tay ao phia phai (tay xa) */}
      <path
        d={`M ${rv - 34 + lx} ${vaiY + 74} Q ${rv - 22 + lx} ${vaiY + 170} ${rv - 14 + lx} ${dayY} L ${rv + 28 + lx + vatAo * 0.4} ${dayY} L ${rv + 20 + lx} ${vaiY + 112} C ${rv + 16 + lx} ${vaiY + 80} ${rv + lx} ${vaiY + 60} ${rv - 34 + lx} ${vaiY + 74} Z`}
        fill={m.nhanBongAo}
        fillOpacity={0.7}
        style={{ mixBlendMode: 'multiply' }}
      />
      {/* Nep vai ao (fold) */}
      <path d={`M ${-rv + 40 + lx} ${vaiY + 36} Q ${-rv + 64 + lx} ${vaiY + 70} ${-rv + 52 + lx} ${vaiY + 116}`} fill="none" stroke={m.vienAo} strokeWidth={2} strokeOpacity={0.45} strokeLinecap="round" />
      <path d={`M ${rv - 48 + lx} ${vaiY + 40} Q ${rv - 70 + lx} ${vaiY + 80} ${rv - 60 + lx} ${vaiY + 130}`} fill="none" stroke={m.vienAo} strokeWidth={2} strokeOpacity={0.45} strokeLinecap="round" />
      {laSauLung ? (
        <g>
          <path d={`M ${-30 + lx} ${vaiY - 6} Q ${lx} ${vaiY + 12} ${30 + lx} ${vaiY - 6}`} fill="none" stroke={m.vienAo} strokeWidth={4} />
          <path d={`M ${lx} ${vaiY + 30} L ${lx + vatAo * 0.3} ${dayY}`} stroke={m.vienAo} strokeWidth={2.4} strokeOpacity={0.55} />
        </g>
      ) : (
        <g>
          {trangPhuc === 'ao_vest_co_dien' && (
            <g>
              <path d={`M ${-30 + lx} ${vaiY - 8} L ${lx} ${vaiY + 120} L ${30 + lx} ${vaiY - 8} Z`} fill="#F8F5EE" stroke={m.vienAo} strokeWidth={2.4} />
              <path d={`M ${2 + lx} ${vaiY - 4} L ${30 + lx} ${vaiY - 8} L ${lx} ${vaiY + 120} Z`} fill="#B8B4CE" fillOpacity={0.6} style={{ mixBlendMode: 'multiply' }} />
              <path d={`M ${-12 + lx} ${vaiY + 8} L ${12 + lx} ${vaiY + 8} L ${6 + lx} ${vaiY + 26} L ${10 + lx} ${vaiY + 96} L ${lx} ${vaiY + 110} L ${-10 + lx} ${vaiY + 96} L ${-6 + lx} ${vaiY + 26} Z`} fill={m.nhan} stroke={m.vienAo} strokeWidth={2} />
              <path d={`M ${-2 + lx} ${vaiY + 30} L ${4 + lx} ${vaiY + 92}`} stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={2.4} strokeLinecap="round" />
              {/* Ve ao (lapel) co mang khoi */}
              <path d={`M ${-34 + lx} ${vaiY - 10} L ${-66 + lx} ${vaiY + 60} L ${-32 + lx} ${vaiY + 72} L ${-6 + lx} ${vaiY + 146} L ${-2 + lx} ${vaiY + 120} L ${-28 + lx} ${vaiY - 8} Z`} fill={m.aoSang} stroke={m.vienAo} strokeWidth={2.6} strokeLinejoin="round" />
              <path d={`M ${34 + lx} ${vaiY - 10} L ${66 + lx} ${vaiY + 60} L ${32 + lx} ${vaiY + 72} L ${6 + lx} ${vaiY + 146} L ${2 + lx} ${vaiY + 120} L ${28 + lx} ${vaiY - 8} Z`} fill={m.aoBong} stroke={m.vienAo} strokeWidth={2.6} strokeLinejoin="round" />
            </g>
          )}
          {trangPhuc === 'ao_choang_hoc_gia' && (
            <g>
              <path d={`M ${-36 + lx} ${vaiY - 8} C ${-70 + lx} ${vaiY + 40} ${-60 + lx} ${vaiY + 160} ${-46 + lx} ${dayY} L ${-18 + lx} ${dayY} C ${-26 + lx} ${vaiY + 140} ${-24 + lx} ${vaiY + 40} ${-8 + lx} ${vaiY}`} fill={m.nhan} stroke={m.vienAo} strokeWidth={2.4} />
              <path d={`M ${36 + lx} ${vaiY - 8} C ${70 + lx} ${vaiY + 40} ${60 + lx} ${vaiY + 160} ${46 + lx} ${dayY} L ${18 + lx} ${dayY} C ${26 + lx} ${vaiY + 140} ${24 + lx} ${vaiY + 40} ${8 + lx} ${vaiY}`} fill={m.nhanBong} stroke={m.vienAo} strokeWidth={2.4} />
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
              <path d={`M ${-rv + 24 + lx} ${vaiY + 22} L ${-rv + 74 + lx} ${vaiY + 12}`} stroke="#E3B341" strokeWidth={6} strokeLinecap="round" />
              <path d={`M ${rv - 24 + lx} ${vaiY + 22} L ${rv - 74 + lx} ${vaiY + 12}`} stroke="#E3B341" strokeWidth={6} strokeLinecap="round" />
            </g>
          )}
          {trangPhuc === 'ao_len_mua_dong' &&
            [-96, -64, -32, 32, 64, 96].map((ox, i) => (
              <path key={`len-${i}`} d={`M ${ox + lx} ${vaiY + 44} Q ${ox * 1.02 + lx + 3} ${vaiY + 200} ${ox * 1.06 + lx} ${dayY}`} fill="none" stroke={m.vienAo} strokeWidth={2.2} strokeOpacity={0.4} />
            ))}
          {trangPhuc === 'thuong_dan' && (
            <g>
              <path d={`M ${-30 + lx} ${vaiY - 8} L ${-8 + lx} ${vaiY + 40} L ${-46 + lx} ${vaiY + 20} Z`} fill={m.aoSang} stroke={m.vienAo} strokeWidth={2.4} strokeLinejoin="round" />
              <path d={`M ${30 + lx} ${vaiY - 8} L ${8 + lx} ${vaiY + 40} L ${46 + lx} ${vaiY + 20} Z`} fill={m.aoSang} stroke={m.vienAo} strokeWidth={2.4} strokeLinejoin="round" />
              <path d={`M ${lx} ${vaiY + 40} L ${lx} ${dayY}`} stroke={m.vienAo} strokeWidth={2.2} strokeOpacity={0.55} />
            </g>
          )}
          {coCao && (
            <path
              d={`M ${-32 + lx} ${vaiY - 26} L ${32 + lx} ${vaiY - 26} L ${36 + lx} ${vaiY + 4} Q ${lx} ${vaiY + 14} ${-36 + lx} ${vaiY + 4} Z`}
              fill={trangPhuc === 'ao_len_mua_dong' ? m.aoSang : m.ao}
              stroke={m.vienAo}
              strokeWidth={2.6}
              strokeLinejoin="round"
            />
          )}
        </g>
      )}
      {/* 3 lop cel toan than ao: bong multiply + screentone hatching -> net day phia bong -> rim light vat qua bo vai */}
      <BaLopCel nc={nc} ma="than" d={than} nhanBong={m.nhanBongAo} vien={m.vienAo} bongDx={-70} bongDy={-16} doBong={0.8} rimDx={-5} rimDy={3} rimHeSo={0.7} hatch={false} />
      {/* v4.1: screentone + hatching vai/than DONG TONG toi, opacity 0.10-0.14 (xoa vet va tuong phan tren vai) */}
      {nc.hoaTiet && <LopLiem id={`${nc.id}-than-htv`} d={than} dx={-70} dy={-16} fill={`url(#${nc.id}-htv)`} doMo={0.12} />}
      {nc.hoaTiet && <LopLiem id={`${nc.id}-than-hc`} d={than} dx={-26} dy={-6} fill={`url(#${nc.id}-hcv)`} doMo={0.1} />}
    </g>
  );
};

// ---------------------------------------------------------------------------
// TAY: cang tay thon co khuyu, co tay ao, ban tay ro ngon
// ---------------------------------------------------------------------------
const TayAnime: React.FC<{ nc: NguCanhVe; tuThe: TuTheTayAnime; laNghieng: boolean; tho: number }> = ({
  nc,
  tuThe,
  laNghieng,
  tho,
}) => {
  const { m } = nc;
  const lx = laNghieng ? 10 : 0;
  if (tuThe === 'tha_long') return null;
  const veCangTay = (ma: string, x1: number, y1: number, r1: number, x2: number, y2: number, r2: number) => {
    const d = taoChiThon(x1, y1, r1, x2, y2, r2);
    // Co tay ao gan co tay
    const t = 0.86;
    const cx = x1 + (x2 - x1) * t;
    const cy = y1 + (y2 - y1) * t;
    const dCo = taoChiThon(cx, cy, r2 + 5, x2 + (x2 - x1) * 0.02, y2 + (y2 - y1) * 0.02, r2 + 4);
    return (
      <g>
        <path d={d} fill={`url(#${nc.id}-ao)`} stroke={m.vienAo} strokeWidth={3} strokeLinejoin="round" />
        <BaLopCel nc={nc} ma={`${ma}-ct`} d={d} nhanBong={m.nhanBongAo} vien={m.vienAo} bongDx={-24} bongDy={-6} rimDx={-4} rimDy={2} />
        {/* Nep khuyu tay */}
        <path d={`M ${x1 - 18} ${y1 - 30} q 14 -10 30 -4`} fill="none" stroke={m.vienAo} strokeWidth={2.2} strokeOpacity={0.55} strokeLinecap="round" />
        <path d={dCo} fill={m.aoSang} stroke={m.vienAo} strokeWidth={2.6} strokeLinejoin="round" />
      </g>
    );
  };
  if (tuThe === 'chong_cam') {
    // Tay phai dua len, nam tay chong cam suy tu
    const tayX = laNghieng ? 30 : 4;
    return (
      <g>
        {veCangTay('cc', 150 + lx, 560 + tho, 38, tayX + 20, 196, 27)}
        <path
          d={`M ${tayX - 26} 150 C ${tayX - 30} 134 ${tayX - 12} 124 ${tayX + 6} 128 L ${tayX + 30} 136 C ${tayX + 44} 142 ${tayX + 44} 168 ${tayX + 30} 180 L ${tayX + 4} 186 C ${tayX - 16} 184 ${tayX - 26} 168 ${tayX - 26} 150 Z`}
          fill={m.da}
          stroke={m.vienDa}
          strokeWidth={2.8}
          strokeLinejoin="round"
        />
        <path d={`M ${tayX - 20} 144 Q ${tayX - 2} 138 ${tayX + 18} 142`} fill="none" stroke={m.vienDa} strokeWidth={2.2} strokeLinecap="round" />
        <path d={`M ${tayX - 18} 160 Q ${tayX} 155 ${tayX + 20} 158`} fill="none" stroke={m.vienDa} strokeWidth={2.2} strokeLinecap="round" />
        <path d={`M ${tayX + 8} 168 L ${tayX + 34} 178 L ${tayX + 30} 184 L ${tayX + 2} 186 Z`} fill={m.nhanBongDa} fillOpacity={0.8} style={{ mixBlendMode: 'multiply' }} />
      </g>
    );
  }
  if (tuThe === 'gio_ngon') {
    // Gio ngon tro len troi canh dau - khoanh khac Eureka (canh tay tren + khuyu + cang tay dung)
    return (
      <g>
        {/* Canh tay tren bung ra -> khuyu tay ro -> cang tay dung */}
        <path d={taoChiThon(150 + lx, 230 + tho, 42, 246 + lx, 360, 34)} fill={`url(#${nc.id}-ao)`} stroke={m.vienAo} strokeWidth={3} />
        <BaLopCel nc={nc} ma="gn-tr" d={taoChiThon(150 + lx, 230 + tho, 42, 246 + lx, 360, 34)} nhanBong={m.nhanBongAo} vien={m.vienAo} bongDx={-26} bongDy={-8} rimDx={-4} rimDy={2} />
        {veCangTay('gn', 246 + lx, 360, 34, 200 + lx, 80, 26)}
        <path
          d={`M ${172 + lx} 70 C ${168 + lx} 46 ${180 + lx} 26 ${200 + lx} 28 L ${222 + lx} 34 C ${232 + lx} 44 ${230 + lx} 70 ${218 + lx} 82 L ${190 + lx} 88 Z`}
          fill={m.da}
          stroke={m.vienDa}
          strokeWidth={2.8}
          strokeLinejoin="round"
        />
        <path d={taoChiThon(186 + lx, 34, 9, 182 + lx, -30, 8)} fill={m.da} stroke={m.vienDa} strokeWidth={2.8} />
        <path d={`M ${189 + lx} 38 L ${187 + lx} -12`} stroke={m.nhanBongDa} strokeWidth={4} strokeOpacity={0.6} strokeLinecap="round" style={{ mixBlendMode: 'multiply' }} />
        <path d={`M ${196 + lx} 50 Q ${212 + lx} 44 ${222 + lx} 52`} fill="none" stroke={m.vienDa} strokeWidth={2.2} strokeLinecap="round" />
        <path d={`M ${196 + lx} 64 Q ${212 + lx} 58 ${224 + lx} 66`} fill="none" stroke={m.vienDa} strokeWidth={2.2} strokeLinecap="round" />
      </g>
    );
  }
  // giang_tay: long ban tay ngua ra giai thich
  return (
    <g>
      {veCangTay('gt', 190 + lx, 560 + tho, 38, 108 + lx, 334, 26)}
      <path
        d={`M ${112 + lx} 344 C ${94 + lx} 348 ${72 + lx} 340 ${62 + lx} 326 L ${36 + lx} 310 C ${28 + lx} 304 ${34 + lx} 294 ${44 + lx} 298 L ${66 + lx} 308 L ${44 + lx} 288 C ${37 + lx} 281 ${45 + lx} 272 ${53 + lx} 278 L ${76 + lx} 298 L ${60 + lx} 274 C ${55 + lx} 266 ${63 + lx} 259 ${70 + lx} 266 L ${90 + lx} 292 L ${84 + lx} 270 C ${81 + lx} 262 ${91 + lx} 259 ${95 + lx} 267 L ${108 + lx} 300 C ${118 + lx} 312 ${122 + lx} 332 ${112 + lx} 344 Z`}
        fill={m.da}
        stroke={m.vienDa}
        strokeWidth={2.8}
        strokeLinejoin="round"
      />
      {/* Ngon cai */}
      <path d={`M ${100 + lx} 322 C ${112 + lx} 312 ${122 + lx} 300 ${120 + lx} 288 C ${128 + lx} 292 ${130 + lx} 306 ${118 + lx} 326 Z`} fill={m.da} stroke={m.vienDa} strokeWidth={2.6} strokeLinejoin="round" />
      <path d={`M ${70 + lx} 326 Q ${92 + lx} 336 ${108 + lx} 330`} fill="none" stroke={m.nhanBongDa} strokeWidth={6} strokeOpacity={0.7} strokeLinecap="round" style={{ mixBlendMode: 'multiply' }} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// THAN DUOI (toan than)
// ---------------------------------------------------------------------------
const ThanDuoi: React.FC<{ nc: NguCanhVe; vatAo: number; laNghieng: boolean }> = ({ nc, vatAo, laNghieng }) => {
  const { m } = nc;
  const lx = laNghieng ? 10 : 0;
  return (
    <g>
      <path d={`M ${-100 + lx} 620 L ${-96 + lx} 1220 L ${-22 + lx} 1220 L ${lx} 720 L ${22 + lx} 1220 L ${96 + lx} 1220 L ${100 + lx} 620 Z`} fill={m.quan} stroke={m.vienAo} strokeWidth={3.4} strokeLinejoin="round" />
      <path d={`M ${50 + lx} 640 L ${96 + lx} 1218 L ${40 + lx} 1218 Z`} fill={m.quanBong} fillOpacity={0.8} />
      <path d={`M ${-108 + lx} 1210 Q ${-120 + lx} 1252 ${-60 + lx} 1256 L ${-16 + lx} 1252 L ${-20 + lx} 1210 Z`} fill="#2A211C" stroke="#120E0B" strokeWidth={3} />
      <path d={`M ${108 + lx} 1210 Q ${136 + lx} 1252 ${70 + lx} 1256 L ${18 + lx} 1252 L ${20 + lx} 1210 Z`} fill="#2A211C" stroke="#120E0B" strokeWidth={3} />
      {/* Vat ao khoac bay nhe */}
      <path d={`M ${-150 + lx} 560 L ${-162 + lx + vatAo * 1.6} 704 L ${-70 + lx} 690 L ${-60 + lx} 580 Z`} fill={m.ao} stroke={m.vienAo} strokeWidth={3.2} strokeLinejoin="round" />
      <path d={`M ${150 + lx} 560 L ${164 + lx + vatAo * 1.6} 704 L ${70 + lx} 690 L ${60 + lx} 580 Z`} fill={m.aoBong} stroke={m.vienAo} strokeWidth={3.2} strokeLinejoin="round" />
      {/* Ban tay buong xuoi o mep tay ao */}
      <ellipse cx={-176 + lx} cy={640} rx={22} ry={26} fill={m.da} stroke={m.vienDa} strokeWidth={3} />
      <ellipse cx={176 + lx} cy={640} rx={22} ry={26} fill={m.daBong} stroke={m.vienDa} strokeWidth={3} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// KHUON MAT (chinh dien / nghieng 3/4): cam sac co mang khoi, go ma, goc ham
// ---------------------------------------------------------------------------
const DUONG_MAT_CHINH_DIEN =
  'M -94 -24 C -94 -100 -50 -124 0 -124 C 50 -124 94 -100 94 -24 C 94 14 90 40 82 62 L 34 116 Q 0 138 -34 116 L -82 62 C -90 40 -94 14 -94 -24 Z';
// v4.1: mat Chibi ma tron day (banh bao) thay cam nhon
const DUONG_MAT_CHIBI =
  'M -96 -20 C -96 -100 -50 -124 0 -124 C 50 -124 96 -100 96 -20 C 99 30 90 70 62 96 C 40 115 18 121 0 121 C -18 121 -40 115 -62 96 C -90 70 -99 30 -96 -20 Z';
const BONG_MAT_CHIBI = 'M 88 22 C 89 62 70 94 34 114 Q 66 88 76 56 C 82 42 86 32 88 22 Z';
const DUONG_MAT_NGHIENG =
  'M -92 -18 C -94 -92 -40 -124 16 -122 C 72 -120 100 -84 98 -28 C 97 -2 98 18 94 34 C 97 46 98 58 92 72 L 52 118 Q 36 134 18 128 C -16 118 -48 98 -70 70 C -84 48 -92 18 -92 -18 Z';
// Bong ma xa: duoi go ma -> ham -> cam (mang khoi)
const BONG_MAT_CHINH_DIEN =
  'M 80 10 C 90 30 88 48 82 62 L 34 116 Q 18 126 6 128 Q 46 104 64 72 C 72 56 78 34 80 10 Z';
const BONG_MAT_NGHIENG =
  'M 94 36 C 97 46 98 58 92 72 L 52 118 Q 38 130 22 128 Q 56 104 70 78 C 78 64 84 48 94 36 Z';
// Bong toc mai do len tran (rang cua theo mai toc)
const BONG_TRAN_CHINH_DIEN =
  'M -92 -62 L -92 -40 L -72 -28 L -58 -40 L -40 -24 L -22 -38 L -2 -22 L 18 -36 L 38 -22 L 56 -38 L 74 -26 L 92 -40 L 92 -62 Z';
const BONG_TRAN_NGHIENG =
  'M -80 -66 L -78 -44 L -58 -34 L -42 -44 L -24 -28 L -6 -42 L 14 -26 L 34 -40 L 54 -24 L 72 -40 L 98 -30 L 98 -60 Z';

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
  mauRim = '#FFD9A0',
  cuongDoRim = 0.85,
  boAnhAi,
  kieuPhatNgon,
  laNguoiDangNoi,
  dangNghe,
  cuongDoGiong,
  soFrameTuKhiDoiBieuCam,
  vienSangAi,
  fps = 30,
}) => {
  const seed = bamChuoiTatDinh(thongTin.id || 'nv');
  // v4.1 HYBRID: uu tien anh chan dung AI (ban than, khong Chibi). Thieu anh -> roi em ve SVG ben duoi.
  const anhAi = !cheDoChibi && khung === 'ban_than' ? chonTepAnhAi(boAnhAi, bieuCam, huongMat) : null;
  if (anhAi) {
    return (
      <NhanVatAnhAi
        tep={anhAi.tep}
        x={x}
        y={y}
        tiLe={tiLe}
        huong={huong}
        frame={frame}
        seed={seed}
        fps={fps}
        kieuPhatNgon={kieuPhatNgon}
        laNguoiDangNoi={laNguoiDangNoi}
        dangNghe={dangNghe}
        cuongDoGiong={cuongDoGiong}
        soFrameTuKhiDoiBieuCam={soFrameTuKhiDoiBieuCam}
        vienSangAi={vienSangAi}
        doToi={anhAi.loai === 'bong_lung' ? 0 : doToi}
      />
    );
  }
  const laGia = thongTin.doTuoi === 'gia';
  const laNu = thongTin.gioiTinh === 'nu';
  const trangPhuc: LoaiTrangPhuc = trangPhucProp ?? thongTin.trangPhuc ?? (thongTin.phuKien === 'vong_nguyet_que' ? 'ao_choang_hy_lap' : thongTin.phuKien === 'ao_choang' ? 'ao_choang_hoc_gia' : 'ao_vest_co_dien');
  const kieuTocGoc = kieuTocProp !== undefined ? kieuTocProp : thongTin.kieuToc ?? null;
  const kieuToc: LoaiKieuToc | 'nu_dai' | 'mac_dinh' = kieuTocGoc ?? (laNu ? 'nu_dai' : laGia ? 'toc_bac_dai' : 'mac_dinh');
  const coRau: LoaiCoRau = coRauProp ?? thongTin.coRau ?? 'khong';
  const doToiKep = Math.max(0, Math.min(0.75, doToi));
  const m = taoBangMau(thongTin, seed, laGia, mauAo ?? thongTin.mauAo ?? thongTin.mauChuDao ?? '#2563EB', trangPhuc, doToiKep);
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
  // Tien canh qua vai: rim light manh hon de tach khoi nen toi
  const nc: NguCanhVe = {
    id,
    m,
    rim: mauRim,
    rimDo: Math.max(0, Math.min(1, cuongDoRim * (laSauLung ? 1.15 : 1))),
    // Screentone chi dan khi du lon (tranh nhieu van moire o canh xa)
    hoaTiet: tiLe >= 0.6,
    k: Math.max(0.35, Math.min(1.2, 1.5 / Math.max(0.1, tiLe * (cheDoChibi ? 1.5 : 1)))),
  };

  const veMat = () => {
    if (laSauLung) return null;
    const matGan = laNghieng ? { x: -4, s: 1 } : { x: -42, s: 1 };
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
    const xGan = laNghieng ? -4 : -42;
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

  const tamMiengX = laNghieng ? 50 : 0;
  const tocDaiSauLung = kieuToc === 'toc_bac_dai' || kieuToc === 'nu_dai';
  const duongMat = cheDoChibi ? DUONG_MAT_CHIBI : laNghieng ? DUONG_MAT_NGHIENG : DUONG_MAT_CHINH_DIEN;
  const veTocSauDai = () =>
    tocDaiSauLung && !laSauLung ? (
      <g transform={`rotate(${ld.nghiengDau}) scale(${tiLeDau}, ${cheDoChibi ? 1.05 : tiLeDau})`}>
        <TocSau nc={nc} kieu={kieuToc} laNghieng={laNghieng} laSauLung={laSauLung} duoi={ld.duoiTocBay} />
      </g>
    ) : null;

  const veSauLung = () => {
    const dTocSau = `M -106 18 C -116 -92 -58 -138 0 -138 C 58 -138 116 -92 106 18 C 102 70 74 104 46 116 L ${36 + ld.duoiTocBay * 0.4} 96 L ${24 + ld.duoiTocBay * 0.6} 128 L 6 100 L ${-14 + ld.duoiTocBay * 0.6} 130 L -28 96 L -46 116 C -74 104 -102 70 -106 18 Z`;
    const coToc = kieuToc !== 'hoi_hoi';
    return (
      <g>
        {/* Tai 2 ben + gay */}
        <ellipse cx={-98} cy={18} rx={12} ry={20} fill={m.daBong} stroke={m.vienDa} strokeWidth={2.4} />
        <ellipse cx={98} cy={18} rx={12} ry={20} fill={m.daBong} stroke={m.vienDa} strokeWidth={2.4} />
        {kieuToc === 'hoi_hoi' || kieuToc === 'khan_quan' ? (
          <ellipse cx={0} cy={-6} rx={98} ry={118} fill={m.da} stroke={m.vienDa} strokeWidth={3} />
        ) : null}
        {(kieuToc === 'toc_bac_dai' || kieuToc === 'nu_dai') && (
          <path d={`M -112 0 L ${-128 + ld.duoiTocBay} 250 L ${-90 + ld.duoiTocBay} 236 L ${-60 + ld.duoiTocBay} 262 L ${60 + ld.duoiTocBay} 262 L ${92 + ld.duoiTocBay} 236 L ${128 + ld.duoiTocBay} 250 L 112 0 Z`} fill={`url(#${id}-toc)`} stroke={m.vienToc} strokeWidth={3} strokeLinejoin="round" />
        )}
        {coToc && (
          <g>
            <path d={dTocSau} fill={`url(#${id}-toc)`} stroke={m.vienToc} strokeWidth={3} strokeLinejoin="round" />
            <BaLopCel nc={nc} ma="sl" d={dTocSau} nhanBong={m.nhanBongToc} vien={m.vienToc} bongDx={-40} bongDy={-34} rimDx={-6} rimDy={4} rimHeSo={1.1} />
            {[-60, -20, 24, 62].map((ox, i) => (
              <path key={`soi-sl-${i}`} d={`M ${ox * 0.4} -120 Q ${ox} -40 ${ox * 0.9 + ld.duoiTocBay * 0.4} 100`} fill="none" stroke={m.vienToc} strokeWidth={2} strokeOpacity={0.5} strokeLinecap="round" />
            ))}
            <path d="M -62 -96 Q 0 -122 66 -92 L 58 -84 Q 0 -108 -56 -88 Z" fill={m.tocSang} fillOpacity={0.6} />
          </g>
        )}
        {kieuToc === 'khan_quan' && (
          <path d="M -110 -20 C -122 -110 -56 -160 0 -160 C 60 -160 124 -110 110 -20 C 70 -40 -70 -40 -110 -20 Z" fill="#FBF3DD" stroke={m.vienAo} strokeWidth={3.2} />
        )}
      </g>
    );
  };

  const veMatTruoc = () => (
    <g>
      {/* Khuon mat cam sac co mang khoi (mau goc gradient nhe) */}
      <path d={duongMat} fill={`url(#${id}-da)`} stroke={m.vienDa} strokeWidth={3} strokeLinejoin="round" />
      {/* Tai (nghieng 3/4) nam o goc ham sau */}
      {laNghieng && (
        <g>
          <path d="M -64 4 C -86 -6 -96 18 -88 36 C -82 50 -70 52 -60 44" fill={m.da} stroke={m.vienDa} strokeWidth={2.6} strokeLinejoin="round" />
          <path d="M -70 14 Q -84 22 -74 38" fill="none" stroke={m.vienDa} strokeWidth={2.4} strokeOpacity={0.6} strokeLinecap="round" />
        </g>
      )}
      {/* LOP 2: bong cel go ma -> ham -> cam (multiply) + hatching nhe */}
      <path d={cheDoChibi ? BONG_MAT_CHIBI : laNghieng ? BONG_MAT_NGHIENG : BONG_MAT_CHINH_DIEN} fill={m.nhanBongDa} fillOpacity={0.75} style={{ mixBlendMode: 'multiply' }} />
      {/* Bong toc mai do len tran */}
      <path d={laNghieng ? BONG_TRAN_NGHIENG : BONG_TRAN_CHINH_DIEN} fill={m.nhanBongDa} fillOpacity={0.95} style={{ mixBlendMode: 'multiply' }} />
      {/* Goc ham phia gan (net mang khoi ham) */}
      <path d={cheDoChibi ? 'M -60 80 Q -40 100 -16 108' : laNghieng ? 'M -66 66 Q -40 100 -6 116' : 'M -80 58 Q -64 84 -40 104'} fill="none" stroke={m.vienDa} strokeWidth={1.8} strokeOpacity={0.4} strokeLinecap="round" />
      {/* Highlight go ma phia sang */}
      <ellipse cx={laNghieng ? -30 : -56} cy={30} rx={laNghieng ? 14 : 12} ry={5} fill="#FFFFFF" fillOpacity={0.14} />
      {/* v4.1: ma ung tron Chibi (luon hien nhe) */}
      {cheDoChibi && (
        <g>
          <ellipse cx={-54} cy={60} rx={20} ry={12} fill={m.maUng} fillOpacity={0.55} />
          <ellipse cx={54} cy={60} rx={20} ry={12} fill={m.maUng} fillOpacity={0.55} />
        </g>
      )}
      {/* Ma ung + vach ma ung */}
      {tham.maUng > 0.05 && (
        <g opacity={Math.min(1, 0.35 + tham.maUng * 0.6)}>
          <ellipse cx={laNghieng ? -8 : -52} cy={56} rx={laNghieng ? 22 : 20} ry={8} fill={m.maUng} fillOpacity={0.5} />
          <ellipse cx={laNghieng ? 72 : 52} cy={54} rx={laNghieng ? 12 : 20} ry={7} fill={m.maUng} fillOpacity={0.5} />
          {tham.maUng > 0.5 &&
            [0, 1, 2].map((i) => (
              <path key={`vach-mu-${i}`} d={`M ${(laNghieng ? -18 : -62) + i * 9} 60 l 6 -9`} stroke={m.vienDa} strokeWidth={2} strokeLinecap="round" strokeOpacity={0.6} />
            ))}
        </g>
      )}
      {/* LOP 3: net day phia bong + rim light ven ma */}
      <LopLiem id={`${id}-mat-v`} d={duongMat} dx={-3 * nc.k} dy={-3.4 * nc.k} fill={m.vienDa} doMo={0.9} />
      {nc.rimDo > 0.01 && <LopLiem id={`${id}-mat-r`} d={duongMat} dx={-4 * nc.k} dy={0} fill={nc.rim} doMo={nc.rimDo * 0.7} />}
      {veMat()}
      {/* Mui: diem nhon + bong tam giac */}
      {laNghieng ? (
        <g>
          <path d="M 86 34 L 97 56 L 86 61" fill="none" stroke={m.vienDa} strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round" />
          <path d="M 84 42 L 94 56 L 84 58 Z" fill={m.nhanBongDa} fillOpacity={0.8} style={{ mixBlendMode: 'multiply' }} />
        </g>
      ) : (
        <g>
          <path d="M 6 46 L 2 60 L 9 61" fill="none" stroke={m.vienDa} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" strokeOpacity={0.8} />
          <path d="M 6 44 L 12 58 L 4 59 Z" fill={m.nhanBongDa} fillOpacity={0.8} style={{ mixBlendMode: 'multiply' }} />
        </g>
      )}
      <RauAnime nc={nc} coRau={coRau} tamX={tamMiengX} />
      <g transform={`translate(${tamMiengX}, ${cheDoChibi ? 78 : coRau === 'rau_bac_dai' || coRau === 'rau_quai_non' ? 86 : 90}) scale(${laNghieng ? 0.82 : 1}, 1)`}>
        <MiengAnime m={m} khauHinh={khauHinhMieng} cong={tham.congMieng} />
      </g>
      {/* Kinh tron */}
      {thongTin.phuKien === 'kinh_tron' && (
        <g fill="none" stroke="#3A2E24" strokeWidth={4}>
          <circle cx={laNghieng ? -4 : -42} cy={12} r={30} />
          <ellipse cx={laNghieng ? 64 : 42} cy={12} rx={laNghieng ? 21 : 30} ry={30} />
          <path d={laNghieng ? 'M 26 8 L 43 8' : 'M -12 8 L 12 8'} />
          <path d={laNghieng ? 'M -24 -4 l 10 -6' : 'M -60 -4 l 10 -6'} stroke="#FFFFFF" strokeOpacity={0.7} strokeWidth={3} />
        </g>
      )}
      <TocTruoc nc={nc} kieu={kieuToc} laNghieng={laNghieng} bay={ld.tocBay} laNu={laNu} />
      {veLongMay()}
      {thongTin.phuKien === 'vong_nguyet_que' && (
        <g>
          {Array.from({ length: 9 }).map((_, i) => {
            const a = Math.PI * (1.08 + (i / 8) * 0.84);
            const cx = Math.cos(a) * 104;
            const cy = -40 + Math.sin(a) * 74;
            return (
              <g key={`la-nq-${i}`} transform={`rotate(${(a * 180) / Math.PI + 90} ${cx} ${cy})`}>
                <ellipse cx={cx} cy={cy} rx={16} ry={7} fill="#65A30D" stroke="#2F4A0C" strokeWidth={2} />
                <path d={`M ${cx - 12} ${cy} L ${cx + 12} ${cy}`} stroke="#A3E635" strokeWidth={1.6} strokeOpacity={0.8} />
              </g>
            );
          })}
        </g>
      )}
    </g>
  );

  const veDau = () => (
    <g transform={`rotate(${ld.nghiengDau}) scale(${tiLeDau})`}>
      {!tocDaiSauLung && !laSauLung && (
        <TocSau nc={nc} kieu={kieuToc} laNghieng={laNghieng} laSauLung={laSauLung} duoi={ld.duoiTocBay} />
      )}
      {laSauLung ? veSauLung() : veMatTruoc()}
    </g>
  );

  // Che do Chibi: dau to (1.5x), than ngan tron 2 dau
  if (cheDoChibi) {
    const thanChibi = 'M -64 30 C -96 40 -104 120 -92 176 Q -86 196 -60 198 L 60 198 Q 86 196 92 176 C 104 120 96 40 64 30 Q 0 14 -64 30 Z';
    return (
      <g transform={`translate(${x}, ${y}) scale(${tiLe * lat}, ${tiLe})`}>
        <DinhNghiaHoaTiet nc={nc} />
        {veTocSauDai()}
        <g transform="translate(0, 150)">
          <path d={thanChibi} fill={`url(#${id}-ao)`} stroke={m.vienAo} strokeWidth={3.6} strokeLinejoin="round" />
          <BaLopCel nc={nc} ma="chibi" d={thanChibi} nhanBong={m.nhanBongAo} vien={m.vienAo} bongDx={-40} bongDy={-10} hatch={false} />
          {/* v4.1: co ao Chibi 2 ve tron + nep ao + nep tay ao gon gang */}
          <path d="M -46 28 Q -30 64 -2 50 L -4 30 Q -24 36 -38 22 Z" fill={m.trang} stroke={m.vienAo} strokeWidth={3} strokeLinejoin="round" />
          <path d="M 46 28 Q 30 64 2 50 L 4 30 Q 24 36 38 22 Z" fill={m.trang} stroke={m.vienAo} strokeWidth={3} strokeLinejoin="round" />
          <path d="M 8 32 Q 30 40 40 26 L 44 30 Q 32 56 4 50 Z" fill={m.nhanBongAo} fillOpacity={0.45} style={{ mixBlendMode: 'multiply' }} />
          <path d="M 0 52 L 0 190" stroke={m.vienAo} strokeWidth={2.4} strokeOpacity={0.6} strokeLinecap="round" />
          {[86, 124, 160].map((cy) => (
            <circle key={`nut-chibi-${cy}`} cx={-1} cy={cy} r={5} fill={m.nhan} stroke={m.vienAo} strokeWidth={2} />
          ))}
          <path d="M -58 92 Q -44 126 -52 164" fill="none" stroke={m.vienAo} strokeWidth={2.2} strokeOpacity={0.45} strokeLinecap="round" />
          <path d="M 56 96 Q 46 128 54 166" fill="none" stroke={m.vienAo} strokeWidth={2.2} strokeOpacity={0.45} strokeLinecap="round" />
          <path d="M -34 196 L -38 222 Q -38 234 -24 234 L -8 234 L -6 196 Z" fill={m.quan} stroke={m.vienAo} strokeWidth={3} strokeLinejoin="round" />
          <path d="M 34 196 L 38 222 Q 38 234 24 234 L 8 234 L 6 196 Z" fill={m.quan} stroke={m.vienAo} strokeWidth={3} strokeLinejoin="round" />
          <path d="M -50 234 Q -52 218 -28 220 L -4 222 Q 2 236 -12 240 L -40 240 Q -52 240 -50 234 Z" fill="#2A211C" stroke="#120E0B" strokeWidth={2.6} />
          <path d="M 50 234 Q 52 218 28 220 L 4 222 Q -2 236 12 240 L 40 240 Q 52 240 50 234 Z" fill="#2A211C" stroke="#120E0B" strokeWidth={2.6} />
          {/* Tay ngan + ban tay tron (mitten) gio len bat ngo */}
          <path d={taoChiThon(-74, 56, 22, -118, 96, 18)} fill={`url(#${id}-ao)`} stroke={m.vienAo} strokeWidth={3} />
          <circle cx={-126} cy={104} r={20} fill={m.da} stroke={m.vienDa} strokeWidth={3} />
          <path d={taoChiThon(74, 56, 22, 120, 30, 18)} fill={`url(#${id}-ao)`} stroke={m.vienAo} strokeWidth={3} />
          <circle cx={128} cy={22} r={20} fill={m.da} stroke={m.vienDa} strokeWidth={3} />
        </g>
        {veDau()}
      </g>
    );
  }

  return (
    <g transform={`translate(${x}, ${y}) scale(${tiLe * lat}, ${tiLe})`}>
      <DinhNghiaHoaTiet nc={nc} />
      {/* Toc dai sau lung ve truoc than */}
      {veTocSauDai()}
      {khung === 'toan_than' && <ThanDuoi nc={nc} vatAo={ld.vatAo} laNghieng={laNghieng} />}
      <ThanTren nc={nc} trangPhuc={trangPhuc} laNghieng={laNghieng} laSauLung={laSauLung} tho={ld.nhipTho} vatAo={ld.vatAo} dayY={dayY} />
      {veDau()}
      {!laSauLung && <TayAnime nc={nc} tuThe={tuTheTay} laNghieng={laNghieng} tho={ld.nhipTho} />}
    </g>
  );
};
