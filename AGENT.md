# Trạng thái bàn giao tác vụ (AGENT.md)

## Mốc hiện tại: `v3.6` — Khóa Giọng Dẫn Chuyện, Nhấn Nhá Prosody, Sửa Nhép Miệng, Camera 4 Cỡ Cảnh & Chống Lỗi Hình Ảnh/Kịch Bản

Toàn bộ nền tảng `v3.5` (Lai 2.5D + Clean Cinema UI + Nhạc nền 4 cảm xúc + Tự động đăng YouTube) đã được nâng cấp lên **`v3.6`** sau khi nghiệm thu tập thật đầu tiên (*Évariste Galois*), sửa dứt điểm 5 nhóm lỗi lớn; toàn bộ kiểm định offline (`npm run kiem-tra:all` ở cả chế độ thường và `CI=true`: 0 lỗi TS, toàn bộ kiểm khung Remotion xanh, 75/75 unit test Python xanh) đều đạt:

1. **Khóa giọng Người Dẫn Chuyện, điều biến Prosody & chuẩn hóa năm 4 chữ số cho TTS ([chuanbi_dai.py](file:///e:/Video10P/scripts/pipeline/chuanbi_dai.py), [chuan_hoa_doc_toan.py](file:///e:/Video10P/scripts/pipeline/chuan_hoa_doc_toan.py), [tao_kich_ban_10p.py](file:///e:/Video10P/scripts/pipeline/tao_kich_ban_10p.py))**:
   - Khóa cứng duy nhất 1 giọng `vi-VN-NamMinhNeural` (mặc định tốc độ kể chuyện YouTube giàu năng lượng `rate="+10%"`) cho Người Dẫn Chuyện ngôi thứ 3 và Mascot *Giáo Sư Pi* (`mascot_pi`) xuyên suốt tập, tuyệt đối không tự đảo sang giọng nữ `HoaiMyNeural`.
   - Phân tách rõ `kieuPhatNgon: "dan_chuyen" | "doi_thoai"` (mặc định `"dan_chuyen"`) và điều biến prosody `edge-tts` theo cảm xúc (`camXucGiong`): `hook`/`hai_huoc`/`kich_tinh` (`+14%`, `+4Hz`), `bi_an`/`tram_lang` (`-2%`, `-3Hz`), `giai_thich`/`binh_thuong` (`+8%`, `+1Hz`).
   - Trong `"doi_thoai"`, phân giọng theo giới tính/độ tuổi (cấm gán `HoaiMyNeural` cho nhân vật nam lịch sử): nam trẻ (`+12%`, `+6Hz`), nam lớn tuổi/giáo sư (`-2%`, `-7Hz`), chỉ dùng `vi-VN-HoaiMyNeural` khi nhân vật thực sự là nữ (`gioiTinh: "nu"`).
   - Chuẩn hóa năm 4 chữ số (`1823`, `1831`, `1805`, `2000`...) thành cách đọc tiếng Việt tự nhiên chỉ trên chuỗi đưa vào Edge TTS, giữ nguyên chữ số trong phụ đề hiển thị và `.srt`.

2. **Sửa triệt để lỗi nhân vật nhép miệng vào lời dẫn chuyện ([dien_xuat.ts](file:///e:/Video10P/src/nhanvat/dien_xuat.ts), [NguoiQueDong.tsx](file:///e:/Video10P/src/nhanvat/NguoiQueDong.tsx))**:
   - Khi `kieuPhatNgon === "dan_chuyen"`: khóa cứng `dangNoi = false` (và ẩn bong bóng thoại) cho toàn bộ nhân vật lịch sử trên sân khấu; chỉ giữ biểu cảm tĩnh theo tâm trạng và chỉ cho phép Mascot *Giáo Sư Pi* nhép miệng khi Mascot đang dẫn trực tiếp.
   - Khi `kieuPhatNgon === "doi_thoai"`: chỉ duy nhất nhân vật có `id === nguoiDangNoi` (hoặc lượt thoại đang hoạt động) mới nhép miệng theo RMS và hiện bong bóng thoại; nhân vật còn lại ngậm miệng và quay nhìn lắng nghe.

3. **Đạo diễn góc quay điện ảnh 4 cỡ cảnh & Safe Padding chống cắt mép ([dao_dien_camera.ts](file:///e:/Video10P/src/vfx/dao_dien_camera.ts), [MayQuayDong.tsx](file:///e:/Video10P/src/vfx/MayQuayDong.tsx), [ten_nhan_vat.ts](file:///e:/Video10P/src/nhanvat/ten_nhan_vat.ts), [CanhDoiThoai.tsx](file:///e:/Video10P/src/canh/CanhDoiThoai.tsx))**:
   - Hệ thống 4 cỡ cảnh đổi nhịp linh hoạt mỗi 3–5 giây (`tinhCoCanhTheoNhip`): `toan_canh` (`1.0 → 1.06`), `trung_canh` (`1.35`, bám nửa thân trên), `can_mat` (`1.75–1.95` + punch-in nhanh 6 frame bằng `spring()`), và `shot_reverse_shot` (`1.42`, đẩy trái/phải mượt theo người đang nói trong `CanhDoiThoai.tsx`).
   - Áp dụng `SAFE_PADDING_NGANG_PX = 273` (`>= 14%` hai biên trái/phải) qua `tinhViTriAnToanDoiThoai()` và kẹp ngang thẻ tên (`Nameplate`) trong `NguoiQueDong.tsx` để tên dài (`Évariste Galois`, `Joseph Fourier`, `Siméon Denis Poisson`) không bao giờ bị cắt mép.

4. **Sửa lỗi hình ảnh, đạo cụ, báo cổ, bối cảnh nhà tù, End-Screen, chống lặp kịch bản & log ảnh AI**:
   - [CanhBaoChiCo.tsx](file:///e:/Video10P/src/canh/CanhBaoChiCo.tsx) & [ke_chuyen_v35_logic.ts](file:///e:/Video10P/src/canh/ke_chuyen_v35_logic.ts): giữ 100% tiếng Việt có dấu (`toLocaleUpperCase('vi-VN')`) và vẽ tranh minh họa phẳng theo 6 chủ đề bối cảnh (`nha_tu`, `hoc_vien`, `pho_co`, `hanh_trinh`, `vu_tru`, `ban_thao`) thay cho biểu tượng phong bì cứng.
   - [moi_truong_logic.ts](file:///e:/Video10P/src/boicanh/moi_truong_logic.ts), [BoiCanhMoi.tsx](file:///e:/Video10P/src/boicanh/BoiCanhMoi.tsx), [BoiCanhHoatHinh.tsx](file:///e:/Video10P/src/boicanh/BoiCanhHoatHinh.tsx): bổ sung bối cảnh thứ 23 `phong_giam_co` (nhà tù thế kỷ 19), chặn chọn nhầm đền/bờ biển Hy Lạp cho cảnh Pháp thế kỷ 19/nhà tù *Sainte-Pélagie*, và lọc bỏ đạo cụ `ly_ca_phe` / `tach_tra_nong` không khớp từ khóa hành động (như cảnh ném phấn/tranh luận).
   - [CanhKet.tsx](file:///e:/Video10P/src/canh/CanhKet.tsx): xóa bỏ chữ cứng `"Số máy 1729"` và tên tập Ramanujan/Cantor cố định; thay bằng gợi ý động/chung cho kênh **Story Math**.
   - [tao_kich_ban_10p.py](file:///e:/Video10P/scripts/pipeline/tao_kich_ban_10p.py) & [tao_boi_canh_ai.py](file:///e:/Video10P/scripts/pipeline/tao_boi_canh_ai.py): tăng cường chống lặp sự kiện lịch sử giữa các hồi (`lap_su_kien_giua_cac_hoi`), đảm bảo mục tiêu tổng thời lượng `>= 600s` ở tốc độ `+10%`, và in log rõ mã HTTP, tên model ảnh và số ảnh AI thành công / tổng cảnh khi skip hoặc lỗi trên GitHub Actions.
