import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Audio,
  Freeze,
  getStaticFiles,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {
  Canh,
  DuLieuVideoDai,
  LoaiChuyenCanh,
  ThongTinNhanVat,
} from './kieu_dai';
import { layAmLuongSfx, layDuongDanSfxNeuCoSan } from './amthanh/sfx';
import { CanhMoDau } from './canh/CanhMoDau';
import { CanhKeChuyen } from './canh/CanhKeChuyen';
import { CanhDoiThoai } from './canh/CanhDoiThoai';
import { CanhHaiHuoc } from './canh/CanhHaiHuoc';
import { CanhGiaiThichToan } from './canh/CanhGiaiThichToan';
import { CanhDongThoiGian } from './canh/CanhDongThoiGian';
import { CanhBanDoHanhTrinh } from './canh/CanhBanDoHanhTrinh';
import { CanhBaoChiCo } from './canh/CanhBaoChiCo';
import { CanhPhanUngCam } from './canh/CanhPhanUngCam';
import { CanhKet } from './canh/CanhKet';
import { CanhTuongTacKhanGia } from './canh/CanhTuongTacKhanGia';
import { CanhChiaDoiManHinh } from './canh/CanhChiaDoiManHinh';
import { CanhAnime } from './canh/CanhAnime';
import { PhuDeAnime } from './canh/PhuDeAnime';
import { TheTenHoi } from './canh/TheTenHoi';
import { layHoSoMascotKenh } from './nhanvat/mascot_kenh';
import { BoiCanhHienTaiContext, TreTheTenNhanVatContext } from './nhanvat/ngu_canh_boi_canh';
import {
  THOI_LUONG_THE_TEN_HOI_GIAY,
  coAnPhuDeTrungBongBong,
} from './canh/phu_de_logic';
import { timLuotThoaiTaiFrame } from './nhanvat/dien_xuat';
import {
  chuanHoaKhungHinhLienMach,
  type CanhDaCanKhung,
} from './canh/dieu_phoi_canh';
import { easeInOutCubic, kepGiaTri, noiSuy } from './xuong/duong_cong';
import {
  laCanhDungKhungAnime,
  laChuyenCanhAnime,
  layDoDaiChuyenCanhAnime,
  tinhChuyenCanhAnime,
  type ChuyenCanhAnime,
} from './vfx/dao_dien_camera';
import { bamTatDinh } from './vfx/tat_dinh';

/**
 * Khung chuyen canh noi tiep phu kin 100% khung hinh (khong lo nen toi trong khi truot slide):
 * - quet_ngang: dung nen noi cua canh truoc (Freeze o frame cuoi) + quet mo canh moi tu trai sang phai voi vach vang mem
 * - mo_dan: cross-fade muot phu kin 100% khung hinh (co nen canh truoc o duoi)
 * - vong_tron_hoat_hinh: Iris Wipe hinh tron kinh dien (co nen canh truoc o duoi neu co)
 */
const KhungChuyenCanhNoiTiep: React.FC<{
  chuyenCanhVao?: LoaiChuyenCanh;
  noiDungMoi: React.ReactNode;
  noiDungTruoc?: React.ReactNode;
  frameCuoiCanhTruoc?: number;
}> = ({
  chuyenCanhVao,
  noiDungMoi,
  noiDungTruoc,
  frameCuoiCanhTruoc = 0,
}) => {
  const frame = useCurrentFrame();

  if (!chuyenCanhVao) {
    return <>{noiDungMoi}</>;
  }

  if (laChuyenCanhAnime(chuyenCanhVao)) {
    return (
      <ChuyenCanhAnimeKhung
        loai={chuyenCanhVao}
        frame={frame}
        noiDungMoi={noiDungMoi}
        noiDungTruoc={noiDungTruoc}
        frameCuoiCanhTruoc={frameCuoiCanhTruoc}
      />
    );
  }

  const doDaiVao =
    chuyenCanhVao === 'vong_tron_hoat_hinh'
      ? 16
      : chuyenCanhVao === 'quet_ngang'
        ? 14
        : 12;

  if (frame >= doDaiVao) {
    return <>{noiDungMoi}</>;
  }

  const e = easeInOutCubic(kepGiaTri((frame + 1) / (doDaiVao + 1), 0, 1));
  const coNenNoi = Boolean(noiDungTruoc);

  if (chuyenCanhVao === 'quet_ngang') {
    if (coNenNoi) {
      // Nen noi tu canh truoc phu kin 100% phan chua quet + canh moi phu kin 100% ben trai (tach stacking context)
      const phanTramChePhai = Math.max(0, (1 - e) * 100);
      const viTriThanhVang = e * 1920;
      return (
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', isolation: 'isolate' }}>
          <div style={{ position: 'absolute', inset: 0, zIndex: 1, isolation: 'isolate' }}>
            <Freeze frame={Math.max(0, frameCuoiCanhTruoc)}>
              {noiDungTruoc}
            </Freeze>
          </div>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 2,
              isolation: 'isolate',
              clipPath: `inset(0 ${phanTramChePhai.toFixed(2)}% 0 0)`,
            }}
          >
            {noiDungMoi}
          </div>
          {e > 0.02 && e < 0.98 && (
            <div
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: viTriThanhVang - 5,
                width: 10,
                backgroundColor: '#FACC15',
                boxShadow: '0 0 0 2px rgba(15, 23, 42, 0.45)',
                pointerEvents: 'none',
                zIndex: 28,
              }}
            />
          )}
        </div>
      );
    }

    // Khong co canh truoc (canh dau tien): fade muot phu kin 100% khung hinh, khong de ho nen toi
    const op = kepGiaTri(0.35 + e * 0.65, 0, 1);
    return (
      <div style={{ position: 'absolute', inset: 0, opacity: op }}>
        {noiDungMoi}
      </div>
    );
  }

  if (chuyenCanhVao === 'mo_dan') {
    if (coNenNoi) {
      return (
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', isolation: 'isolate' }}>
          <div style={{ position: 'absolute', inset: 0, zIndex: 1, isolation: 'isolate' }}>
            <Freeze frame={Math.max(0, frameCuoiCanhTruoc)}>
              {noiDungTruoc}
            </Freeze>
          </div>
          <div style={{ position: 'absolute', inset: 0, zIndex: 2, isolation: 'isolate', opacity: e }}>
            {noiDungMoi}
          </div>
        </div>
      );
    }
    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: kepGiaTri(0.35 + e * 0.65, 0, 1),
        }}
      >
        {noiDungMoi}
      </div>
    );
  }

  // vong_tron_hoat_hinh: Iris Wipe hinh tron kinh dien (phu kin 100% khung hinh)
  const r = Math.max(48, noiSuy(48, 1320, e));
  const cx = 960;
  const cy = 540;
  const d = `M 0 0 H 1920 V 1080 H 0 Z M ${cx - r} ${cy} a ${r} ${r} 0 1 0 ${r * 2} 0 a ${r} ${r} 0 1 0 ${-r * 2} 0 Z`;

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      {noiDungMoi}
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 35,
        }}
      >
        <path d={d} fill="#0F172A" fillOpacity={coNenNoi ? 0.88 : 0.92} fillRule="evenodd" />
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="#FACC15"
          strokeWidth={7}
        />
      </svg>
    </div>
  );
};

/**
 * 3 chuyen canh Anime v4.0 tat dinh 8-10 frame (KHONG lam mo):
 * - anime_flash_cut: vet cat sang xeo quet qua canh truoc roi bung trang tat nhanh tren canh moi
 * - whip_pan_toc_do: lia ngang cuc nhanh + vach toc do ngang
 * - iris_dong_mo: iris dong tren canh truoc, mo ra tren canh moi (ket hoi)
 */
const ChuyenCanhAnimeKhung: React.FC<{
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
      const x = -400 + tt.giaTri * 2700;
      return (
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', isolation: 'isolate' }}>
          {canhTruoc}
          <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, zIndex: 40 }}>
            <polygon points={`${x - 260},1080 ${x + 60},1080 ${x + 460},0 ${x + 140},0`} fill="#FFFFFF" />
            <polygon points={`${x - 340},1080 ${x - 290},1080 ${x + 110},0 ${x + 60},0`} fill="#FDE68A" />
          </svg>
        </div>
      );
    }
    return (
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', isolation: 'isolate' }}>
        {noiDungMoi}
        <div style={{ position: 'absolute', inset: 0, backgroundColor: '#FFFFFF', opacity: tt.hienCanhTruoc ? 1 : tt.giaTri, zIndex: 40 }} />
      </div>
    );
  }

  if (loai === 'whip_pan_toc_do') {
    const dich = tt.giaTri;
    return (
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', isolation: 'isolate', backgroundColor: '#0B0B12' }}>
        {canhTruoc && (
          <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(-dich).toFixed(1)}px)` }}>{canhTruoc}</div>
        )}
        <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(1920 - dich).toFixed(1)}px)` }}>{noiDungMoi}</div>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, zIndex: 40 }}>
          {Array.from({ length: 34 }).map((_, i) => {
            const y = bamTatDinh(i * 13 + frame * 7) * 1080;
            const dai = 400 + bamTatDinh(i * 31 + frame) * 900;
            const x = bamTatDinh(i * 17 + frame * 3) * 1920 - dai / 2;
            return <rect key={`whip-${i}`} x={x} y={y} width={dai} height={3 + (i % 4) * 2} fill="#FFFFFF" fillOpacity={0.55} />;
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
      </svg>
    </div>
  );
};

/** Hoi mo dau bang cu may establishing_pan cua khung Anime (the moc dia diem thay TheTenHoi) */
function laMoDauHoiBangEstablishing(canh: Canh): boolean {
  return canh.gocMayAnime === 'establishing_pan' && laCanhDungKhungAnime(canh);
}

/** Phu de Clean Cinema v3.0: chu trang net dam vien toi manh (khong hop den day, khong blur), tu an neu da hien tren bong bong chat */
const PhuDeCanh: React.FC<{
  canh: Canh;
  banDoNhanVat: Record<string, ThongTinNhanVat>;
}> = ({ canh, banDoNhanVat }) => {
  const frame = useCurrentFrame();
  const tong = Math.max(1, canh.denFrame - canh.tuFrame);
  const luotHienTai = timLuotThoaiTaiFrame(canh.luotThoai, frame);

  let noiDung = '';
  if (luotHienTai && luotHienTai.noiDung) {
    const ten = banDoNhanVat[luotHienTai.nhanVatId]?.ten;
    noiDung = ten ? `${ten}: ${luotHienTai.noiDung}` : luotHienTai.noiDung;
  } else {
    const danhSachDong =
      canh.phuDe && canh.phuDe.length > 0 ? canh.phuDe : [canh.loiThoai];
    const chiSo = Math.min(
      danhSachDong.length - 1,
      Math.floor((frame / tong) * danhSachDong.length),
    );
    noiDung = danhSachDong[chiSo] ?? '';
  }

  if (!noiDung || coAnPhuDeTrungBongBong(canh, frame, noiDung)) {
    return null;
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: 150,
        right: 150,
        bottom: 34,
        maxHeight: 112,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-end',
        pointerEvents: 'none',
        zIndex: 30,
      }}
    >
      <div
        style={{
          color: '#FBF8F1',
          fontSize: 32,
          fontWeight: 700,
          lineHeight: 1.28,
          textAlign: 'center',
          maxWidth: 1500,
          padding: '2px 12px',
          letterSpacing: 0.3,
          fontFamily: 'Segoe UI, Arial, sans-serif',
          // Vien sac net bang stroke (paint-order) + bong do cung, KHONG blur
          WebkitTextStroke: '6px rgba(14, 12, 18, 0.92)',
          paintOrder: 'stroke fill',
          textShadow: '0 3px 0 rgba(14, 12, 18, 0.85)',
        }}
      >
        {noiDung}
      </div>
    </div>
  );
};

export const VideoDai: React.FC<DuLieuVideoDai> = ({
  tieuDe,
  chuDe,
  bangMau,
  batSfx = true,
  batPhuDe = true,
  danhSachNhanVat,
  mascotKenh,
  chuong,
}) => {
  const { durationInFrames, fps } = useVideoConfig();
  const soFrameTheHoi = Math.round(THOI_LUONG_THE_TEN_HOI_GIAY * Math.max(1, fps));
  const hoSoMascot = useMemo(() => layHoSoMascotKenh(mascotKenh), [mascotKenh]);

  // Danh sach file that dang co trong public/ de chan crash neu 1 file SFX bi xoa trong tuong lai
  const tapFilePublic = useMemo(() => {
    try {
      const files = getStaticFiles();
      return new Set(files.map((f) => f.name.replace(/^\/+/, '')));
    } catch {
      return null;
    }
  }, []);

  const banDoNhanVat = useMemo(() => {
    const map: Record<string, ThongTinNhanVat> = {};
    if (hoSoMascot) {
      map[hoSoMascot.id] = hoSoMascot;
    }
    for (const nv of danhSachNhanVat) {
      map[nv.id] = nv;
    }
    return map;
  }, [danhSachNhanVat, hoSoMascot]);

  const { danhSachCanh: tatCaCanh, thongKeChuong, tongFrames } = useMemo(
    () => chuanHoaKhungHinhLienMach(chuong),
    [chuong],
  );

  // Canh dau moi Hoi co the ten Hoi + lop phu toi 2.8s -> lui the ten nhan vat ra sau de nguoi xem kip doc
  const tinhTreTheTenHoi = (muc: CanhDaCanKhung): number => {
    const laDauHoi = thongKeChuong[muc.chiSoChuong]?.tuFrame === muc.tuFrameThuc;
    if (!laDauHoi) return 0;
    if (muc.chiSoChuong === 0 && chuong[0]?.canh?.[0]?.boCuc === 'mo_dau') return 0;
    if (laMoDauHoiBangEstablishing(muc.canh)) return 0;
    return soFrameTheHoi;
  };
  const veNoiDungCanh = (muc: CanhDaCanKhung) => (
    <BoiCanhHienTaiContext.Provider value={muc.canh.boiCanh}>
      <TreTheTenNhanVatContext.Provider value={tinhTreTheTenHoi(muc)}>
        {veNoiDungCanhGoc(muc)}
      </TreTheTenNhanVatContext.Provider>
    </BoiCanhHienTaiContext.Provider>
  );

  const veNoiDungCanhGoc = (muc: CanhDaCanKhung) => {
    const { canh, tenChuong, phuDeHoi, hienManHinhKetThuc } = muc;
    // Canh mo dau trung voi the ten Hoi (dau Hoi > 1): lui the tieu de cua canh ra sau the Hoi de khong de chu
    const laCanhDauHoi = thongKeChuong[muc.chiSoChuong]?.tuFrame === muc.tuFrameThuc;
    const treTieuDeMoDau = laCanhDauHoi && muc.chiSoChuong > 0 ? soFrameTheHoi : 0;

    // Uu tien bo cuc giang Toan va dong thoi gian de khong bi che khuat bang/thanh moc thoi gian
    if (
      !hienManHinhKetThuc &&
      (canh.boCuc === 'giai_thich_toan' || canh.loaiCanh === 'giang_toan')
    ) {
      return (
        <CanhGiaiThichToan
          canh={canh}
          bangMau={bangMau}
          banDoNhanVat={banDoNhanVat}
        />
      );
    }

    if (!hienManHinhKetThuc && canh.boCuc === 'dong_thoi_gian') {
      return (
        <CanhDongThoiGian
          canh={canh}
          bangMau={bangMau}
          banDoNhanVat={banDoNhanVat}
        />
      );
    }

    // 3 kieu khung hinh ke chuyen moi v3.5: Ban do hanh trinh, Bao chi co, Phan ung cam
    if (!hienManHinhKetThuc && canh.boCuc === 'ban_do_hanh_trinh') {
      return <CanhBanDoHanhTrinh canh={canh} bangMau={bangMau} />;
    }

    if (!hienManHinhKetThuc && canh.boCuc === 'bao_chi_co') {
      return <CanhBaoChiCo canh={canh} bangMau={bangMau} />;
    }

    if (!hienManHinhKetThuc && canh.boCuc === 'phan_ung_cam') {
      return (
        <CanhPhanUngCam
          canh={canh}
          bangMau={bangMau}
          banDoNhanVat={banDoNhanVat}
        />
      );
    }

    // Uu tien che do chia doi man hinh (gocQuay="chia_doi_man_hinh") va canh tuong tac khan gia v2.0
    if (!hienManHinhKetThuc && canh.mayQuay?.gocQuay === 'chia_doi_man_hinh') {
      return (
        <CanhChiaDoiManHinh
          canh={canh}
          bangMau={bangMau}
          banDoNhanVat={banDoNhanVat}
        />
      );
    }

    if (!hienManHinhKetThuc && canh.loaiCanh === 'tuong_tac_khan_gia') {
      return (
        <CanhTuongTacKhanGia
          canh={canh}
          bangMau={bangMau}
          banDoNhanVat={banDoNhanVat}
        />
      );
    }

    // Anime v4.0: canh co gocMayAnime -> CanhAnime (8 cu may dao dien Anime, nhan vat Cel-Shaded 3 goc mat)
    if (!hienManHinhKetThuc && laCanhDungKhungAnime(canh)) {
      return (
        <CanhAnime
          canh={canh}
          bangMau={bangMau}
          banDoNhanVat={banDoNhanVat}
          tenHoi={laCanhDauHoi && laMoDauHoiBangEstablishing(canh) ? tenChuong : undefined}
        />
      );
    }

    if (
      !hienManHinhKetThuc &&
      canh.loaiCanh === 'doi_thoai' &&
      canh.boCuc !== 'giai_thich_toan' &&
      canh.boCuc !== 'mo_dau'
    ) {
      return (
        <CanhDoiThoai
          canh={canh}
          bangMau={bangMau}
          banDoNhanVat={banDoNhanVat}
        />
      );
    }

    switch (canh.boCuc) {
      case 'mo_dau':
        return (
          <CanhMoDau
            canh={canh}
            treTieuDe={treTieuDeMoDau}
            tieuDeVideo={tieuDe}
            chuDeVideo={phuDeHoi ?? chuDe}
            bangMau={bangMau}
            banDoNhanVat={banDoNhanVat}
          />
        );
      case 'ke_chuyen':
        return (
          <CanhKeChuyen
            canh={canh}
            tenChuong={tenChuong}
            bangMau={bangMau}
            banDoNhanVat={banDoNhanVat}
          />
        );
      case 'doi_thoai':
        return (
          <CanhDoiThoai
            canh={canh}
            bangMau={bangMau}
            banDoNhanVat={banDoNhanVat}
          />
        );
      case 'hai_huoc':
        return (
          <CanhHaiHuoc
            canh={canh}
            bangMau={bangMau}
            banDoNhanVat={banDoNhanVat}
          />
        );
      case 'giai_thich_toan':
        return (
          <CanhGiaiThichToan
            canh={canh}
            bangMau={bangMau}
            banDoNhanVat={banDoNhanVat}
          />
        );
      case 'dong_thoi_gian':
        return (
          <CanhDongThoiGian
            canh={canh}
            bangMau={bangMau}
            banDoNhanVat={banDoNhanVat}
          />
        );
      case 'ket_thuc':
        // Chi cho phep hien thi man hinh ket thuc / outro End-Screen 15s o canh cuoi cung cua hoi cuoi cung toan tap
        if (hienManHinhKetThuc) {
          return (
            <CanhKet
              canh={canh}
              tieuDeVideo={tieuDe}
              bangMau={bangMau}
              banDoNhanVat={banDoNhanVat}
              mascot={hoSoMascot}
              hienBannerKetThuc={true}
            />
          );
        }
        return (
          <CanhKeChuyen
            canh={canh}
            tenChuong={tenChuong}
            bangMau={bangMau}
            banDoNhanVat={banDoNhanVat}
          />
        );
      default:
        return (
          <CanhKeChuyen
            canh={canh}
            tenChuong={tenChuong}
            bangMau={bangMau}
            banDoNhanVat={banDoNhanVat}
          />
        );
    }
  };

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bangMau.nenChinh || '#0F172A',
        fontFamily: 'Segoe UI, Arial, sans-serif',
        overflow: 'hidden',
      }}
    >
      {/* Chuoi canh noi tiep lien mach 100% tu frame 0 den frame cuoi (khong gap frame) */}
      {tatCaCanh.map((muc, idx) => {
        const laCuoi = idx === tatCaCanh.length - 1;
        const phanBuCuoi =
          laCuoi && tongFrames < durationInFrames
            ? durationInFrames - tongFrames
            : 0;
        const thoiLuongCanh = muc.thoiLuongCanh + phanBuCuoi;
        const mucTruoc = idx > 0 ? tatCaCanh[idx - 1] : undefined;
        return (
          <Sequence
            key={`${muc.canh.id}-${idx}`}
            from={muc.tuFrameThuc}
            durationInFrames={thoiLuongCanh}
            name={`${muc.canh.id} (${muc.canh.boCuc})`}
          >
            <KhungChuyenCanhNoiTiep
              chuyenCanhVao={muc.canh.chuyenCanh}
              noiDungMoi={veNoiDungCanh(muc)}
              noiDungTruoc={mucTruoc ? veNoiDungCanh(mucTruoc) : undefined}
              frameCuoiCanhTruoc={
                mucTruoc ? Math.max(0, mucTruoc.thoiLuongCanh - 1) : 0
              }
            />

            {batPhuDe && !muc.hienManHinhKetThuc && laCanhDungKhungAnime(muc.canh) && (
              <PhuDeAnime canh={muc.canh} banDoNhanVat={banDoNhanVat} />
            )}
            {batPhuDe && (muc.hienManHinhKetThuc || !laCanhDungKhungAnime(muc.canh)) && (
              <PhuDeCanh
                canh={muc.canh}
                banDoNhanVat={banDoNhanVat}
              />
            )}

            {muc.canh.audioSrc && (
              <Audio src={staticFile(muc.canh.audioSrc)} />
            )}

            {batSfx &&
              muc.canh.hieuUngHoatHinh?.map((hu, idx) => {
                const duongDan = layDuongDanSfxNeuCoSan(hu.loai, tapFilePublic);
                if (!duongDan) {
                  return null;
                }
                return (
                  <Sequence
                    key={`sfx-${muc.canh.id}-${idx}`}
                    from={hu.tuFrame}
                    durationInFrames={Math.max(1, hu.thoiLuong)}
                  >
                    <Audio
                      src={staticFile(duongDan)}
                      volume={layAmLuongSfx(hu.loai)}
                    />
                  </Sequence>
                );
              })}
          </Sequence>
        );
      })}

      {/* The ten Hoi trang nha phong cach giay da: chi hien 2.8s dau moi Hoi roi truot/mo bien mat hoan toan */}
      {thongKeChuong.map((ch, idx) => {
        const doDaiHoi = ch.denFrame - ch.tuFrame;
        if (doDaiHoi <= 0) {
          return null;
        }
        const canhDauHoi = chuong[idx]?.canh?.[0];
        if (idx === 0 && canhDauHoi?.boCuc === 'mo_dau') {
          return null;
        }
        // Anime v4.0: Hoi mo bang establishing_pan -> ten Hoi gop vao the moc dia diem, khong phu toi de khung
        if (canhDauHoi && laMoDauHoiBangEstablishing(canhDauHoi)) {
          return null;
        }
        const durThe = Math.min(soFrameTheHoi, doDaiHoi);
        return (
          <Sequence
            key={`the-hoi-${ch.id}-${idx}`}
            from={ch.tuFrame}
            durationInFrames={durThe}
            name={`TheTenHoi ${idx + 1}`}
          >
            <TheTenHoi
              tenChuong={ch.tenChuong}
              phuDeHoi={chuong[idx]?.phuDeHoi}
              chiSoHoi={idx}
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
