// Nghiem thu Anime v4.1 Hybrid (AI 2x2 Portrait + Pillow Chroma-Key + 8 cu may).
// Dung: node scripts/chup_qa_hybrid.mjs [--video] [--tao-lai-chan-dung] [--chi=01,03]
//   1) Neu public/nhan_vat/mau_v4_anime_qa/<id>/ chua du 5 PNG: ve luoi 2x2 SVG tren phong #00FF00
//      (scripts/qa_hybrid/LuoiChanDungSvg.tsx) -> tach nen bang CHINH pipeline Pillow
//      (tao_nhan_vat_ai.py --tach-tu-file) -> 4 bieu cam + bong_lung.png. (Anh AI that duoc giu nguyen neu da co.)
//   2) Chup 6 anh vao out/qa_anime_hybrid/ (qua vai bong_lung, ban than doi thoai, eye_cut_in,
//      dramatic_zoom_speedlines, chibi_reaction, ThumbnailToanHoc).
//   3) --video: render out/qa_anime_hybrid/xem_thu_hybrid_10s.mp4
import path from 'node:path';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';

const goc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SLUG = 'mau_v4_anime_qa';
const thuMucRa = path.join(goc, 'out', 'qa_anime_hybrid');
const thuMucLuoi = path.join(thuMucRa, '_luoi');
const thuMucNhanVat = path.join(goc, 'public', 'nhan_vat', SLUG);
const TEP_BAT_BUOC = ['binh_thuong', 'vui_ve', 'suy_tu', 'bat_ngo', 'bong_lung'];
fs.mkdirSync(thuMucLuoi, { recursive: true });

const thamSo = process.argv.slice(2);
const coVideo = thamSo.includes('--video');
const taoLai = thamSo.includes('--tao-lai-chan-dung');
const chi = (thamSo.find((a) => a.startsWith('--chi=')) ?? '').replace('--chi=', '').split(',').filter(Boolean);
const chon = (ma) => chi.length === 0 || chi.includes(ma);

const props = JSON.parse(fs.readFileSync(path.join(goc, 'du_lieu', `${SLUG}.json`), 'utf8'));
const duBoAnh = (id) => TEP_BAT_BUOC.every((t) => fs.existsSync(path.join(thuMucNhanVat, id, `${t}.png`)));

// ---- 1. Bo anh minh hoa sach (chi khi chua co anh AI that) ----
const canTao = props.danhSachNhanVat.filter((nv) => taoLai || !duBoAnh(nv.id));
if (canTao.length > 0) {
  console.log(`[QA-Hybrid] Ve luoi chan dung 2x2 cho: ${canTao.map((n) => n.id).join(', ')}`);
  const serveLuoi = await bundle({ entryPoint: path.join(goc, 'scripts', 'qa_hybrid', 'LuoiChanDungSvg.tsx') });
  for (const nv of canTao) {
    const inputProps = { thongTin: nv };
    const comp = await selectComposition({ serveUrl: serveLuoi, id: 'LuoiChanDungSvg', inputProps });
    const tepLuoi = path.join(thuMucLuoi, `${nv.id}_luoi_2x2.png`);
    await renderStill({ composition: comp, serveUrl: serveLuoi, output: tepLuoi, inputProps, imageFormat: 'png', overwrite: true });
    const thuMucDich = path.join(thuMucNhanVat, nv.id);
    const kq = spawnSync(
      'python',
      ['-X', 'utf8', path.join(goc, 'scripts', 'pipeline', 'tao_nhan_vat_ai.py'), '--slug', SLUG, '--tach-tu-file', tepLuoi, '--thu-muc-ra', thuMucDich],
      { cwd: goc, encoding: 'utf8' },
    );
    process.stdout.write(kq.stdout || '');
    process.stderr.write(kq.stderr || '');
    if (kq.status !== 0) {
      console.error(`[QA-Hybrid] Tach nen that bai cho ${nv.id} -> nhan vat nay dung SVG.`);
      continue;
    }
    // v4.2: GOP (khong ghi de) meta.json Python vua ghi (tamMat do tu anh) voi ghi chu nguon QA
    const fileMeta = path.join(thuMucDich, 'meta.json');
    let metaPy = {};
    try {
      metaPy = JSON.parse(fs.readFileSync(fileMeta, 'utf8'));
    } catch {
      metaPy = {};
    }
    fs.writeFileSync(
      fileMeta,
      `${JSON.stringify({ ...metaPy, id: nv.id, nguon: 'minh_hoa_svg_qa', ghiChu: 'Bo anh minh hoa sach (khong co quota model tao anh) di qua pipeline Pillow chroma-key' }, null, 2)}\n`,
      'utf8',
    );
  }
}

// ---- 2. Gan anhNhanVatAi cho nhan vat du 5 PNG ----
const anhNhanVatAi = {};
for (const nv of props.danhSachNhanVat) {
  if (duBoAnh(nv.id)) {
    anhNhanVatAi[nv.id] = Object.fromEntries(TEP_BAT_BUOC.map((t) => [t, `nhan_vat/${SLUG}/${nv.id}/${t}.png`]));
  }
}
// v4.2: duong mat do tu anh (meta.json.tamMat) -> eye_cut_in can dung tam dai cat
const tamMatNhanVatAi = {};
for (const id of Object.keys(anhNhanVatAi)) {
  try {
    const meta = JSON.parse(fs.readFileSync(path.join(thuMucNhanVat, id, 'meta.json'), 'utf8'));
    if (typeof meta.tamMat === 'number') tamMatNhanVatAi[id] = meta.tamMat;
  } catch {
    /* thieu meta -> Remotion dung tam mac dinh */
  }
}
console.log(
  `[QA-Hybrid] anhNhanVatAi: ${Object.keys(anhNhanVatAi).join(', ') || '(trong -> fallback SVG)'} | tamMat: ${JSON.stringify(tamMatNhanVatAi)}`,
);
const propsHybrid = { ...props, anhNhanVatAi, tamMatNhanVatAi };

console.log('[QA-Hybrid] Dang bundle Remotion...');
const serveUrl = await bundle({ entryPoint: path.join(goc, 'src', 'index.ts') });
const comp = await selectComposition({ serveUrl, id: 'VideoDaiNguoiQue', inputProps: propsHybrid });

const DANH_SACH_ANH = [
  { ma: '01', ten: '01_qua_vai_bong_lung.png', frame: 92 },
  { ma: '02', ten: '02_ban_than_doi_thoai.png', frame: 122 },
  { ma: '03', ten: '03_eye_cut_in.png', frame: 180 },
  { ma: '04', ten: '04_dramatic_zoom_speedlines.png', frame: 226 },
  { ma: '05', ten: '05_chibi_reaction.png', frame: 293 },
];
for (const anh of DANH_SACH_ANH) {
  if (!chon(anh.ma)) continue;
  await renderStill({ composition: comp, serveUrl, output: path.join(thuMucRa, anh.ten), frame: anh.frame, inputProps: propsHybrid, overwrite: true });
  console.log(`[QA-Hybrid] ${anh.ten} (frame ${anh.frame})`);
}

if (chon('06')) {
  const nvChinh = props.danhSachNhanVat[0];
  for (const bt of [1, 2]) {
    const thumbProps = {
      bien_the: bt,
      tieuDeLon: bt === 1 ? 'MẬT MÃ ENIGMA' : 'CỖ MÁY TÊN... CÁI BOM?!',
      nhanPhu: 'BLETCHLEY PARK 1939',
      congThucLatex: 'P = \\left(\\frac{1}{26}\\right)^{3}',
      boiCanh: 'phong_thi_nghiem_co',
      nhanVat: nvChinh,
      ...(anhNhanVatAi[nvChinh.id] ? { anhNhanVatAi: anhNhanVatAi[nvChinh.id] } : {}),
    };
    const compT = await selectComposition({ serveUrl, id: 'ThumbnailToanHoc', inputProps: thumbProps });
    const ten = bt === 1 ? '06_thumbnail_poster_bi_an.png' : '06b_thumbnail_poster_tuong_phan.png';
    await renderStill({ composition: compT, serveUrl, output: path.join(thuMucRa, ten), inputProps: thumbProps, overwrite: true });
    console.log(`[QA-Hybrid] ${ten}`);
  }
}

if (coVideo) {
  const ra = path.join(thuMucRa, 'xem_thu_hybrid_10s.mp4');
  await renderMedia({ composition: comp, serveUrl, codec: 'h264', outputLocation: ra, inputProps: propsHybrid, overwrite: true });
  console.log(`[QA-Hybrid] ${path.relative(goc, ra)}`);
}
console.log('[QA-Hybrid] Xong.');
