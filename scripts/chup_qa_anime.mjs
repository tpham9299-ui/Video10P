// Chup 8 anh nghiem thu Anime v4.0 (bundle 1 lan, renderStill nhieu frame) vao out/qa_anime/.
// Dung: node scripts/chup_qa_anime.mjs [--chi=01,04] [--video]
//   --video : render them clip 10s out/qa_anime/xem_thu_anime_10s.mp4
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';

const goc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const thuMucRa = path.join(goc, 'out', 'qa_anime');
fs.mkdirSync(thuMucRa, { recursive: true });

const props = JSON.parse(fs.readFileSync(path.join(goc, 'du_lieu', 'mau_v4_anime_qa.json'), 'utf8'));

// Frame dai dien moi cu may (theo mau_v4_anime_qa.json, 300 frame)
const DANH_SACH_ANH = [
  { ma: '01', ten: '01_establishing_pan.png', frame: 44 },
  { ma: '02', ten: '02_over_the_shoulder.png', frame: 90 },
  { ma: '03', ten: '03_shot_reverse_shot.png', frame: 122 },
  { ma: '04', ten: '04_eye_cut_in.png', frame: 180 },
  { ma: '05', ten: '05_dramatic_zoom_speedlines.png', frame: 226 },
  { ma: '06', ten: '06_inner_monologue.png', frame: 258 },
  { ma: '07', ten: '07_chibi_reaction.png', frame: 293 },
];

const thamSo = process.argv.slice(2);
const chi = (thamSo.find((a) => a.startsWith('--chi=')) ?? '').replace('--chi=', '').split(',').filter(Boolean);
const coVideo = thamSo.includes('--video');
const chon = (ma) => chi.length === 0 || chi.includes(ma);

console.log('[QA] Dang bundle Remotion...');
const serveUrl = await bundle({ entryPoint: path.join(goc, 'src', 'index.ts') });

const comp = await selectComposition({ serveUrl, id: 'VideoDaiNguoiQue', inputProps: props });
for (const anh of DANH_SACH_ANH) {
  if (!chon(anh.ma)) continue;
  const ra = path.join(thuMucRa, anh.ten);
  await renderStill({ composition: comp, serveUrl, output: ra, frame: anh.frame, inputProps: props, overwrite: true });
  console.log(`[QA] ${anh.ten} (frame ${anh.frame})`);
}

const thumbs = [
  { ma: '08', ten: '08_thumbnail_poster_anime.png', bien_the: 1 },
  { ma: '08b', ten: '08b_thumbnail_poster_hai_huoc.png', bien_the: 2 },
];
for (const t of thumbs) {
  if (!chon(t.ma) && !(t.ma === '08b' && chon('08'))) continue;
  const thumbProps = { bien_the: t.bien_the };
  const compT = await selectComposition({ serveUrl, id: 'ThumbnailToanHoc', inputProps: thumbProps });
  await renderStill({ composition: compT, serveUrl, output: path.join(thuMucRa, t.ten), inputProps: thumbProps, overwrite: true });
  console.log(`[QA] ${t.ten}`);
}

if (coVideo) {
  const ra = path.join(thuMucRa, 'xem_thu_anime_10s.mp4');
  await renderMedia({ composition: comp, serveUrl, codec: 'h264', outputLocation: ra, inputProps: props, overwrite: true });
  console.log(`[QA] ${path.relative(goc, ra)}`);
}
console.log('[QA] Xong.');
