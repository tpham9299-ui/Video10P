import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import type {
  BangMau,
  BoAnhNhanVatAi,
  Canh,
  GocMayAnime,
  KieuPhatNgon,
  NhanVatTrongCanh,
  ThongTinNhanVat,
} from '../kieu_dai';
import { BoiCanhHoatHinh } from '../boicanh/BoiCanhHoatHinh';
import { LopTienCanhParallax } from '../boicanh/LopTienCanhParallax';
import { BOI_CANH_TRONG_NHA } from '../boicanh/moi_truong_logic';
import { CameraParallaxContext } from '../vfx/MayQuayDong';
import { CanMatAnhAi, NhanVatAnime } from '../nhanvat/NhanVatAnime';
import { anhXaCamXucSangAnhAi, chonAnhCanMatAi, timFrameTuKhiDoiAnh } from '../nhanvat/anh_ai_logic';
import { tinhLipSyncChoFrame } from '../nhanvat/lip_sync';
import {
  chonHuongMatTheoCuMay,
  chonMauRimTheoCuMay,
  chonTuTheTayAnime,
  tinhKhungQuaVai,
  tinhKhauHinhMiengAnime,
  tinhNhunChibi,
  type HuongMatAnime,
  type KhungNhanVatAnime,
  type TuTheTayAnime,
} from '../nhanvat/anime_logic';
import {
  giaiBieuCamTheoMoc,
  timLuotThoaiTaiFrame,
  xacDinhKieuPhatNgon,
} from '../nhanvat/dien_xuat';
import {
  chonNguoiTrongKhungSRS,
  khoaTruc180,
  layViTriTheoTruc180,
  tinhCuMayAnime,
} from '../vfx/dao_dien_camera';
import {
  BongBongAnime,
  DaiCatCanMat,
  LopPhuToiSauDaiCat,
  LopToiKichTinh,
  NenPopArtPastel,
  TheMocDiaDiem,
  TiaSangCheoDienAnh,
  TiaSangLapLanh,
  VachTocDoToaTam,
  VignetteDienAnh,
  VungSangSauLung,
  VfxHaiAnime,
  VienToiNoiTam,
  type LoaiVfxHaiAnime,
} from '../vfx/KhungAnime';
import { CongThucMath } from '../daocu/CongThucMath';
import { bamChuoiTatDinh } from '../vfx/tat_dinh';
import { kepGiaTri, springTatDinh } from '../xuong/duong_cong';
import { taoNoiDungTheDiaDiem } from './phu_de_logic';

type Props = {
  canh: Canh;
  /** Ten Hoi khi establishing_pan mo dau Hoi (thay the TheTenHoi de khong de chu) */
  tenHoi?: string;
  bangMau: BangMau;
  banDoNhanVat: Record<string, ThongTinNhanVat>;
  /** v4.1 Hybrid: id nhan vat -> bo anh chan dung AI tach nen (thieu -> SVG) */
  anhNhanVatAi?: Record<string, BoAnhNhanVatAi>;
  /** v4.2: id nhan vat -> duong mat do tu anh AI (eye_cut_in can dung tam dai cat) */
  tamMatNhanVatAi?: Record<string, number>;
};

/** Ti le phong nen theo co canh: can canh -> nen phong lon hon (cam giac ong kinh tele, khong lam mo) */
const TI_LE_NEN_THEO_CU_MAY: Record<GocMayAnime, number> = {
  establishing_pan: 1,
  over_the_shoulder: 1.16,
  shot_reverse_shot: 1.3,
  eye_cut_in: 1.36,
  dutch_angle: 1.28,
  dramatic_zoom_speedlines: 1.2,
  inner_monologue: 1.26,
  chibi_reaction: 1,
};

type VeNhanVat = {
  nv: NhanVatTrongCanh;
  thongTin: ThongTinNhanVat;
  x: number;
  y: number;
  tiLe: number;
  huongMat: HuongMatAnime;
  huong: 'trai' | 'phai';
  khung: KhungNhanVatAnime;
  tuTheTay: TuTheTayAnime;
  doToi?: number;
  nhinXaXam?: boolean;
  maId: string;
};

/**
 * CANH ANIME DOI THOAI v4.0: dinh tuyen 8 cu may dao dien Anime cho moi canh co `gocMayAnime`.
 * - Nhan vat Anime Cel-Shaded ban than/toan than, 3 goc mat, khoa nhep mieng theo kieuPhatNgon.
 * - Bong bong chi xuat hien o chibi_reaction (canh nghiem tuc dung Phu de Phim Anime cua VideoDai).
 */
export const CanhAnime: React.FC<Props> = ({ canh, bangMau, banDoNhanVat, tenHoi, anhNhanVatAi, tamMatNhanVatAi }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const goc: GocMayAnime = canh.gocMayAnime ?? 'shot_reverse_shot';
  const thoiLuong = Math.max(1, canh.denFrame - canh.tuFrame);
  const seedCanh = bamChuoiTatDinh(canh.id || 'canh');
  const cam = tinhCuMayAnime(goc, frame, thoiLuong, seedCanh, fps);

  // ---- Giai nhan vat, nguoi noi / nguoi nghe & khoa nhep mieng ----
  const dsNv = (canh.nhanVat ?? []).filter((nv) => Boolean(banDoNhanVat[nv.id]));
  const luot = timLuotThoaiTaiFrame(canh.luotThoai, frame);
  const kieuPhatNgonCanh: KieuPhatNgon =
    goc === 'inner_monologue' ? 'noi_tam' : xacDinhKieuPhatNgon(canh);
  const kieuPhatNgon: KieuPhatNgon =
    luot?.kieuPhatNgon === 'noi_tam' ? 'noi_tam' : kieuPhatNgonCanh;
  const idNoi =
    luot?.nhanVatId ??
    canh.nguoiNoi ??
    canh.nguoiDangNoi ??
    dsNv.find((nv) => nv.dangNoi)?.id ??
    dsNv[0]?.id ??
    null;
  const idNghe =
    (canh.nguoiNghe && canh.nguoiNghe !== idNoi ? canh.nguoiNghe : undefined) ??
    dsNv.find((nv) => nv.id !== idNoi)?.id ??
    null;
  const nvNoi = dsNv.find((nv) => nv.id === idNoi) ?? dsNv[0];
  const nvNghe = dsNv.find((nv) => nv.id === idNghe);
  // QUY TAC 180 DO: khoa truc khong gian 1 lan cho ca canh (vai trai nhin phai, vai phai nhin trai)
  const truc = khoaTruc180(dsNv, idNoi, idNghe);
  const noiBenPhai = nvNoi ? layViTriTheoTruc180(truc, nvNoi.id).ben === 'phai' : true;
  const rim = chonMauRimTheoCuMay(goc);

  const boAnh = (id: string): BoAnhNhanVatAi | null => anhNhanVatAi?.[id] ?? null;
  const bienDoCua = (nv: NhanVatTrongCanh) =>
    (luot && luot.nhanVatId === nv.id ? luot.bienDoAmThanh : undefined) ?? nv.bienDoAmThanh ?? canh.bienDoAmThanh;
  /** RMS 30fps cua nguoi dang noi (0 neu khong phai doi_thoai / khong noi) -> nhip nhan anh AI */
  const cuongDoGiong = (nv: NhanVatTrongCanh) =>
    kieuPhatNgon === 'doi_thoai' && nv.id === idNoi
      ? tinhLipSyncChoFrame(frame, bamChuoiTatDinh(nv.id), bienDoCua(nv)).cuongDo
      : 0;
  const khauHinh = (nv: NhanVatTrongCanh) =>
    tinhKhauHinhMiengAnime({
      kieuPhatNgon,
      laNguoiDangNoi: nv.id === idNoi,
      frame,
      seed: bamChuoiTatDinh(nv.id),
      bienDoAmThanh:
        (luot && luot.nhanVatId === nv.id ? luot.bienDoAmThanh : undefined) ??
        nv.bienDoAmThanh ??
        canh.bienDoAmThanh,
    });
  /** Bieu cam tai frame bat ky (tinh lai luot thoai tai frame do -> phat hien doi bieu cam giua cac luot) */
  const bieuCamTai = (nv: NhanVatTrongCanh, f: number) => {
    const luotF = timLuotThoaiTaiFrame(canh.luotThoai, f);
    const idNoiF = luotF?.nhanVatId ?? idNoi;
    return nv.id === idNoiF && luotF?.bieuCam
      ? luotF.bieuCam
      : giaiBieuCamTheoMoc(nv.bieuCam, nv.bieuCamTheoMoc, f, thoiLuong).bieuCam;
  };
  const bieuCam = (nv: NhanVatTrongCanh) => bieuCamTai(nv, frame);
  /** So frame tu khi anh bieu cam AI doi (cu nhun spring 5 frame), chi tinh khi co anh AI */
  const frameTuKhiDoiAnh = (nv: NhanVatTrongCanh) =>
    boAnh(nv.id) ? timFrameTuKhiDoiAnh((f) => anhXaCamXucSangAnhAi(bieuCamTai(nv, f)), frame) : null;

  const veNv = (v: VeNhanVat) => (
    <NhanVatAnime
      key={v.maId}
      thongTin={v.thongTin}
      x={v.x}
      y={v.y}
      tiLe={v.tiLe}
      huongMat={v.huongMat}
      huong={v.huong}
      khung={v.khung}
      bieuCam={bieuCam(v.nv)}
      khauHinhMieng={v.huongMat === 'bong_lung_sau_vai' ? 0 : khauHinh(v.nv)}
      frame={frame}
      tuTheTay={v.tuTheTay}
      nhinXaXam={v.nhinXaXam}
      doToi={v.doToi}
      trangPhuc={v.nv.trangPhuc}
      kieuToc={v.nv.kieuToc}
      coRau={v.nv.coRau}
      mauAo={v.nv.mauAo}
      maId={v.maId}
      mauRim={rim.mau}
      cuongDoRim={rim.cuongDo}
      boAnhAi={boAnh(v.nv.id)}
      kieuPhatNgon={kieuPhatNgon}
      laNguoiDangNoi={v.nv.id === idNoi}
      dangNghe={kieuPhatNgon === 'doi_thoai' && v.nv.id !== idNoi && Boolean(idNoi)}
      cuongDoGiong={cuongDoGiong(v.nv)}
      soFrameTuKhiDoiBieuCam={frameTuKhiDoiAnh(v.nv)}
      fps={fps}
    />
  );

  // ---- Bo cuc nhan vat theo 8 cu may ----
  const lopNhanVat: React.ReactNode[] = [];
  let lopManHinh: React.ReactNode = null;
  /** Vung sang ven sau lung nhan vat chinh (gan nhan vat vao khong gian nen) */
  let tamSang: { x: number; y: number; r: number } | null = null;

  if (goc === 'establishing_pan') {
    dsNv.slice(0, 3).forEach((nv, i) => {
      const tiLe = 0.34 * (nv.tiLe ?? 1);
      const yDat = Math.min(980, Math.max(760, nv.y || 860));
      lopNhanVat.push(
        veNv({
          nv,
          thongTin: banDoNhanVat[nv.id],
          x: nv.x,
          y: yDat - 1250 * tiLe,
          tiLe,
          huongMat: 'nghieng_3_4',
          huong: nv.huong,
          khung: 'toan_than',
          tuTheTay: 'tha_long',
          maId: `${canh.id}-est-${i}`,
        }),
      );
    });
  } else if (goc === 'over_the_shoulder' && nvNoi) {
    const xNoi = noiBenPhai ? 1220 : 700;
    tamSang = { x: xNoi, y: 400, r: 520 };
    lopNhanVat.push(
      veNv({
        nv: nvNoi,
        thongTin: banDoNhanVat[nvNoi.id],
        x: xNoi,
        y: 410,
        tiLe: 1.12,
        huongMat: chonHuongMatTheoCuMay(goc, 'noi'),
        huong: noiBenPhai ? 'trai' : 'phai',
        khung: 'ban_than',
        tuTheTay: chonTuTheTayAnime(luot?.dongTac ?? nvNoi.hanhDong, goc),
        maId: `${canh.id}-ots-noi`,
      }),
    );
    if (nvNghe) {
      // Nguoi nghe sau vai sat mep, chiem <= 25% be ngang, toi dam + rim light (khong che nguoi noi)
      const kqv = tinhKhungQuaVai(noiBenPhai ? 'trai' : 'phai');
      lopNhanVat.push(
        veNv({
          nv: nvNghe,
          thongTin: banDoNhanVat[nvNghe.id],
          x: kqv.x,
          y: kqv.y,
          tiLe: kqv.tiLe,
          huongMat: chonHuongMatTheoCuMay(goc, 'tien_canh'),
          huong: noiBenPhai ? 'phai' : 'trai',
          khung: 'ban_than',
          tuTheTay: 'tha_long',
          doToi: 0.58,
          maId: `${canh.id}-ots-nghe`,
        }),
      );
    }
  } else if ((goc === 'shot_reverse_shot' || goc === 'dutch_angle') && nvNoi) {
    const chon = chonNguoiTrongKhungSRS(frame, thoiLuong, canh.luotThoai, idNoi, idNghe);
    const nvKhung = dsNv.find((nv) => nv.id === chon.nhanVatId) ?? nvNoi;
    const benTrai = layViTriTheoTruc180(truc, nvKhung.id).ben === 'trai';
    tamSang = { x: benTrai ? 800 : 1120, y: 380, r: 600 };
    // Punch-in nhe 1.04 -> 1.0 moi lan cat sang nguoi khac
    const punch = 1 + 0.04 * (1 - kepGiaTri(springTatDinh(frame - chon.batDauCat, 16, 280, 0.6, fps), 0, 1));
    lopNhanVat.push(
      veNv({
        nv: nvKhung,
        thongTin: banDoNhanVat[nvKhung.id],
        x: benTrai ? 800 : 1120,
        y: 400,
        tiLe: 1.5 * punch,
        huongMat: chonHuongMatTheoCuMay(goc, chon.laPhanUng ? 'nghe' : 'noi'),
        huong: benTrai ? 'phai' : 'trai',
        khung: 'ban_than',
        tuTheTay: chon.laPhanUng ? 'tha_long' : chonTuTheTayAnime(luot?.dongTac ?? nvKhung.hanhDong, goc),
        maId: `${canh.id}-srs-${nvKhung.id}`,
      }),
    );
  } else if (goc === 'eye_cut_in' && nvNoi) {
    lopNhanVat.push(
      veNv({
        nv: nvNoi,
        thongTin: banDoNhanVat[nvNoi.id],
        x: 960,
        y: 450,
        tiLe: 1.3,
        huongMat: 'chinh_dien',
        huong: 'phai',
        khung: 'ban_than',
        tuTheTay: 'tha_long',
        maId: `${canh.id}-eye-nen`,
      }),
    );
    const S = 4.1;
    // v4.1: anh AI suy_tu/bat_ngo -> phong can dung dai mat 22%-42% anh PNG; khong co -> can mat SVG
    const canMatAi = chonAnhCanMatAi(boAnh(nvNoi.id), bieuCam(nvNoi));
    lopManHinh = (
      <>
        {/* Nen toi phu sau dai cat: khong lo chom dau / co ao nhan vat nen tren-duoi dai */}
        <LopPhuToiSauDaiCat mo={cam.moDaiCatMat} />
        <VachTocDoToaTam frame={frame} cuongDo={cam.cuongDoVachTocDo} banKinhTrong={460} />
        <DaiCatCanMat mo={cam.moDaiCatMat} frame={frame} maId={`${canh.id}-dai-mat`} mauNen="#20183A">
          {canMatAi ? (
            <CanMatAnhAi tep={canMatAi.tep} caoDai={430} tienDo={frame / thoiLuong} tamMat={tamMatNhanVatAi?.[nvNoi.id]} />
          ) : (
          <NhanVatAnime
            thongTin={banDoNhanVat[nvNoi.id]}
            x={960}
            y={540 - 14 * S}
            tiLe={S}
            huongMat="chinh_dien"
            khung="ban_than"
            bieuCam={bieuCam(nvNoi)}
            khauHinhMieng={0}
            frame={frame}
            trangPhuc={nvNoi.trangPhuc}
            kieuToc={nvNoi.kieuToc}
            coRau={nvNoi.coRau}
            maId={`${canh.id}-eye-can`}
            cuongDoGio={0.4}
          />
          )}
          <TiaSangLapLanh x={760} y={430} r={46} frame={frame} />
          <TiaSangLapLanh x={1250} y={470} r={30} frame={frame + 7} />
        </DaiCatCanMat>
      </>
    );
  } else if (goc === 'dramatic_zoom_speedlines' && nvNoi) {
    tamSang = { x: 560, y: 420, r: 560 };
    lopNhanVat.push(
      veNv({
        nv: nvNoi,
        thongTin: banDoNhanVat[nvNoi.id],
        x: 560,
        y: 440,
        tiLe: 1.34,
        huongMat: 'chinh_dien',
        huong: 'phai',
        khung: 'ban_than',
        tuTheTay: 'gio_ngon',
        maId: `${canh.id}-eureka`,
      }),
    );
  } else if (goc === 'inner_monologue' && nvNoi) {
    tamSang = { x: 1160, y: 400, r: 520 };
    lopNhanVat.push(
      veNv({
        nv: nvNoi,
        thongTin: banDoNhanVat[nvNoi.id],
        x: 1160,
        y: 420,
        tiLe: 1.42,
        huongMat: 'nghieng_3_4',
        huong: 'trai',
        khung: 'ban_than',
        tuTheTay: 'chong_cam',
        nhinXaXam: true,
        maId: `${canh.id}-noitam`,
      }),
    );
  }

  // ---- chibi_reaction: Chibi bat nay + VFX hai + bong bong ----
  let lopChibi: React.ReactNode = null;
  if (goc === 'chibi_reaction') {
    const nhun = tinhNhunChibi(frame, fps);
    const dsChibi = dsNv.slice(0, 2);
    const noiDungBong =
      canh.loiBinhHaiHuoc?.noiDung ||
      dsNv.find((nv) => nv.bongBongThoai)?.bongBongThoai ||
      (luot?.noiDung && luot.noiDung.length <= 42 ? luot.noiDung : '') ||
      '';
    lopChibi = (
      <>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {dsChibi.map((nv, i) => {
            const cx = dsChibi.length === 1 ? 960 : i === 0 ? 700 : 1220;
            const tre = i * 5;
            const nh = tinhNhunChibi(Math.max(0, frame - tre), fps);
            const bc = bieuCam(nv);
            const loaiVfx: LoaiVfxHaiAnime[] =
              bc === 'hoang_mang'
                ? ['dau_hoi', 'giot_mo_hoi']
                : bc === 'ngac_nhien'
                  ? ['tia_set', 'cham_than']
                  : bc === 'tuc_gian'
                    ? ['dau_gian']
                    : ['giot_mo_hoi'];
            const yDau = 470 + nh.nayY;
            return (
              <g key={`chibi-${nv.id}`}>
                <ellipse cx={cx} cy={830} rx={150 * (1 - Math.min(0.4, -nh.nayY / 120))} ry={22} fill="#1E1B2E" fillOpacity={0.18} />
                <g transform={`translate(${cx}, ${yDau}) scale(${(nh.tiLe * nh.coX).toFixed(4)}, ${(nh.tiLe * nh.coY).toFixed(4)}) translate(${-cx}, ${-yDau})`}>
                  <NhanVatAnime
                    thongTin={banDoNhanVat[nv.id]}
                    x={cx}
                    y={yDau}
                    tiLe={1.05}
                    huongMat="chinh_dien"
                    huong={i === 0 ? 'phai' : 'trai'}
                    bieuCam={bc}
                    khauHinhMieng={khauHinh(nv) === 0 && bc === 'ngac_nhien' ? 2 : khauHinh(nv)}
                    frame={frame}
                    cheDoChibi
                    trangPhuc={nv.trangPhuc}
                    kieuToc={nv.kieuToc}
                    coRau={nv.coRau}
                    mauAo={nv.mauAo}
                    maId={`${canh.id}-chibi-${i}`}
                  />
                </g>
                {loaiVfx.map((lv, k) => (
                  <VfxHaiAnime
                    key={`vfx-${nv.id}-${lv}`}
                    loai={lv}
                    x={cx + (k === 0 ? 210 : -200)}
                    y={yDau - (k === 0 ? 200 : 120)}
                    frame={Math.max(0, frame - 4 - k * 3)}
                  />
                ))}
              </g>
            );
          })}
        </svg>
        <BongBongAnime
          noiDung={noiDungBong}
          x={dsChibi.length > 1 ? 960 : 1360}
          y={210}
          doMo={kepGiaTri((frame - 6) / 6, 0, 1) * (nhun.tiLe > 0 ? 1 : 0)}
          huongDuoi="trai"
        />
      </>
    );
  }

  // ---- Lop the gioi (nen + nhan vat) chiu bien doi may quay ----
  const tiLeNen = TI_LE_NEN_THEO_CU_MAY[goc] ?? 1;
  const bienDoiTheGioi = `translate(${cam.panX}px, ${cam.panY}px) scale(${cam.zoom}) rotate(${cam.rot}deg)`;
  const congThuc = canh.congThucLatex?.find((ct) => ct.noiBat) ?? canh.congThucLatex?.[0];
  const theDiaDiem = taoNoiDungTheDiaDiem(canh);
  const lxCongThuc = springTatDinh(frame - 8, 11, 200, 0.7, fps);

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', backgroundColor: bangMau.nenChinh || '#0F172A' }}>
      {goc === 'chibi_reaction' ? (
        <div style={{ position: 'absolute', inset: 0, transform: bienDoiTheGioi }}>
          <NenPopArtPastel frame={frame} />
          {lopChibi}
        </div>
      ) : (
        <div style={{ position: 'absolute', inset: 0, transformOrigin: 'center center', transform: bienDoiTheGioi }}>
          <div style={{ position: 'absolute', inset: 0, transformOrigin: '50% 60%', transform: `scale(${tiLeNen})` }}>
            <CameraParallaxContext.Provider value={{ zoom: cam.zoom, panX: cam.panX, panY: cam.panY, rot: cam.rot }}>
              <BoiCanhHoatHinh
                loai={canh.boiCanh}
                thoiTiet={canh.thoiTiet}
                vatTheXungQuanh={goc === 'establishing_pan' ? canh.vatTheXungQuanh : undefined}
                bienSoXe={canh.bienSoXe}
                anhBoiCanh={canh.anhBoiCanh}
                anhSangMoiTruong={canh.anhSangMoiTruong}
                thoiLuongCanh={thoiLuong}
              />
            </CameraParallaxContext.Provider>
          </div>
          {/* Nen SVG: bo sung lop tien canh Parallax (nen AI da tu co trong NenMinhHoaAI) */}
          {!canh.anhBoiCanh && goc !== 'eye_cut_in' && goc !== 'dramatic_zoom_speedlines' && (
            <LopTienCanhParallax
              frame={frame}
              panX={cam.panX}
              laTrongNha={BOI_CANH_TRONG_NHA.has(canh.boiCanh)}
              coNang={canh.thoiTiet === 'nang_dep' || canh.thoiTiet === 'hoang_hon'}
              coKhungToi={goc === 'establishing_pan'}
              maId={`${canh.id}-tc`}
            />
          )}
          <LopToiKichTinh doToi={cam.doToiNen} />
          {/* Vung sang ven sau lung: tach nhan vat khoi nen bang tuong phan sang-toi (radialGradient, khong lam mo) */}
          {tamSang && (
            <VungSangSauLung
              x={tamSang.x}
              y={tamSang.y}
              r={tamSang.r}
              mau={goc === 'inner_monologue' ? '#7FA8E8' : goc === 'dramatic_zoom_speedlines' ? '#FFD86B' : '#FFE2B0'}
              doMo={goc === 'dramatic_zoom_speedlines' ? 0.55 : 0.32}
              maId={`${canh.id}-vs`}
            />
          )}
          {goc === 'dramatic_zoom_speedlines' && (
            // v4.1: tia toc do NAM SAU nhan vat & bang KaTeX (khong dam xuyen mat)
            <VachTocDoToaTam frame={frame} cuongDo={cam.cuongDoVachTocDo} cx={960} cy={500} banKinhTrong={300} mau="#FDE68A" lop="sau_nhan_vat" />
          )}
          <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            {lopNhanVat}
          </svg>
        </div>
      )}

      {goc === 'dramatic_zoom_speedlines' && (
        <>
          <div
            style={{
              position: 'absolute',
              left: 1000,
              top: 300,
              width: 780,
              minHeight: 300,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(8, 10, 24, 0.9)',
              border: '6px solid #FDE68A',
              boxShadow: '0 0 0 6px #0A0A0A, 14px 14px 0 #0A0A0A',
              borderRadius: 18,
              padding: '28px 36px',
              boxSizing: 'border-box',
              transform: `translateX(${((1 - kepGiaTri(lxCongThuc, 0, 1.2)) * 700).toFixed(1)}px) scale(${(0.7 + 0.3 * kepGiaTri(lxCongThuc, 0, 1.15)).toFixed(4)}) rotate(-2deg)`,
              opacity: kepGiaTri(lxCongThuc * 1.6, 0, 1),
              zIndex: 22,
            }}
          >
            {congThuc ? (
              <CongThucMath latex={congThuc.latex} fontSize={78} mau="#FEF9C3" />
            ) : (
              <div style={{ color: '#FEF9C3', fontSize: 64, fontWeight: 900, textAlign: 'center', fontFamily: '"Segoe UI", Arial, sans-serif' }}>
                {canh.tieuDeNho || 'EUREKA!'}
              </div>
            )}
          </div>
        </>
      )}

      {/* Tia sang cheo dien anh + vignette 4 goc toan khung */}
      {goc !== 'chibi_reaction' && goc !== 'inner_monologue' && goc !== 'eye_cut_in' && (
        <TiaSangCheoDienAnh frame={frame} maId={`${canh.id}-tsc`} doMo={goc === 'dramatic_zoom_speedlines' ? 0.5 : 1} />
      )}
      {lopManHinh}
      {goc !== 'chibi_reaction' && <VignetteDienAnh maId={`${canh.id}-vgn`} doDam={goc === 'establishing_pan' ? 0.6 : 0.78} />}
      {cam.hienVienToiNoiTam && <VienToiNoiTam doDiu={cam.doDiuTongMau} maId={`${canh.id}-vien-nt`} />}
      {cam.hienTheDiaDiem && theDiaDiem && <TheMocDiaDiem noiDung={theDiaDiem} tenHoi={tenHoi} doMo={cam.doMoTheDiaDiem} mauNhan={bangMau.nhanManh} />}
    </div>
  );
};
