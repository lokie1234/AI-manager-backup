# Khóa AI for Managers — thiết kế

## Mục đích
EIU mở khóa ngắn "AI for Managers" cho lãnh đạo, quản lý, chuyên viên doanh nghiệp, cựu SV và SV.
Nội dung theo brochure `AI for Managers_SML.pdf` (5 trải nghiệm, 6 giờ thực hành) và kịch bản Module 1
trong `Content cho khóa claude.docx`. Toàn bộ nội dung bằng **tiếng Việt** (thuật ngữ như MCP, SOP,
Six Thinking Hats giữ nguyên, giải thích lần đầu). Phương pháp: thực hành trực tiếp, tình huống thực tế,
mỗi module ra một sản phẩm.

## Mục tiêu / không làm / tránh
- Mục tiêu: khóa mới hiển thị trên nền tảng như khóa Web App Development (2 section = 2 buổi, slide web
  tương tác, có nút sao chép prompt và tải skill), học viên làm được 5 sản phẩm thực hành.
- Không làm (v1): quiz/showcase native của nền tảng (đang gắn cứng course ID Web Dev trong
  `lib/webDevelopmentQuiz.ts`); bản PDF handout; xuất Drive builtin. Có thể thêm sau.
- Tránh: slide chữ ảnh/bitmap; chữ mồ côi; tràn khung; bịa tính năng công cụ (luôn ghi chú: quyền truy
  cập Gmail/Drive tùy tài khoản, kết quả AI phải kiểm chứng).

## Cách làm (đã chọn: Cách 1)
1. **Chọn:** renderer gọn riêng cho khóa, cắt từ `renderer.section2.tsx.txt` (giữ các layout chung:
   bìa, thẻ, bảng/so sánh, các bước, prompt + nút sao chép, checklist), `storyboard.json` mới, script build
   dùng chung nhận thư mục khóa. Đồng bộ thiết kế EIU, nhẹ, dễ sửa.
2. Chép nguyên renderer 270KB — kéo theo visual Git/Vercel thừa. Loại.
3. Upload PPTX/PDF — không sao chép prompt, không tải skill. Loại.

## Cấu trúc khóa
Course `ai-for-managers`, title "AI for Managers", mô tả: "Làm chủ AI · Nâng tầm quản lý · Bứt phá hiệu
suất doanh nghiệp." Hai section (`content_type = 'tsx'`):

### Buổi 1 (3 giờ) — Điều hành, đào tạo, dữ liệu
| Phần | Thời lượng | Slide (dự kiến) |
|---|---|---|
| Mở đầu: vì sao manager cần AI, công cụ (Gemini for Education @eiu.edu.vn, Bộ AI Skills, gói trả phí tùy chọn), 5 sản phẩm | 15' | 3 |
| M1 AI Executive Briefing — 8 slide theo docx (dịch Việt): buổi sáng lý tưởng, thói quen sáng, chi phí quá tải thông tin (bảng), gặp trợ lý điều hành (trước/sau), thử thách 3 ngày, Master Prompt (copy), cá nhân hóa bằng phỏng vấn (copy), từ briefing đến trợ lý tự động (bảng giờ + vai trò). Thêm 1 slide "Skill morning-brief-vn" (tải `.skill`, cách cài, câu kích hoạt "chào buổi sáng") | 45' | 9 |
| M2 SOP to Smart Training — vấn đề SOP khó học; quy trình đọc → trích xuất → trực quan hóa → quiz/tình huống; prompt mẫu (copy) dùng SOP mẫu; sản phẩm: tài liệu đào tạo + quiz | 50' | 6 |
| M3 AI Spreadsheet Analyst — MCP là gì (1 câu); kết nối AI với Excel qua MCP; làm sạch/chuẩn hóa; xu hướng, bất thường, insight; báo cáo cho quyết định; prompt từng bước (copy); phương án dự phòng: tải file lên Gemini | 55' | 7 |
| Tổng kết buổi 1 + chuẩn bị buổi 2 | 15' | 2 |

### Buổi 2 (3 giờ) — Quyết định và giải pháp số (ưu tiên Module 5)
| Phần | Thời lượng | Slide (dự kiến) |
|---|---|---|
| Mở đầu buổi 2 | 5' | 1 |
| M4 AI Decision Intelligence — không có quyết định hoàn hảo; quy trình 6 bước (làm rõ mục tiêu, Six Thinking Hats, phản biện & thiên kiến, đa góc nhìn, phản biện phương án & rủi ro, tổng hợp đề xuất); tình huống thực hành; skill `ho-tro-ra-quyet-dinh` (tải, cách dùng, nhật ký quyết định); sản phẩm: báo cáo đa chiều | 50' | 7 |
| M5 Build Your Own Business Web App (Gemini for Education) — chọn quy trình thủ công cần số hóa; viết mô tả yêu cầu (copy prompt); dựng giao diện; thêm chức năng & dữ liệu thực tế; kiểm thử với người dùng; cải tiến bằng prompt; trình diễn prototype; checklist bàn giao | 110' | 10 |
| Tổng kết khóa: 5 giá trị "Học để làm được", bước tiếp theo, liên hệ | 15' | 2 |

Tổng ≈ 27 slide buổi 1, ≈ 20 slide buổi 2.

## Kỹ thuật
- `course-content/ai-for-managers/`: `storyboard.json` (mỗi slide có `section` 1|2, `title`, `message`,
  `cards`, `visual`, tùy chọn `prompt`, `table`, `steps`, `download`, `note` cho giảng viên),
  `renderer.tsx.txt`, `skills/*.skill` (hai file từ `.orca/drops`), sinh `Section1.js`, `Section2.js`,
  `manifest.json`.
- Tải skill: file `.skill` nhúng data URL (≈8KB mỗi file) vào nút tải trên slide — không cần route mới.
- `scripts/build-web-app-course.cjs`: nhận tham số thư mục khóa (mặc định web-app-development, hành vi cũ
  giữ nguyên); phần showcase/quiz chỉ áp dụng khi có visual tương ứng.
- Migration mới `db/migrations/202611300001_ai_for_managers_course.sql`: insert course + 2 section
  (`on conflict do nothing`), UUID cố định; `sources.json` thêm 2 binding; tracing Next.js bao gồm thư mục
  mới (kiểm tra `next.config.ts`).
- Thiết kế: theo DESIGN.md của Web App Development (navy/vàng EIU, font Inter); không chữ mồ côi.

## Để builder tự quyết
Nội dung chi tiết M2, M3, M5 (theo khuôn M1: tình huống → prompt mẫu copy → cá nhân hóa → thảo luận),
SOP mẫu và bộ dữ liệu Excel mẫu hư cấu, tên visual, CSS cụ thể.

## Rủi ro đã biết
- Skill `sop-to-training` được nhắc trong docx nhưng chưa có file: M2 dùng prompt thay skill.
- Cần chạy migration trên DB thật và deploy thì khóa mới hiện trên site.

## Giải đáp sau khi review (quyết định của người làm)
- Truy cập: giống Web Dev — học viên mở khóa bằng passcode do admin tạo trong trang quản trị
  (`course_passcodes`); migration chỉ cần course + 2 section.
- M1: dịch docx sang tiếng Việt tự nhiên, giữ cấu trúc và ý từng slide (không dịch từng chữ).
- Hiển thị qua `UploadedSectionDeck` như Web Dev; nút tải `.skill` dùng data URL (iframe có allow-downloads).
- Kiểm tra: không chụp màn hình (theo AGENTS.md); build phải ra Web Dev `Section*.js` y hệt trước khi đổi
  script (so sha256) để chứng minh hành vi cũ giữ nguyên.
- M5 dự phòng: học viên chưa có tài khoản @eiu.edu.vn dùng Gemini/Claude bản miễn phí với cùng prompt.
- SOP mẫu và dữ liệu Excel mẫu là hư cấu, ghi rõ "dữ liệu minh họa".
