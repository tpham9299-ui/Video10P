# Dự án Phim Hoạt Hình Anime Đối Thoại Kể Chuyện Toán Học (`v4.0 Anime Đấu Trí & Độc thoại`)

Remotion `16:9` (`1920×1080`, `30fps` + `<Still>` Thumbnail `1280×720`), TypeScript strict + **Hệ thống AI tự chủ khép kín kích hoạt bởi Google Apps Script (Python stdlib + GitHub Actions `workflow_dispatch` + Tự động đăng YouTube hẹn giờ `+07:00`)** theo kiến trúc **`v4.0 Anime Đấu Trí & Độc thoại` (Naruto / One Piece × Dr. Stone, đồ họa Cinematic Manga-Webtoon)** xây trên nền **Lai 2.5D & Kể Chuyện Điện Ảnh `v3.6`**: mọi cảnh có `gocMayAnime` đi qua `CanhAnime` với **nhân vật Anime Cel-Shaded 3 lớp (màu gốc gradient → bóng `mix-blend multiply` + Manga Screentone halftone/hatching `<pattern>` → Rim Light vàng/lam theo cú máy) bằng mặt nạ liềm tất định + viền offset sẫm dày dần phía bóng**, bán thân/toàn thân 3 góc mặt (`chinh_dien`, `nghieng_3_4`, `bong_lung_sau_vai`), cằm sắc có mảng khối, cổ thon bóng tam giác, vai/khuỷu tay phân lớp, mắt almond (mí trên dày + mống 3 tầng + **3 điểm sáng bất đối xứng** + mí chớp 6f + lông mày vẽ đè tóc mái), tóc nhiều lớp lọn nhọn + dải sáng ánh kim vát góc, bóng tóc mái đổ lên trán, Limited Animation on twos (tóc/vạt áo/nhịp thở), **khóa miệng im khi `noi_tam`/`dan_chuyen`**, **Chibi `spring()` 1.5–2s**, **Quy tắc 180 độ** (`khoaTruc180`: vai trái nhìn phải, vai phải nhìn trái suốt cảnh), **8 cú máy Anime** (`establishing_pan` + thẻ địa điểm + tiền cảnh khung tối, `over_the_shoulder` người nghe sau vai `<= 25%` khung, `shot_reverse_shot` theo nhịp thoại, `eye_cut_in`, `dutch_angle` 4–6°, `dramatic_zoom_speedlines` + KaTeX, `inner_monologue` viền tối radialGradient, `chibi_reaction` pop-art), **Phụ đề Phim Anime** (vạch màu + thẻ tên, in nghiêng nội tâm; ẩn bong bóng ở 4 cú máy nghiêm túc), **3 chuyển cảnh Anime 8–10f** (`anime_flash_cut`, `whip_pan_toc_do`, `iris_dong_mo` trong `src/vfx/ChuyenCanh.tsx`), vignette 4 góc + tia sáng chéo + vùng sáng sau lưng, Parallax tiền cảnh 3 tầng lệch tốc độ (bụi / lá rơi / khung tối) và **Thumbnail Poster Anime A (Bí ẩn/Kịch tính) / B (Tương phản/Hài hước)** nhân vật chiếm ~55% khung; kịch bản cũ không có `gocMayAnime` giữ nguyên hiển thị v3.6: bối cảnh minh họa truyện tranh châu Âu đồng nhất sinh bằng AI (`STYLE_BIBLE_BOI_CANH` + phân tích ánh sáng `Pillow` + log chi tiết mã HTTP/model/tỉ lệ thành công, fallback mượt về **23 bối cảnh Parallax SVG** gồm `phong_giam_co`), nhân vật truyện tranh viền mực `#1A1A1A` mặc **7 bộ trang phục 2 sắc độ + 7 kiểu tóc + 4 kiểu râu + bóng tiếp đất + 4 độ tuổi × 5 tư thế × 20 động tác FK**, **Mascot dẫn chuyện cố định của kênh (`mascot_pi`)**, **khóa giọng Người Dẫn Chuyện `vi-VN-NamMinhNeural` (+10%) + điều biến prosody theo cảm xúc + chuẩn hóa đọc năm 4 chữ số chỉ cho TTS**, **khóa nhép miệng `dan_chuyen` vs `doi_thoai`**, **13 góc quay điện ảnh** với 4 cỡ cảnh đổi nhịp 3–5s, **punch-in 6 frame bằng `spring()`**, **Shot-Reverse-Shot (`shot_reverse_shot` 1.42x) + safe padding `>= 14%` chống cắt Nameplate**, **3 khung hình kể chuyện** (`CanhBanDoHanhTrinh`, `CanhBaoChiCo` giữ 100% tiếng Việt có dấu + tranh theo bối cảnh, `CanhPhanUngCam`), **End-Screen 15s chuẩn YouTube kênh Story Math**, **nhạc nền đa cảm xúc 4 sắc thái crossfade 1.5s + ngắt nhạc punchline 0.8s**, **bong bóng chat 4 kiểu**, **14 VFX hoạt hình**, **chống lặp sự kiện giữa các hồi + mục tiêu `>= 600s`**, **Guardrail khóa dấu tiếng Việt** và **Thumbnail A/B ưu tiên ảnh nền AI**.

## Sơ đồ thư mục
```text
├── .env.example                           # Mẫu cấu hình GEMINI_API_KEYS, GEMINI_IMAGE_MODELS, giọng TTS v3.6, Mascot & OAuth YouTube tùy chọn
├── .gitignore                             # Loại trừ .env, node_modules/, out/, *.mp4, public/audio/, public/boi_canh/, cache_boi_canh.json & cache nặng
├── .github/workflows/tu-dong-video10p.yml # GitHub Actions 3 job + job bao-ket-qua: CHỈ chạy khi Google Apps Script gọi workflow_dispatch (ma_bai, chu_de, che_do=full|rieng_tu|khong_dang|chi_kich_ban), callback JSON về APPS_SCRIPT_WEBHOOK_URL
├── HUONG_DAN_TU_DONG.md                   # Hướng dẫn vận hành cục bộ, sinh bối cảnh AI, GitHub Actions kích hoạt từ Apps Script & tự động đăng YouTube
├── requirements.txt                       # Thư viện Python gọn nhẹ: edge-tts, Pillow (không cài SDK nặng)
├── du_lieu/
│   ├── bo_nho_hoc_hoi.json                # Bộ nhớ tự học bền vững (chu_de_da_lam + youtubeVideoId/youtubePublishAt, hang_doi_chu_de, <=25 bài học ưu tiên, phan_hoi_kenh)
│   ├── mau_pythagoras.json                # Kịch bản mẫu tương thích ngược 750 frames (25s), đủ 7 bố cục + SFX + bảng giảng Toán
│   ├── mau_v2_tuong_tac.json              # Kịch bản mẫu tương tác v2.0 (900 frames, 30s)
│   ├── mau_v3_dien_anh.json               # Kịch bản mẫu điện ảnh v3.0 (935 frames, ~31s): Euler & 7 cây cầu, 7 trang phục/tóc/râu, Clean Cinema UI, 4 góc cận mặt, 4 kiểu bong bóng, 6 VFX hài
│   ├── mau_v4_anime_qa.json               # Kịch bản QA Anime v4.0 (300 frames, 10s) hội tụ đủ 8 cú máy Anime + 3 chuyển cảnh Anime
│   └── <slug>/                            # Dữ liệu từng tập (tu_lieu_nghien_cuu.json, nhap_kich_ban.json, doc_duyet_kich_ban.md, du_lieu_render.json)
├── public/
│   ├── audio/<slug>/                      # Audio TTS theo từng <slug>/ (loại trừ bởi .gitignore)
│   ├── nhan_vat/<slug>/<id>/              # Chân dung AI v4.1 (binh_thuong, vui_ve, suy_tu, bat_ngo, bong_lung .png + meta.json) — trường anhNhanVatAi (loại trừ bởi .gitignore)
│   ├── boi_canh/<slug>/                   # Ảnh nền minh họa AI JPEG 16:9 <250KB theo <slug>/ (loại trừ bởi .gitignore)
│   ├── sfx/                               # 6 SFX hoạt hình (pop, ding, boing, crickets, whoosh, dramatic)
│   └── bgm/                               # 5 nhạc nền loop mượt: nhac_nen_nhe.mp3 + 4 sắc thái cảm xúc (vui_tuoi, bi_an, kich_tinh, tram_lang)
├── scripts/
│   ├── chup_qa_anime.mjs                  # Bundle 1 lần, chụp 8 ảnh nghiệm thu out/qa_anime/*.png (+ --video render clip 10s)
│   ├── test_khung.mjs                     # Kiểm định TS/Remotion v4.0 Anime Phần 2B (3 lớp cel + screentone/rim, 3 catchlight bất đối xứng, quy tắc 180°, qua vai <=25%, ChuyenCanh.tsx, parallax 3 tầng, vignette, phụ đề phim, Poster A/B) + (8 cú máy, 3 góc mặt, khóa miệng noi_tam, Chibi, phụ đề Anime, 3 chuyển cảnh, tương thích ngược mẫu cũ) + v3.6: khóa nhép miệng, 4 cỡ cảnh + punch-in 6f + shot_reverse_shot, safe padding >=14%, phong_giam_co, báo cổ, lọc đạo cụ, End-Screen & luật cấm
│   ├── test_pipeline.py                   # 106 unit test offline toàn chuỗi Python (v3.6 + Anime v4.0 phần 1) (khóa giọng/prosody, đọc năm 4 chữ số, chống lặp giữa các hồi, >=600s, log ảnh AI, nhạc 4 cảm xúc, dang_youtube.py)
│   └── pipeline/
│       ├── tao_am_thanh_mau.py            # Tổng hợp offline 6 SFX + 5 nhạc nền loop mượt (nhac_nen_nhe + 4 sắc thái cảm xúc) bằng stdlib + ffmpeg
│       ├── gemini_client.py               # Gemini REST text & Vision, xoay vòng key, fallback model & Google Search Grounding
│       ├── tao_boi_canh_ai.py             # Sinh 14-20 bối cảnh + 4-6 cận cảnh vật thể AI (gồm phong_giam_co), nén JPEG <250KB, cache hash, phân tích Pillow & log chi tiết mã HTTP/model/tỉ lệ thành công
│       ├── tao_nhan_vat_ai.py             # v4.1 B1: lưới chân dung Anime 2×2 (4 biểu cảm) cho <=3 nhân vật nói nhiều nhất, phông chroma #00FF00/#FF00FF thông minh, tách nền BFS Flood-Fill thuần Pillow + khử ám màu viền + QA Gate, chuẩn khung 640×720 PNG, tự sinh bong_lung.png, Checkpoint public/nhan_vat/<slug>/
│       ├── bo_nho_hoc_hoi.py              # Bộ nhớ tự học, chống trùng, xóa khỏi hàng đợi sau khi xong, giữ metadata YouTube & nạp số liệu YouTube
│       ├── dong_bo_youtube.py             # Cầu nối tùy chọn kéo thống kê YouTube Data API v3 bằng stdlib (tự tra youtubeVideoId từ bộ nhớ)
│       ├── dang_youtube.py                # Tự động đăng YouTube bằng Python stdlib (Resumable Upload 8MB, hẹn giờ publishAt +07:00, thumbnail, phụ đề .srt, thoát 0 khi thiếu secret)
│       ├── lay_refresh_token_youtube.py   # Tiện ích chạy 1 lần trên máy cá nhân lấy YOUTUBE_REFRESH_TOKEN trong 30s (thuần stdlib http.server + webbrowser)
│       ├── san_tim_chu_de.py              # Tự săn 6 chủ đề giàu giai thoại & nghiên cứu xuất timeline_su_kien, tu_dien_phat_am, goi_y_boi_canh_va_dao_cu
│       ├── tao_kich_ban_10p.py            # AI biên kịch & đạo diễn v3.6: kieuPhatNgon, camXucGiong, gioiTinh, phong_giam_co, shot_reverse_shot, chống lặp sự kiện giữa các hồi, >=600s & Guardrail dấu TV
│       ├── chuan_hoa_doc_toan.py          # Chuẩn hóa ký hiệu Toán, từ điển phát âm & năm 4 chữ số (1823 -> "một nghìn tám trăm hai mươi ba") chỉ cho Edge TTS, giữ nguyên phụ đề gốc
│       ├── chuanbi_dai.py                 # Khóa giọng dẫn chuyện NamMinhNeural (+10%), điều biến prosody theo cảm xúc, phân giọng hội thoại theo giới tính/độ tuổi, RMS 30fps, bối cảnh AI & xuất .srt
│       ├── render_dai.py                  # Chia chunk >120s, tối ưu CI=true, ghép FFmpeg nhạc 4 cảm xúc crossfade 1.5s + ngắt 0.8s + -14 LUFS, keyframe QA & Thumbnail A/B ưu tiên ảnh AI
│       ├── chay_tu_dong.py                # Lệnh chạy 1 chạm từ 1 câu chủ đề (hỗ trợ --tat-anh-ai)
│       └── san_xuat_lien_tuc.py           # Điều phối tự chủ (hỗ trợ --tat-anh-ai, --chi-chuan-bi, --hoan-tat-tu-meta)
└── src/
    ├── index.ts, Root.tsx                 # Composition VideoDaiNguoiQue (calculateMetadata) & Still ThumbnailToanHoc (1280×720)
    ├── Thumbnail.tsx                      # 3 biến thể Poster Anime: A Bí ẩn/Kịch tính, B Tương phản/Hài hước, 3 Eureka — nhân vật ~55% khung rim light, tiêu đề 3–5 từ cực lớn viền dày đọc rõ ở 320×180, ưu tiên ảnh nền AI
    ├── kieu_dai.ts                        # Hợp đồng dữ liệu v3.6 (23 bối cảnh, 13 góc quay, kieuPhatNgon, camXucGiong, gioiTinh, 10 bố cục, 4 sắc thái nhạc, Mascot, End-Screen)
    ├── VideoDai.tsx                       # Định tuyến CanhAnime + PhuDeAnime + 3 chuyển cảnh Anime 8–10f (ChuyenCanhAnimeKhung từ vfx/ChuyenCanh.tsx) (Hồi mở bằng establishing_pan gộp tên Hồi vào thẻ địa điểm) | Clean Cinema UI: tự đăng ký Mascot kênh, định tuyến 10 bố cục kể chuyện, TheTenHoi 2.8s, phụ đề viền mảnh, 0 gap frame
    ├── boicanh/                           # NenMinhHoaAI.tsx (Ken Burns + LopTienCanhParallax.tsx 3 tầng bụi/lá/khung tối lệch tốc độ, parallax_logic.ts) + nen_ai_logic.ts, BoiCanhHoatHinh.tsx, BoiCanhMoi.tsx (23 bối cảnh React.memo gồm PhongGiamCo), moi_truong_logic.ts (chuẩn hóa bối cảnh & lọc đạo cụ), SinhVatVaMoiTruong.tsx
    ├── canh/                              # CanhAnime.tsx (8 cú máy Anime, quy tắc 180°, vignette/tia sáng chéo/vùng sáng sau lưng), PhuDeAnime.tsx + phu_de_logic.ts (nhãn tên thẻ nghiêng + vệt màu, tinhPhuDeAnime, thẻ địa điểm), 12 component cảnh gồm CanhBaoChiCo (giữ dấu TV + 6 tranh minh họa bối cảnh), CanhKet (End-Screen Story Math), CanhDoiThoai (shot_reverse_shot + safe padding >=14%), ke_chuyen_v35_logic.ts
    ├── daocu/                             # CongThucMath.tsx (KaTeX), DaoCu.tsx (20 đạo cụ), MinhHoaToan.tsx & minh_hoa_hop_le.ts (100% JSON, không hardcode)
    ├── amthanh/sfx.ts                     # Bản đồ 6 SFX hoạt hình an toàn (đồng bộ 6 VFX hài & 4 kiểu bong bóng)
    ├── xuong/                             # duong_cong.ts, dong_tac.ts (20 chuỗi diễn xuất), he_xuong.ts (FK mềm + khóa góc cổ/đầu an toàn)
    ├── vfx/                               # cu_may_anime.ts (8 cú máy + 3 chuyển cảnh Anime + khoaTruc180, re-export qua dao_dien_camera.ts), ChuyenCanh.tsx (3 chuyển cảnh Anime 8–10f), KhungAnime.tsx (thẻ địa điểm, vạch tốc độ, dải cắt mắt, viền nội tâm, pop-art, VFX hài, bong bóng Chibi, VignetteDienAnh, TiaSangCheoDienAnh, VungSangSauLung), tat_dinh.ts, dao_dien_camera.ts + MayQuayDong.tsx (13 góc quay, 4 cỡ cảnh đổi nhịp 3-5s, punch-in 6f spring(), shot_reverse_shot), vi_tri_vfx.ts + HieuUngHoatHinh.tsx (14 VFX)
    └── nhanvat/                           # NhanVatAnime.tsx + anime_logic.ts (Cel-Shading 3 lớp multiply/screentone/rim, mắt almond 3 catchlight, tinhKhungQuaVai, chonMauRimTheoCuMay, 3 góc mặt, Limited Animation, khóa miệng, Chibi spring), mascot_kenh.ts, dien_xuat.ts (khóa nhép miệng dan_chuyen vs doi_thoai), lip_sync.ts (RMS 4 khẩu hình), ten_nhan_vat.ts (safe padding >=14%), hoa_trang_va_anh_sang.ts, TrangPhucVaToc.tsx, NguoiQueDong.tsx
```

## Luật cấm tuyệt đối
- **CẤM** `backdrop-filter: blur`, `filter: blur`, SVG `<filter>` blur ở mọi nơi trong `src/`.
- **CẤM** `Math.random()` ở mọi nơi trong `src/`. Toàn bộ chuyển động, không khí, sinh vật, thời tiết, nháy mắt, nhép miệng, đồ họa hình học, bản đồ, báo cổ, phản ứng câm và thumbnail phải tất định 100% theo `useCurrentFrame()`, RMS tiền tính toán hoặc `bamTatDinh`.
- **CẤM** dữ liệu fallback hardcode của tập Pythagoras trong `src/` hay pipeline cho tập khác; **CẤM** hardcode biển số `"1729"` hay tên tập Ramanujan/Cantor cố định trong End-Screen.
- **KHÔNG** cài thêm thư viện Python nặng; chỉ dùng Python stdlib + `edge-tts` + `Pillow`.
- **KHÔNG** ghi cứng API key hay OAuth token trong mã nguồn; chỉ đọc từ `.env` / GitHub Secrets (`GEMINI_API_KEYS`, `GEMINI_API_KEY`, `GEMINI_IMAGE_MODELS`; `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_REFRESH_TOKEN`, `YOUTUBE_API_KEY` tùy chọn).
- Luôn tương thích Windows (`python -X utf8`), mã hóa UTF-8, xuống dòng `LF`.
- Phong cách xuyên suốt: hoạt hình kể chuyện lịch sử Toán học thiên nhiên + hài hước dí dỏm, **KHÔNG đánh đấm**.

## Lệnh kiểm tra & chạy nhanh
- Kiểm tra toàn bộ (TypeScript + khung Remotion v4.0 Anime + 106 unit test Python): `npm run kiem-tra:all`
- Kiểm tra riêng Remotion/TS/v4.0 Anime: `npm run kiem-tra`
- Kiểm tra riêng pipeline Python (offline): `python -X utf8 scripts/test_pipeline.py`
- Mở Remotion Studio: `npm run dev`
- Sinh lại 6 SFX & 5 nhạc nền mẫu (`nhac_nen_nhe` + 4 sắc thái cảm xúc): `python -X utf8 scripts/pipeline/tao_am_thanh_mau.py`
- Lấy Refresh Token YouTube 1 lần trong 30 giây: `python -X utf8 scripts/pipeline/lay_refresh_token_youtube.py`
- Tự động đăng YouTube kèm hẹn giờ công khai 19:30 VN: `python -X utf8 scripts/pipeline/dang_youtube.py --slug <ten> --gio-cong-khai-vn "19:30" --cach-ngay 0`
- Chạy hệ thống AI tự chủ (1 lệnh cục bộ, tự sinh bối cảnh AI hoặc truyền `--tat-anh-ai` để dùng SVG): `python -X utf8 scripts/pipeline/san_xuat_lien_tuc.py --so-tap 1`
- Render thử Thumbnail A/B (`1280×720`): `npx remotion still src/index.ts ThumbnailToanHoc out/mau_thumbnail_check.png`
- Render clip QA Anime 10s: `npx remotion render src/index.ts VideoDaiNguoiQue out/qa_anime/xem_thu_anime_10s.mp4 --props=du_lieu/mau_v4_anime_qa.json`
- Chụp 8 ảnh nghiệm thu Anime (+ clip 10s): `node scripts/chup_qa_anime.mjs --video` (chỉ vài ảnh: `--chi=02,03`)
- Trạng thái kiểm thử gần nhất (Phần 2B): `npm run kiem-tra:all` — TypeScript sạch, toàn bộ kiểm định khung Remotion (gồm khối Phần 2B) xanh, 97/106 unit test Python PASS, 0 hỏng.
