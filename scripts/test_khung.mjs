import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build as esbuildBuild } from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const gocDuAn = path.resolve(__dirname, '..');

/**
 * Bien dich tam cac module TypeScript thuan bang esbuild (co san trong node_modules cua Remotion)
 * de test_khung.mjs chay muot 100% tren ca Node 20 lan Node 22+ khong phu thuoc strip-types.
 */
async function napCacModuleTs() {
  const thuMucTam = fs.mkdtempSync(path.join(os.tmpdir(), 'video10p-test-khung-'));
  const tepBundle = path.join(thuMucTam, 'bundle.mjs');
  const donDep = () => {
    try {
      fs.rmSync(thuMucTam, { recursive: true, force: true });
    } catch {
      // bo qua loi don dep tam
    }
  };
  process.once('exit', donDep);

  const maNguonTongHop = `
export {
  GIOI_HAN_GOC_DAU_MAX,
  GIOI_HAN_GOC_DAU_MIN,
  tinhKhungXuongCoBan,
} from './src/xuong/he_xuong.ts';
export {
  chiaDongMoTaTimeline,
  coDuLieuMinhHoaHopLe,
  layDanhSachBuocSuyLuan,
  locMocThoiGianHopLe,
} from './src/daocu/minh_hoa_hop_le.ts';
export {
  chuanHoaKhungHinhLienMach,
  kiemTraKhungHinhLienMach,
} from './src/canh/dieu_phoi_canh.ts';
export {
  SAFE_PADDING_NGANG_PX,
  SAFE_X_MAX_DOITHOAI,
  SAFE_X_MIN_DOITHOAI,
  chiaDongBongBong,
  tinhThongSoHopTen,
  tinhHopAnToanNhanVat,
  tinhViTriAnToanDoiThoai,
  tinhVungMatNhanVat,
} from './src/nhanvat/ten_nhan_vat.ts';
export {
  easeInBack,
  easeInOutCubic,
  easeOutBack,
  springTatDinh,
} from './src/xuong/duong_cong.ts';
export { bamTatDinh, bamChuoiTatDinh } from './src/vfx/tat_dinh.ts';
export {
  BAN_DO_SFX_HIEU_UNG,
  DANH_SACH_SFX_CO_SAN,
  layAmLuongSfx,
  layDuongDanSfxNeuCoSan,
} from './src/amthanh/sfx.ts';
export {
  chonKhauHinhTuBienDo,
  tinhLipSyncChoFrame,
  tinhLipSyncDuPhong,
} from './src/nhanvat/lip_sync.ts';
export {
  DANH_SACH_CAM_XUC_GIONG,
  DANH_SACH_CO_RAU,
  DANH_SACH_DO_TUOI,
  DANH_SACH_GOC_QUAY,
  DANH_SACH_KIEU_BONG_BONG,
  DANH_SACH_KIEU_PHAN_UNG_CAM,
  DANH_SACH_KIEU_PHAT_NGON,
  DANH_SACH_KIEU_TOC,
  DANH_SACH_LOAI_ANH_SANG,
  DANH_SACH_LOAI_BOI_CANH,
  DANH_SACH_LOAI_BO_CUC,
  DANH_SACH_LOAI_CANH,
  DANH_SACH_LOAI_DAO_CU,
  DANH_SACH_LOAI_HANH_DONG,
  DANH_SACH_LOAI_HIEU_UNG_HOAT_HINH,
  DANH_SACH_LOAI_MINH_HOA_TOAN,
  DANH_SACH_LOAI_VAT_THE_XUNG_QUANH,
  DANH_SACH_PHUONG_TIEN_HANH_TRINH,
  DANH_SACH_TAM_KHUNG,
  DANH_SACH_TAM_TRANG_NHAC,
  DANH_SACH_TRANG_PHUC,
  DANH_SACH_TU_THE,
} from './src/kieu_dai.ts';
export {
  TOA_DO_BAN_DO_MAC_DINH,
  VUNG_END_SCREEN_YOUTUBE,
  chonChuDeMinhHoaBaoChi,
  chuanHoaChuInHoaTiengViet,
  lamSachChuDeEndScreen,
  tinhBienDoiBaoChiCo,
  tinhTrangThaiHanhTrinh,
  tinhTrangThaiPhanUngCam,
} from './src/canh/ke_chuyen_v35_logic.ts';
export {
  ID_MASCOT_KENH,
  MASCOT_KENH_MAC_DINH,
  layHoSoMascotKenh,
} from './src/nhanvat/mascot_kenh.ts';
export { tinhBoCucBongBongChat } from './src/canh/bong_bong_logic.ts';
export {
  THOI_LUONG_THE_TEN_HOI_GIAY,
  coAnPhuDeTrungBongBong,
  tinhTrangThaiTheTenHoi,
} from './src/canh/phu_de_logic.ts';
export {
  MAU_MUC_TRUYEN_TRANH,
  giaiTrangPhucHieuLuc,
  lamSangMauHex,
  lamToiMauHex,
  tinhBongTiepDat,
  tinhThamSoAnhSangNhanVat,
  tinhTiLeTamKhung,
} from './src/nhanvat/hoa_trang_va_anh_sang.ts';
export {
  tinhKenBurnsNenAI,
  tinhLopKhongKhiNenAI,
} from './src/boicanh/nen_ai_logic.ts';
export {
  chuanHoaBoiCanhTheoNguCanh,
  coAnGiuongBenhNen,
  coAnNoiNenPhongSinh,
  coHienNoiTrongPhongSinh,
  giaiDanhSachVatTheXungQuanh,
  layKhungCuaSoChoBoiCanh,
  layVatTheMacDinhChoBoiCanh,
  locDaoCuKhongTrungLap,
  locVatCamTayHopLy,
  locVatTheHopLeTheoBoiCanh,
  tinhBuomBay,
  tinhGocQuaLac,
  tinhViTriTaxiCo,
} from './src/boicanh/moi_truong_logic.ts';
export {
  apKhungAnToanNameplate,
  tinhBienDoiCamera,
  tinhCoCanhTheoNhip,
  tinhLoXoPunchIn6Frame,
  xacDinhNguoiDangNoiTaiFrame,
} from './src/vfx/dao_dien_camera.ts';
export {
  giaiBieuCamTheoMoc,
  giaiTrangThaiNhanVatTrongCanh,
  khuTrungLapNhanVatTrongCanh,
  laMascotDanChuyen,
  tinhHuongNhinTuongTac,
  xacDinhKieuPhatNgon,
} from './src/nhanvat/dien_xuat.ts';
export {
  chiaNhomNhanVatChiaDoi,
  tinhTrangThaiCauHoiTuongTac,
} from './src/canh/tuong_tac.ts';
export {
  tinhDauNhanVatY,
  tinhToaDoHieuUngAnToan,
} from './src/vfx/vi_tri_vfx.ts';
export { coHienKhungLoiBinh } from './src/canh/loi_binh_logic.ts';
export {
  DEM_AN_TOAN_VFX_PX,
  tinhViTriDauNhanVat,
} from './src/vfx/vi_tri_vfx.ts';
export { bocCucChiaDoiManHinh } from './src/canh/tuong_tac.ts';
export { trichTuKhoaSoDoTuLoiThoai } from './src/daocu/minh_hoa_hop_le.ts';
export {
  DANH_SACH_BO_MAT_EDITORIAL,
  chonBoMatTheoBieuCam,
  chonKieuGheTheoBoiCanh,
  giaiTuTheHieuLuc,
  phanElipDuoiDuongNgang,
  tinhThamSoBoMat,
} from './src/nhanvat/bieu_cam_mat.ts';
export {
  BANG_MAU_DA_TU_NHIEN,
  chuanHoaMauDaTuNhien,
  doSangMauHex,
  tinhBoMauDa,
  tinhVienDongTong,
} from './src/nhanvat/hoa_trang_va_anh_sang.ts';
export {
  lapKeHoachDiChuyen,
  tinhDieuKhienDiBo,
  viTriTheoKeHoach,
} from './src/xuong/buoc_chan.ts';
export {
  DANH_SACH_HUONG_MAT_ANIME,
  DIEM_SANG_MAT_ANIME,
  NUA_RONG_THAN_ANIME,
  THOI_LUONG_NHUN_CHIBI_GIAY,
  chonHuongMatTheoCuMay,
  chonMauRimTheoCuMay,
  tinhKhungQuaVai,
  laCheDoChibi,
  tinhChopMatAnime,
  tinhChuyenDongLimited,
  tinhKhauHinhMiengAnime,
  tinhNhunChibi,
  tinhThamSoMatAnime,
} from './src/nhanvat/anime_logic.ts';
export {
  CU_MAY_ANIME_NGHIEM_TUC,
  DANH_SACH_CHUYEN_CANH_ANIME,
  DANH_SACH_CU_MAY_ANIME,
  chonNguoiTrongKhungSRS,
  coHienBongBongAnime,
  khoaTruc180,
  laCanhDungKhungAnime,
  laCuMayAnimeNghiemTuc,
  layViTriTheoTruc180,
  layDoDaiChuyenCanhAnime,
  tinhChuyenCanhAnime,
  tinhCuMayAnime,
  tinhZoomPhuKinKhiXoay,
} from './src/vfx/dao_dien_camera.ts';
export { DANH_SACH_GOC_MAY_ANIME } from './src/kieu_dai.ts';
export { taoNoiDungTheDiaDiem, tinhPhuDeAnime } from './src/canh/phu_de_logic.ts';
export { HE_SO_PARALLAX_TIEN_CANH, tinhLechParallax } from './src/boicanh/parallax_logic.ts';
export {
  DAI_MAT_ANH_AI,
  DANH_SACH_ANH_NHAN_VAT_AI,
  DO_SANG_NGUOI_NGHE,
  KHUNG_ANH_AI,
  SO_FRAME_NHUN_DOI_BIEU_CAM,
  anhXaCamXucSangAnhAi,
  chonAnhCanMatAi,
  chonTepAnhAi,
  chuanHoaBanDoAnhAi,
  chuanHoaBoAnhAi,
  chuanHoaBanDoTamMatAi,
  chuanHoaTamMatAi,
  TAM_MAT_AI_MAC_DINH,
  taoFilterAnhAi,
  taoFilterHoaSangAnhAi,
  timFrameTuKhiDoiAnh,
  tinhDienXuatAnhAi,
  tinhKhungCanMatAi,
  tinhLatAnhAi,
} from './src/nhanvat/anh_ai_logic.ts';
`;

  await esbuildBuild({
    stdin: {
      contents: maNguonTongHop,
      resolveDir: gocDuAn,
      loader: 'ts',
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node20',
    packages: 'external',
    outfile: tepBundle,
    logLevel: 'silent',
  });

  return import(pathToFileURL(tepBundle).href);
}

const MODULE_TEST = await napCacModuleTs();
const {
  GIOI_HAN_GOC_DAU_MAX,
  GIOI_HAN_GOC_DAU_MIN,
  tinhKhungXuongCoBan,
  chiaDongMoTaTimeline,
  coDuLieuMinhHoaHopLe,
  layDanhSachBuocSuyLuan,
  locMocThoiGianHopLe,
  chuanHoaKhungHinhLienMach,
  kiemTraKhungHinhLienMach,
  SAFE_PADDING_NGANG_PX,
  SAFE_X_MAX_DOITHOAI,
  SAFE_X_MIN_DOITHOAI,
  chiaDongBongBong,
  tinhThongSoHopTen,
  tinhViTriAnToanDoiThoai,
  easeInBack,
  easeInOutCubic,
  easeOutBack,
  springTatDinh,
  bamTatDinh,
  bamChuoiTatDinh,
  BAN_DO_SFX_HIEU_UNG,
  DANH_SACH_SFX_CO_SAN,
  layAmLuongSfx,
  layDuongDanSfxNeuCoSan,
  chonKhauHinhTuBienDo,
  tinhLipSyncChoFrame,
  tinhLipSyncDuPhong,
  DANH_SACH_CAM_XUC_GIONG,
  DANH_SACH_CO_RAU,
  DANH_SACH_DO_TUOI,
  DANH_SACH_GOC_QUAY,
  DANH_SACH_KIEU_BONG_BONG,
  DANH_SACH_KIEU_PHAN_UNG_CAM,
  DANH_SACH_KIEU_PHAT_NGON,
  DANH_SACH_KIEU_TOC,
  DANH_SACH_LOAI_ANH_SANG,
  DANH_SACH_LOAI_BOI_CANH,
  DANH_SACH_LOAI_BO_CUC,
  DANH_SACH_LOAI_CANH,
  DANH_SACH_LOAI_DAO_CU,
  DANH_SACH_LOAI_HANH_DONG,
  DANH_SACH_LOAI_HIEU_UNG_HOAT_HINH,
  DANH_SACH_LOAI_MINH_HOA_TOAN,
  DANH_SACH_LOAI_VAT_THE_XUNG_QUANH,
  DANH_SACH_PHUONG_TIEN_HANH_TRINH,
  DANH_SACH_TAM_KHUNG,
  DANH_SACH_TAM_TRANG_NHAC,
  DANH_SACH_TRANG_PHUC,
  DANH_SACH_TU_THE,
  TOA_DO_BAN_DO_MAC_DINH,
  VUNG_END_SCREEN_YOUTUBE,
  chonChuDeMinhHoaBaoChi,
  chuanHoaChuInHoaTiengViet,
  lamSachChuDeEndScreen,
  tinhBienDoiBaoChiCo,
  tinhTrangThaiHanhTrinh,
  tinhTrangThaiPhanUngCam,
  ID_MASCOT_KENH,
  MASCOT_KENH_MAC_DINH,
  layHoSoMascotKenh,
  tinhBoCucBongBongChat,
  THOI_LUONG_THE_TEN_HOI_GIAY,
  coAnPhuDeTrungBongBong,
  tinhTrangThaiTheTenHoi,
  MAU_MUC_TRUYEN_TRANH,
  giaiTrangPhucHieuLuc,
  lamSangMauHex,
  lamToiMauHex,
  tinhBongTiepDat,
  tinhThamSoAnhSangNhanVat,
  tinhTiLeTamKhung,
  tinhKenBurnsNenAI,
  tinhLopKhongKhiNenAI,
  chuanHoaBoiCanhTheoNguCanh,
  coAnGiuongBenhNen,
  coAnNoiNenPhongSinh,
  coHienNoiTrongPhongSinh,
  giaiDanhSachVatTheXungQuanh,
  layKhungCuaSoChoBoiCanh,
  layVatTheMacDinhChoBoiCanh,
  locDaoCuKhongTrungLap,
  locVatCamTayHopLy,
  locVatTheHopLeTheoBoiCanh,
  tinhBuomBay,
  tinhGocQuaLac,
  tinhViTriTaxiCo,
  apKhungAnToanNameplate,
  tinhHopAnToanNhanVat,
  tinhVungMatNhanVat,
  tinhBienDoiCamera,
  tinhCoCanhTheoNhip,
  tinhLoXoPunchIn6Frame,
  xacDinhNguoiDangNoiTaiFrame,
  giaiBieuCamTheoMoc,
  giaiTrangThaiNhanVatTrongCanh,
  khuTrungLapNhanVatTrongCanh,
  laMascotDanChuyen,
  tinhHuongNhinTuongTac,
  xacDinhKieuPhatNgon,
  chiaNhomNhanVatChiaDoi,
  tinhTrangThaiCauHoiTuongTac,
  tinhDauNhanVatY,
  tinhToaDoHieuUngAnToan,
  coHienKhungLoiBinh,
  DEM_AN_TOAN_VFX_PX,
  tinhViTriDauNhanVat,
  bocCucChiaDoiManHinh,
  trichTuKhoaSoDoTuLoiThoai,
  DANH_SACH_BO_MAT_EDITORIAL,
  chonBoMatTheoBieuCam,
  chonKieuGheTheoBoiCanh,
  giaiTuTheHieuLuc,
  phanElipDuoiDuongNgang,
  tinhThamSoBoMat,
  BANG_MAU_DA_TU_NHIEN,
  chuanHoaMauDaTuNhien,
  doSangMauHex,
  tinhBoMauDa,
  tinhVienDongTong,
  lapKeHoachDiChuyen,
  tinhDieuKhienDiBo,
  viTriTheoKeHoach,
} = MODULE_TEST;

const LOAI_BO_CUC_BAT_BUOC = [
  'mo_dau',
  'ke_chuyen',
  'doi_thoai',
  'hai_huoc',
  'giai_thich_toan',
  'dong_thoi_gian',
  'ket_thuc',
];

const LOAI_BOI_CANH_HOP_LE = new Set([
  'bo_bien_hy_lap',
  'vuon_tao_dong_que',
  'pho_co_chau_au',
  'rung_nui_thien_nhien',
  'thu_vien_co_dien',
  'lop_hoc_bang_xanh',
  'bau_troi_dem_vu_tru',
  'phong_nen_hai_huoc',
  'quang_truong_hy_lap',
  'thu_vien_trung_co',
  'dai_thien_van_phuc_hung',
  'giang_duong_hien_dai',
  'nha_co_phong_sinh',
  'cang_bien_tau_thuy',
  'phong_tro_bep_lua',
  'phong_benh_vien',
  'duong_pho_xe_co',
  'giang_duong_dai_hoc',
  'san_truong_co_dien',
  'phong_thi_nghiem_co',
  'khong_gian_vu_tru_toan',
  'lang_que_an_do_a_dong',
]);

const LOAI_THOI_TIET_HOP_LE = new Set([
  'khong',
  'nang_dep',
  'hoang_hon',
  'ban_dem',
  'mua_nhe',
  'la_roi',
  'tuyet_roi',
]);

const LOAI_HANH_DONG_HOP_LE = [
  'dung_tho',
  'di_bo',
  'chay_voi_va',
  'ngoi_doc_sach',
  'chi_tro_giai_thich',
  'nhin_len_troi',
  'gat_gu_dong_tinh',
  'gai_dau_kho_hieu',
  'giat_minh_nhay_dung',
  'bo_tay_can_loi',
  'khoanh_tay_tu_man',
  'ho_het_sung_suong',
  'di_qua_di_lai',
  'sup_do_tuyet_vong',
  'trao_thu',
  'chi_bang_giang_bai',
  'quay_nhin_doi_thoai',
  'bat_tay',
  'giat_minh_bat_day',
  'quay_nhin_khan_gia',
];

const LOAI_BIEU_CAM_HOP_LE = new Set([
  'binh_thuong',
  'vui_tuoi',
  'ngac_nhien',
  'tuc_gian',
  'hoang_mang',
  'tinh_quai',
  'tram_tu',
  'can_loi_mat_do',
  'tu_man',
]);

const LOAI_PHU_KIEN_HOP_LE = new Set([
  'khong',
  'vong_nguyet_que',
  'toc_gia_17',
  'kinh_tron',
  'mu_noi_phap',
  'ao_choang',
  'khan_choang',
  'mu_tham_tu',
]);

const LOAI_VAT_CAM_TAY_HOP_LE = new Set([
  'khong',
  'cuon_giay',
  'qua_tao',
  'kinh_lup',
  'but_long_ngong',
  'que_chi_bang',
  'den_long',
  'ly_ca_phe',
]);

const LOAI_HIEU_UNG_HOP_LE = new Set([
  'bong_den_nay_so',
  'giot_mo_hoi',
  'dau_cham_hoi',
  'soc_set_danh',
  'sao_lap_lanh',
  'khoi_chay_tron',
  'co_lan_im_lang',
  'nhan_chu_hai_huoc',
]);

const LOAI_MINH_HOA_TOAN_HOP_LE = new Set([
  'tam_giac_vuong',
  'truc_so_vo_ti',
  'do_thi_ham_so',
  'hinh_hoc_chung_minh',
  'chuoi_suy_luan',
  'tung_buoc',
]);

const LOAI_DAO_CU_HOP_LE = new Set([
  'bang_den',
  'cuon_giay',
  'bong_den',
  'dong_ho_cat',
  'can_thang_bang',
  'thuoc_compa',
  'dau_hoi_cham',
  'compa_co',
  'ban_tinh_co',
  'khoi_da_dien',
  'kinh_thien_van',
  'noi_em_be',
  'noi_sup',
  'phong_bi_thu_tay',
  'giuong_benh',
  'bien_so_xe',
  'tach_tra_nong',
  'tau_thuy',
  'ban_hoc_den_dau',
  'qua_dia_cau',
]);

const LOAI_VAI_NOI_HOP_LE = new Set([
  'nguoi_dan',
  'nhan_vat',
  'binh_luan_hai',
]);

const KHOP_XUONG_BAT_BUOC = [
  'hong',
  'diemUonThan',
  'co',
  'dau',
  'vaiTrai',
  'khuyuTrai',
  'banTayTrai',
  'vaiPhai',
  'khuyuPhai',
  'banTayPhai',
  'goiTrai',
  'banChanTrai',
  'goiPhai',
  'banChanPhai',
  'diemCamVat',
];

const loi = [];

function baoLoi(thongBao) {
  loi.push(thongBao);
}

// 1. Kiem tra du_lieu/mau_pythagoras.json
const duongDanMau = path.join(gocDuAn, 'du_lieu', 'mau_pythagoras.json');
if (!fs.existsSync(duongDanMau)) {
  baoLoi('Khong tim thay du_lieu/mau_pythagoras.json');
} else {
  const duLieu = JSON.parse(fs.readFileSync(duongDanMau, 'utf8'));
  const tapNhanVat = new Set();

  for (const nv of duLieu.danhSachNhanVat ?? []) {
    tapNhanVat.add(nv.id);
    if (!LOAI_PHU_KIEN_HOP_LE.has(nv.phuKien)) {
      baoLoi(`Nhan vat ${nv.id}: phuKien "${nv.phuKien}" khong hop le`);
    }
  }

  const tatCaCanh = [];
  for (const ch of duLieu.chuong ?? []) {
    for (const c of ch.canh ?? []) {
      tatCaCanh.push(c);
    }
  }

  if (tatCaCanh.length === 0) {
    baoLoi('Khong co canh nao trong mau_pythagoras.json');
  }

  const tapBoCuc = new Set(tatCaCanh.map((c) => c.boCuc));
  for (const bc of LOAI_BO_CUC_BAT_BUOC) {
    if (!tapBoCuc.has(bc)) {
      baoLoi(`Thieu boCuc bat buoc trong mau_pythagoras.json: ${bc}`);
    }
  }

  const tapHanhDongHopLe = new Set(LOAI_HANH_DONG_HOP_LE);
  let frameTruoc = 0;
  let soCanhCoMinhHoa = 0;
  let soHieuUng = 0;
  let soLoiBinh = 0;

  for (let i = 0; i < tatCaCanh.length; i++) {
    const c = tatCaCanh[i];
    if (typeof c.tuFrame !== 'number' || typeof c.denFrame !== 'number') {
      baoLoi(`Canh ${c.id}: tuFrame/denFrame khong phai so`);
      continue;
    }
    if (c.tuFrame >= c.denFrame) {
      baoLoi(`Canh ${c.id}: tuFrame (${c.tuFrame}) >= denFrame (${c.denFrame})`);
    }
    if (c.tuFrame < frameTruoc) {
      baoLoi(`Canh ${c.id}: bi chong de frame (${c.tuFrame} < ${frameTruoc})`);
    }
    if (i > 0 && c.tuFrame !== frameTruoc) {
      baoLoi(`Canh ${c.id}: khong noi tiep sat frame truoc (${frameTruoc} -> ${c.tuFrame})`);
    }
    frameTruoc = c.denFrame;

    if (!LOAI_BOI_CANH_HOP_LE.has(c.boiCanh)) {
      baoLoi(`Canh ${c.id}: boiCanh "${c.boiCanh}" khong hop le`);
    }
    if (c.thoiTiet !== undefined && !LOAI_THOI_TIET_HOP_LE.has(c.thoiTiet)) {
      baoLoi(`Canh ${c.id}: thoiTiet "${c.thoiTiet}" khong hop le`);
    }

    if (c.minhHoaToan !== undefined) {
      if (!LOAI_MINH_HOA_TOAN_HOP_LE.has(c.minhHoaToan.loai)) {
        baoLoi(`Canh ${c.id}: minhHoaToan.loai "${c.minhHoaToan.loai}" khong hop le`);
      } else {
        soCanhCoMinhHoa++;
      }
    }

    if (c.loiBinhHaiHuoc?.noiDung) {
      soLoiBinh++;
    }

    for (const hu of c.hieuUngHoatHinh ?? []) {
      if (!LOAI_HIEU_UNG_HOP_LE.has(hu.loai)) {
        baoLoi(`Canh ${c.id}: hieuUngHoatHinh.loai "${hu.loai}" khong hop le`);
      } else {
        soHieuUng++;
      }
    }

    if (c.vaiNoi !== undefined && !LOAI_VAI_NOI_HOP_LE.has(c.vaiNoi)) {
      baoLoi(`Canh ${c.id}: vaiNoi "${c.vaiNoi}" khong hop le`);
    }

    if (c.bienDoAmThanh !== undefined) {
      if (
        !Array.isArray(c.bienDoAmThanh) ||
        c.bienDoAmThanh.some((v) => typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1)
      ) {
        baoLoi(`Canh ${c.id}: bienDoAmThanh khong hop le (phai la mang so trong [0, 1])`);
      }
    }

    for (const nv of c.nhanVat ?? []) {
      if (!tapNhanVat.has(nv.id)) {
        baoLoi(`Canh ${c.id}: nhanVat.id "${nv.id}" khong ton tai trong danhSachNhanVat`);
      }
      if (!tapHanhDongHopLe.has(nv.hanhDong)) {
        baoLoi(`Canh ${c.id}: hanhDong "${nv.hanhDong}" khong hop le`);
      }
      if (!LOAI_BIEU_CAM_HOP_LE.has(nv.bieuCam)) {
        baoLoi(`Canh ${c.id}: bieuCam "${nv.bieuCam}" khong hop le`);
      }
      if (nv.vatCamTay !== undefined && !LOAI_VAT_CAM_TAY_HOP_LE.has(nv.vatCamTay)) {
        baoLoi(`Canh ${c.id}: vatCamTay "${nv.vatCamTay}" khong hop le`);
      }
    }
  }

  if (soCanhCoMinhHoa < 1) {
    baoLoi('mau_pythagoras.json: can it nhat 1 canh co minhHoaToan');
  }
  if (soHieuUng < 3) {
    baoLoi('mau_pythagoras.json: can it nhat 3 hieuUngHoatHinh');
  }
  if (soLoiBinh < 1) {
    baoLoi('mau_pythagoras.json: can it nhat 1 canh co loiBinhHaiHuoc');
  }

  const tongFrames = frameTruoc;
  console.log(
    `[OK] mau_pythagoras.json: ${tatCaCanh.length} canh, ${tapBoCuc.size}/7 boCuc, ${soHieuUng} hieuUng, ${soLoiBinh} loiBinh, ${soCanhCoMinhHoa} minhHoaToan, tong ${tongFrames} frames (${(tongFrames / 30).toFixed(2)}s @ 30fps).`,
  );
}

// 2. Kiem tra bo duong cong & lo xo vat ly tat dinh (src/xuong/duong_cong.ts)
for (const t of [0, 0.25, 0.5, 0.75, 1]) {
  const c1 = easeInOutCubic(t);
  const c2 = easeOutBack(t);
  const c3 = easeInBack(t);
  if (!Number.isFinite(c1) || !Number.isFinite(c2) || !Number.isFinite(c3)) {
    baoLoi(`duong_cong.ts tra ve gia tri khong huu han tai t=${t}`);
  }
}
for (const fr of [-5, 0, 5, 10, 20, 60]) {
  const s1 = springTatDinh(fr, 11, 200);
  const s2 = springTatDinh(fr, 11, 200);
  if (!Number.isFinite(s1) || s1 !== s2) {
    baoLoi(`springTatDinh(${fr}) khong hop le hoac khong tat dinh`);
  }
}
if (springTatDinh(0) !== 0 || Math.abs(springTatDinh(90, 12, 180) - 1) > 0.02) {
  baoLoi('springTatDinh khong hoi tu dung tu 0 -> 1');
} else {
  console.log('[OK] src/xuong/duong_cong.ts: easeInOutCubic, easeOutBack, easeInBack & springTatDinh tat dinh 100%.');
}

// 3. Kiem tra bo giai FK cho du 14 LoaiHanhDong tai cac moc frame (0, 15, 45, 90)
const MOC_FRAME_FK = [0, 15, 45, 90];
for (const hd of LOAI_HANH_DONG_HOP_LE) {
  for (const frame of MOC_FRAME_FK) {
    for (const huong of ['phai', 'trai']) {
      for (const dangNoi of [false, true]) {
        const kq1 = tinhKhungXuongCoBan(hd, frame, huong, { dangNoi });
        const kq2 = tinhKhungXuongCoBan(hd, frame, huong, { dangNoi });
        if (JSON.stringify(kq1) !== JSON.stringify(kq2)) {
          baoLoi(`tinhKhungXuongCoBan("${hd}", ${frame}, "${huong}", dangNoi=${dangNoi}) khong tat dinh!`);
          break;
        }
        for (const khop of KHOP_XUONG_BAT_BUOC) {
          const diem = kq1[khop];
          if (!diem || !Number.isFinite(diem.x) || !Number.isFinite(diem.y)) {
            baoLoi(`tinhKhungXuongCoBan("${hd}", ${frame}): khop "${khop}" bi NaN/Infinity/thieu`);
            break;
          }
        }
        const cacSoKiemTra = [
          kq1.offsetX,
          kq1.offsetY,
          kq1.squashX,
          kq1.squashY,
          kq1.gocDau,
          kq1.doCaoNhay,
          kq1.dichNgangNoiBo,
          kq1.vanTocThan?.x,
          kq1.vanTocThan?.y,
          kq1.doTrePhuKien?.dx,
          kq1.doTrePhuKien?.dy,
          kq1.doTrePhuKien?.gocTre,
          kq1.doTrePhuKien?.doRung,
        ];
        if (cacSoKiemTra.some((v) => typeof v !== 'number' || !Number.isFinite(v))) {
          baoLoi(`tinhKhungXuongCoBan("${hd}", ${frame}): truong FK/thu cap co NaN hoac Infinity`);
        }
        if (
          kq1.squashX < 0.7 ||
          kq1.squashX > 1.45 ||
          kq1.squashY < 0.7 ||
          kq1.squashY > 1.45 ||
          Math.abs(kq1.squashX * kq1.squashY - 1) > 0.02
        ) {
          baoLoi(
            `tinhKhungXuongCoBan("${hd}", ${frame}): squash khong hop le (squashX=${kq1.squashX}, squashY=${kq1.squashY})`,
          );
        }
      }
    }
  }
}
console.log(
  `[OK] src/xuong/he_xuong.ts (FK): ${LOAI_HANH_DONG_HOP_LE.length}/${LOAI_HANH_DONG_HOP_LE.length} hanh dong x frames [${MOC_FRAME_FK.join(', ')}] x 2 huong x dangNoi tat dinh 100%, du ${KHOP_XUONG_BAT_BUOC.length} khop, squash bao toan dien tich, khong NaN/Infinity.`,
);

// 4. Kiem tra bamTatDinh & bamChuoiTatDinh
if (bamTatDinh(42) !== bamTatDinh(42) || bamChuoiTatDinh('pythagoras') !== bamChuoiTatDinh('pythagoras')) {
  baoLoi('src/vfx/tat_dinh.ts khong tat dinh!');
} else {
  console.log('[OK] src/vfx/tat_dinh.ts: ham bam seed tat dinh 100%.');
}

// 4b. Kiem tra he thong SFX hoat hinh (DANH_SACH_SFX_CO_SAN + file that + an toan khi thieu file)
const SFX_BAT_BUOC = ['pop.mp3', 'ding.mp3', 'boing.mp3', 'crickets.mp3', 'whoosh.mp3', 'dramatic.mp3'];
for (const ten of SFX_BAT_BUOC) {
  if (!DANH_SACH_SFX_CO_SAN.includes(ten)) {
    baoLoi(`DANH_SACH_SFX_CO_SAN thieu file SFX bat buoc: ${ten}`);
  }
  const duongDanThat = path.join(gocDuAn, 'public', 'sfx', ten);
  if (!fs.existsSync(duongDanThat) || fs.statSync(duongDanThat).size === 0) {
    baoLoi(`Thieu file am thanh that public/sfx/${ten}`);
  }
}
const duongDanBgm = path.join(gocDuAn, 'public', 'bgm', 'nhac_nen_nhe.mp3');
if (!fs.existsSync(duongDanBgm) || fs.statSync(duongDanBgm).size === 0) {
  baoLoi('Thieu file nhac nen mau public/bgm/nhac_nen_nhe.mp3');
}
for (const loai of LOAI_HIEU_UNG_HOP_LE) {
  const sfxPath = layDuongDanSfxNeuCoSan(loai);
  const expected = `sfx/${BAN_DO_SFX_HIEU_UNG[loai]}`;
  if (sfxPath !== expected) {
    baoLoi(`layDuongDanSfxNeuCoSan("${loai}") tra ve "${sfxPath}", mong doi "${expected}"`);
  }
  const vol = layAmLuongSfx(loai);
  if (typeof vol !== 'number' || !Number.isFinite(vol) || vol <= 0 || vol > 1) {
    baoLoi(`layAmLuongSfx("${loai}") khong hop le: ${vol}`);
  }
}
// Mo phong truong hop file bi xoa: chi con pop.mp3 -> ding.mp3 phai tra ve null an toan
const tapChiConPop = new Set(['sfx/pop.mp3']);
if (
  layDuongDanSfxNeuCoSan('giot_mo_hoi', tapChiConPop) !== 'sfx/pop.mp3' ||
  layDuongDanSfxNeuCoSan('bong_den_nay_so', tapChiConPop) !== null
) {
  baoLoi('layDuongDanSfxNeuCoSan khong chan an toan khi file SFX bi thieu trong public/sfx/');
} else {
  console.log(
    `[OK] src/amthanh/sfx.ts: du ${DANH_SACH_SFX_CO_SAN.length}/6 SFX that + nhac nen public/bgm/nhac_nen_nhe.mp3 + chan an toan khi thieu file.`,
  );
}

// 4c. Kiem tra logic Lip-sync bam bien do RMS & fallback tat dinh khi thieu RMS
const testRmsCases = [
  { val: 0.0, kyVong: 0 },
  { val: 0.05, kyVong: 0 },
  { val: 0.2, kyVong: 1 },
  { val: 0.45, kyVong: 2 },
  { val: 0.85, kyVong: 3 },
  { val: Number.NaN, kyVong: 0 },
];
for (const tc of testRmsCases) {
  const kq = chonKhauHinhTuBienDo(tc.val);
  if (kq.khauHinh !== tc.kyVong || kq.nguon !== 'rms') {
    baoLoi(`chonKhauHinhTuBienDo(${tc.val}) tra ve khauHinh=${kq.khauHinh}, mong doi ${tc.kyVong}`);
  }
}
const mangRmsMau = [0.0, 0.22, 0.5, 0.88, 0.02];
const kqRmsSeq = [0, 1, 2, 3, 4, 9].map((fr) => tinhLipSyncChoFrame(fr, 77, mangRmsMau));
if (
  kqRmsSeq[0].khauHinh !== 0 ||
  kqRmsSeq[1].khauHinh !== 1 ||
  kqRmsSeq[2].khauHinh !== 2 ||
  kqRmsSeq[3].khauHinh !== 3 ||
  kqRmsSeq[4].khauHinh !== 0 ||
  kqRmsSeq[5].khauHinh !== 0 ||
  kqRmsSeq.some((x) => x.nguon !== 'rms')
) {
  baoLoi(`tinhLipSyncChoFrame voi mang RMS tra ve sai: ${JSON.stringify(kqRmsSeq)}`);
}
// Kiem tra fallback tat dinh khi thieu RMS (mau_pythagoras.json)
const fb1 = tinhLipSyncChoFrame(18, 42, undefined);
const fb2 = tinhLipSyncChoFrame(18, 42, []);
const fbDirect = tinhLipSyncDuPhong(18, 42);
if (
  fb1.nguon !== 'du_phong' ||
  JSON.stringify(fb1) !== JSON.stringify(fb2) ||
  JSON.stringify(fb1) !== JSON.stringify(fbDirect)
) {
  baoLoi('tinhLipSyncChoFrame fallback khi thieu RMS khong khop tinhLipSyncDuPhong hoac khong tat dinh');
} else {
  console.log('[OK] src/nhanvat/lip_sync.ts: anh xa 4 khau hinh RMS + khep mieng khi im lang + fallback tat dinh 100%.');
}

// 4d. Kiem tra v0.8: 12 boi canh Parallax, 11 dao cu Toan hoc, MinhHoaToan "tung_buoc" & Still ThumbnailToanHoc
const BOI_CANH_MOI_V08 = [
  'quang_truong_hy_lap',
  'thu_vien_trung_co',
  'dai_thien_van_phuc_hung',
  'giang_duong_hien_dai',
];
const DAO_CU_MOI_V08 = ['compa_co', 'ban_tinh_co', 'khoi_da_dien', 'kinh_thien_van'];

if (DANH_SACH_LOAI_BOI_CANH.length < 12) {
  baoLoi(`DANH_SACH_LOAI_BOI_CANH phai co it nhat 12 boi canh, hien co ${DANH_SACH_LOAI_BOI_CANH.length}`);
}
for (const bc of BOI_CANH_MOI_V08) {
  if (!DANH_SACH_LOAI_BOI_CANH.includes(bc)) {
    baoLoi(`DANH_SACH_LOAI_BOI_CANH thieu boi canh moi v0.8: ${bc}`);
  }
}
if (DANH_SACH_LOAI_DAO_CU.length < 11) {
  baoLoi(`DANH_SACH_LOAI_DAO_CU phai co it nhat 11 dao cu, hien co ${DANH_SACH_LOAI_DAO_CU.length}`);
}
for (const dc of DAO_CU_MOI_V08) {
  if (!DANH_SACH_LOAI_DAO_CU.includes(dc) || !LOAI_DAO_CU_HOP_LE.has(dc)) {
    baoLoi(`DANH_SACH_LOAI_DAO_CU thieu dao cu moi v0.8: ${dc}`);
  }
}
if (!DANH_SACH_LOAI_MINH_HOA_TOAN.includes('tung_buoc')) {
  baoLoi('DANH_SACH_LOAI_MINH_HOA_TOAN thieu dang "tung_buoc"');
}

const srcBoiCanh = fs.readFileSync(path.join(gocDuAn, 'src', 'boicanh', 'BoiCanhHoatHinh.tsx'), 'utf8');
for (const bc of DANH_SACH_LOAI_BOI_CANH) {
  if (!srcBoiCanh.includes(`case '${bc}'`)) {
    baoLoi(`BoiCanhHoatHinh.tsx thieu nhanh switch cho boi canh "${bc}"`);
  }
}

const srcDaoCu = fs.readFileSync(path.join(gocDuAn, 'src', 'daocu', 'DaoCu.tsx'), 'utf8');
for (const dc of DANH_SACH_LOAI_DAO_CU) {
  if (!srcDaoCu.includes(`case '${dc}'`)) {
    baoLoi(`DaoCu.tsx thieu nhanh switch cho dao cu "${dc}"`);
  }
}

const srcMinhHoa = fs.readFileSync(path.join(gocDuAn, 'src', 'daocu', 'MinhHoaToan.tsx'), 'utf8');
for (const dsl of ['tung_buoc', 'truc_toa_do', 'duong_cong', 'da_giac', 'cung_tron', 'doan_thang', 'diem', 'nhan_chu']) {
  if (!srcMinhHoa.includes(`'${dsl}'`)) {
    baoLoi(`MinhHoaToan.tsx thieu ho tro mini-DSL "${dsl}"`);
  }
}

const pathThumbnail = path.join(gocDuAn, 'src', 'Thumbnail.tsx');
const srcRoot = fs.readFileSync(path.join(gocDuAn, 'src', 'Root.tsx'), 'utf8');
if (!fs.existsSync(pathThumbnail)) {
  baoLoi('Thieu tep src/Thumbnail.tsx');
} else {
  const srcThumb = fs.readFileSync(pathThumbnail, 'utf8');
  if (!srcThumb.includes('ThumbnailToanHoc') || !srcThumb.includes('bienThe === 1') || !srcThumb.includes('bienThe === 2')) {
    baoLoi('src/Thumbnail.tsx thieu component ThumbnailToanHoc hoac chua du 3 bien the A/B');
  }
}
if (!srcRoot.includes('id="ThumbnailToanHoc"') || !srcRoot.includes('<Still')) {
  baoLoi('src/Root.tsx chua dang ky <Still id="ThumbnailToanHoc" ... />');
}
console.log(
  `[OK] v0.8 Assets & Schema: ${DANH_SACH_LOAI_BOI_CANH.length} boi canh Parallax, ${DANH_SACH_LOAI_DAO_CU.length} dao cu Toan, MinhHoaToan mini-DSL "tung_buoc" & Still ThumbnailToanHoc.`,
);

// 5. Kiem tra v2.0 Buoc 1: Khong hardcode Pythagoras, khong outro hoi giua, khong gap frame, hop ten tu co gian & goc dau/co an toan
// 5a. Quet hardcode Pythagoras trong src/canh/, src/daocu/MinhHoaToan.tsx va src/VideoDai.tsx
const HARDCODE_PYTHAGORAS_CAM = [
  { ten: 'MOC_MAC_DINH', regex: /\bMOC_MAC_DINH\b/ },
  { ten: 'BUOC_VE_MAC_DINH', regex: /\bBUOC_VE_MAC_DINH\b/ },
  { ten: 'moc ~530 TCN', regex: /~530\s*TCN/i },
  { ten: 'moc ~500 TCN', regex: /~500\s*TCN/i },
  { ten: 'Pythagoras fallback', regex: /Pythagoras/i },
  { ten: 'Hippasus fallback', regex: /Hippasus/i },
  { ten: 'chung minh √2 = p/q fallback', regex: /Giả sử √2 = p\/q/i },
  { ten: 'ket luan √2 vo ti fallback', regex: /Mâu thuẫn! ⇒ √2 vô tỉ/i },
  { ten: 'gia tri √2 ≈ 1.4142 fallback', regex: /√2\s*≈\s*1\.4142/i },
  { ten: 'do thi mac dinh y = f(x)', regex: /y\s*=\s*f\(x\)\s*•\s*Đạo hàm & Diện tích ∫/i },
  { ten: 'hinh hoc chung minh a^2+b^2=c^2 hardcode', regex: /\(a \+ b\)² = 4·\(½ab\) \+ c²/i },
  { ten: 'nen mac dinh bo_bien_hy_lap trong VideoDai', regex: /<BoiCanhHoatHinh\s+loai="bo_bien_hy_lap"/ },
];

const fileQuetHardcode = [
  path.join(gocDuAn, 'src', 'VideoDai.tsx'),
  path.join(gocDuAn, 'src', 'daocu', 'MinhHoaToan.tsx'),
  path.join(gocDuAn, 'src', 'daocu', 'minh_hoa_hop_le.ts'),
  ...fs
    .readdirSync(path.join(gocDuAn, 'src', 'canh'))
    .filter((f) => /\.(ts|tsx)$/.test(f))
    .map((f) => path.join(gocDuAn, 'src', 'canh', f)),
];

for (const filePath of fileQuetHardcode) {
  const noiDung = fs.readFileSync(filePath, 'utf8');
  for (const qt of HARDCODE_PYTHAGORAS_CAM) {
    if (qt.regex.test(noiDung)) {
      baoLoi(`Phat hien du lieu hardcode Pythagoras/mac dinh "${qt.ten}" tai ${path.relative(gocDuAn, filePath)}`);
    }
  }
}

// Kiem tra coDuLieuMinhHoaHopLe & locMocThoiGianHopLe khi thieu du lieu vs co du lieu hop le
if (
  coDuLieuMinhHoaHopLe({ loai: 'chuoi_suy_luan' }) !== false ||
  coDuLieuMinhHoaHopLe({ loai: 'do_thi_ham_so' }) !== false ||
  coDuLieuMinhHoaHopLe({ loai: 'tam_giac_vuong' }) !== false ||
  coDuLieuMinhHoaHopLe({ loai: 'truc_so_vo_ti' }) !== false ||
  coDuLieuMinhHoaHopLe({ loai: 'hinh_hoc_chung_minh' }) !== false ||
  coDuLieuMinhHoaHopLe({ loai: 'tung_buoc', buocVe: [] }) !== false ||
  layDanhSachBuocSuyLuan(undefined).length !== 0 ||
  locMocThoiGianHopLe(undefined).length !== 0
) {
  baoLoi('minh_hoa_hop_le.ts phai tra ve false/rong khi thieu du lieu JSON (khong duoc fallback Pythagoras)');
}
if (
  coDuLieuMinhHoaHopLe({
    loai: 'tam_giac_vuong',
    thamSo: { canhA: 1, canhB: 1, nhanCanhHuyen: '√2' },
  }) !== true ||
  coDuLieuMinhHoaHopLe({
    loai: 'chuoi_suy_luan',
    thamSo: { buoc1: '1729 = 1^3 + 12^3', buoc2: '1729 = 9^3 + 10^3' },
  }) !== true ||
  coDuLieuMinhHoaHopLe({
    loai: 'do_thi_ham_so',
    thamSo: { ham: 'sin', chuThich: 'y = sin(x)' },
  }) !== true ||
  locMocThoiGianHopLe([{ nam: '1913', moTa: 'Ramanujan gui thu cho Hardy' }]).length !== 1
) {
  baoLoi('minh_hoa_hop_le.ts khong nhan dien dung du lieu JSON hop le');
}

// 5b. Kiem tra outro banner chi bat o canh cuoi cung cua hoi cuoi cung toan tap & phat hien gap frame
const chuongTestOutroVaGap = [
  {
    id: 'chuong_1',
    tenChuong: '1. Hoi 1',
    canh: [
      { id: 'c1', boCuc: 'mo_dau', boiCanh: 'thu_vien_co_dien', tuFrame: 0, denFrame: 90, loiThoai: 'a', nhanVat: [] },
      { id: 'c2', boCuc: 'ket_thuc', boiCanh: 'thu_vien_co_dien', tuFrame: 90, denFrame: 180, loiThoai: 'b', nhanVat: [] },
    ],
  },
  {
    id: 'chuong_3',
    tenChuong: '3. Hoi 3',
    canh: [
      { id: 'c3', boCuc: 'ket_thuc', boiCanh: 'lop_hoc_bang_xanh', tuFrame: 185, denFrame: 270, loiThoai: 'c', nhanVat: [] },
    ],
  },
  {
    id: 'chuong_6',
    tenChuong: '6. Hoi 6',
    canh: [
      { id: 'c4', boCuc: 'ket_thuc', boiCanh: 'bau_troi_dem_vu_tru', tuFrame: 270, denFrame: 360, loiThoai: 'd', nhanVat: [] },
    ],
  },
];
const loiGapPhatHien = kiemTraKhungHinhLienMach(chuongTestOutroVaGap);
if (!loiGapPhatHien.some((m) => m.includes('gap frame'))) {
  baoLoi('kiemTraKhungHinhLienMach khong phat hien duoc gap frame (180 -> 185)');
}
const daCan = chuanHoaKhungHinhLienMach(chuongTestOutroVaGap);
if (
  daCan.danhSachCanh[0].tuFrameThuc !== 0 ||
  daCan.danhSachCanh[1].tuFrameThuc !== 90 ||
  daCan.danhSachCanh[2].tuFrameThuc !== 180 ||
  daCan.danhSachCanh[3].tuFrameThuc !== 265 ||
  // v3.6.1: canh End-Screen cuoi toan tap duoc keo dai toi thieu 450 frame (15s) -> 265 + 450 = 715
  daCan.danhSachCanh[3].thoiLuongCanh !== 450 ||
  daCan.tongFrames !== 715
) {
  baoLoi('chuanHoaKhungHinhLienMach khong noi tiep lien mach tu frame 0 den frame cuoi');
}
if (
  daCan.danhSachCanh[1].hienManHinhKetThuc !== false ||
  daCan.danhSachCanh[2].hienManHinhKetThuc !== false ||
  daCan.danhSachCanh[3].hienManHinhKetThuc !== true
) {
  baoLoi('hienManHinhKetThuc phai = false o hoi giua (Hoi 1, Hoi 3) va chi = true o canh cuoi cung toan tap');
}
// Xac minh CanhKet.tsx khong mac dinh bat banner neu hienBannerKetThuc=false
const srcCanhKet = fs.readFileSync(path.join(gocDuAn, 'src', 'canh', 'CanhKet.tsx'), 'utf8');
if (!srcCanhKet.includes('hienBannerKetThuc = false')) {
  baoLoi('CanhKet.tsx phai mac dinh hienBannerKetThuc = false de chan banner outro o hoi giua');
}

// 5c. Kiem tra hop nhan ten nhan vat tu co gian (vi du "Srinivasa Ramanujan")
const hopTenNgan = tinhThongSoHopTen('Gauss');
const hopTenDai = tinhThongSoHopTen('Srinivasa Ramanujan');
const hopTenRatDai = tinhThongSoHopTen('Muhammad ibn Musa al-Khwarizmi');
if (hopTenNgan.width < 112 || hopTenDai.width < 210 || hopTenRatDai.width <= hopTenDai.width) {
  baoLoi(
    `tinhThongSoHopTen khong tu co gian dung theo do dai ten (Gauss=${hopTenNgan.width}, Ramanujan=${hopTenDai.width}, Khwarizmi=${hopTenRatDai.width})`,
  );
}

// 5d. Kiem tra gioi han goc xoay dau/co cua dong tac nhay an mung (ho_het_sung_suong) & tat ca 20 dong tac
for (const hd of ['ho_het_sung_suong', 'giat_minh_nhay_dung', 'giat_minh_bat_day']) {
  for (let f = 0; f <= 120; f++) {
    for (const huong of ['phai', 'trai']) {
      for (const dangNoi of [false, true]) {
        const kq = tinhKhungXuongCoBan(hd, f, huong, { dangNoi });
        if (Math.abs(kq.gocDau) > 12.5) {
          baoLoi(`Dong tac nhay "${hd}" frame=${f}: |gocDau|=${Math.abs(kq.gocDau)} vuot gioi han an toan 12°`);
          break;
        }
        if (kq.co.y - kq.dau.y < 24) {
          baoLoi(`Dong tac nhay "${hd}" frame=${f}: dau bi ha thap/lat nguoc (co.y - dau.y = ${(kq.co.y - kq.dau.y).toFixed(1)})`);
          break;
        }
        if (Math.abs(kq.dau.x - kq.co.x) > 10.5) {
          baoLoi(`Dong tac nhay "${hd}" frame=${f}: dau bi lech truc co (|dau.x - co.x| = ${Math.abs(kq.dau.x - kq.co.x).toFixed(1)})`);
          break;
        }
      }
    }
  }
}
for (const hd of LOAI_HANH_DONG_HOP_LE) {
  for (const frame of MOC_FRAME_FK) {
    for (const huong of ['phai', 'trai']) {
      for (const dangNoi of [false, true]) {
        const kq = tinhKhungXuongCoBan(hd, frame, huong, { dangNoi });
        const maxChoPhep = Math.max(Math.abs(GIOI_HAN_GOC_DAU_MIN), Math.abs(GIOI_HAN_GOC_DAU_MAX));
        if (Math.abs(kq.gocDau) > maxChoPhep + 0.01) {
          baoLoi(`Hanh dong "${hd}" frame=${frame}: |gocDau|=${Math.abs(kq.gocDau)} vuot gioi han ${maxChoPhep}°`);
        }
        if (kq.co.y - kq.dau.y < 23) {
          baoLoi(`Hanh dong "${hd}" frame=${frame}: dau bi lat nguoc hoac sap truc co`);
        }
      }
    }
  }
}
console.log(
  `[OK] v2.0 Buoc 1 Guard: sach 100% hardcode Pythagoras, chan outro hoi giua, khong gap frame, hop ten tu co gian (Ramanujan=${hopTenDai.width}px), goc dau/co an toan tren ${LOAI_HANH_DONG_HOP_LE.length} dong tac.`,
);

// 5e. Kiem tra v2.0 Buoc 2: Hop dong du lieu mo rong, 8 goc quay + tuDongFocusNguoiNoi, 4 doTuoi, 5 tuThe, 6 dong tac moi, bieuCamTheoMoc, tuongTacVoi, tuong_tac_khan_gia & chia_doi_man_hinh
const GOC_QUAY_BAT_BUOC = [
  'toan_canh',
  'trung_canh',
  'can_mat',
  'focus_trai',
  'focus_phai',
  'zoom_dao_cu',
  'pan_ngang',
  'chia_doi_man_hinh',
];
const LOAI_CANH_BAT_BUOC = [
  'ke_chuyen',
  'doi_thoai',
  'tuong_tac_khan_gia',
  'giang_toan',
  'chuyen_canh_lich_su',
];
const DO_TUOI_BAT_BUOC = ['so_sinh', 'thieu_nien', 'truong_thanh', 'gia'];
const TU_THE_BAT_BUOC = ['dung', 'ngoi_ban', 'nam_giuong', 'om_em_be', 'mac_ao_khoac'];
const DONG_TAC_MOI_V20 = [
  'trao_thu',
  'chi_bang_giang_bai',
  'quay_nhin_doi_thoai',
  'bat_tay',
  'giat_minh_bat_day',
  'quay_nhin_khan_gia',
];

for (const gq of GOC_QUAY_BAT_BUOC) {
  if (!DANH_SACH_GOC_QUAY.includes(gq)) {
    baoLoi(`DANH_SACH_GOC_QUAY thieu goc quay "${gq}"`);
  }
}
for (const lc of LOAI_CANH_BAT_BUOC) {
  if (!DANH_SACH_LOAI_CANH.includes(lc)) {
    baoLoi(`DANH_SACH_LOAI_CANH thieu loai canh "${lc}"`);
  }
}
for (const dt of DO_TUOI_BAT_BUOC) {
  if (!DANH_SACH_DO_TUOI.includes(dt)) {
    baoLoi(`DANH_SACH_DO_TUOI thieu do tuoi "${dt}"`);
  }
}
for (const tt of TU_THE_BAT_BUOC) {
  if (!DANH_SACH_TU_THE.includes(tt)) {
    baoLoi(`DANH_SACH_TU_THE thieu tu the "${tt}"`);
  }
}
for (const hd of DONG_TAC_MOI_V20) {
  if (!DANH_SACH_LOAI_HANH_DONG.includes(hd)) {
    baoLoi(`DANH_SACH_LOAI_HANH_DONG thieu dong tac tuong tac moi "${hd}"`);
  }
}

// Kiem tra 8 goc quay & tuDongFocusNguoiNoi trong src/vfx/dao_dien_camera.ts
const nvMauDoiThoai = [
  {
    id: 'nv_trai',
    x: 480,
    y: 790,
    huong: 'phai',
    hanhDong: 'quay_nhin_doi_thoai',
    bieuCam: 'binh_thuong',
    tuongTacVoi: 'nv_phai',
    bieuCamTheoMoc: [
      { tuFrame: 0, bieuCam: 'tram_tu' },
      { tuFrame: 45, bieuCam: 'ngac_nhien' },
      { tienDo: 0.75, bieuCam: 'vui_tuoi' },
    ],
  },
  {
    id: 'nv_phai',
    x: 1440,
    y: 790,
    huong: 'trai',
    hanhDong: 'trao_thu',
    bieuCam: 'vui_tuoi',
    tuongTacVoi: 'nv_trai',
  },
];
const luotThoaiMau = [
  {
    nhanVatId: 'nv_trai',
    noiDung: 'Thư này chứa công thức rất kỳ lạ!',
    bieuCam: 'ngac_nhien',
    dongTac: 'trao_thu',
    batDauFrame: 0,
    ketThucFrame: 60,
  },
  {
    nhanVatId: 'nv_phai',
    noiDung: 'Để tôi xem ngay, thật khó tin!',
    bieuCam: 'vui_tuoi',
    dongTac: 'bat_tay',
    batDauFrame: 60,
    ketThucFrame: 120,
  },
];
const daoCuMau = [{ loai: 'bang_den', x: 1280, y: 420 }];

for (const gq of GOC_QUAY_BAT_BUOC) {
  for (const f of [0, 15, 45, 90]) {
    const cam1 = tinhBienDoiCamera(
      f,
      120,
      undefined,
      nvMauDoiThoai,
      { gocQuay: gq },
      luotThoaiMau,
      daoCuMau,
    );
    const cam2 = tinhBienDoiCamera(
      f,
      120,
      undefined,
      nvMauDoiThoai,
      { gocQuay: gq },
      luotThoaiMau,
      daoCuMau,
    );
    if (JSON.stringify(cam1) !== JSON.stringify(cam2)) {
      baoLoi(`tinhBienDoiCamera gocQuay="${gq}" frame=${f} khong tat dinh`);
      break;
    }
    if (
      !Number.isFinite(cam1.zoom) ||
      !Number.isFinite(cam1.panX) ||
      !Number.isFinite(cam1.panY) ||
      !Number.isFinite(cam1.rot)
    ) {
      baoLoi(`tinhBienDoiCamera gocQuay="${gq}" frame=${f} tra ve NaN/Infinity`);
      break;
    }
    const maxPanX = 960 * Math.max(0, cam1.zoom - 1) + 0.5;
    const maxPanY = 540 * Math.max(0, cam1.zoom - 1) + 0.5;
    if (Math.abs(cam1.panX) > maxPanX || Math.abs(cam1.panY) > maxPanY) {
      baoLoi(`tinhBienDoiCamera gocQuay="${gq}" frame=${f} vuot bien khung (lo vien den)`);
      break;
    }
  }
}

const camFocusTrai = tinhBienDoiCamera(30, 120, undefined, nvMauDoiThoai, { gocQuay: 'focus_trai' });
const camFocusPhai = tinhBienDoiCamera(30, 120, undefined, nvMauDoiThoai, { gocQuay: 'focus_phai' });
const camCanMat = tinhBienDoiCamera(30, 120, undefined, nvMauDoiThoai, { gocQuay: 'can_mat' });
const camToanCanh = tinhBienDoiCamera(30, 120, undefined, nvMauDoiThoai, { gocQuay: 'toan_canh' });
const camPan0 = tinhBienDoiCamera(0, 120, undefined, nvMauDoiThoai, { gocQuay: 'pan_ngang' });
const camPan120 = tinhBienDoiCamera(120, 120, undefined, nvMauDoiThoai, { gocQuay: 'pan_ngang' });
const camChiaDoi = tinhBienDoiCamera(30, 120, undefined, nvMauDoiThoai, { gocQuay: 'chia_doi_man_hinh' });

if (!(camFocusTrai.panX > 0 && camFocusPhai.panX < 0)) {
  baoLoi(`focus_trai (${camFocusTrai.panX}) phai > 0 va focus_phai (${camFocusPhai.panX}) phai < 0`);
}
if (!(camCanMat.zoom > camToanCanh.zoom + 0.3)) {
  baoLoi(`can_mat zoom (${camCanMat.zoom}) phai lon hon toan_canh (${camToanCanh.zoom})`);
}
if (Math.abs(camPan120.panX - camPan0.panX) < 40) {
  baoLoi(`pan_ngang khong dich chuyen ngang du ro (${camPan0.panX} -> ${camPan120.panX})`);
}
if (!camChiaDoi.laChiaDoiManHinh) {
  baoLoi('chia_doi_man_hinh phai dat laChiaDoiManHinh = true');
}

// Kiem tra tuDongFocusNguoiNoi lia & zoom 1.2x-1.45x theo luotThoai[] & RMS
const camNoiTrai = tinhBienDoiCamera(
  30,
  120,
  undefined,
  nvMauDoiThoai,
  { gocQuay: 'toan_canh', tuDongFocusNguoiNoi: true },
  luotThoaiMau,
);
const camNoiPhai = tinhBienDoiCamera(
  90,
  120,
  undefined,
  nvMauDoiThoai,
  { gocQuay: 'toan_canh', tuDongFocusNguoiNoi: true },
  luotThoaiMau,
);
if (
  camNoiTrai.zoom < 1.2 ||
  camNoiTrai.zoom > 1.45 ||
  camNoiTrai.panX <= 0 ||
  camNoiPhai.zoom < 1.2 ||
  camNoiPhai.zoom > 1.45 ||
  camNoiPhai.panX >= 0
) {
  baoLoi(
    `tuDongFocusNguoiNoi khong lia & zoom dung trong [1.2, 1.45] (trai=${JSON.stringify(camNoiTrai)}, phai=${JSON.stringify(camNoiPhai)})`,
  );
}
// Kiem tra tuDongFocusNguoiNoi theo RMS rieng tung nhan vat
const nvRmsTest = [
  { ...nvMauDoiThoai[0], bienDoAmThanh: Array(40).fill(0.01) },
  { ...nvMauDoiThoai[1], bienDoAmThanh: Array(40).fill(0.55) },
];
if (xacDinhNguoiDangNoiTaiFrame(20, nvRmsTest) !== 'nv_phai') {
  baoLoi('xacDinhNguoiDangNoiTaiFrame khong phat hien dung nhan vat co RMS hoat dong');
}
const camRms = tinhBienDoiCamera(20, 40, undefined, nvRmsTest, {
  gocQuay: 'toan_canh',
  tuDongFocusNguoiNoi: true,
});
if (camRms.panX >= 0 || camRms.zoom < 1.2) {
  baoLoi('tuDongFocusNguoiNoi khong lia sang nhan vat co bien do RMS cao');
}

// Xac minh MayQuayDong.tsx dung translate3d + scale
const srcMayQuay = fs.readFileSync(path.join(gocDuAn, 'src', 'vfx', 'MayQuayDong.tsx'), 'utf8');
if (!srcMayQuay.includes('translate3d(') || !srcMayQuay.includes('scale(')) {
  baoLoi('src/vfx/MayQuayDong.tsx phai su dung transform: translate3d / scale');
}

// Kiem tra 4 doTuoi x 5 tuThe trong he_xuong.ts & NguoiQueDong.tsx
for (const dt of DO_TUOI_BAT_BUOC) {
  for (const tt of TU_THE_BAT_BUOC) {
    const kq = tinhKhungXuongCoBan('dung_tho', 20, 'phai', {
      dangNoi: true,
      doTuoi: dt,
      tuThe: tt,
    });
    for (const khop of KHOP_XUONG_BAT_BUOC) {
      if (!kq[khop] || !Number.isFinite(kq[khop].x) || !Number.isFinite(kq[khop].y)) {
        baoLoi(`tinhKhungXuongCoBan doTuoi="${dt}" tuThe="${tt}": khop "${khop}" khong hop le`);
        break;
      }
    }
    if (Math.abs(kq.squashX * kq.squashY - 1) > 0.02) {
      baoLoi(`tinhKhungXuongCoBan doTuoi="${dt}" tuThe="${tt}": squash khong bao toan dien tich`);
    }
  }
}
const srcNguoiQue = fs.readFileSync(path.join(gocDuAn, 'src', 'nhanvat', 'NguoiQueDong.tsx'), 'utf8');
for (const token of ['so_sinh', 'thieu_nien', 'gia', 'ngoi_ban', 'nam_giuong', 'om_em_be', 'mac_ao_khoac', 'nhinThangOngKinh']) {
  if (!srcNguoiQue.includes(token)) {
    baoLoi(`src/nhanvat/NguoiQueDong.tsx thieu xu ly "${token}"`);
  }
}

// Kiem tra bieuCamTheoMoc, giaiTrangThaiNhanVatTrongCanh, tuongTacVoi & tuong_tac_khan_gia
const bc0 = giaiBieuCamTheoMoc('binh_thuong', nvMauDoiThoai[0].bieuCamTheoMoc, 10, 120).bieuCam;
const bc50 = giaiBieuCamTheoMoc('binh_thuong', nvMauDoiThoai[0].bieuCamTheoMoc, 50, 120).bieuCam;
const bc95 = giaiBieuCamTheoMoc('binh_thuong', nvMauDoiThoai[0].bieuCamTheoMoc, 95, 120).bieuCam;
if (bc0 !== 'tram_tu' || bc50 !== 'ngac_nhien' || bc95 !== 'vui_tuoi') {
  baoLoi(`giaiBieuCamTheoMoc sai moc bieu cam (f10=${bc0}, f50=${bc50}, f95=${bc95})`);
}

const dsGiaiLuot1 = giaiTrangThaiNhanVatTrongCanh(
  { nhanVat: nvMauDoiThoai, luotThoai: luotThoaiMau, loaiCanh: 'doi_thoai' },
  25,
  120,
);
const dsGiaiLuot2 = giaiTrangThaiNhanVatTrongCanh(
  { nhanVat: nvMauDoiThoai, luotThoai: luotThoaiMau, loaiCanh: 'doi_thoai' },
  80,
  120,
);
if (
  dsGiaiLuot1[0].dangNoi !== true ||
  dsGiaiLuot1[1].dangNoi !== false ||
  dsGiaiLuot1[0].hanhDong !== 'trao_thu' ||
  dsGiaiLuot2[0].dangNoi !== false ||
  dsGiaiLuot2[1].dangNoi !== true ||
  dsGiaiLuot2[1].hanhDong !== 'bat_tay'
) {
  baoLoi('giaiTrangThaiNhanVatTrongCanh khong chuyen luot thoai/dongTac dung giua cac nhan vat');
}

const nhinKhanGia = tinhHuongNhinTuongTac(nvMauDoiThoai[0], nvMauDoiThoai, {
  loaiCanh: 'tuong_tac_khan_gia',
});
if (!nhinKhanGia.nhinThangOngKinh) {
  baoLoi('Canh loaiCanh="tuong_tac_khan_gia" phai bat nhinThangOngKinh = true');
}

// Kiem tra dong ho dem nguoc 3 giay + hop dap an & chia doi man hinh (src/canh/tuong_tac.ts)
const cauHoiMau = {
  cauHoi: 'Số 1729 đặc biệt ở điểm nào?',
  thoiGianDemNguocGiay: 3,
  batDauDemNguocFrame: 15,
  dapAn: 'Số nhỏ nhất viết được thành tổng 2 lập phương theo 2 cách!',
};
const ttTruoc = tinhTrangThaiCauHoiTuongTac(cauHoiMau, 5, 180, 30);
const ttGiay3 = tinhTrangThaiCauHoiTuongTac(cauHoiMau, 20, 180, 30);
const ttGiay1 = tinhTrangThaiCauHoiTuongTac(cauHoiMau, 95, 180, 30);
const ttDapAn = tinhTrangThaiCauHoiTuongTac(cauHoiMau, 110, 180, 30);
if (
  !ttTruoc.dangDocCauHoi ||
  !ttGiay3.dangDemNguoc ||
  ttGiay3.giayConLai !== 3 ||
  ttGiay1.giayConLai !== 1 ||
  !ttDapAn.daHienDapAn ||
  ttDapAn.giayConLai !== 0
) {
  baoLoi('tinhTrangThaiCauHoiTuongTac tinh sai trang thai dem nguoc 3 giay / hien dap an');
}

const nhomChiaDoi = chiaNhomNhanVatChiaDoi(nvMauDoiThoai);
if (nhomChiaDoi.benTrai.length !== 1 || nhomChiaDoi.benPhai.length !== 1) {
  baoLoi('chiaNhomNhanVatChiaDoi khong tach dung 2 nhan vat sang 2 nua man hinh');
}

for (const tepCanh of ['CanhTuongTacKhanGia.tsx', 'LopCauHoiTuongTac.tsx', 'CanhChiaDoiManHinh.tsx']) {
  if (!fs.existsSync(path.join(gocDuAn, 'src', 'canh', tepCanh))) {
    baoLoi(`Thieu tep canh moi v2.0: src/canh/${tepCanh}`);
  }
}

console.log(
  `[OK] v2.0 Buoc 2: 8 gocQuay + tuDongFocusNguoiNoi (1.2x-1.45x), 4 doTuoi x 5 tuThe, 6 dong tac tuong tac moi (tong ${LOAI_HANH_DONG_HOP_LE.length}), bieuCamTheoMoc, luotThoai[], dem nguoc 3s + dap an & chia_doi_man_hinh pass 100%.`,
);

// 5f. Kiem tra v2.0 Buoc 3: 22 boi canh (10 moi + 12 cu), 20 dao cu (9 ke chuyen moi), SinhVatVaMoiTruong & React.memo
const BOI_CANH_MOI_V20 = [
  'nha_co_phong_sinh',
  'cang_bien_tau_thuy',
  'phong_tro_bep_lua',
  'phong_benh_vien',
  'duong_pho_xe_co',
  'giang_duong_dai_hoc',
  'san_truong_co_dien',
  'phong_thi_nghiem_co',
  'khong_gian_vu_tru_toan',
  'lang_que_an_do_a_dong',
];
const DAO_CU_MOI_V20 = [
  'noi_em_be',
  'noi_sup',
  'phong_bi_thu_tay',
  'giuong_benh',
  'bien_so_xe',
  'tach_tra_nong',
  'tau_thuy',
  'ban_hoc_den_dau',
  'qua_dia_cau',
];

if (DANH_SACH_LOAI_BOI_CANH.length < 22) {
  baoLoi(`DANH_SACH_LOAI_BOI_CANH phai co it nhat 22 boi canh, hien co ${DANH_SACH_LOAI_BOI_CANH.length}`);
}
for (const bc of BOI_CANH_MOI_V20) {
  if (!DANH_SACH_LOAI_BOI_CANH.includes(bc)) {
    baoLoi(`DANH_SACH_LOAI_BOI_CANH thieu boi canh moi v2.0: ${bc}`);
  }
  if (!srcBoiCanh.includes(`case '${bc}'`)) {
    baoLoi(`BoiCanhHoatHinh.tsx thieu nhanh switch cho boi canh moi "${bc}"`);
  }
}

const pathBoiCanhMoi = path.join(gocDuAn, 'src', 'boicanh', 'BoiCanhMoi.tsx');
const pathSinhVat = path.join(gocDuAn, 'src', 'boicanh', 'SinhVatVaMoiTruong.tsx');
if (!fs.existsSync(pathBoiCanhMoi) || !fs.existsSync(pathSinhVat)) {
  baoLoi('Thieu tep src/boicanh/BoiCanhMoi.tsx hoac src/boicanh/SinhVatVaMoiTruong.tsx');
} else {
  const srcBoiCanhMoi = fs.readFileSync(pathBoiCanhMoi, 'utf8');
  const srcSinhVat = fs.readFileSync(pathSinhVat, 'utf8');
  if (!srcBoiCanhMoi.includes('React.memo') || !srcBoiCanh.includes('React.memo')) {
    baoLoi('Phai dung React.memo cho cac lop nen tinh trong BoiCanhHoatHinh.tsx va BoiCanhMoi.tsx');
  }
  for (const vt of DANH_SACH_LOAI_VAT_THE_XUNG_QUANH) {
    if (!srcSinhVat.includes(`case '${vt}'`)) {
      baoLoi(`SinhVatVaMoiTruong.tsx thieu nhanh switch cho vat the "${vt}"`);
    }
  }
}

if (DANH_SACH_LOAI_DAO_CU.length < 20) {
  baoLoi(`DANH_SACH_LOAI_DAO_CU phai co it nhat 20 dao cu, hien co ${DANH_SACH_LOAI_DAO_CU.length}`);
}
for (const dc of DAO_CU_MOI_V20) {
  if (!DANH_SACH_LOAI_DAO_CU.includes(dc) || !srcDaoCu.includes(`case '${dc}'`)) {
    baoLoi(`DaoCu.tsx hoac kieu_dai.ts thieu dao cu ke chuyen moi "${dc}"`);
  }
}

// Kiem tra tinh tat dinh cua lop sinh vat & do vat moi truong (taxi 1729, qua lac, buom)
const vtPhoTaxi = giaiDanhSachVatTheXungQuanh('duong_pho_xe_co', 'nang_dep', undefined, '1729');
const taxiItem = vtPhoTaxi.find((v) => v.loai === 'xe_taxi_co');
if (!taxiItem || taxiItem.bienSoXe !== '1729') {
  baoLoi('giaiDanhSachVatTheXungQuanh cho duong_pho_xe_co phai co xe_taxi_co voi bienSoXe="1729"');
}
const vtBenhVien = layVatTheMacDinhChoBoiCanh('phong_benh_vien', 'tuyet_roi');
if (!vtBenhVien.some((v) => v.loai === 'tuyet_cua_so')) {
  baoLoi('phong_benh_vien phai tu dong gan tuyet_cua_so');
}
if (
  JSON.stringify(tinhViTriTaxiCo(45, 340, 3.1)) !== JSON.stringify(tinhViTriTaxiCo(45, 340, 3.1)) ||
  tinhGocQuaLac(30) !== tinhGocQuaLac(30) ||
  JSON.stringify(tinhBuomBay(24, 520, 610, 2)) !== JSON.stringify(tinhBuomBay(24, 520, 610, 2))
) {
  baoLoi('Ham chuyen dong trong moi_truong_logic.ts khong tat dinh');
}
// Kiem tra MinhHoaToan nhan mang buoc[] tu JSON
if (
  layDanhSachBuocSuyLuan({ buoc: ['1729 = 1³ + 12³', '1729 = 9³ + 10³'] }).length !== 2 ||
  coDuLieuMinhHoaHopLe({
    loai: 'chuoi_suy_luan',
    thamSo: { buoc: ['1729 = 1³ + 12³', '1729 = 9³ + 10³'] },
    mauNhanManh: '#38BDF8',
  }) !== true
) {
  baoLoi('minh_hoa_hop_le.ts khong ho tro danh sach buoc[] tu JSON');
}
console.log(
  `[OK] v2.0 Buoc 3: ${DANH_SACH_LOAI_BOI_CANH.length} boi canh Parallax (10 moi + React.memo), ${DANH_SACH_LOAI_DAO_CU.length} dao cu (9 ke chuyen moi), ${DANH_SACH_LOAI_VAT_THE_XUNG_QUANH.length} sinh vat/do vat moi truong tat dinh & MinhHoaToan tham so hoa JSON pass 100%.`,
);

// 5g. Kiem tra 6 loi bo cuc / hien thi da sua: HUD ngoai camera, khu trung lap noi/giuong, bong bong thoai khong cat ..., 2 cot tuong tac, giang toan zoom 1.0x & chuyen canh slide phu kin
const cauThoaiTrungBinh =
  'Không đâu Hardy! Đó là số nhỏ nhất bằng tổng hai lập phương theo hai cách khác nhau!';
const cacDongBongBong = chiaDongBongBong(cauThoaiTrungBinh);
if (
  cacDongBongBong.length < 2 ||
  cacDongBongBong.join(' ') !== cauThoaiTrungBinh ||
  cacDongBongBong.some((d) => d.includes('…') || d.includes('...'))
) {
  baoLoi(
    `chiaDongBongBong phai giu tron ven loi thoai va KHONG cat bang ... (nhan: ${JSON.stringify(cacDongBongBong)})`,
  );
}
if (
  coAnNoiNenPhongSinh([{ id: 'r', x: 960, y: 788, huong: 'phai', doTuoi: 'so_sinh', hanhDong: 'dung_tho', bieuCam: 'vui_tuoi' }], []) !== true ||
  coAnNoiNenPhongSinh([], [{ loai: 'noi_em_be', x: 1200, y: 760 }]) !== true ||
  coAnNoiNenPhongSinh([], []) !== false ||
  coAnGiuongBenhNen([{ id: 'r', x: 1280, y: 785, huong: 'trai', tuThe: 'nam_giuong', hanhDong: 'dung_tho', bieuCam: 'vui_tuoi' }], []) !== true ||
  coAnGiuongBenhNen([], []) !== false ||
  locDaoCuKhongTrungLap(
    [{ loai: 'giuong_benh', x: 1300, y: 770 }, { loai: 'tach_tra_nong', x: 1060, y: 675 }],
    [{ id: 'r', x: 1280, y: 785, huong: 'trai', tuThe: 'nam_giuong', hanhDong: 'dung_tho', bieuCam: 'vui_tuoi' }],
  ).length !== 1
) {
  baoLoi('Logic khu trung lap noi em be / giuong benh hoat dong chua dung');
}
if (!srcMayQuay.includes('HUD_TOP_SAFE = 76') || !srcMayQuay.includes('HUD_BOTTOM_SAFE = 150')) {
  baoLoi('MayQuayDong.tsx phai khai bao HUD_TOP_SAFE = 76 va HUD_BOTTOM_SAFE = 150 tach khoi transform');
}
const srcGiangToan = fs.readFileSync(path.join(gocDuAn, 'src', 'canh', 'CanhGiaiThichToan.tsx'), 'utf8');
if (!srcGiangToan.includes('doPhong: 1')) {
  baoLoi('CanhGiaiThichToan.tsx phai khoa zoom camera o 1.0x (doPhong: 1)');
}
console.log(
  '[OK] Kiem dinh 6 sua loi hien thi: HUD ngoai zoom (>=76px/150px), khu trung lap noi/giuong, bong bong thoai tron ven khong "...", tuong tac 2 cot, giang Toan zoom 1.0x & chuyen canh phu kin.',
);

// 5h. Kiem dinh nang cap v2.5 Buoc 1 (6 nhom sua loi sau dot chay that tap Georg Cantor)
// 1. xe_taxi_co KHONG hardcode bien so "1729" khi JSON khong truyen bienSoXe
const vtPhoKhongBienSo = giaiDanhSachVatTheXungQuanh('duong_pho_xe_co', 'nang_dep', undefined, undefined);
const taxiMacDinh = vtPhoKhongBienSo.find((v) => v.loai === 'xe_taxi_co');
if (!taxiMacDinh || taxiMacDinh.bienSoXe !== undefined) {
  baoLoi(`xe_taxi_co KHONG duoc hardcode bienSoXe khi khong truyen (nhan: ${JSON.stringify(taxiMacDinh)})`);
}
const srcSinhVatV25 = fs.readFileSync(path.join(gocDuAn, 'src', 'boicanh', 'SinhVatVaMoiTruong.tsx'), 'utf8');
if (srcSinhVatV25.includes("'1729'") || srcSinhVatV25.includes('"1729"')) {
  baoLoi('SinhVatVaMoiTruong.tsx KHONG duoc hardcode bien so "1729"');
}
if (!srcSinhVatV25.includes('clipPath')) {
  baoLoi('SinhVatVaMoiTruong.tsx phai dung SVG clipPath de chan tuyet_cua_so roi trong phong');
}

// 2. Rang buoc moi truong theo phong kin / vu tru & khung cua so tuyet
const locGiangDuong = locVatTheHopLeTheoBoiCanh('giang_duong_dai_hoc', [
  { loai: 'la_vang_gio', soLuong: 6 },
  { loai: 'dong_ho_qua_lac', x: 1680, y: 220 },
]);
if (locGiangDuong.some((v) => v.loai === 'la_vang_gio') || locGiangDuong.length !== 1) {
  baoLoi('locVatTheHopLeTheoBoiCanh phai cam la_vang_gio trong giang_duong_dai_hoc');
}
const locVuTru = locVatTheHopLeTheoBoiCanh('khong_gian_vu_tru_toan', [
  { loai: 'ngon_nen_den_dau', x: 400, y: 500 },
  { loai: 'la_vang_gio', soLuong: 4 },
]);
if (locVuTru.length !== 0) {
  baoLoi('locVatTheHopLeTheoBoiCanh phai cam ngon_nen_den_dau va la_vang_gio trong khong_gian_vu_tru_toan');
}
const cuaSoBepLua = layKhungCuaSoChoBoiCanh('phong_tro_bep_lua');
const cuaSoBenhVien = layKhungCuaSoChoBoiCanh('phong_benh_vien');
if (!cuaSoBepLua || !cuaSoBenhVien) {
  baoLoi('layKhungCuaSoChoBoiCanh phai tra ve khung cua so cho phong_tro_bep_lua va phong_benh_vien');
}
if (
  coHienNoiTrongPhongSinh([{ id: 'c', x: 760, y: 810, huong: 'phai', doTuoi: 'gia', hanhDong: 'dung_tho', bieuCam: 'vui_tuoi' }], []) !== false ||
  coHienNoiTrongPhongSinh([{ id: 'c', x: 760, y: 810, huong: 'phai', doTuoi: 'so_sinh', hanhDong: 'dung_tho', bieuCam: 'vui_tuoi' }], []) !== true
) {
  baoLoi('coHienNoiTrongPhongSinh chi duoc tra ve true khi co so_sinh hoac dao cu noi_em_be');
}

// 3. Cam "GOC BINH LUAN" tren giang_toan / dong_thoi_gian + timeline khong cat giua tu + 3 loai MinhHoaToan moi
const loiBinhMau = { noiDung: 'Bình luận vui', viTri: 'goc_phai' };
if (
  coHienKhungLoiBinh('giai_thich_toan', 'giang_toan', loiBinhMau) !== false ||
  coHienKhungLoiBinh('dong_thoi_gian', 'chuyen_canh_lich_su', loiBinhMau) !== false ||
  coHienKhungLoiBinh('ke_chuyen', 'giang_toan', loiBinhMau) !== false ||
  coHienKhungLoiBinh('ke_chuyen', 'ke_chuyen', loiBinhMau) !== true
) {
  baoLoi('coHienKhungLoiBinh phai chan tren giai_thich_toan, dong_thoi_gian va loaiCanh=giang_toan');
}
const srcTimelineV25 = fs.readFileSync(path.join(gocDuAn, 'src', 'canh', 'CanhDongThoiGian.tsx'), 'utf8');
if (srcTimelineV25.includes('KhungLoiBinhHaiHuoc') || srcGiangToan.includes('KhungLoiBinhHaiHuoc')) {
  baoLoi('CanhDongThoiGian.tsx va CanhGiaiThichToan.tsx KHONG duoc render KhungLoiBinhHaiHuoc');
}
const moTaTimelineDai = 'Cuộc tranh luận nảy lửa với Leopold Kronecker về nền tảng tập hợp vô hạn kéo dài nhiều năm';
const wrapTimeline = chiaDongMoTaTimeline(moTaTimelineDai, 4);
if (
  wrapTimeline.dong.length > 4 ||
  wrapTimeline.dong.join(' ') !== moTaTimelineDai
) {
  baoLoi(`chiaDongMoTaTimeline phai gon <= 4 dong va giu nguyen tung tu (nhan: ${JSON.stringify(wrapTimeline)})`);
}
for (const loaiMhMoi of ['so_do_anh_xa', 'luoi_duong_cheo', 'bieu_do_cot']) {
  if (!DANH_SACH_LOAI_MINH_HOA_TOAN.includes(loaiMhMoi)) {
    baoLoi(`DANH_SACH_LOAI_MINH_HOA_TOAN thieu loai truc quan moi: ${loaiMhMoi}`);
  }
}
if (
  !coDuLieuMinhHoaHopLe({
    loai: 'so_do_anh_xa',
    thamSo: { cotTrai: ['1', '2', '3'], cotPhai: ['2', '4', '6'] },
    mauNhanManh: '#FACC15',
  }) ||
  !coDuLieuMinhHoaHopLe({
    loai: 'luoi_duong_cheo',
    thamSo: { hang: ['0.141...', '0.333...', '0.718...'] },
    mauNhanManh: '#FACC15',
  }) ||
  !coDuLieuMinhHoaHopLe({
    loai: 'bieu_do_cot',
    thamSo: { nhan: ['N', 'R'], giaTri: [20, 95] },
    mauNhanManh: '#FACC15',
  })
) {
  baoLoi('coDuLieuMinhHoaHopLe phai chap nhan so_do_anh_xa, luoi_duong_cheo va bieu_do_cot');
}
const srcMinhHoaV25 = fs.readFileSync(path.join(gocDuAn, 'src', 'daocu', 'MinhHoaToan.tsx'), 'utf8');
for (const tenComp of ['SoDoAnhXaSvg', 'LuoiDuongCheoSvg', 'BieuDoCotSvg']) {
  if (!srcMinhHoaV25.includes(tenComp)) {
    baoLoi(`MinhHoaToan.tsx thieu component truc quan ${tenComp}`);
  }
}

// 4. VFX bong_den tren dau (headY - 75), "Ua khoan da?!" khong de nguoi ngoi ban, khu trung nhanVatId, tuong tac >= 2.5s dap an
const nvNgoiBan = {
  id: 'cantor',
  x: 780,
  y: 805,
  huong: 'phai',
  tuThe: 'ngoi_ban',
  hanhDong: 'ngoi_doc_sach',
  bieuCam: 'tram_tu',
  dangNoi: true,
};
const headYCantor = tinhDauNhanVatY(nvNgoiBan, 1.25);
const posBongDen = tinhToaDoHieuUngAnToan(
  { loai: 'bong_den_nay_so', x: 780, y: 740, tuFrame: 10 },
  [nvNgoiBan],
  1.25,
);
// v4.0: bong den neo theo DINH TOC thuc te (khung xuong FK) + dem an toan >= 36px (day bong den gom quang sang)
const dauCantor = tinhViTriDauNhanVat(nvNgoiBan, 1.25, 30);
if (posBongDen.y >= headYCantor || posBongDen.y + 40 * 1.2 > dauCantor.yDinhToc - DEM_AN_TOAN_VFX_PX + 0.5) {
  baoLoi(`bong_den_nay_so phai noi tren dinh toc + dem 36px (dinhToc=${dauCantor.yDinhToc.toFixed(1)}), nhan y=${posBongDen.y}`);
}
const posUaKhoanDa = tinhToaDoHieuUngAnToan(
  { loai: 'nhan_chu_hai_huoc', x: 780, y: 720, tuFrame: 10, chuHienThi: 'Ủa khoan đã?!' },
  [nvNgoiBan],
  1.25,
);
if (posUaKhoanDa.y > headYCantor - 40 && Math.abs(posUaKhoanDa.x - nvNgoiBan.x) < 160) {
  baoLoi(`nhan_chu_hai_huoc ("Ua khoan da?!") khong duoc de len than/mat nhan vat ngoi ban (nhan: ${JSON.stringify(posUaKhoanDa)})`);
}
const dsKhongTrung = khuTrungLapNhanVatTrongCanh([
  nvNgoiBan,
  { ...nvNgoiBan, x: 1200 },
  { ...nvNgoiBan, id: 'kronecker', x: 1280 },
]);
if (dsKhongTrung.length !== 2 || dsKhongTrung[0].id !== 'cantor' || dsKhongTrung[1].id !== 'kronecker') {
  baoLoi('khuTrungLapNhanVatTrongCanh phai loai bo cung 1 nhanVatId xuat hien 2 lan trong 1 canh');
}
const ttChat = tinhTrangThaiCauHoiTuongTac(
  {
    cauHoi: 'Tập nào lớn hơn?',
    thoiGianDemNguocGiay: 3,
    batDauDemNguocFrame: 30,
    hienDapAnTuFrame: 145, // co tinh dat qua sat cuoi canh 160 frame
    dapAn: 'Tập số thực R lớn hơn!',
  },
  150,
  160,
  30,
);
if (160 - ttChat.hienDapAnTuFrame < 75 || !ttChat.daHienDapAn) {
  baoLoi(`tuong_tac_khan_gia phai giu du it nhat 2.5s (75 frame) hien "DAP AN CHINH XAC" cuoi canh (hienDapAnTuFrame=${ttChat.hienDapAnTuFrame}/160)`);
}
console.log(
  '[OK] v2.5 Buoc 1: taxi khong hardcode 1729, clipPath cua so tuyet, cam la/nen lech boi canh, cam Goc Binh Luan tren Toan/Timeline, Timeline tu co khong cat tu, 3 so do Toan moi, VFX bong den headY-75, chong nhan doi nhan vat & dap an >=2.5s pass 100%.',
);

// 5i. Kiem dinh nang cap v3.0 Buoc 2: Kien truc Lai 2.5D (Trang phuc 2 sac do, 7 kieuToc, 4 coRau, bong tiep dat, dong bo anhSangMoiTruong, NenMinhHoaAI + Ken Burns)
const TRANG_PHUC_BAT_BUOC = [
  'ao_vest_co_dien',
  'ao_choang_hoc_gia',
  'ao_co_an_do',
  'ao_len_mua_dong',
  'ao_choang_hy_lap',
  'quan_phuc_co',
  'thuong_dan',
];
const KIEU_TOC_BAT_BUOC = [
  'gon_gang',
  'xoan_co_dien',
  'toc_bac_dai',
  'khan_quan',
  'mu_rong_vanh',
  'mu_noi',
  'hoi_hoi',
];
const CO_RAU_BAT_BUOC = ['khong', 'ria_mep', 'rau_quai_non', 'rau_bac_dai'];
const TAM_KHUNG_BAT_BUOC = ['toan_canh', 'ban_than', 'can_mat'];
const ANH_SANG_BAT_BUOC = ['nang_am', 'anh_nen', 'dem_lanh', 'trung_tinh', 'hoang_hon'];

for (const tp of TRANG_PHUC_BAT_BUOC) {
  if (!DANH_SACH_TRANG_PHUC.includes(tp)) {
    baoLoi(`DANH_SACH_TRANG_PHUC thieu "${tp}"`);
  }
}
for (const kt of KIEU_TOC_BAT_BUOC) {
  if (!DANH_SACH_KIEU_TOC.includes(kt)) {
    baoLoi(`DANH_SACH_KIEU_TOC thieu "${kt}"`);
  }
}
for (const cr of CO_RAU_BAT_BUOC) {
  if (!DANH_SACH_CO_RAU.includes(cr)) {
    baoLoi(`DANH_SACH_CO_RAU thieu "${cr}"`);
  }
}
for (const tk of TAM_KHUNG_BAT_BUOC) {
  if (!DANH_SACH_TAM_KHUNG.includes(tk)) {
    baoLoi(`DANH_SACH_TAM_KHUNG thieu "${tk}"`);
  }
}
for (const asLoai of ANH_SANG_BAT_BUOC) {
  if (!DANH_SACH_LOAI_ANH_SANG.includes(asLoai)) {
    baoLoi(`DANH_SACH_LOAI_ANH_SANG thieu "${asLoai}"`);
  }
}
if (MAU_MUC_TRUYEN_TRANH !== '#1A1A1A') {
  baoLoi(`MAU_MUC_TRUYEN_TRANH phai la #1A1A1A (nhan: ${MAU_MUC_TRUYEN_TRANH})`);
}

// Kiem tra giaiTrangPhucHieuLuc (tuong thich nguoc + 2 sac do cel-shading)
const htHyLap = giaiTrangPhucHieuLuc(
  { id: 'pyth', ten: 'Pythagoras', mauThan: '#1E293B', mauChuDao: '#2563EB', phuKien: 'vong_nguyet_que' },
  { id: 'pyth', x: 700, y: 810, huong: 'phai', hanhDong: 'dung_tho', bieuCam: 'binh_thuong' },
);
const htAnDo = giaiTrangPhucHieuLuc(
  { id: 'ram', ten: 'Ramanujan', mauThan: '#1E293B', mauChuDao: '#2563EB', phuKien: 'khong', trangPhuc: 'ao_co_an_do', kieuToc: 'gon_gang', coRau: 'ria_mep', mauAo: '#D97706' },
  { id: 'ram', x: 700, y: 810, huong: 'phai', hanhDong: 'dung_tho', bieuCam: 'vui_tuoi', tamKhung: 'ban_than' },
);
if (
  htHyLap.trangPhuc !== 'ao_choang_hy_lap' ||
  htAnDo.trangPhuc !== 'ao_co_an_do' ||
  htAnDo.kieuToc !== 'gon_gang' ||
  htAnDo.coRau !== 'ria_mep' ||
  htAnDo.mauAoChinh !== '#D97706' ||
  htAnDo.mauAoBong === htAnDo.mauAoChinh ||
  lamToiMauHex('#2563EB') === '#2563EB' ||
  lamSangMauHex('#2563EB') === '#2563EB'
) {
  baoLoi('giaiTrangPhucHieuLuc hoac ham cel-shading 2 sac do hoat dong chua dung');
}

// Kiem tra dong bo anhSangMoiTruong (do mo 0.08..0.22, khong filter nang)
const asTrong = tinhThamSoAnhSangNhanVat(undefined);
if (asTrong.coPhuMau !== false || asTrong.doMoPhu !== 0) {
  baoLoi('tinhThamSoAnhSangNhanVat(undefined) phai tra ve coPhuMau=false, doMoPhu=0');
}
for (const loaiAs of ANH_SANG_BAT_BUOC) {
  const ts = tinhThamSoAnhSangNhanVat({ mauAm: '#E8A24A', doToi: 0.6, loaiAnhSang: loaiAs });
  if (!ts.coPhuMau || ts.doMoPhu < 0.08 || ts.doMoPhu > 0.22 || !Number.isFinite(ts.doMoToi)) {
    baoLoi(`tinhThamSoAnhSangNhanVat("${loaiAs}") doMoPhu=${ts.doMoPhu} nam ngoai [0.08..0.22]`);
  }
}

// Kiem tra bong tiep dat (co gian theo nhay & buoc di) va tamKhung
const bongDung = tinhBongTiepDat(0, 'truong_thanh', 'dung', 10);
const bongBuoc = tinhBongTiepDat(0, 'truong_thanh', 'dung', 60);
const bongNhay = tinhBongTiepDat(85, 'truong_thanh', 'dung', 10);
if (!(bongBuoc.rx > bongDung.rx && bongNhay.rx < bongDung.rx && bongNhay.opacity < bongDung.opacity)) {
  baoLoi('tinhBongTiepDat khong co gian dung khi buoc di / bat nhay');
}
const tkToan = tinhTiLeTamKhung('toan_canh');
const tkBan = tinhTiLeTamKhung('ban_than');
const tkCan = tinhTiLeTamKhung('can_mat');
if (!(tkToan.heSoTiLe === 1 && tkBan.heSoTiLe > tkToan.heSoTiLe && tkCan.heSoTiLe > tkBan.heSoTiLe)) {
  baoLoi('tinhTiLeTamKhung khong tang dan theo toan_canh < ban_than < can_mat');
}

// Kiem tra NenMinhHoaAI: Ken Burns tat dinh, khong lo vien den & lop khong khi dung theo loaiAnhSang
for (const dacTa of [false, true]) {
  for (const fr of [0, 30, 90, 180]) {
    const kb1 = tinhKenBurnsNenAI(fr, 180, 'boi_canh/demo/bc_01.jpg', { panX: 45, panY: -20, zoom: 1.2 }, dacTa);
    const kb2 = tinhKenBurnsNenAI(fr, 180, 'boi_canh/demo/bc_01.jpg', { panX: 45, panY: -20, zoom: 1.2 }, dacTa);
    if (JSON.stringify(kb1) !== JSON.stringify(kb2)) {
      baoLoi(`tinhKenBurnsNenAI(frame=${fr}, dacTa=${dacTa}) khong tat dinh`);
      break;
    }
    const maxTx = 960 * (kb1.scale - 1) + 0.1;
    const maxTy = 540 * (kb1.scale - 1) + 0.1;
    if (!Number.isFinite(kb1.scale) || Math.abs(kb1.tx) > maxTx || Math.abs(kb1.ty) > maxTy) {
      baoLoi(`tinhKenBurnsNenAI(frame=${fr}, dacTa=${dacTa}) vuot bien khung (lo vien den): ${JSON.stringify(kb1)}`);
      break;
    }
  }
}
const kkNang = tinhLopKhongKhiNenAI({ mauAm: '#F4D99B', doToi: 0.2, loaiAnhSang: 'nang_am' }, 'nang_dep', 'bo_bien_hy_lap', false);
const kkNen = tinhLopKhongKhiNenAI({ mauAm: '#E8A24A', doToi: 0.72, loaiAnhSang: 'anh_nen' }, 'khong', 'thu_vien_co_dien', false);
const kkDem = tinhLopKhongKhiNenAI({ mauAm: '#3B5284', doToi: 0.8, loaiAnhSang: 'dem_lanh' }, 'ban_dem', 'bau_troi_dem_vu_tru', false);
const kkDacTa = tinhLopKhongKhiNenAI({ mauAm: '#F4D99B', doToi: 0.3, loaiAnhSang: 'nang_am' }, 'nang_dep', 'bo_bien_hy_lap', true);
if (
  !kkNang.coLuongNangXien ||
  !kkNang.coMayChimNgoaiTroi ||
  !kkNen.coAnhNenNhapNhay ||
  kkNen.coMayChimNgoaiTroi ||
  !kkDem.coSuongDem ||
  kkDacTa.coMayChimNgoaiTroi ||
  !kkDacTa.coBuiSang
) {
  baoLoi('tinhLopKhongKhiNenAI bat/tat lop khong khi chua khop loaiAnhSang/boiCanh/laKhungTranhDacTa');
}

// Kiem tra file NenMinhHoaAI.tsx, TrangPhucVaToc.tsx & tich hop trong BoiCanhHoatHinh.tsx
const pathNenAI = path.join(gocDuAn, 'src', 'boicanh', 'NenMinhHoaAI.tsx');
const pathTrangPhuc = path.join(gocDuAn, 'src', 'nhanvat', 'TrangPhucVaToc.tsx');
if (!fs.existsSync(pathNenAI) || !fs.existsSync(pathTrangPhuc)) {
  baoLoi('Thieu tep v3.0: src/boicanh/NenMinhHoaAI.tsx hoac src/nhanvat/TrangPhucVaToc.tsx');
} else {
  const srcNenAI = fs.readFileSync(pathNenAI, 'utf8');
  const srcTrangPhuc = fs.readFileSync(pathTrangPhuc, 'utf8');
  if (!srcNenAI.includes('<Img') || !srcNenAI.includes('staticFile(') || !srcNenAI.includes('radialGradient')) {
    baoLoi('NenMinhHoaAI.tsx phai dung <Img src={staticFile(...)} /> va radialGradient phang');
  }
  if (!srcBoiCanh.includes('NenMinhHoaAI') || !srcBoiCanh.includes('anhBoiCanh')) {
    baoLoi('BoiCanhHoatHinh.tsx chua tich hop NenMinhHoaAI khi canh co anhBoiCanh');
  }
  for (const tp of TRANG_PHUC_BAT_BUOC) {
    if (!srcTrangPhuc.includes(`case '${tp}'`)) {
      baoLoi(`TrangPhucVaToc.tsx thieu nhanh ve trang phuc "${tp}"`);
    }
  }
  for (const kt of KIEU_TOC_BAT_BUOC) {
    if (!srcTrangPhuc.includes(`case '${kt}'`)) {
      baoLoi(`TrangPhucVaToc.tsx thieu nhanh ve kieu toc "${kt}"`);
    }
  }
  for (const cr of CO_RAU_BAT_BUOC.filter((x) => x !== 'khong')) {
    if (!srcTrangPhuc.includes(`case '${cr}'`)) {
      baoLoi(`TrangPhucVaToc.tsx thieu nhanh ve rau "${cr}"`);
    }
  }
}
console.log(
  `[OK] v3.0 Buoc 2 (Lai 2.5D): ${TRANG_PHUC_BAT_BUOC.length} trangPhuc 2 sac do, ${KIEU_TOC_BAT_BUOC.length} kieuToc, ${CO_RAU_BAT_BUOC.length} coRau, bong tiep dat, dong bo anhSangMoiTruong (0.08-0.22), NenMinhHoaAI Ken Burns + khong khi tat dinh pass 100%.`,
);

// 5j. Kiem dinh nang cap v3.0 Buoc 3: Clean Cinema UI, 4 goc can mat & Shot-Reverse-Shot, BongBongChat 4 kieu & 6 VFX hai neo quanh dau
// 1. Clean Cinema UI: bo thanh tien do co dinh, bo hop GOC BINH LUAN co dinh, TheTenHoi 2.8s & phu de tu an khi trung bong bong
const srcVideoDaiV3 = fs.readFileSync(path.join(gocDuAn, 'src', 'VideoDai.tsx'), 'utf8');
const srcLoiBinhV3 = fs.readFileSync(path.join(gocDuAn, 'src', 'canh', 'KhungLoiBinhHaiHuoc.tsx'), 'utf8');
if (srcVideoDaiV3.includes('Thanh tien do chuong') || !srcVideoDaiV3.includes('<TheTenHoi') || !srcVideoDaiV3.includes('coAnPhuDeTrungBongBong')) {
  baoLoi('VideoDai.tsx phai go thanh tien do co dinh, gan TheTenHoi 2.8s va tu an phu de trung bong bong');
}
if (srcLoiBinhV3.includes('Góc bình luận')) {
  baoLoi('KhungLoiBinhHaiHuoc.tsx phai go bo hop "Góc bình luận" co dinh o goc phai');
}
const thHoi0 = tinhTrangThaiTheTenHoi(0, 30);
const thHoiGiua = tinhTrangThaiTheTenHoi(40, 30);
const thHoiHet = tinhTrangThaiTheTenHoi(Math.round(THOI_LUONG_THE_TEN_HOI_GIAY * 30), 30);
if (!thHoi0.dangHien || thHoiGiua.opacity !== 1 || thHoiHet.dangHien !== false || thHoiHet.opacity !== 0) {
  baoLoi(`tinhTrangThaiTheTenHoi sai moc 2.8s (f40=${JSON.stringify(thHoiGiua)}, f84=${JSON.stringify(thHoiHet)})`);
}
const anTrungLuot = coAnPhuDeTrungBongBong(
  { nhanVat: nvMauDoiThoai, luotThoai: luotThoaiMau },
  20,
  'Hardy: Thư này chứa công thức rất kỳ lạ!',
);
const hienDanChuyen = coAnPhuDeTrungBongBong(
  { nhanVat: nvMauDoiThoai },
  20,
  'Năm 1913, một bức thư chín trang vượt đại dương đến Cambridge.',
);
if (anTrungLuot !== true || hienDanChuyen !== false) {
  baoLoi('coAnPhuDeTrungBongBong phai an phu de trung bong bong va giu nguyen loi dan chuyen');
}

// 2. 4 goc quay can mat & Shot-Reverse-Shot (dao_goc_can_mat)
const GOC_CAN_MAT_V30 = ['can_mat_trai', 'can_mat_phai', 'can_mat_kich_tinh', 'dao_goc_can_mat'];
for (const gq of GOC_CAN_MAT_V30) {
  if (!DANH_SACH_GOC_QUAY.includes(gq)) {
    baoLoi(`DANH_SACH_GOC_QUAY thieu goc quay v3.0 "${gq}"`);
  }
  for (const f of [0, 20, 45, 90]) {
    const cam = tinhBienDoiCamera(f, 120, undefined, nvMauDoiThoai, { gocQuay: gq }, luotThoaiMau);
    const maxPanX = 960 * Math.max(0, cam.zoom - 1) + 0.5;
    const maxPanY = 540 * Math.max(0, cam.zoom - 1) + 0.5;
    if (!Number.isFinite(cam.zoom) || Math.abs(cam.panX) > maxPanX || Math.abs(cam.panY) > maxPanY) {
      baoLoi(`Goc quay v3.0 "${gq}" frame=${f} vuot bien khung (lo vien den): ${JSON.stringify(cam)}`);
      break;
    }
  }
}
const camCmTrai = tinhBienDoiCamera(40, 120, undefined, nvMauDoiThoai, { gocQuay: 'can_mat_trai' });
const camCmPhai = tinhBienDoiCamera(40, 120, undefined, nvMauDoiThoai, { gocQuay: 'can_mat_phai' });
const camKichTinh = tinhBienDoiCamera(14, 120, undefined, nvMauDoiThoai, { gocQuay: 'can_mat_kich_tinh' });
const camDaoA = tinhBienDoiCamera(30, 120, undefined, nvMauDoiThoai, { gocQuay: 'dao_goc_can_mat' }, luotThoaiMau);
const camDaoB = tinhBienDoiCamera(90, 120, undefined, nvMauDoiThoai, { gocQuay: 'dao_goc_can_mat' }, luotThoaiMau);
if (
  camCmTrai.zoom < 1.85 ||
  camCmTrai.zoom > 2.15 ||
  camCmTrai.panX <= 0 ||
  camCmPhai.zoom < 1.85 ||
  camCmPhai.zoom > 2.15 ||
  camCmPhai.panX >= 0
) {
  baoLoi(`can_mat_trai/phai khong dat zoom 1.85x-2.1x & khoa 1/3 (trai=${JSON.stringify(camCmTrai)}, phai=${JSON.stringify(camCmPhai)})`);
}
if (camKichTinh.zoom < 2.05 || !camKichTinh.hienTiaTocDo) {
  baoLoi(`can_mat_kich_tinh phai zoom ~2.2x va bat hienTiaTocDo=true (nhan: ${JSON.stringify(camKichTinh)})`);
}
if (!(camDaoA.zoom >= 1.85 && camDaoB.zoom >= 1.85 && camDaoA.panX > 0 && camDaoB.panX < 0)) {
  baoLoi(`dao_goc_can_mat phai tu dong dao can mat A (panX>0) <-> B (panX<0) theo luotThoai[] (A=${JSON.stringify(camDaoA)}, B=${JSON.stringify(camDaoB)})`);
}

// 3. BongBongChat 4 kieu + tranh tran mep 1920x1080 & tranh che mat
const KIEU_BB_BAT_BUOC = ['thuong', 'quat_thao', 'suy_nghi', 'ca_khia'];
for (const kb of KIEU_BB_BAT_BUOC) {
  if (!DANH_SACH_KIEU_BONG_BONG.includes(kb)) {
    baoLoi(`DANH_SACH_KIEU_BONG_BONG thieu "${kb}"`);
  }
}
const pathBongBong = path.join(gocDuAn, 'src', 'canh', 'BongBongChat.tsx');
if (!fs.existsSync(pathBongBong)) {
  baoLoi('Thieu tep src/canh/BongBongChat.tsx');
} else {
  const srcBb = fs.readFileSync(pathBongBong, 'utf8');
  for (const kb of KIEU_BB_BAT_BUOC) {
    if (!srcBb.includes(kb)) {
      baoLoi(`BongBongChat.tsx thieu kieu "${kb}"`);
    }
  }
}
for (const wx of [120, 960, 1820]) {
  const bc = tinhBoCucBongBongChat({
    noiDung: 'Khoan đã, tại sao tập số thực lại lớn hơn tập số tự nhiên?!',
    kieu: 'quat_thao',
    nhanVatWorldX: wx,
    nhanVatWorldY: 800,
    tiLeNhanVat: 1.25,
    dauLocalX: 0,
    dauLocalY: -170,
    dir: wx > 1000 ? 1 : -1,
  });
  const nuaR = (bc.width / 2) * 1.25;
  if (bc.worldX - nuaR < 25 || bc.worldX + nuaR > 1895) {
    baoLoi(`tinhBoCucBongBongChat bi tran mep man hinh tai wx=${wx}: ${JSON.stringify(bc)}`);
  }
}

// 4. 6 hieu ung hai thi giac moi & neo chuan quanh dau (KHONG moc o bung)
const VFX_HAI_V30 = [
  'mo_hoi_lon',
  'khoi_boc_tai',
  'mat_xoan_oc',
  'cham_hoi_nay',
  'tia_toc_do',
  'bong_den_y_tuong',
];
const srcHieuUngV3 = fs.readFileSync(path.join(gocDuAn, 'src', 'vfx', 'HieuUngHoatHinh.tsx'), 'utf8');
const headYTest = tinhDauNhanVatY(nvMauDoiThoai[0], 1.25);
for (const loaiVfx of VFX_HAI_V30) {
  if (!DANH_SACH_LOAI_HIEU_UNG_HOAT_HINH.includes(loaiVfx)) {
    baoLoi(`DANH_SACH_LOAI_HIEU_UNG_HOAT_HINH thieu "${loaiVfx}"`);
  }
  if (!srcHieuUngV3.includes(`case '${loaiVfx}'`)) {
    baoLoi(`HieuUngHoatHinh.tsx thieu nhanh ve "${loaiVfx}"`);
  }
  if (!layDuongDanSfxNeuCoSan(loaiVfx)) {
    baoLoi(`BAN_DO_SFX_HIEU_UNG thieu anh xa cho "${loaiVfx}"`);
  }
  // Co tinh truyen y=760 (vung bung/chan) -> tinhToaDoHieuUngAnToan phai keo len quanh dau!
  const posVfx = tinhToaDoHieuUngAnToan(
    { loai: loaiVfx, x: nvMauDoiThoai[0].x, y: 760, tuFrame: 5, thoiLuong: 40 },
    nvMauDoiThoai,
    1.25,
  );
  if (posVfx.y > headYTest + 10) {
    baoLoi(`VFX hai "${loaiVfx}" bi moc thap o bung (y=${posVfx.y} > headY=${Math.round(headYTest)})`);
  }
}
console.log(
  '[OK] v3.0 Buoc 3 (Clean Cinema UI): bo thanh tien do & GOC BINH LUAN, TheTenHoi 2.8s, phu de vien manh tu an trung bong bong, 4 goc can mat & dao_goc_can_mat, BongBongChat 4 kieu & 6 VFX hai neo quanh dau pass 100%.',
);

// 5c. Kiem dinh v3.5: 4 nhac nen da cam xuc, 3 khung hinh ke chuyen moi, Mascot kenh, End-Screen 15s & Thumbnail anh AI
for (const bgmMood of ['vui_tuoi', 'bi_an', 'kich_tinh', 'tram_lang']) {
  if (!DANH_SACH_TAM_TRANG_NHAC.includes(bgmMood)) {
    baoLoi(`DANH_SACH_TAM_TRANG_NHAC thieu "${bgmMood}"`);
  }
  const bgmFile = path.join(gocDuAn, 'public', 'bgm', `${bgmMood}.mp3`);
  if (!fs.existsSync(bgmFile) || fs.statSync(bgmFile).size < 1024) {
    baoLoi(`Thieu file nhac nen v3.5 public/bgm/${bgmMood}.mp3`);
  }
}

for (const bcMoi of ['ban_do_hanh_trinh', 'bao_chi_co', 'phan_ung_cam']) {
  if (!DANH_SACH_LOAI_BO_CUC.includes(bcMoi)) {
    baoLoi(`DANH_SACH_LOAI_BO_CUC thieu boCuc v3.5 "${bcMoi}"`);
  }
}
for (const fileCanhMoi of ['CanhBanDoHanhTrinh.tsx', 'CanhBaoChiCo.tsx', 'CanhPhanUngCam.tsx']) {
  if (!fs.existsSync(path.join(gocDuAn, 'src', 'canh', fileCanhMoi))) {
    baoLoi(`Thieu component v3.5 src/canh/${fileCanhMoi}`);
  }
}
if (DANH_SACH_PHUONG_TIEN_HANH_TRINH.length !== 4 || DANH_SACH_KIEU_PHAN_UNG_CAM.length !== 4) {
  baoLoi('Enum PHUONG_TIEN_HANH_TRINH va KIEU_PHAN_UNG_CAM phai co du 4 gia tri');
}

// Kiem tra toan hoc tat dinh cua 3 canh moi
const ht0 = tinhTrangThaiHanhTrinh(0, 120);
const htMid = tinhTrangThaiHanhTrinh(60, 120);
const htEnd = tinhTrangThaiHanhTrinh(115, 120);
if (
  ht0.tienDo !== 0 ||
  !(htMid.tienDo > 0.3 && htMid.tienDo < 0.7) ||
  htEnd.tienDo !== 1 ||
  !htEnd.daDenNoi ||
  Math.abs(ht0.viTri.x - TOA_DO_BAN_DO_MAC_DINH.p0.x) > 1 ||
  Math.abs(htEnd.viTri.x - TOA_DO_BAN_DO_MAC_DINH.p2.x) > 1
) {
  baoLoi(`tinhTrangThaiHanhTrinh sai quy dao Bezier: f0=${JSON.stringify(ht0)}, f115=${JSON.stringify(htEnd)}`);
}

const bao0 = tinhBienDoiBaoChiCo(0, 90);
const bao30 = tinhBienDoiBaoChiCo(30, 90);
if (bao0.scale >= 0.5 || bao0.xoayDeg >= -180 || bao30.scale < 1.0 || !bao30.hienTieuDePhu) {
  baoLoi(`tinhBienDoiBaoChiCo sai hieu ung xoay phong: f0=${JSON.stringify(bao0)}, f30=${JSON.stringify(bao30)}`);
}

const pu10 = tinhTrangThaiPhanUngCam(10, 60);
const pu30 = tinhTrangThaiPhanUngCam(30, 60);
if (pu10.zoom < 1.9 || !pu10.hienTemChu || pu30.nhapTraTienDo <= 0.8) {
  baoLoi(`tinhTrangThaiPhanUngCam sai trang thai can mat: f10=${JSON.stringify(pu10)}, f30=${JSON.stringify(pu30)}`);
}

// Kiem tra Mascot kenh, End-Screen 2 khung & Thumbnail uu tien anhBoiCanh AI
const mascotDefault = layHoSoMascotKenh();
const mascotCustom = layHoSoMascotKenh({ ten: 'Thầy Beta', mauAo: '#16A34A' });
const mascotTat = layHoSoMascotKenh({ batMascot: false });
if (
  !mascotDefault ||
  mascotDefault.id !== ID_MASCOT_KENH ||
  mascotDefault.ten !== MASCOT_KENH_MAC_DINH.ten ||
  mascotCustom?.ten !== 'Thầy Beta' ||
  mascotCustom?.mauAo !== '#16A34A' ||
  mascotTat !== null
) {
  baoLoi('layHoSoMascotKenh khong dung hop dong tuy chinh/tat Mascot');
}
const { khungTrai, khungPhai, vungMascotGiua } = VUNG_END_SCREEN_YOUTUBE;
if (
  khungTrai.x + khungTrai.width >= vungMascotGiua.x - 200 ||
  khungPhai.x <= vungMascotGiua.x + 200 ||
  khungTrai.y + khungTrai.height > 850
) {
  baoLoi('VUNG_END_SCREEN_YOUTUBE bi de len vung Mascot giua hoac vung phu de day');
}
const srcCanhKetV35 = fs.readFileSync(path.join(gocDuAn, 'src', 'canh', 'CanhKet.tsx'), 'utf8');
const srcThumbV35 = fs.readFileSync(path.join(gocDuAn, 'src', 'Thumbnail.tsx'), 'utf8');
if (!srcCanhKetV35.includes('VUNG_END_SCREEN_YOUTUBE') || !srcCanhKetV35.includes('khungTrai')) {
  baoLoi('CanhKet.tsx phai hien thi 2 khung YouTube End-Screen 15s cuoi');
}
if (!srcThumbV35.includes('anhBoiCanh') || !srcThumbV35.includes('staticFile(')) {
  baoLoi('Thumbnail.tsx phai uu tien anhBoiCanh AI lam phong nen khi co');
}
console.log(
  '[OK] v3.5 Ke Chuyen Dien Anh: 4 nhac nen da cam xuc, 3 canh moi (BanDo/BaoChi/PhanUngCam), Mascot kenh, End-Screen 2 khung & Thumbnail anh AI pass 100%.',
);

// 5k. Kiem dinh nang cap v3.6: khoa nhep mieng dan_chuyen vs doi_thoai, 4 co canh + punch-in 6f + shot_reverse_shot, safe padding >=14%, phong_giam_co, bao co co dau, loc coc ca phe & End-Screen Story Math
if (
  !DANH_SACH_LOAI_BOI_CANH.includes('phong_giam_co') ||
  DANH_SACH_LOAI_BOI_CANH.length < 23 ||
  !DANH_SACH_GOC_QUAY.includes('shot_reverse_shot') ||
  DANH_SACH_KIEU_PHAT_NGON.length !== 3 ||
  !DANH_SACH_KIEU_PHAT_NGON.includes('noi_tam') ||
  DANH_SACH_CAM_XUC_GIONG.length !== 7
) {
  baoLoi('kieu_dai.ts thieu enum v3.6 (phong_giam_co / shot_reverse_shot / kieuPhatNgon / camXucGiong)');
}
if (!srcBoiCanh.includes("case 'phong_giam_co'")) {
  baoLoi('BoiCanhHoatHinh.tsx thieu nhanh switch cho phong_giam_co');
}

// 1. Khoa cung dangNoi=false cho nhan vat lich su khi kieuPhatNgon='dan_chuyen', chi cho Mascot Pi nhep mieng
const nvGaloisDanChuyen = [
  { id: 'galois', x: 640, y: 810, huong: 'phai', hanhDong: 'dung_tho', bieuCam: 'tram_tu', dangNoi: true, bongBongThoai: 'Khong duoc hien!' },
  { id: 'poisson', x: 1280, y: 810, huong: 'trai', hanhDong: 'dung_tho', bieuCam: 'can_loi_mat_do', dangNoi: true },
];
const kqDanChuyenLichSu = giaiTrangThaiNhanVatTrongCanh(
  { nhanVat: nvGaloisDanChuyen, kieuPhatNgon: 'dan_chuyen', boCuc: 'ke_chuyen' },
  30,
  120,
);
if (
  kqDanChuyenLichSu.some((n) => n.dangNoi === true || n.bongBongThoai !== undefined) ||
  xacDinhKieuPhatNgon({ boCuc: 'ke_chuyen' }) !== 'dan_chuyen'
) {
  baoLoi(`v3.6 dan_chuyen phai khoa cung dangNoi=false cho nhan vat lich su (nhan: ${JSON.stringify(kqDanChuyenLichSu)})`);
}
const kqDanChuyenMascot = giaiTrangThaiNhanVatTrongCanh(
  {
    nhanVat: [
      { id: ID_MASCOT_KENH, x: 520, y: 810, huong: 'phai', hanhDong: 'chi_tro_giai_thich', bieuCam: 'vui_tuoi', dangNoi: true },
      { id: 'galois', x: 1240, y: 810, huong: 'trai', hanhDong: 'dung_tho', bieuCam: 'tram_tu', dangNoi: true },
    ],
    kieuPhatNgon: 'dan_chuyen',
  },
  25,
  120,
);
if (
  !laMascotDanChuyen(ID_MASCOT_KENH) ||
  kqDanChuyenMascot[0].dangNoi !== true ||
  kqDanChuyenMascot[1].dangNoi !== false
) {
  baoLoi('v3.6 dan_chuyen phai cho phep Mascot Giao Su Pi nhep mieng va van khoa nhan vat lich su');
}
const kqDoiThoaiKhoa = giaiTrangThaiNhanVatTrongCanh(
  {
    nhanVat: nvGaloisDanChuyen,
    kieuPhatNgon: 'doi_thoai',
    nguoiDangNoi: 'poisson',
    boCuc: 'doi_thoai',
  },
  30,
  120,
);
if (kqDoiThoaiKhoa[0].dangNoi !== false || kqDoiThoaiKhoa[1].dangNoi !== true) {
  baoLoi('v3.6 doi_thoai chi cho phep duy nhat nhan vat id === nguoiDangNoi nhep mieng');
}

// 2. 4 co canh dien anh (toan_canh 1.0->1.06, trung_canh 1.35, can_mat 1.75-1.95 + punch-in 6 frame spring, shot_reverse_shot 1.42) & doi co canh moi 3-5s
const camToan0 = tinhBienDoiCamera(0, 120, undefined, nvMauDoiThoai, { gocQuay: 'toan_canh' });
const camToanEnd = tinhBienDoiCamera(120, 120, undefined, nvMauDoiThoai, { gocQuay: 'toan_canh' });
const camTrung = tinhBienDoiCamera(30, 120, undefined, nvMauDoiThoai, { gocQuay: 'trung_canh' });
const camCanMatV36 = tinhBienDoiCamera(18, 120, undefined, nvMauDoiThoai, { gocQuay: 'can_mat' }, undefined, undefined, { punchSpring: 1 });
const camSrsA = tinhBienDoiCamera(30, 120, undefined, nvMauDoiThoai, { gocQuay: 'shot_reverse_shot' }, luotThoaiMau);
const camSrsB = tinhBienDoiCamera(90, 120, undefined, nvMauDoiThoai, { gocQuay: 'shot_reverse_shot' }, luotThoaiMau);
if (
  camToan0.zoom < 1.0 ||
  camToanEnd.zoom < 1.05 ||
  camToanEnd.zoom > 1.07 ||
  Math.abs(camTrung.zoom - 1.35) > 0.04 ||
  camCanMatV36.zoom < 1.75 ||
  camCanMatV36.zoom > 1.96 ||
  Math.abs(camSrsA.zoom - 1.42) > 0.04 ||
  Math.abs(camSrsB.zoom - 1.42) > 0.04 ||
  !(camSrsA.panX > 0 && camSrsB.panX < 0)
) {
  baoLoi(
    `v3.6 4 co canh dien anh chua dat nguong (toan=${camToan0.zoom}->${camToanEnd.zoom}, trung=${camTrung.zoom}, can_mat=${camCanMatV36.zoom}, srsA=${JSON.stringify(camSrsA)}, srsB=${JSON.stringify(camSrsB)})`,
  );
}
if (
  !(tinhLoXoPunchIn6Frame(0) < tinhLoXoPunchIn6Frame(3) && tinhLoXoPunchIn6Frame(6) >= 0.99) ||
  !srcMayQuay.includes('spring(')
) {
  baoLoi('v3.6 punch-in 6 frame bang spring() chua dung');
}
const nhipCanh = new Set([
  tinhCoCanhTheoNhip(10, 360).gocQuay,
  tinhCoCanhTheoNhip(130, 360).gocQuay,
  tinhCoCanhTheoNhip(250, 360).gocQuay,
]);
if (nhipCanh.size < 2) {
  baoLoi(`tinhCoCanhTheoNhip phai thay doi co canh linh hoat moi 3-5s (nhan: ${[...nhipCanh].join(',')})`);
}

// 3. Safe padding >= 14% trong CanhDoiThoai cho ten dai (Evariste Galois, Joseph Fourier, Simeon Denis Poisson)
if (SAFE_PADDING_NGANG_PX < Math.round(1920 * 0.14) || SAFE_X_MIN_DOITHOAI < 268 || SAFE_X_MAX_DOITHOAI > 1652) {
  baoLoi(`Safe padding ngang phai >= 14% (269px), nhan ${SAFE_PADDING_NGANG_PX}px`);
}
const banDoGalois = {
  galois: { id: 'galois', ten: 'Évariste Galois', mauThan: '#1A1A1A', mauChuDao: '#2563EB' },
  fourier: { id: 'fourier', ten: 'Joseph Fourier', mauThan: '#1A1A1A', mauChuDao: '#059669' },
  poisson: { id: 'poisson', ten: 'Siméon Denis Poisson', mauThan: '#1A1A1A', mauChuDao: '#EA580C' },
};
const dsAnToan = tinhViTriAnToanDoiThoai(
  [
    { id: 'galois', x: 95, y: 810, huong: 'phai', hanhDong: 'dung_tho', bieuCam: 'binh_thuong' },
    { id: 'poisson', x: 1840, y: 810, huong: 'trai', hanhDong: 'dung_tho', bieuCam: 'binh_thuong' },
  ],
  banDoGalois,
  1.28,
);
for (const nvAt of dsAnToan) {
  const hopTen = tinhThongSoHopTen(banDoGalois[nvAt.id].ten);
  const nuaHop = (hopTen.width / 2) * 1.28;
  if (nvAt.x - nuaHop < SAFE_PADDING_NGANG_PX - 1 || nvAt.x + nuaHop > 1920 - SAFE_PADDING_NGANG_PX + 1) {
    baoLoi(`Nameplate "${banDoGalois[nvAt.id].ten}" van cham vung cat mep (x=${nvAt.x}, nuaHop=${nuaHop.toFixed(1)})`);
  }
}

// 4. Boi canh phong_giam_co, chan den Hy Lap cho Phap TK19, loc ly_ca_phe, bao co tieng Viet co dau & End-Screen Story Math
if (
  chuanHoaBoiCanhTheoNguCanh('bo_bien_hy_lap', 'Galois bị giam tại nhà tù Sainte-Pélagie ở Paris') !== 'phong_giam_co' ||
  chuanHoaBoiCanhTheoNguCanh('bo_bien_hy_lap', 'Tại Paris thế kỷ 19, Évariste Galois tranh luận với Siméon Denis Poisson') !== 'pho_co_chau_au'
) {
  baoLoi('chuanHoaBoiCanhTheoNguCanh chua anh xa nha tu -> phong_giam_co hoac chan den Hy Lap cho Phap TK19');
}
const canhNemPhan = {
  boCuc: 'hai_huoc',
  loiThoai: 'Galois bực mình ném phấn vào giám khảo giữa cuộc tranh luận!',
  daoCu: [{ loai: 'tach_tra_nong', x: 800, y: 700 }, { loai: 'bang_den', x: 1200, y: 500 }],
};
const nvSauLoc = locVatCamTayHopLy(
  { id: 'galois', x: 700, y: 810, huong: 'phai', hanhDong: 'ho_het_sung_suong', bieuCam: 'tuc_gian', vatCamTay: 'ly_ca_phe' },
  canhNemPhan,
);
const dcSauLoc = locDaoCuKhongTrungLap(canhNemPhan.daoCu, [nvSauLoc], canhNemPhan);
if (nvSauLoc.vatCamTay === 'ly_ca_phe' || dcSauLoc.some((d) => d.loai === 'tach_tra_nong')) {
  baoLoi(`v3.6 phai loai bo ly_ca_phe/tach_tra_nong o canh nem phan/tranh luan (nv=${nvSauLoc.vatCamTay}, dc=${JSON.stringify(dcSauLoc)})`);
}
const tieuDeBaoCoDau = chuanHoaChuInHoaTiengViet('Nhà tù Sainte-Pélagie: Évariste Galois gây chấn động!');
if (
  tieuDeBaoCoDau !== 'NHÀ TÙ SAINTE-PÉLAGIE: ÉVARISTE GALOIS GÂY CHẤN ĐỘNG!' ||
  chonChuDeMinhHoaBaoChi({ boiCanh: 'phong_giam_co', loiThoai: 'Trong ngục Sainte-Pélagie' }) !== 'nha_tu' ||
  chonChuDeMinhHoaBaoChi({ boiCanh: 'giang_duong_dai_hoc', loiThoai: 'Kỳ thi vào École Polytechnique' }) !== 'hoc_vien'
) {
  baoLoi(`CanhBaoChiCo v3.6 chua giu dau tieng Viet hoac chon chu de minh hoa dung (tieuDe=${tieuDeBaoCoDau})`);
}
// v3.7: tranh bao co khop sat chu thich (cam roi ve tranh hinh hoc khi noi ve chien tranh / xe dap / mat ma)
const caseTranhV37 = [
  [{ boiCanh: 'thu_vien_co_dien', baoChiCo: { tieuDeBao: 'Thế chiến bùng nổ', nhanAnhMinhHoa: 'Quân đội tiến vào' } }, 'chien_tranh'],
  [{ boiCanh: 'lop_hoc_bang_xanh', baoChiCo: { tieuDeBao: 'Giáo sư đạp xe', nhanAnhMinhHoa: 'Chiếc xe đạp tuột xích' } }, 'xe_dap'],
  [{ boiCanh: 'giang_duong_dai_hoc', baoChiCo: { tieuDeBao: 'Bẻ khóa Enigma!', maTranhMinhHoa: 'toan_hoc' } }, 'mat_ma'],
  [{ boiCanh: 'thu_vien_co_dien', baoChiCo: { tieuDeBao: 'Tin nóng', maTranhMinhHoa: 'may_tinh' } }, 'may_tinh'],
  [{ boiCanh: 'thu_vien_co_dien', baoChiCo: { tieuDeBao: 'Định lý mới chấn động' } }, 'toan_hoc'],
];
for (const [canhTranh, mongDoi] of caseTranhV37) {
  const thucTe = chonChuDeMinhHoaBaoChi(canhTranh);
  if (thucTe !== mongDoi) {
    baoLoi(`v3.7 chonChuDeMinhHoaBaoChi sai: ${JSON.stringify(canhTranh.baoChiCo)} -> ${thucTe} (mong doi ${mongDoi})`);
  }
}
const srcBaoChiV36 = fs.readFileSync(path.join(gocDuAn, 'src', 'canh', 'CanhBaoChiCo.tsx'), 'utf8');
for (const maTranh of ['chien_tranh', 'mat_ma', 'phuong_tien', 'may_tinh', 'toan_hoc']) {
  if (!srcBaoChiV36.includes(`case '${maTranh}':`)) {
    baoLoi(`CanhBaoChiCo.tsx v3.7 thieu tranh minh hoa '${maTranh}'`);
  }
}
if (!srcBaoChiV36.includes('MinhHoaBaoChiTheoBoiCanh') || !srcBaoChiV36.includes('chuanHoaChuInHoaTiengViet')) {
  baoLoi('CanhBaoChiCo.tsx phai dung MinhHoaBaoChiTheoBoiCanh va chuanHoaChuInHoaTiengViet');
}
if (
  lamSachChuDeEndScreen('Số máy 1729 — Ramanujan', 'Cuộc đời Évariste Galois', 'STORY MATH • TẬP TIẾP THEO') !== 'STORY MATH • TẬP TIẾP THEO' ||
  lamSachChuDeEndScreen('Tập về Georg Cantor', 'Cuộc đời Évariste Galois', 'STORY MATH • DANH SÁCH PHÁT') !== 'STORY MATH • DANH SÁCH PHÁT'
) {
  baoLoi('lamSachChuDeEndScreen chua go bo chu cung "So may 1729" / Ramanujan / Cantor khoi End-Screen');
}
console.log(
  '[OK] v3.6 Nang Cap Chat Luong: khoa nhep mieng dan_chuyen/doi_thoai, 4 co canh + punch-in 6f spring + shot_reverse_shot, safe padding >=14%, phong_giam_co, bao co co dau + tranh boi canh, loc ly_ca_phe & End-Screen Story Math pass 100%.',
);

// 5l. Kiem dinh nang cap v3.6.1 (tong kiem toan thi giac): khung an toan 14% SAU camera, bong bong khong che mat
// nguoi nghe, bao co nhan chu de nha tu khi du lieu mat dau & canh bao du lieu tieng Viet mat dau
{
  const nvSrs = [
    { id: 'evariste_galois', x: 600, y: 810, huong: 'phai', hanhDong: 'dung_tho', bieuCam: 'binh_thuong' },
    { id: 'simon_poisson', x: 1200, y: 810, huong: 'trai', hanhDong: 'dung_tho', bieuCam: 'binh_thuong', dangNoi: true },
  ];
  const banDoSrs = {
    evariste_galois: { id: 'evariste_galois', ten: 'Évariste Galois' },
    simon_poisson: { id: 'simon_poisson', ten: 'Siméon Denis Poisson' },
  };
  const hop = tinhHopAnToanNhanVat(nvSrs, banDoSrs, 1.28, 0, 120);
  const luotSrs = [{ nhanVatId: 'simon_poisson', noiDung: 'x', batDauFrame: 0, ketThucFrame: 120 }];
  for (const gq of ['dao_goc_can_mat', 'shot_reverse_shot', 'focus_trai', 'can_mat_kich_tinh']) {
    const goc = tinhBienDoiCamera(40, 120, undefined, nvSrs, { gocQuay: gq, tuDongFocusNguoiNoi: true }, luotSrs);
    const an = apKhungAnToanNameplate(goc, hop);
    const maxPanX = 960 * Math.max(0, an.zoom - 1) + 0.5;
    if (Math.abs(an.panX) > maxPanX || an.zoom < 1) {
      baoLoi(`apKhungAnToanNameplate(${gq}) lo vien den: ${JSON.stringify(an)}`);
    }
    for (const h of hop) {
      const xTrai = 960 + an.panX + (h.trai - 960) * an.zoom;
      const xPhai = 960 + an.panX + (h.phai - 960) * an.zoom;
      if (xTrai < 272.5 || xPhai > 1647.5) {
        baoLoi(`Khung an toan 14% sau camera bi vi pham (${gq}): Nameplate [${xTrai.toFixed(0)}..${xPhai.toFixed(0)}] ngoai [273..1647]`);
      }
    }
  }

  const matSrs = tinhVungMatNhanVat(nvSrs, 1.28);
  const matGalois = matSrs.find((m) => m.id === 'evariste_galois');
  const bbPoisson = tinhBoCucBongBongChat({
    noiDung: 'Cậu phải giải thích rõ từng bước biến đổi đại số này cho tường tận!',
    kieu: 'quat_thao',
    nhanVatWorldX: 1200,
    nhanVatWorldY: 810,
    tiLeNhanVat: 1.28,
    dauLocalX: -4,
    dauLocalY: -150,
    dir: -1,
    vungMatCanTranh: matSrs.filter((m) => m.id !== 'simon_poisson'),
  });
  const nuaRong = (bbPoisson.width / 2) * 1.28;
  const nuaCao = (bbPoisson.height / 2) * 1.28;
  if (
    matGalois &&
    Math.abs(bbPoisson.worldX - matGalois.x) < nuaRong + matGalois.r &&
    Math.abs(bbPoisson.worldY - matGalois.y) < nuaCao + matGalois.r
  ) {
    baoLoi(`Bong bong thoai cua nguoi noi van che mat nguoi nghe: ${JSON.stringify(bbPoisson)}`);
  }

  if (
    chonChuDeMinhHoaBaoChi({
      boiCanh: 'quang_truong_hy_lap',
      loiThoai: 'x',
      baoChiCo: { tieuDeBao: 'THIEN TAI', nhanAnhMinhHoa: 'Chan dung Galois trong nguc' },
    }) !== 'nha_tu'
  ) {
    baoLoi('chonChuDeMinhHoaBaoChi chua nhan chu de nha_tu khi du lieu mat dau ("trong nguc")');
  }

  // Canh bao (KHONG lam hong kiem tra): chu tieng Viet mat dau trong bao co / minh hoa Toan cua cac tap da san xuat
  // Chi gom cac tu BAT BUOC co dau khi viet dung (loai "trong", "dung", "tai"... von hop le khi khong dau)
  const TU_VIET_KHONG_DAU = /^(va|cua|nguc|cau|truc|truong|nhom|thien|luu|lac|chan|nhung|cac|duoc|khong|nguoi|toan|hoc|doi|xung|nghiem|phuong|trinh)$/i;
  const canhBaoMatDau = [];
  for (const entry of fs.readdirSync(path.join(gocDuAn, 'du_lieu'), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const tep = path.join(gocDuAn, 'du_lieu', entry.name, 'du_lieu_render.json');
    if (!fs.existsSync(tep)) continue;
    let dl;
    try {
      dl = JSON.parse(fs.readFileSync(tep, 'utf8'));
    } catch {
      continue;
    }
    for (const ch of dl.chuong ?? []) {
      for (const c of ch.canh ?? []) {
        const ung = [
          c.baoChiCo?.tieuDeBao,
          c.baoChiCo?.tieuDePhu,
          c.baoChiCo?.nhanAnhMinhHoa,
          c.minhHoaToan?.tieuDe,
          c.tieuDeNho,
        ].filter((v) => typeof v === 'string');
        for (const v of ung) {
          const tu = v.split(/[^A-Za-zÀ-ỹđĐ]+/).filter(Boolean);
          const soTuKhongDau = tu.filter((w) => TU_VIET_KHONG_DAU.test(w)).length;
          if (soTuKhongDau >= 2) {
            canhBaoMatDau.push(`${entry.name}/${c.id}: "${v}"`);
          }
        }
      }
    }
  }
  if (canhBaoMatDau.length > 0) {
    console.warn(`[CANH BAO] ${canhBaoMatDau.length} chuoi tieng Viet nghi mat dau trong du lieu tap (nen tai sinh kich ban):`);
    for (const cb of canhBaoMatDau.slice(0, 12)) {
      console.warn(`  ~ ${cb}`);
    }
  }
  console.log('[OK] v3.6.1 Tong kiem toan thi giac: khung an toan 14% sau camera, bong bong khong che mat nguoi nghe, bao co nhan chu de nha tu khi mat dau pass 100%.');
}

// 5m. Kiem dinh v4.0 Flat Editorial 2.5D: nhan vat da am + vien dong tong, 6 bo mat co mi/long may,
// tay chan Bezier, squash & stretch spring, ngoi co ghe, di bo khong truot chan, the ten dien anh,
// chinh mau boi canh Editorial, TheTenHoi phu toi, chia doi 50/50, VFX tren dinh toc, bang khong trong, tranh bao co
{
  const BIEU_CAM_V40 = ['binh_thuong', 'vui_tuoi', 'ngac_nhien', 'tuc_gian', 'hoang_mang', 'tinh_quai', 'tram_tu', 'can_loi_mat_do', 'tu_man'];
  // 1. 6 bo mat Editorial phu du 9 bieu cam
  if (DANH_SACH_BO_MAT_EDITORIAL.length !== 6) {
    baoLoi(`DANH_SACH_BO_MAT_EDITORIAL phai co 6 bo mat (nhan ${DANH_SACH_BO_MAT_EDITORIAL.length})`);
  }
  const boMatPhu = new Set(BIEU_CAM_V40.map((bc) => chonBoMatTheoBieuCam(bc)));
  for (const bo of DANH_SACH_BO_MAT_EDITORIAL) {
    if (!boMatPhu.has(bo)) {
      baoLoi(`Bo mat Editorial "${bo}" khong duoc bieu cam nao su dung`);
    }
  }
  const tsMoTo = tinhThamSoBoMat('ngac_nhien');
  const tsCuoi = tinhThamSoBoMat('vui_tuoi');
  const tsNheo = tinhThamSoBoMat('tinh_quai');
  const tsNhiu = tinhThamSoBoMat('tram_tu');
  const tsMet = tinhThamSoBoMat('can_loi_mat_do');
  if (tsMoTo.phuMiTren !== 0 || tsMoTo.rDiemSang < 1 || tsMoTo.ry <= tinhThamSoBoMat('binh_thuong').ry) {
    baoLoi('Bo mat mo_to_bat_ngo phai mo to, khong phu mi va co diem sang mat (khong tron vo hon)');
  }
  if (!tsCuoi.matCuoiCong || tsNheo.phuMiTren < 0.4 || tsNheo.mayLechSau >= 0 || !tsNhiu.nepNhan || tsNhiu.mayTrong <= 0 || tsMet.phuMiTren < 0.5 || !tsMet.quangTham) {
    baoLoi('6 bo mat Editorial sai dac trung (cuoi cong / nheo di dom / nhiu suy tu / met moi)');
  }
  if (phanElipDuoiDuongNgang(0, 0, 4, 5, 6) !== '' || !phanElipDuoiDuongNgang(0, 0, 4, 5, -6).includes('A') || !phanElipDuoiDuongNgang(0, 0, 4, 5, 1).startsWith('M')) {
    baoLoi('phanElipDuoiDuongNgang (mi mat che tron mat) tinh sai');
  }

  // 2. Da am tu nhien + vien dong tong (colored lineart)
  const daCu = chuanHoaMauDaTuNhien('#FFFDF7', 3);
  if (daCu === '#FFFDF7' || !BANG_MAU_DA_TU_NHIEN.includes(daCu) || chuanHoaMauDaTuNhien('#E0A57E', 1) !== '#E0A57E') {
    baoLoi(`chuanHoaMauDaTuNhien phai doi mat trang bech sang da am va giu da hop le (nhan ${daCu})`);
  }
  const vienXanh = tinhVienDongTong('#2563EB');
  if (vienXanh === MAU_MUC_TRUYEN_TRANH || doSangMauHex(vienXanh) >= doSangMauHex('#2563EB') || tinhVienDongTong('#2563EB') === tinhVienDongTong('#B91C1C')) {
    baoLoi('tinhVienDongTong phai cho vien dam dong tong (khac muc den cung, toi hon mau nen, doi theo mau)');
  }
  const boDa = tinhBoMauDa(daCu);
  if (doSangMauHex(boDa.daBong) >= doSangMauHex(boDa.da) || doSangMauHex(boDa.vienDa) >= doSangMauHex(boDa.daBong)) {
    baoLoi('tinhBoMauDa phai co 2 sac do cel-shading (da > daBong > vienDa)');
  }
  const srcNguoiQueV40 = fs.readFileSync(path.join(gocDuAn, 'src', 'nhanvat', 'NguoiQueDong.tsx'), 'utf8');
  const srcTrangPhucV40 = fs.readFileSync(path.join(gocDuAn, 'src', 'nhanvat', 'TrangPhucVaToc.tsx'), 'utf8');
  if (!srcNguoiQueV40.includes('chuanHoaMauDaTuNhien(') || !srcNguoiQueV40.includes('tinhThamSoBoMat(') || srcNguoiQueV40.includes('strokeWidth={5.2}')) {
    baoLoi('NguoiQueDong.tsx phai dung da am + 6 bo mat Editorial va bo vien den day 5.2 cu');
  }
  if (!srcTrangPhucV40.includes('taoOngThonBezier') || !srcTrangPhucV40.includes('tinhVienDongTong(') || srcTrangPhucV40.includes('MAU_MUC_TRUYEN_TRANH')) {
    baoLoi('TrangPhucVaToc.tsx phai ve tay chan ong thon Bezier + vien dong tong (khong con muc den cung)');
  }

  // 3. Squash & stretch spring 3-5% + the ten dien anh 2.5s
  if (!srcNguoiQueV40.includes('spring({') || !srcNguoiQueV40.includes('0.95, 1.05') || !srcNguoiQueV40.includes('scale(${nhunX.toFixed(4)}, ${nhunY.toFixed(4)})')) {
    baoLoi('NguoiQueDong.tsx thieu squash & stretch spring() gioi han 0.95..1.05');
  }
  if (!srcNguoiQueV40.includes('SO_FRAME_HIEN_THE_TEN = 75') || !srcNguoiQueV40.includes('doMoTheTen') || !srcNguoiQueV40.includes('fill="#0E1118"')) {
    baoLoi('The ten phai la the dien anh nen toi ban trong suot, chi hien ~2.5s roi an muot');
  }

  // 4. Luat vat ly san khau: ngoi co ghe, di bo khong truot chan
  if (giaiTuTheHieuLuc('dung', 'ngoi_doc_sach') !== 'ngoi_ban' || giaiTuTheHieuLuc(undefined, 'ngoi_doc_sach') !== 'ngoi_ban' || giaiTuTheHieuLuc('dung', 'di_bo') !== 'dung') {
    baoLoi('giaiTuTheHieuLuc phai tu nang ngoi_doc_sach len tu the ngoi_ban (cam ngoi lo lung)');
  }
  if (chonKieuGheTheoBoiCanh('rung_nui_thien_nhien') !== 'tang_da_ngoai_troi' || chonKieuGheTheoBoiCanh('giang_duong_hien_dai') !== 'hien_dai' || chonKieuGheTheoBoiCanh('thu_vien_co_dien') !== 'go_co_dien') {
    baoLoi('chonKieuGheTheoBoiCanh chon sai ghe theo boi canh');
  }
  if (!srcNguoiQueV40.includes('veNenTuThePhiaSau(tuThe, kieuGhe') || !srcNguoiQueV40.includes('giaiTuTheHieuLuc(trangThai.tuThe, trangThai.hanhDong)')) {
    baoLoi('NguoiQueDong.tsx phai tu ve ghe/ban theo boi canh cho tu the ngoi');
  }
  const tiLeDi = 1.25;
  const nvDi = { x: 900, hanhDong: 'di_bo' };
  const keHoach = lapKeHoachDiChuyen(nvDi, 'phai', 300, tiLeDi);
  if (!keHoach || keHoach.x1 !== 900 || keHoach.x0 >= 900) {
    baoLoi('lapKeHoachDiChuyen phai tu "di vao vi tri" khi di_bo khong co diChuyenDenX');
  } else {
    let truotMax = 0;
    let phaTruoc = -Infinity;
    let viTriTruoc = null;
    for (let f = 1; f <= keHoach.soFrame + 6; f++) {
      const dk = tinhDieuKhienDiBo(keHoach, f, tiLeDi);
      if (dk.pha < phaTruoc - 1e-6) {
        baoLoi(`Pha buoc chan di_bo khong duoc giam (f=${f})`);
        break;
      }
      phaTruoc = dk.pha;
      const xg = tinhKhungXuongCoBan('di_bo', f, 'phai', { dieuKhienDiBo: (ff) => tinhDieuKhienDiBo(keHoach, ff, tiLeDi) });
      const xThan = viTriTheoKeHoach(keHoach, f);
      const chanTrai = { x: xThan + xg.banChanTrai.x * tiLeDi, y: xg.banChanTrai.y };
      const chanPhai = { x: xThan + xg.banChanPhai.x * tiLeDi, y: xg.banChanPhai.y };
      if (viTriTruoc) {
        // Chan tru (cham dat ca 2 frame) gan nhu dung yen tren mat dat -> khong truot tai cho
        // Chan tru = chan thap nhat o CA 2 frame va thap hon chan con lai ro rang (pha don tru)
        const truTrai = chanTrai.y > chanPhai.y + 1.5 && viTriTruoc.trai.y > viTriTruoc.phai.y + 1.5;
        const truPhai = chanPhai.y > chanTrai.y + 1.5 && viTriTruoc.phai.y > viTriTruoc.trai.y + 1.5;
        if (truTrai) truotMax = Math.max(truotMax, Math.abs(chanTrai.x - viTriTruoc.trai.x));
        if (truPhai) truotMax = Math.max(truotMax, Math.abs(chanPhai.x - viTriTruoc.phai.x));
      }
      viTriTruoc = { trai: chanTrai, phai: chanPhai };
    }
    const vanTocDinh = (Math.PI / 2) * Math.abs(keHoach.x1 - keHoach.x0) / keHoach.soFrame;
    if (truotMax > vanTocDinh * 0.35) {
      baoLoi(`di_bo truot chan: ban chan tru truot ${truotMax.toFixed(2)}px/frame (van toc dinh ${vanTocDinh.toFixed(2)})`);
    }
    const dkCuoi = tinhDieuKhienDiBo(keHoach, keHoach.soFrame + 4, tiLeDi);
    const dkGiua = tinhDieuKhienDiBo(keHoach, Math.round(keHoach.soFrame / 2), tiLeDi);
    if (dkCuoi.bienDo > 0.01 || dkGiua.bienDo < 0.35) {
      baoLoi(`Bien do buoc phai ti le van toc (giua=${dkGiua.bienDo.toFixed(2)}, cuoi=${dkCuoi.bienDo.toFixed(2)})`);
    }
    console.log(`[OK] v4.0 di_bo dong bo buoc chan: truot chan tru toi da ${truotMax.toFixed(2)}px/frame (van toc dinh ${vanTocDinh.toFixed(2)}px/frame).`);
  }

  // 5. VFX neo tren DINH TOC thuc te + dem an toan >= 36px (ca khi dung, ngoi, can mat)
  const dsNvVfx = [
    { id: 'a', x: 760, y: 810, huong: 'phai', hanhDong: 'dung_tho', bieuCam: 'binh_thuong' },
    { id: 'b', x: 760, y: 805, huong: 'phai', hanhDong: 'ngoi_doc_sach', bieuCam: 'tram_tu' },
    { id: 'c', x: 900, y: 860, huong: 'trai', hanhDong: 'chi_tro_giai_thich', bieuCam: 'vui_tuoi', tamKhung: 'ban_than' },
    { id: 'd', x: 960, y: 980, huong: 'phai', hanhDong: 'dung_tho', bieuCam: 'ngac_nhien', tamKhung: 'can_mat' },
  ];
  for (const nv of dsNvVfx) {
    for (const loai of ['bong_den_nay_so', 'bong_den_y_tuong', 'dau_cham_hoi', 'cham_hoi_nay', 'soc_set_danh']) {
      const dau = tinhViTriDauNhanVat(nv, 1.25, 30);
      const pos = tinhToaDoHieuUngAnToan({ loai, x: nv.x, y: 760, tuFrame: 0, thoiLuong: 60 }, [nv], 1.25, 30);
      const dayVfx = pos.y + ({ bong_den_nay_so: 40, bong_den_y_tuong: 40, dau_cham_hoi: 34, cham_hoi_nay: 34, soc_set_danh: 24 }[loai] ?? 34) * 1.2;
      const oTren = dayVfx <= dau.yDinhToc - DEM_AN_TOAN_VFX_PX + 0.5;
      const oBen = Math.abs(pos.x - dau.x) >= dau.banKinh + DEM_AN_TOAN_VFX_PX;
      if (!oTren && !oBen) {
        baoLoi(`VFX ${loai} de len dau/toc nhan vat ${nv.id} (pos=${JSON.stringify(pos)}, dinhToc=${dau.yDinhToc.toFixed(1)})`);
      }
    }
  }

  // 6. Chia doi man hinh 50/50: khoa tam moi nua, xoay mat vao nhau, bong bong khong cut chu
  const bcChia = bocCucChiaDoiManHinh([
    { id: 'p', x: 1500, y: 810, huong: 'phai', hanhDong: 'dung_tho', bieuCam: 'binh_thuong' },
    { id: 'q', x: 940, y: 810, huong: 'phai', hanhDong: 'dung_tho', bieuCam: 'binh_thuong' },
  ]);
  if (bcChia.trai.viTriX[0] !== 480 || bcChia.phai.viTriX[0] !== 1440 || bcChia.trai.nhanVat[0].id !== 'q' || bcChia.trai.nhanVat[0].huong !== 'phai' || bcChia.phai.nhanVat[0].huong !== 'trai') {
    baoLoi(`bocCucChiaDoiManHinh phai khoa 2 nhan vat vao tam 480/1440 va xoay mat vao nhau (${JSON.stringify(bcChia.trai.viTriX)} | ${JSON.stringify(bcChia.phai.viTriX)})`);
  }
  const bcChia3 = bocCucChiaDoiManHinh([
    { id: 'p', x: 300, y: 810, huong: 'phai', hanhDong: 'dung_tho', bieuCam: 'binh_thuong' },
    { id: 'q', x: 600, y: 810, huong: 'phai', hanhDong: 'dung_tho', bieuCam: 'binh_thuong' },
    { id: 'r', x: 1500, y: 810, huong: 'trai', hanhDong: 'dung_tho', bieuCam: 'binh_thuong' },
  ]);
  if (bcChia3.trai.viTriX.some((x) => x < 250 || x > 710) || bcChia3.phai.viTriX.some((x) => x < 1210 || x > 1670)) {
    baoLoi('bocCucChiaDoiManHinh phai giu nhan vat cach vach cat & mep >= 250px');
  }
  const srcChiaDoiV40 = fs.readFileSync(path.join(gocDuAn, 'src', 'canh', 'CanhChiaDoiManHinh.tsx'), 'utf8');
  if (!srcChiaDoiV40.includes('<clipPath') || !srcChiaDoiV40.includes('gioiHanBongBong') || !srcChiaDoiV40.includes('ID_MASCOT_KENH')) {
    baoLoi('CanhChiaDoiManHinh.tsx phai dung clipPath doc lap moi nua, gioi han bong bong theo nua & bu nhan vat khi chi co 1 nguoi');
  }
  const bbNua = tinhBoCucBongBongChat({
    noiDung: 'Mọi người cứ tưởng là máy móc sẽ thay thế hoàn toàn con người trong việc giải mã những bức điện bí mật nhất.',
    nhanVatWorldX: 1440,
    nhanVatWorldY: 810,
    tiLeNhanVat: 1.3,
    dauLocalX: 0,
    dauLocalY: -188,
    dir: -1,
    gioiHanTheGioi: { trai: 996, phai: 1884, tren: 64, duoi: 880 },
  });
  const traiBb = bbNua.worldX - (bbNua.width / 2) * 1.3;
  const phaiBb = bbNua.worldX + (bbNua.width / 2) * 1.3;
  if (traiBb < 996 - 1 || phaiBb > 1884 + 1 || bbNua.dong.some((d) => d.includes('...') || d.includes('…'))) {
    baoLoi(`Bong bong chia doi tran nua khung hoac cut chu (trai=${traiBb.toFixed(1)}, phai=${phaiBb.toFixed(1)})`);
  }

  // 7. Bang giang Toan khong bao gio trong: so do tu khoa tu loi thoai
  const tuKhoa = trichTuKhoaSoDoTuLoiThoai('Cỗ máy Bombe quét hàng nghìn trạng thái rotor mỗi phút, rồi loại trừ các cấu hình mâu thuẫn để tìm ra khóa đúng của Enigma.');
  if (tuKhoa.length < 2 || tuKhoa.length > 4 || tuKhoa.some((t) => t.split(' ').length > 5) || !tuKhoa.join(' ').includes('Cỗ máy Bombe')) {
    baoLoi(`trichTuKhoaSoDoTuLoiThoai sai: ${JSON.stringify(tuKhoa)}`);
  }
  const srcGiangToanV40 = fs.readFileSync(path.join(gocDuAn, 'src', 'canh', 'CanhGiaiThichToan.tsx'), 'utf8');
  if (!srcGiangToanV40.includes('SoDoTuKhoaTrenBang') || !srcGiangToanV40.includes('trichTuKhoaSoDoTuLoiThoai(')) {
    baoLoi('CanhGiaiThichToan.tsx phai tu dung so do tu khoa khi chua co cong thuc KaTeX');
  }

  // 8. Tranh bao co khop chu thich (uu tien chu thich anh) + bo tranh mo rong
  const caseTranhV40 = [
    [{ boiCanh: 'thu_vien_co_dien', baoChiCo: { tieuDeBao: 'MẬT MÃ VÀ TÁCH TRÀ', nhanAnhMinhHoa: 'Alan Turing và chiếc xe đạp' } }, 'xe_dap'],
    [{ boiCanh: 'thu_vien_co_dien', baoChiCo: { tieuDeBao: 'Tin chiến sự', nhanAnhMinhHoa: 'Bản đồ chiến dịch đổ bộ' } }, 'ban_do_chien_su'],
    [{ boiCanh: 'thu_vien_co_dien', baoChiCo: { tieuDeBao: 'Thiên tài trẻ', nhanAnhMinhHoa: 'Chân dung chàng sinh viên' } }, 'chan_dung'],
    [{ boiCanh: 'phong_giam_co', baoChiCo: { tieuDeBao: 'Phát hiện mới', nhanAnhMinhHoa: 'Cuốn sách cổ phủ bụi' } }, 'sach_co'],
    [{ boiCanh: 'thu_vien_co_dien', baoChiCo: { tieuDeBao: 'Tin vui', nhanAnhMinhHoa: 'Com-pa và tam giác của Euclid' } }, 'hinh_hoc'],
    [{ boiCanh: 'thu_vien_co_dien', baoChiCo: { tieuDeBao: 'Bánh răng bí ẩn', nhanAnhMinhHoa: 'Ảnh minh họa' } }, 'mat_ma'],
  ];
  for (const [canhTranh, mongDoi] of caseTranhV40) {
    const thucTe = chonChuDeMinhHoaBaoChi(canhTranh);
    if (thucTe !== mongDoi) {
      baoLoi(`v4.0 chonChuDeMinhHoaBaoChi sai: ${JSON.stringify(canhTranh.baoChiCo)} -> ${thucTe} (mong doi ${mongDoi})`);
    }
  }
  const srcBaoChiV40 = fs.readFileSync(path.join(gocDuAn, 'src', 'canh', 'CanhBaoChiCo.tsx'), 'utf8');
  for (const maTranh of ['xe_dap', 'ban_do_chien_su', 'sach_co', 'hinh_hoc', 'chan_dung', 'mat_ma']) {
    if (!srcBaoChiV40.includes(`case '${maTranh}':`)) {
      baoLoi(`CanhBaoChiCo.tsx v4.0 thieu tranh minh hoa '${maTranh}'`);
    }
  }

  // 9. Giao dien dien anh: TheTenHoi phu toi toan khung, the tieu de mo dau lui sau the Hoi, phu de sac net, chinh mau boi canh
  const srcTheHoiV40 = fs.readFileSync(path.join(gocDuAn, 'src', 'canh', 'TheTenHoi.tsx'), 'utf8');
  const srcMoDauV40 = fs.readFileSync(path.join(gocDuAn, 'src', 'canh', 'CanhMoDau.tsx'), 'utf8');
  const srcVideoDaiV40 = fs.readFileSync(path.join(gocDuAn, 'src', 'VideoDai.tsx'), 'utf8');
  if (!srcTheHoiV40.includes('rgba(10, 11, 18') || !srcTheHoiV40.includes('inset: 0') || !srcMoDauV40.includes('treTieuDe') || !srcVideoDaiV40.includes('treTieuDe={treTieuDeMoDau}')) {
    baoLoi('TheTenHoi phai co lop phu toi toan khung & the tieu de canh mo dau phai lui sau the Hoi');
  }
  if (!srcVideoDaiV40.includes("paintOrder: 'stroke fill'") || !srcVideoDaiV40.includes('BoiCanhHienTaiContext.Provider')) {
    baoLoi('VideoDai.tsx phai co phu de vien sac net (paint-order) va cap ngu canh boi canh cho nhan vat');
  }
  const pathMauEditorial = path.join(gocDuAn, 'src', 'boicanh', 'PhanLoaiMauEditorial.tsx');
  const srcBoiCanhV40 = fs.readFileSync(path.join(gocDuAn, 'src', 'boicanh', 'BoiCanhHoatHinh.tsx'), 'utf8');
  if (!fs.existsSync(pathMauEditorial) || !srcBoiCanhV40.includes('<LopPhanLoaiMauEditorial') || srcBoiCanhV40.includes('width={1360} height={42}')) {
    baoLoi('Boi canh SVG phai co lop chinh mau Editorial va bo thanh san cam choi cat ngang mat ca chan');
  }
}
console.log(
  '[OK] v4.0 Flat Editorial 2.5D: da am + vien dong tong, 6 bo mat co mi/long may, tay chan Bezier, squash & stretch spring, ngoi co ghe, di bo khong truot chan, the ten dien anh 2.5s, VFX tren dinh toc (dem >= 36px), chia doi 50/50, bang khong trong, tranh bao co khop chu thich pass 100%.',
);

// 5n. Kiem dinh ANIME v4.0 (Phan 2/2): nhan vat Cel-Shaded 3 goc mat, khoa nhep mieng noi_tam/dan_chuyen,
// 8 cu may dao dien Anime, Chibi spring 1.5-2s, Phu de Phim Anime, 3 chuyen canh 8-10 frame & Thumbnail Poster Anime
{
  const A = MODULE_TEST;
  const CU_MAY_8 = [
    'establishing_pan',
    'over_the_shoulder',
    'shot_reverse_shot',
    'eye_cut_in',
    'dutch_angle',
    'dramatic_zoom_speedlines',
    'inner_monologue',
    'chibi_reaction',
  ];
  if (
    A.DANH_SACH_CU_MAY_ANIME.length !== 8 ||
    CU_MAY_8.some((g) => !A.DANH_SACH_CU_MAY_ANIME.includes(g) || !A.DANH_SACH_GOC_MAY_ANIME.includes(g))
  ) {
    baoLoi(`Anime v4.0 phai co du 8 cu may (nhan ${JSON.stringify(A.DANH_SACH_CU_MAY_ANIME)})`);
  }
  if (
    A.DANH_SACH_HUONG_MAT_ANIME.length !== 3 ||
    !['chinh_dien', 'nghieng_3_4', 'bong_lung_sau_vai'].every((h) => A.DANH_SACH_HUONG_MAT_ANIME.includes(h))
  ) {
    baoLoi('Anime v4.0 phai co 3 goc quay mat chinh_dien | nghieng_3_4 | bong_lung_sau_vai');
  }

  // 3 goc mat theo cu may
  if (
    A.chonHuongMatTheoCuMay('over_the_shoulder', 'tien_canh') !== 'bong_lung_sau_vai' ||
    A.chonHuongMatTheoCuMay('over_the_shoulder', 'noi') !== 'nghieng_3_4' ||
    A.chonHuongMatTheoCuMay('shot_reverse_shot', 'noi') !== 'nghieng_3_4' ||
    A.chonHuongMatTheoCuMay('eye_cut_in', 'noi') !== 'chinh_dien' ||
    A.chonHuongMatTheoCuMay('chibi_reaction', 'noi') !== 'chinh_dien'
  ) {
    baoLoi('chonHuongMatTheoCuMay chon sai goc mat cho cu may Anime');
  }

  // Khoa nhep mieng: chi doi_thoai + nguoi dang noi moi mo mieng; noi_tam / dan_chuyen KHOA im
  const rmsTo = Array.from({ length: 60 }, () => 0.9);
  let moMiengNoiTam = 0;
  let moMiengDanChuyen = 0;
  let moMiengNguoiNghe = 0;
  let moMiengDoiThoai = 0;
  for (let f = 0; f < 60; f++) {
    moMiengNoiTam += A.tinhKhauHinhMiengAnime({ kieuPhatNgon: 'noi_tam', laNguoiDangNoi: true, frame: f, seed: 7, bienDoAmThanh: rmsTo });
    moMiengDanChuyen += A.tinhKhauHinhMiengAnime({ kieuPhatNgon: 'dan_chuyen', laNguoiDangNoi: true, frame: f, seed: 7, bienDoAmThanh: rmsTo });
    moMiengNguoiNghe += A.tinhKhauHinhMiengAnime({ kieuPhatNgon: 'doi_thoai', laNguoiDangNoi: false, frame: f, seed: 7, bienDoAmThanh: rmsTo });
    moMiengDoiThoai += A.tinhKhauHinhMiengAnime({ kieuPhatNgon: 'doi_thoai', laNguoiDangNoi: true, frame: f, seed: 7, bienDoAmThanh: rmsTo });
  }
  if (moMiengNoiTam !== 0 || moMiengDanChuyen !== 0 || moMiengNguoiNghe !== 0) {
    baoLoi(`Khoa nhep mieng Anime sai: noi_tam=${moMiengNoiTam}, dan_chuyen=${moMiengDanChuyen}, nguoi nghe=${moMiengNguoiNghe} (phai = 0)`);
  }
  if (moMiengDoiThoai !== 60 * 3) {
    baoLoi(`doi_thoai voi RMS 0.9 phai mo mieng rong (khau hinh 3) moi frame (tong ${moMiengDoiThoai})`);
  }

  // Mat Anime: chop mat tat dinh 6 frame, bieu cam doi tham so
  const chop1 = Array.from({ length: 300 }, (_, f) => A.tinhChopMatAnime(f, 1234));
  const chop2 = Array.from({ length: 300 }, (_, f) => A.tinhChopMatAnime(f, 1234));
  if (JSON.stringify(chop1) !== JSON.stringify(chop2) || !chop1.some((c) => c >= 0.99) || chop1.filter((c) => c > 0).length > 24) {
    baoLoi('tinhChopMatAnime phai tat dinh, co nham han va chop ngan (<= 6 frame/lan)');
  }
  const matSoc = A.tinhThamSoMatAnime('ngac_nhien');
  const matGian = A.tinhThamSoMatAnime('tuc_gian');
  if (!(matSoc.moMat > 1 && matSoc.tiLeDongTu < 0.8 && matGian.nghiengMay > 10 && matSoc.nghiengMay < 0)) {
    baoLoi('tinhThamSoMatAnime chua the hien mo to/dong tu nho khi soc va long may nghieng khi gian');
  }

  // Limited Animation on twos + toc bay/vat ao/nhip tho
  const ld0 = A.tinhChuyenDongLimited(10, 99);
  const ld1 = A.tinhChuyenDongLimited(11, 99);
  const ldXa = A.tinhChuyenDongLimited(40, 99);
  if (JSON.stringify(ld0) !== JSON.stringify(ld1) || ld0.frameHai !== 10 || ld0.tocBay === ldXa.tocBay || ldXa.nhipTho > 0) {
    baoLoi('tinhChuyenDongLimited phai luong tu hoa on twos va rung toc/vai theo frame');
  }

  // Chibi: spring bat ra 1.5-2s roi on dinh
  const nhunDau = A.tinhNhunChibi(0, 30);
  const nhunGiua = A.tinhNhunChibi(10, 30);
  const nhunCuoi = A.tinhNhunChibi(Math.round(A.THOI_LUONG_NHUN_CHIBI_GIAY * 30), 30);
  if (
    A.THOI_LUONG_NHUN_CHIBI_GIAY < 1.5 ||
    A.THOI_LUONG_NHUN_CHIBI_GIAY > 2 ||
    nhunDau.tiLe !== 0 ||
    nhunGiua.nayY >= 0 ||
    Math.abs(nhunCuoi.nayY) > 0.01 ||
    Math.abs(nhunCuoi.tiLe - 1) > 0.05 ||
    !A.laCheDoChibi('chibi_reaction') ||
    A.laCheDoChibi('shot_reverse_shot')
  ) {
    baoLoi(`tinhNhunChibi sai (dau=${JSON.stringify(nhunDau)}, cuoi=${JSON.stringify(nhunCuoi)})`);
  }

  // 8 cu may: tat dinh + dac trung tung cu
  for (const g of CU_MAY_8) {
    for (const f of [0, 15, 45, 89]) {
      if (JSON.stringify(A.tinhCuMayAnime(g, f, 90, 42)) !== JSON.stringify(A.tinhCuMayAnime(g, f, 90, 42))) {
        baoLoi(`tinhCuMayAnime(${g}, ${f}) khong tat dinh`);
      }
    }
  }
  const est0 = A.tinhCuMayAnime('establishing_pan', 0, 90, 2);
  const est60 = A.tinhCuMayAnime('establishing_pan', 60, 90, 2);
  if (!est60.hienTheDiaDiem || est60.doMoTheDiaDiem < 0.99 || est0.panX === est60.panX || est0.zoom <= est60.zoom) {
    baoLoi('establishing_pan phai quet ngang/zoom cham va hien the moc dia diem');
  }
  for (const f of [0, 20, 50, 120, 300]) {
    const du = A.tinhCuMayAnime('dutch_angle', f, 300, 1);
    if (Math.abs(du.rot) < 4 || Math.abs(du.rot) > 6 || du.zoom < A.tinhZoomPhuKinKhiXoay(6)) {
      baoLoi(`dutch_angle phai nghieng 4-6 do va phong du phu kin khung (f=${f}, rot=${du.rot}, zoom=${du.zoom})`);
    }
  }
  const dz0 = A.tinhCuMayAnime('dramatic_zoom_speedlines', 0, 60, 0);
  const dz12 = A.tinhCuMayAnime('dramatic_zoom_speedlines', 12, 60, 0);
  if (!(dz12.zoom > 1.2 && dz0.zoom === 1 && dz12.hienVachTocDo && dz12.doToiNen > 0.5)) {
    baoLoi('dramatic_zoom_speedlines phai zoom nhanh bang spring + vach toc do + nen toi');
  }
  const eye = A.tinhCuMayAnime('eye_cut_in', 10, 30, 0);
  const noiTam = A.tinhCuMayAnime('inner_monologue', 10, 30, 0);
  const chibi = A.tinhCuMayAnime('chibi_reaction', 10, 30, 0);
  if (!eye.hienDaiCatMat || eye.moDaiCatMat < 0.9 || !noiTam.hienVienToiNoiTam || noiTam.doDiuTongMau <= 0 || !chibi.hienNenPopArt) {
    baoLoi('eye_cut_in / inner_monologue / chibi_reaction thieu dai cat mat, vien toi noi tam hoac nen pop-art');
  }

  // shot_reverse_shot luan phien dung nhip thoai
  const luotSrs = [
    { nhanVatId: 'a', noiDung: 'x', batDauFrame: 0, ketThucFrame: 30 },
    { nhanVatId: 'b', noiDung: 'y', batDauFrame: 40, ketThucFrame: 80 },
  ];
  const srsA = A.chonNguoiTrongKhungSRS(10, 90, luotSrs, 'a', 'b');
  const srsLang = A.chonNguoiTrongKhungSRS(34, 90, luotSrs, 'a', 'b');
  const srsB = A.chonNguoiTrongKhungSRS(50, 90, luotSrs, 'a', 'b');
  const srsKhongLuot = A.chonNguoiTrongKhungSRS(80, 90, undefined, 'a', 'b');
  if (
    srsA.nhanVatId !== 'a' ||
    srsLang.nhanVatId !== 'b' ||
    !srsLang.laPhanUng ||
    srsB.nhanVatId !== 'b' ||
    srsKhongLuot.nhanVatId !== 'b' ||
    !srsKhongLuot.laPhanUng
  ) {
    baoLoi('chonNguoiTrongKhungSRS chua luan phien nguoi noi / phan ung nguoi nghe theo nhip thoai');
  }

  // Bong bong: an o 4 cu may nghiem tuc, chi giu chibi_reaction / cau tau hai
  for (const g of ['over_the_shoulder', 'shot_reverse_shot', 'dutch_angle', 'inner_monologue']) {
    if (A.coHienBongBongAnime(g, true) || !A.laCuMayAnimeNghiemTuc(g) || !A.CU_MAY_ANIME_NGHIEM_TUC.has(g)) {
      baoLoi(`Cu may nghiem tuc ${g} phai an bong bong thoai`);
    }
  }
  if (!A.coHienBongBongAnime('chibi_reaction') || A.coHienBongBongAnime('eye_cut_in', false) || !A.coHienBongBongAnime('eye_cut_in', true)) {
    baoLoi('coHienBongBongAnime chi duoc giu bong bong o chibi_reaction hoac cau tau hai');
  }

  // Dinh tuyen tuong thich nguoc: canh khong co gocMayAnime / bo cuc chuyen biet KHONG vao CanhAnime
  if (
    A.laCanhDungKhungAnime({ boCuc: 'doi_thoai' }) ||
    A.laCanhDungKhungAnime({ boCuc: 'giai_thich_toan', gocMayAnime: 'dramatic_zoom_speedlines' }) ||
    A.laCanhDungKhungAnime({ boCuc: 'mo_dau', gocMayAnime: 'establishing_pan' }) ||
    A.laCanhDungKhungAnime({ boCuc: 'doi_thoai', gocMayAnime: 'over_the_shoulder', mayQuay: { gocQuay: 'chia_doi_man_hinh' } }) ||
    !A.laCanhDungKhungAnime({ boCuc: 'doi_thoai', gocMayAnime: 'shot_reverse_shot' }) ||
    !A.laCanhDungKhungAnime({ boCuc: 'hai_huoc', gocMayAnime: 'chibi_reaction' })
  ) {
    baoLoi('laCanhDungKhungAnime dinh tuyen sai (phai tuong thich nguoc va giu bo cuc chuyen biet)');
  }
  for (const tenMau of ['mau_pythagoras.json', 'mau_v2_tuong_tac.json', 'mau_v3_dien_anh.json']) {
    const mau = JSON.parse(fs.readFileSync(path.join(gocDuAn, 'du_lieu', tenMau), 'utf8'));
    const soAnime = (mau.chuong ?? []).flatMap((c) => c.canh ?? []).filter((c) => A.laCanhDungKhungAnime(c)).length;
    if (soAnime !== 0) {
      baoLoi(`Kich ban mau cu ${tenMau} khong duoc bi dinh tuyen sang CanhAnime (${soAnime} canh)`);
    }
  }

  // Phu de Phim Anime: the ten + vach mau, in nghieng cho noi tam
  const banDoPd = { joan: { id: 'joan', ten: 'Joan Clarke', mauChuDao: '#C2410C' }, alan: { id: 'alan', ten: 'Alan Turing', mauChuDao: '#2F6FDE' } };
  const pdNoiTam = A.tinhPhuDeAnime(
    { id: 'c1', boCuc: 'doi_thoai', boiCanh: 'thu_vien_co_dien', tuFrame: 0, denFrame: 60, loiThoai: 'Neu anh ay dung...', gocMayAnime: 'inner_monologue', nguoiNoi: 'joan', nhanVat: [] },
    10,
    banDoPd,
  );
  const pdSrs = A.tinhPhuDeAnime(
    { id: 'c2', boCuc: 'doi_thoai', boiCanh: 'thu_vien_co_dien', tuFrame: 0, denFrame: 60, loiThoai: 'x', gocMayAnime: 'shot_reverse_shot', luotThoai: luotSrs.map((l) => ({ ...l, nhanVatId: l.nhanVatId === 'a' ? 'alan' : 'joan' })), nhanVat: [{ id: 'alan', x: 600, y: 860, huong: 'phai', hanhDong: 'dung_tho', bieuCam: 'binh_thuong', bongBongThoai: 'x' }] },
    10,
    banDoPd,
  );
  if (!pdNoiTam || !pdNoiTam.inNghieng || pdNoiTam.ten !== 'Joan Clarke' || !pdSrs || pdSrs.ten !== 'Alan Turing' || pdSrs.mauNhanDien !== '#2F6FDE' || pdSrs.inNghieng) {
    baoLoi(`tinhPhuDeAnime sai (noi tam=${JSON.stringify(pdNoiTam)}, srs=${JSON.stringify(pdSrs)})`);
  }
  if (A.taoNoiDungTheDiaDiem({ tieuDeNho: 'Bletchley Park', namMoc: '1939' }) !== 'Bletchley Park • 1939') {
    baoLoi('taoNoiDungTheDiaDiem phai ghep "Bletchley Park • 1939"');
  }

  // 3 chuyen canh Anime 8-10 frame
  if (A.DANH_SACH_CHUYEN_CANH_ANIME.length !== 3) {
    baoLoi('Phai co 3 chuyen canh Anime (anime_flash_cut, whip_pan_toc_do, iris_dong_mo)');
  }
  for (const loai of A.DANH_SACH_CHUYEN_CANH_ANIME) {
    const doDai = A.layDoDaiChuyenCanhAnime(loai);
    if (doDai < 8 || doDai > 10) baoLoi(`Chuyen canh ${loai} phai dai 8-10 frame (nhan ${doDai})`);
  }
  const iris0 = A.tinhChuyenCanhAnime('iris_dong_mo', 0);
  const iris4 = A.tinhChuyenCanhAnime('iris_dong_mo', 4);
  const iris9 = A.tinhChuyenCanhAnime('iris_dong_mo', 9);
  if (!iris0.hienCanhTruoc || iris4.giaTri > iris0.giaTri || iris9.hienCanhTruoc || iris9.giaTri < 1000) {
    baoLoi('iris_dong_mo phai dong tren canh truoc roi mo ra tren canh moi');
  }
  const flash5 = A.tinhChuyenCanhAnime('anime_flash_cut', 5);
  const whip8 = A.tinhChuyenCanhAnime('whip_pan_toc_do', 8);
  if (flash5.hienCanhTruoc || flash5.giaTri >= 1 || whip8.giaTri < 1900) {
    baoLoi('anime_flash_cut / whip_pan_toc_do tinh sai trang thai');
  }

  // Kiem tra ma nguon: KhungAnime, CanhAnime, NhanVatAnime, Thumbnail Poster Anime, VideoDai dinh tuyen
  const docSrc = (...p) => fs.readFileSync(path.join(gocDuAn, 'src', ...p), 'utf8');
  const srcKhung = docSrc('vfx', 'KhungAnime.tsx');
  const srcCanhAnime = docSrc('canh', 'CanhAnime.tsx');
  const srcNvAnime = docSrc('nhanvat', 'NhanVatAnime.tsx');
  const srcThumbAnime = docSrc('Thumbnail.tsx');
  const srcVideoAnime = docSrc('VideoDai.tsx');
  const srcNenAiAnime = docSrc('boicanh', 'NenMinhHoaAI.tsx');
  if (!['TheMocDiaDiem', 'VachTocDoToaTam', 'DaiCatCanMat', 'VienToiNoiTam', 'NenPopArtPastel', 'VfxHaiAnime', 'radialGradient'].every((k) => srcKhung.includes(k))) {
    baoLoi('KhungAnime.tsx thieu lop phu Anime (the dia diem / vach toc do / dai cat mat / vien noi tam radialGradient / pop-art / VFX hai)');
  }
  if (!srcCanhAnime.includes('CongThucMath') || !srcCanhAnime.includes('chonHuongMatTheoCuMay') || !srcCanhAnime.includes('cheDoChibi')) {
    baoLoi('CanhAnime.tsx phai dung CongThucMath (Eureka), chonHuongMatTheoCuMay va cheDoChibi');
  }
  if (!srcNvAnime.includes('bong_lung_sau_vai') || !srcNvAnime.includes('nghieng_3_4') || !srcNvAnime.includes('hair highlight band') || !srcNvAnime.includes('bong co')) {
    baoLoi('NhanVatAnime.tsx phai ve 3 goc mat, dai sang toc va bong co');
  }
  if (!srcThumbAnime.includes('NhanVatAnime') || !srcThumbAnime.includes('POSTER ANIME')) {
    baoLoi('Thumbnail.tsx phai dung NhanVatAnime theo bo cuc Poster Anime');
  }
  if (!srcVideoAnime.includes('<CanhAnime') || !srcVideoAnime.includes('<PhuDeAnime') || !srcVideoAnime.includes('ChuyenCanhAnimeKhung')) {
    baoLoi('VideoDai.tsx phai dinh tuyen CanhAnime, PhuDeAnime va 3 chuyen canh Anime');
  }
  if (!srcNenAiAnime.includes('LopTienCanhParallax')) {
    baoLoi('NenMinhHoaAI.tsx phai co lop tien canh Parallax (tia nang / la roi)');
  }
  const qa = JSON.parse(fs.readFileSync(path.join(gocDuAn, 'du_lieu', 'mau_v4_anime_qa.json'), 'utf8'));
  const canhQa = qa.chuong.flatMap((c) => c.canh);
  const tongQa = A.chuanHoaKhungHinhLienMach(qa.chuong).tongFrames;
  const gocQa = new Set(canhQa.map((c) => c.gocMayAnime));
  if (tongQa !== 300 || CU_MAY_8.some((g) => !gocQa.has(g))) {
    baoLoi(`mau_v4_anime_qa.json phai dai 300 frame va hoi tu du 8 cu may Anime (tong=${tongQa}, goc=${[...gocQa].join(',')})`);
  }
}
console.log(
  '[OK] Anime v4.0 Phan 2/2: 3 goc mat, khoa nhep mieng noi_tam/dan_chuyen, mat Anime chop 6f, Limited Animation on twos, Chibi spring 1.5-2s, 8 cu may Anime, SRS theo nhip thoai, an bong bong canh nghiem tuc, Phu de Phim Anime, 3 chuyen canh 8-10f, Thumbnail Poster Anime pass 100%.',
);

// 5o. Kiem dinh ANIME v4.0 PHAN 2B: Cinematic Manga-Webtoon (3 lop cel + screentone/hatching + rim light),
// mat almond 3 diem sang bat doi xung, quy tac 180 do, qua vai <= 25%, 8 cu may, chuyen canh tach ChuyenCanh.tsx,
// parallax da tang lech toc do, phu de phim & Poster Thumbnail A/B
{
  const A = MODULE_TEST;
  const docSrc = (...p) => fs.readFileSync(path.join(gocDuAn, 'src', ...p), 'utf8');

  // Quy tac 180 do: A (x nho) luon nua trai nhin phai, B luon nua phai nhin trai - bat ke ai noi, moi frame
  const dsNv = [
    { id: 'joan', x: 1300 },
    { id: 'alan', x: 600 },
  ];
  const t1 = A.khoaTruc180(dsNv, 'joan', 'alan');
  const t2 = A.khoaTruc180(dsNv, 'alan', 'joan');
  if (t1.benTrai !== 'alan' || t1.benPhai !== 'joan' || JSON.stringify(t1) !== JSON.stringify(t2)) {
    baoLoi(`Quy tac 180 do sai: truc phai co dinh alan=trai, joan=phai bat ke nguoi noi (nhan ${JSON.stringify(t1)} / ${JSON.stringify(t2)})`);
  }
  const vA = A.layViTriTheoTruc180(t1, 'alan');
  const vB = A.layViTriTheoTruc180(t1, 'joan');
  if (vA.ben !== 'trai' || vA.huong !== 'phai' || vB.ben !== 'phai' || vB.huong !== 'trai') {
    baoLoi('layViTriTheoTruc180: vai trai phai nhin sang phai, vai phai nhin sang trai');
  }
  const tBang = A.khoaTruc180([{ id: 'b', x: 900 }, { id: 'a', x: 900 }], 'b', 'a');
  if (tBang.benTrai !== 'a' || tBang.benPhai !== 'b') {
    baoLoi('khoaTruc180 phai on dinh tat dinh khi 2 vai cung x (so sanh id)');
  }
  // CanhAnime phai dung truc 180 cho SRS / dutch / qua vai, khong tinh lai theo nguoi noi tung frame
  const srcCanhAnime = docSrc('canh', 'CanhAnime.tsx');
  if (!srcCanhAnime.includes('khoaTruc180') || !srcCanhAnime.includes('layViTriTheoTruc180') || !srcCanhAnime.includes('tinhKhungQuaVai')) {
    baoLoi('CanhAnime.tsx phai khoa truc 180 do (khoaTruc180/layViTriTheoTruc180) va dung tinhKhungQuaVai');
  }

  // over_the_shoulder: nguoi nghe sau vai <= 25% be ngang, sat mep dung ben
  for (const ben of ['trai', 'phai']) {
    const k = A.tinhKhungQuaVai(ben);
    const nua = A.NUA_RONG_THAN_ANIME * k.tiLe;
    const mepTrong = ben === 'trai' ? k.x + nua : 1920 - (k.x - nua);
    if (k.chiemTiLe > 0.25 || mepTrong / 1920 > 0.25 || (ben === 'trai' ? k.x > 480 : k.x < 1440)) {
      baoLoi(`tinhKhungQuaVai(${ben}) vuot 25% man hinh (chiem ${k.chiemTiLe})`);
    }
  }
  if (A.chonHuongMatTheoCuMay('over_the_shoulder', 'tien_canh') !== 'bong_lung_sau_vai') {
    baoLoi('over_the_shoulder: nguoi nghe tien canh phai la bong_lung_sau_vai');
  }

  // Mat almond: 3 diem sang BAT DOI XUNG (khong doi xung guong qua tam)
  const ds = A.DIEM_SANG_MAT_ANIME;
  const doiXung = ds.some((a, i) => ds.some((b, j) => i !== j && Math.abs(a.x + b.x) < 0.02 && Math.abs(a.y + b.y) < 0.02 && Math.abs(a.rx - b.rx) < 0.02));
  if (ds.length !== 3 || doiXung || new Set(ds.map((d) => d.rx)).size !== 3) {
    baoLoi('DIEM_SANG_MAT_ANIME phai co dung 3 catchlights kich thuoc khac nhau, bat doi xung');
  }
  // Rim light theo cu may: lam lanh cho noi tam, vang cho Eureka
  if (A.chonMauRimTheoCuMay('inner_monologue').mau === A.chonMauRimTheoCuMay('dramatic_zoom_speedlines').mau) {
    baoLoi('chonMauRimTheoCuMay phai doi tong rim theo cu may (noi tam lanh vs Eureka am)');
  }

  // NhanVatAnime: 3 lop cel (multiply) + rim + screentone/hatching <pattern> + mat 3 tang + bong_lung_sau_vai
  const srcNv = docSrc('nhanvat', 'NhanVatAnime.tsx');
  const canCo = ['<pattern', '-ht', '-hc', "mixBlendMode: 'multiply'", 'LopLiem', 'BaLopCel', 'DIEM_SANG_MAT_ANIME', 'bong_lung_sau_vai', 'nghieng_3_4', 'chinh_dien', 'hair highlight band', 'bong co', 'irisGiua', 'taoChiThon'];
  const thieu = canCo.filter((k) => !srcNv.includes(k));
  if (thieu.length > 0) {
    baoLoi(`NhanVatAnime.tsx thieu thanh phan Manga-Webtoon: ${thieu.join(', ')}`);
  }

  // Dutch 4-6 do + zoom phu kin; dramatic zoom spring; noi tam vien toi; chibi pop-art
  for (let f = 0; f < 200; f += 7) {
    const du = A.tinhCuMayAnime('dutch_angle', f, 200, 3);
    if (Math.abs(du.rot) < 4 || Math.abs(du.rot) > 6 || du.zoom < A.tinhZoomPhuKinKhiXoay(Math.abs(du.rot))) {
      baoLoi(`dutch_angle frame ${f}: rot=${du.rot} zoom=${du.zoom} khong phu kin`);
      break;
    }
  }

  // Chuyen canh tach rieng src/vfx/ChuyenCanh.tsx, VideoDai dung lai
  const pathChuyenCanh = path.join(gocDuAn, 'src', 'vfx', 'ChuyenCanh.tsx');
  if (!fs.existsSync(pathChuyenCanh)) {
    baoLoi('Thieu src/vfx/ChuyenCanh.tsx (3 chuyen canh Anime)');
  } else {
    const srcCc = fs.readFileSync(pathChuyenCanh, 'utf8');
    if (!['anime_flash_cut', 'whip_pan_toc_do', 'iris_dong_mo', 'ChuyenCanhAnimeKhung'].every((k) => srcCc.includes(k))) {
      baoLoi('ChuyenCanh.tsx phai cai dat du 3 chuyen canh Anime');
    }
    if (!docSrc('VideoDai.tsx').includes("from './vfx/ChuyenCanh'")) {
      baoLoi('VideoDai.tsx phai import ChuyenCanhAnimeKhung tu ./vfx/ChuyenCanh');
    }
  }

  // Parallax da tang: 3 tang lech toc do tang dan (bui < la < khung toi), nguoc chieu panX
  const H = A.HE_SO_PARALLAX_TIEN_CANH;
  if (!(H.bui < H.la && H.la < H.khungToi) || A.tinhLechParallax(100, H.la) >= 0 || Math.abs(A.tinhLechParallax(999, 1)) > 180) {
    baoLoi('Parallax tien canh phai co 3 tang lech toc do tang dan, nguoc chieu pan va gioi han bien do');
  }

  // Vignette + tia sang cheo + vung sang sau lung trong khung Anime
  const srcKhung = docSrc('vfx', 'KhungAnime.tsx');
  if (!['VignetteDienAnh', 'TiaSangCheoDienAnh', 'VungSangSauLung'].every((k) => srcKhung.includes(k) && srcCanhAnime.includes(k))) {
    baoLoi('Khung Anime phai co VignetteDienAnh, TiaSangCheoDienAnh, VungSangSauLung va CanhAnime phai dung');
  }

  // Phu de phim: nhan ten + vet mau, in nghieng noi tam, an bong bong o 4 cu may nghiem tuc
  const srcPd = docSrc('canh', 'PhuDeAnime.tsx');
  if (!srcPd.includes('mauNhanDien') || !srcPd.includes('italic') || !srcPd.includes('paintOrder')) {
    baoLoi('PhuDeAnime.tsx phai co nhan ten mau nhan dien, in nghieng noi tam va vien chu paint-order');
  }
  for (const g of ['over_the_shoulder', 'shot_reverse_shot', 'dutch_angle', 'inner_monologue']) {
    if (A.coHienBongBongAnime(g)) baoLoi(`Cu may nghiem tuc ${g} khong duoc hien bong bong thoai`);
  }

  // Poster Thumbnail A/B: A bi an/kich tinh, B tuong phan/hai huoc, khong hardcode ten tap
  const srcThumb = docSrc('Thumbnail.tsx');
  if (!srcThumb.includes('BI AN / KICH TINH') || !srcThumb.includes('TUONG PHAN / HAI HUOC') || !srcThumb.includes('VfxHaiAnime')) {
    baoLoi('Thumbnail.tsx phai co bien the A (Bi an/Kich tinh) va B (Tuong phan/Hai huoc) Poster Anime');
  }
}
console.log(
  '[OK] Anime v4.0 Phan 2B Manga-Webtoon: 3 lop cel multiply + screentone/hatching + rim light, mat 3 diem sang bat doi xung, quy tac 180 do, qua vai <= 25%, dutch 4-6 do phu kin, ChuyenCanh.tsx, parallax 3 tang, vignette/tia sang, phu de phim & Poster A/B pass 100%.',
);

// 5p. Kiem dinh ANIME v4.1 HYBRID (Phan B2): anh chan dung AI tach nen uu tien, fallback SVG, khoa 180 do,
// dien xuat RMS / nhip tho / nhun 5 frame, speedlines sau nhan vat, eye_cut_in phu toi, Poster AI
{
  const A = MODULE_TEST;
  const docSrc = (...p) => fs.readFileSync(path.join(gocDuAn, 'src', ...p), 'utf8');
  const BO = {
    binh_thuong: 'nhan_vat/tap/nv/binh_thuong.png',
    vui_ve: 'nhan_vat/tap/nv/vui_ve.png',
    suy_tu: 'nhan_vat/tap/nv/suy_tu.png',
    bat_ngo: 'nhan_vat/tap/nv/bat_ngo.png',
    bong_lung: 'nhan_vat/tap/nv/bong_lung.png',
  };
  if (A.DANH_SACH_ANH_NHAN_VAT_AI.join(',') !== 'binh_thuong,vui_ve,suy_tu,bat_ngo,bong_lung') {
    baoLoi('v4.1: bo anh AI phai gom dung 5 tep binh_thuong, vui_ve, suy_tu, bat_ngo, bong_lung');
  }
  // Anh xa cam xuc -> 4 anh chuan
  const kyVong = {
    binh_thuong: 'binh_thuong',
    vui_tuoi: 'vui_ve',
    tinh_quai: 'vui_ve',
    tu_man: 'vui_ve',
    tram_tu: 'suy_tu',
    suy_tu: 'suy_tu',
    nghi_ngo: 'suy_tu',
    met_moi: 'suy_tu',
    hoang_mang: 'suy_tu',
    ngac_nhien: 'bat_ngo',
    bat_ngo: 'bat_ngo',
    hoang_hot: 'bat_ngo',
    khong_ro: 'binh_thuong',
  };
  for (const [cx, anh] of Object.entries(kyVong)) {
    if (A.anhXaCamXucSangAnhAi(cx) !== anh) baoLoi(`v4.1: cam xuc '${cx}' phai map sang anh '${anh}'`);
  }
  // Uu tien PNG khi co anhNhanVatAi; bong_lung cho goc qua vai; fallback SVG (null) khi thieu
  const t1 = A.chonTepAnhAi(BO, 'ngac_nhien', 'nghieng_3_4');
  if (!t1 || t1.tep !== BO.bat_ngo) baoLoi('v4.1: co anhNhanVatAi phai uu tien PNG bat_ngo cho ngac_nhien');
  const t2 = A.chonTepAnhAi(BO, 'binh_thuong', 'bong_lung_sau_vai');
  if (!t2 || t2.loai !== 'bong_lung' || t2.tep !== BO.bong_lung) baoLoi('v4.1: bong_lung_sau_vai phai dung bong_lung.png');
  if (A.chonTepAnhAi(null, 'vui_tuoi', 'chinh_dien') !== null || A.chonTepAnhAi({}, 'vui_tuoi', 'chinh_dien') !== null) {
    baoLoi('v4.1: thieu anhNhanVatAi phai tra null -> fallback NhanVatAnime SVG');
  }
  if (A.chonTepAnhAi({ binh_thuong: BO.binh_thuong }, 'binh_thuong', 'bong_lung_sau_vai') !== null) {
    baoLoi('v4.1: thieu bong_lung.png -> qua vai phai roi ve SVG bong lung');
  }
  const thieuVui = A.chonTepAnhAi({ binh_thuong: BO.binh_thuong }, 'vui_tuoi', 'chinh_dien');
  if (!thieuVui || thieuVui.tep !== BO.binh_thuong) baoLoi('v4.1: thieu anh bieu cam -> dung binh_thuong');
  // Lam sach JSON + loc theo file that co trong public/
  if (A.chuanHoaBoAnhAi({ vui_ve: 'a.png' }) !== null || A.chuanHoaBoAnhAi('x') !== null || A.chuanHoaBoAnhAi({ binh_thuong: 'a.jpg' }) !== null) {
    baoLoi('v4.1: chuanHoaBoAnhAi phai loai bo anh thieu binh_thuong / sai dinh dang');
  }
  const loc = A.chuanHoaBanDoAnhAi({ nv: BO, ma: { binh_thuong: 'nhan_vat/tap/ma/binh_thuong.png' } }, new Set([BO.binh_thuong, BO.vui_ve]));
  if (Object.keys(loc).join(',') !== 'nv' || loc.nv.bat_ngo || loc.nv.vui_ve !== BO.vui_ve) {
    baoLoi('v4.1: chuanHoaBanDoAnhAi phai loc anh khong ton tai trong public/ (fallback SVG an toan)');
  }
  // Khoa quy tac 180 do: anh goc nhin phai, 'trai' -> scaleX(-1)
  if (A.tinhLatAnhAi('trai').transform !== 'scaleX(-1)' || A.tinhLatAnhAi('phai').transform !== 'none') {
    baoLoi('v4.1: anh AI huong trai phai lat guong scaleX(-1), huong phai giu nguyen');
  }
  // Dien xuat: nhip tho 1.000-1.012 / +-2px; nhan nhip RMS 1.000-1.025 + nghieng +-1.2 do; nguoi nghe 0.86; tat dinh
  let maxTho = 0;
  let maxDy = 0;
  let maxNhan = 0;
  let maxXoay = 0;
  for (let f = 0; f < 300; f++) {
    const tho = A.tinhDienXuatAnhAi({ frame: f, seed: 77, kieuPhatNgon: 'dan_chuyen' });
    if (tho.scaleY < 1 || tho.scaleY > 1.0121 || Math.abs(tho.translateY) > 2.001 || tho.scaleX !== 1 || tho.xoay !== 0) {
      baoLoi(`v4.1: nhip tho vuot bien do tai frame ${f}: ${JSON.stringify(tho)}`);
      break;
    }
    maxTho = Math.max(maxTho, tho.scaleY);
    maxDy = Math.max(maxDy, Math.abs(tho.translateY));
    const noi = A.tinhDienXuatAnhAi({ frame: f, seed: 77, kieuPhatNgon: 'doi_thoai', laNguoiDangNoi: true, cuongDoGiong: 0.9 });
    maxNhan = Math.max(maxNhan, noi.scaleX);
    maxXoay = Math.max(maxXoay, Math.abs(noi.xoay));
    if (noi.scaleX > 1.0251 || Math.abs(noi.xoay) > 1.2 || noi.vienSang !== 1 || !noi.dangNhanNhip) {
      baoLoi(`v4.1: nhan nhip RMS vuot bien do tai frame ${f}: ${JSON.stringify(noi)}`);
      break;
    }
    const a = JSON.stringify(A.tinhDienXuatAnhAi({ frame: f, seed: 5, kieuPhatNgon: 'doi_thoai', laNguoiDangNoi: true, cuongDoGiong: 0.4 }));
    const b = JSON.stringify(A.tinhDienXuatAnhAi({ frame: f, seed: 5, kieuPhatNgon: 'doi_thoai', laNguoiDangNoi: true, cuongDoGiong: 0.4 }));
    if (a !== b) {
      baoLoi('v4.1: dien xuat anh AI phai tat dinh 100%');
      break;
    }
  }
  if (maxTho < 1.01 || maxDy < 1.9 || maxNhan < 1.015 || maxXoay < 0.8) {
    baoLoi(`v4.1: dien xuat anh AI qua yeu (tho ${maxTho}, dy ${maxDy}, nhan ${maxNhan}, xoay ${maxXoay})`);
  }
  const imLang = A.tinhDienXuatAnhAi({ frame: 40, seed: 1, kieuPhatNgon: 'doi_thoai', laNguoiDangNoi: true, cuongDoGiong: 0.02 });
  if (imLang.dangNhanNhip || imLang.scaleX !== 1) baoLoi('v4.1: RMS duoi nguong khong duoc nhan nhip');
  const noiTam = A.tinhDienXuatAnhAi({ frame: 40, seed: 1, kieuPhatNgon: 'noi_tam', laNguoiDangNoi: true, cuongDoGiong: 0.9 });
  if (noiTam.dangNhanNhip || noiTam.vienSang !== 0 || noiTam.xoay !== 0) baoLoi('v4.1: noi_tam phai dung tinh diu, khong nhan nhip');
  const nghe = A.tinhDienXuatAnhAi({ frame: 40, seed: 1, kieuPhatNgon: 'doi_thoai', dangNghe: true });
  if (nghe.doSang !== A.DO_SANG_NGUOI_NGHE || A.DO_SANG_NGUOI_NGHE !== 0.86 || !A.taoFilterAnhAi(nghe.doSang, null).includes('brightness(0.86)')) {
    baoLoi('v4.1: nguoi nghe phai ha sang brightness(0.86)');
  }
  // Nhun dan hoi 5 frame khi doi bieu cam
  if (A.SO_FRAME_NHUN_DOI_BIEU_CAM !== 5) baoLoi('v4.1: cu nhun doi bieu cam phai dai 5 frame');
  const nhun = A.tinhDienXuatAnhAi({ frame: 40, seed: 1, tienDoNhun: 0.5 });
  if (!(nhun.scaleY < 0.99 && nhun.scaleX > 1.01)) baoLoi('v4.1: cu nhun phai squash-stretch ro rang');
  const layAnh = (f) => A.anhXaCamXucSangAnhAi(f < 20 ? 'binh_thuong' : 'ngac_nhien');
  if (A.timFrameTuKhiDoiAnh(layAnh, 22) !== 2 || A.timFrameTuKhiDoiAnh(layAnh, 30) !== null || A.timFrameTuKhiDoiAnh(layAnh, 10) !== null) {
    baoLoi('v4.1: timFrameTuKhiDoiAnh phai phat hien dung lan doi anh trong 5 frame');
  }
  // Vien sang sac net: drop-shadow ban kinh 0, KHONG blur
  const fl = A.taoFilterAnhAi(1, { mau: '#FFE38A', doDay: 3, bongCung: 10 });
  if (!fl.includes('drop-shadow(3px 0 0 #FFE38A)') || /blur/i.test(fl) || A.taoFilterAnhAi(1, null) !== '') {
    baoLoi(`v4.1: vien sang anh AI phai sac net (drop-shadow ban kinh 0, khong blur): ${fl}`);
  }
  // eye_cut_in: dai mat 22%-42% anh PNG lap day dai cat
  if (A.DAI_MAT_ANH_AI.tu !== 0.22 || A.DAI_MAT_ANH_AI.den !== 0.42) baoLoi('v4.1: dai mat anh AI phai la 22%-42%');
  const k = A.tinhKhungCanMatAi(430, 0);
  const yTu = k.y + 0.22 * k.h;
  const yDen = k.y + 0.42 * k.h;
  if (Math.abs((yTu + yDen) / 2 - 540) > 1 || Math.abs(yDen - yTu - 430) > 1 || Math.abs(k.x + k.w / 2 - 960) > 1) {
    baoLoi(`v4.1: tinhKhungCanMatAi phai dat dai mat 22-42% vao giua dai cat (${JSON.stringify(k)})`);
  }
  const cm = A.chonAnhCanMatAi(BO, 'vui_tuoi');
  if (!cm || cm.loai !== 'bat_ngo' || A.chonAnhCanMatAi(BO, 'tram_tu').loai !== 'suy_tu' || A.chonAnhCanMatAi({ binh_thuong: 'x.png' }, 'tram_tu') !== null) {
    baoLoi('v4.1: eye_cut_in chi phong can anh AI suy_tu/bat_ngo, thieu -> can mat SVG');
  }
  // Khung anh AI khop dau/vai SVG
  if (A.KHUNG_ANH_AI.yTren !== -200 || A.KHUNG_ANH_AI.yDuoi !== 560 || Math.abs(A.KHUNG_ANH_AI.rong - 675.56) > 0.1) {
    baoLoi('v4.1: KHUNG_ANH_AI phai phu -200..560 ti le 640x720');
  }

  // Ma nguon: NhanVatAnime Hybrid, CanhAnime, KhungAnime, VideoDai, Thumbnail
  const srcNvB2 = docSrc('nhanvat', 'NhanVatAnime.tsx');
  if (!['boAnhAi', 'staticFile', 'chonTepAnhAi', 'tinhLatAnhAi', 'spring(', 'foreignObject', 'CanMatAnhAi', 'cheDoChibi', 'NhanVatAnhAi'].every((x) => srcNvB2.includes(x))) {
    baoLoi('v4.1: NhanVatAnime.tsx phai co che do Hybrid (boAnhAi + staticFile + lat 180 + spring nhun) va giu Chibi vector');
  }
  if (!srcNvB2.includes("const anhAi = !cheDoChibi && khung === 'ban_than' ? chonTepAnhAi")) {
    baoLoi('v4.1: NhanVatAnime phai uu tien PNG khi co anh (ban than, khong Chibi) va roi ve SVG khi thieu');
  }
  if (!srcNvB2.includes('maiThaiDuong') || !srcNvB2.includes('-htv') || !/than-htv[^\n]*doMo=\{0\.1[0-4]?\}/.test(srcNvB2)) {
    baoLoi('v4.1: SVG du phong phai co lon toc mai thai duong va screentone vai dong tong opacity 0.10-0.14');
  }
  const srcCa = docSrc('canh', 'CanhAnime.tsx');
  if (!srcCa.includes('lop="sau_nhan_vat"') || !srcCa.includes('LopPhuToiSauDaiCat') || !srcCa.includes('boAnhAi={boAnh(') || !srcCa.includes('cuongDoGiong') || !srcCa.includes('CanMatAnhAi')) {
    baoLoi('v4.1: CanhAnime phai dat speedlines sau nhan vat, phu toi eye_cut_in, truyen anh AI + RMS va can mat AI');
  }
  const viTriVach = srcCa.indexOf('lop="sau_nhan_vat"');
  const viTriNv = srcCa.indexOf('{lopNhanVat}');
  if (viTriVach < 0 || viTriNv < 0 || viTriVach > viTriNv) {
    baoLoi('v4.1: dramatic_zoom_speedlines: tia toc do phai ve TRUOC (nam sau) lop nhan vat');
  }
  const srcKh = docSrc('vfx', 'KhungAnime.tsx');
  if (!srcKh.includes("'rgba(8, 12, 24, 0.86)'") || !srcKh.includes("lop === 'sau_nhan_vat' ? undefined : 16")) {
    baoLoi('v4.1: KhungAnime phai co lop phu toi rgba(8, 12, 24, 0.86) va speedlines bo zIndex khi sau_nhan_vat');
  }
  const viTriPhu = srcCa.indexOf('<LopPhuToiSauDaiCat');
  const viTriDai = srcCa.indexOf('<DaiCatCanMat');
  if (viTriPhu < 0 || viTriPhu > viTriDai) baoLoi('v4.1: lop phu toi phai nam sau (ve truoc) dai cat mat');
  const srcVd = docSrc('VideoDai.tsx');
  if (!srcVd.includes('anhNhanVatAi={banDoAnhAi}') || !srcVd.includes('chuanHoaBanDoAnhAi(anhNhanVatAi, tapFilePublic)')) {
    baoLoi('v4.1: VideoDai phai loc anhNhanVatAi theo public/ va truyen vao CanhAnime');
  }
  const srcTh = docSrc('Thumbnail.tsx');
  if (!srcTh.includes('chuanHoaBoAnhAi(props.anhNhanVatAi') || !srcTh.includes('vienSangAi') || !srcTh.includes('tinhKhungChanDungPoster')) {
    baoLoi('v4.1: Thumbnail phai uu tien chan dung AI (vien sang sac net) va fallback SVG');
  }
  const kieu = docSrc('kieu_dai.ts');
  if (!kieu.includes('anhNhanVatAi?: Record<string, BoAnhNhanVatAi>') || !kieu.includes('anhNhanVatAi?: BoAnhNhanVatAi | null')) {
    baoLoi('v4.1: kieu_dai.ts phai khai bao anhNhanVatAi cho DuLieuVideoDai va PhuongAnThumbnail');
  }
  // Phu de mau giu chu so
  const mau = JSON.parse(fs.readFileSync(path.join(gocDuAn, 'du_lieu', 'mau_v4_anime_qa.json'), 'utf8'));
  const tatCaPhuDe = mau.chuong
    .flatMap((c) => c.canh)
    .flatMap((c) => [...(c.phuDe ?? []), ...(c.luotThoai ?? []).map((l) => l.noiDung)])
    .join(' | ');
  for (const so of ['18 tiếng', '2 năm', '1/26^3']) {
    if (!tatCaPhuDe.includes(so)) baoLoi(`v4.1: phu de mau_v4_anime_qa.json phai giu chu so "${so}"`);
  }
  if (/mười tám tiếng|hai năm|hai mươi sáu mũ ba/.test(tatCaPhuDe)) baoLoi('v4.1: phu de mau khong duoc doc so bang chu');
}
// ---------------------------------------------------------------------------
// v4.2: het vien trang sticker quanh PNG + eye_cut_in mat dung tam dai, vach toc do khong cat mat
// ---------------------------------------------------------------------------
{
  const A = MODULE_TEST;
  const docSrc = (...p) => fs.readFileSync(path.join(gocDuAn, 'src', ...p), 'utf8');
  const flNoi = A.taoFilterHoaSangAnhAi(1, true);
  const flNghe = A.taoFilterHoaSangAnhAi(A.DO_SANG_NGUOI_NGHE, false);
  if (/drop-shadow|blur/i.test(flNoi + flNghe) || !flNoi.includes('brightness(1.04)') || !flNghe.includes('brightness(0.86)')) {
    baoLoi(`v4.2: filter anh AI trong video phai hoa sang tu nhien, KHONG drop-shadow/vien (noi="${flNoi}", nghe="${flNghe}")`);
  }
  if (A.taoFilterHoaSangAnhAi(1, false) !== '') baoLoi('v4.2: nguoi trung tinh khong can filter');
  const srcNv42 = docSrc('nhanvat', 'NhanVatAnime.tsx');
  if (!srcNv42.includes('vienSangAi ? taoFilterAnhAi(doSang, vienSangAi) : taoFilterHoaSangAnhAi(') || srcNv42.includes('doDay: 2.2')) {
    baoLoi('v4.2: NhanVatAnhAi khong duoc them vien drop-shadow cho nguoi noi trong video (chi Poster ep buoc)');
  }
  // eye_cut_in: duong mat do tu anh -> dung tam doc 540 cua dai cat
  for (const tm of [0.2, 0.26, 0.32, 0.4]) {
    const kk = A.tinhKhungCanMatAi(430, 0, 1920, 1080, tm);
    if (Math.abs(kk.y + tm * kk.h - 540) > 1) baoLoi(`v4.2: tinhKhungCanMatAi phai dat duong mat ${tm} vao tam 540 (${JSON.stringify(kk)})`);
  }
  if (A.chuanHoaTamMatAi(0.9) !== A.TAM_MAT_AI_MAC_DINH || A.chuanHoaTamMatAi('x') !== A.TAM_MAT_AI_MAC_DINH || A.chuanHoaTamMatAi(0.27) !== 0.27) {
    baoLoi('v4.2: chuanHoaTamMatAi phai kep [0.14, 0.48] va roi ve mac dinh');
  }
  const bdTm = A.chuanHoaBanDoTamMatAi({ a: 0.25, b: 'x', c: 2 });
  if (bdTm.a !== 0.25 || 'b' in bdTm || bdTm.c !== A.TAM_MAT_AI_MAC_DINH) baoLoi('v4.2: chuanHoaBanDoTamMatAi sai');
  const srcCa42 = docSrc('canh', 'CanhAnime.tsx');
  const srcVd42 = docSrc('VideoDai.tsx');
  if (!srcCa42.includes('tamMat={tamMatNhanVatAi?.[nvNoi.id]}') || !srcVd42.includes('tamMatNhanVatAi={banDoTamMatAi}')) {
    baoLoi('v4.2: tamMatNhanVatAi phai duoc truyen VideoDai -> CanhAnime -> CanMatAnhAi');
  }
  // Vet toc do ngang trong dai cat: ve TRUOC children (nam sau mat) va chi o 2 le ngoai
  const srcKh42 = docSrc('vfx', 'KhungAnime.tsx');
  const thanDai = srcKh42.slice(srcKh42.indexOf('export const DaiCatCanMat'), srcKh42.indexOf('export const TiaSangLapLanh'));
  const viTriVet = thanDai.indexOf('key={`vet-${i}`}');
  const viTriCon = thanDai.indexOf('{children}');
  if (viTriVet < 0 || viTriCon < 0 || viTriVet > viTriCon || !thanDai.includes('LE_VET_TOC_DO_DAI_MAT')) {
    baoLoi('v4.2: vet toc do ngang trong dai cat mat phai nam SAU noi dung phong can va chi o 2 le ngoai');
  }
}
console.log('[OK] v4.2: anh AI khong vien sticker (nguoi noi noi nhe bang anh sang), eye_cut_in mat dung tam dai cat, vet toc do chi o 2 le sau mat.');
console.log(
  '[OK] Anime v4.1 Hybrid (B2): uu tien PNG AI / fallback SVG, map cam xuc -> 4 anh, bong_lung qua vai, khoa 180 do scaleX(-1), nhip tho + nhan RMS + nhun 5f, nguoi nghe 0.86, speedlines sau nhan vat, eye_cut_in phu toi + dai mat 22-42%, Poster AI pass 100%.',
);

// 6. Quet quy tac cam blur va Math.random() trong src/
const quyTacCam = [
  { ten: 'backdrop-filter: blur', regex: /backdrop-?filter\s*[:=][^;\n]*blur/i },
  { ten: 'filter: blur', regex: /\bfilter\s*[:=][^;\n]*blur/i },
  { ten: 'SVG <filter>', regex: /<filter\b/i },
  { ten: 'Math.random()', regex: /Math\.random\s*\(/ },
];

function quetThuMuc(thuMuc) {
  for (const entry of fs.readdirSync(thuMuc, { withFileTypes: true })) {
    const dayDu = path.join(thuMuc, entry.name);
    if (entry.isDirectory()) {
      quetThuMuc(dayDu);
    } else if (/\.(ts|tsx|js|mjs|css)$/.test(entry.name)) {
      const text = fs.readFileSync(dayDu, 'utf8');
      for (const qt of quyTacCam) {
        if (qt.regex.test(text)) {
          baoLoi(`Vi pham quy tac cam "${qt.ten}" tai ${path.relative(gocDuAn, dayDu)}`);
        }
      }
    }
  }
}

quetThuMuc(path.join(gocDuAn, 'src'));
console.log('[OK] Quet quy tac cam (blur / Math.random): sach 100%.');

if (loi.length > 0) {
  console.error('\n[THAT BAI] Phat hien loi kiem tra khung:');
  for (const l of loi) {
    console.error(`  - ${l}`);
  }
  process.exit(1);
}

console.log('\n[THANH CONG] Tat ca kiem tra khung v2.0 (Buoc 1 + Buoc 2: 8 gocQuay, tuDongFocusNguoiNoi, 4 doTuoi, 5 tuThe, 20 hanhDong FK, luotThoai, tuongTacKhanGia 3s, chiaDoiManHinh, Parallax, SFX, Lip-sync RMS & Quy tac cam) deu xanh!');
