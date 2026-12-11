# AI for Managers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Đăng ký khóa "AI for Managers" (2 buổi) với slide web tiếng Việt sinh từ storyboard + renderer gọn.
**Architecture:** `course-content/ai-for-managers/{storyboard.json,renderer.tsx.txt,skills/}` → `scripts/build-course-deck.cjs ai-for-managers` (script mới; script Web Dev không đổi) sinh `Section1.js`, `Section2.js`, `manifest.json`; `sources.json` + migration gắn ID; `lib/compiledSectionMetadata.ts` gộp manifest khóa mới.
**Tech Stack:** Next.js, TypeScript transpile (h/Fragment JSX), Postgres migration.
**Spec:** `docs/superpowers/specs/2026-11-30-ai-for-managers-design.md`

## Global Constraints
- Course ID `5f0c2a91-7b3e-4d8a-9c61-2e4b8f1d7a30`, slug `ai-for-managers`; Section 1 `8d2e6b14-3c7a-4f59-a0e2-91b7c5d3e8f4` ("Buổi 1 · Điều hành, đào tạo và dữ liệu với AI"), Section 2 `c41f9a73-6e28-4b1d-8f05-7a3d2c9e6b18` ("Buổi 2 · Ra quyết định và xây dựng web app với AI").
- Mọi chữ hiển thị tiếng Việt; không ảnh chữ; không chữ mồ côi (`text-wrap: balance/pretty`, `&nbsp;`); khung 1280×720.
- Web Dev `Section1.js`, `Section2.js`, `manifest.json` phải giữ y hệt byte sau khi sửa script.

## Storyboard schema (hợp đồng giữa Task 2 và Task 3)
`{ title, summary, slides: Slide[] }`, `Slide = { section: 1|2, number, title, message, visual, cards: {title,text,detail?}[], prompt?, table?: {head: string[], rows: string[][]}, checks?: string[], download?: {label, skill: "morning-brief-vn"|"ho-tro-ra-quyet-dinh"}, verify?, note? }`.
`visual` ∈ `cover` (bìa buổi), `cards` (2–4 thẻ + dải thông điệp), `tabs` (3–6 thẻ bấm xem chi tiết), `table` (bảng 2–3 cột ≤7 hàng), `prompt` (thẻ trái + prompt sao chép phải), `checklist` (checks + verify), `download` (hướng dẫn cài skill + nút tải), `closing`.

## Review Focus
- Prompt dài (Master Prompt M1 ~25 dòng) phải cuộn trong textarea, không tràn slide.
- Bảng 7 hàng (M1 lịch 7:00–7:30) vừa khung.
- Nút tải `.skill` ra đúng tên file `morning-brief-vn.skill` / `ho-tro-ra-quyet-dinh.skill`.
- Khóa mới không có manifest → `getCompiledSectionMetadata` vẫn trả đúng slide count.
- Build không truyền tham số vẫn chỉ build Web Dev như cũ.

---

### Task 1: Hạ tầng khóa (lead tự làm)
**Files:** Create `scripts/build-course-deck.cjs`; Modify `lib/compiledSectionMetadata.ts`, `course-content/sources.json`; Create `db/migrations/202611300001_ai_for_managers_course.sql`, `course-content/ai-for-managers/skills/*.skill`, `tests/ai-for-managers-course.test.mjs`.
- [ ] Ghi sha256 3 file Web Dev hiện tại.
- [ ] Script mới `scripts/build-course-deck.cjs <dir>` (đổi kế hoạch: không đụng script Web Dev → không thể hồi quy); assets = `{ 'Course Inter', 'skill:<name>': data:application/zip;base64 }`.
- [ ] Metadata: gộp `ai-for-managers/manifest.json`.
- [ ] Migration: insert course + 2 section (`content_type 'tsx'`, `on conflict do nothing`).
- [ ] Test: sources.json có 2 binding mới trỏ file tồn tại; manifest có teachingSlides > 0; Section JS chứa "AI for Managers".
- [ ] Chạy build Web Dev, so sha256 → y hệt.

### Task 2: Nội dung storyboard (sub-agent Sonnet — agy hết quota)
**Files:** Create `course-content/ai-for-managers/storyboard.json`. Theo spec (Buổi 1 ≈27, Buổi 2 ≈20 slide), M1 dịch từ docx, prompt viết tiếng Việt.

### Task 3: Renderer (lead tự làm — agy hết quota)
**Files:** Create `course-content/ai-for-managers/renderer.tsx.txt`, cắt từ `web-app-development/renderer.section2.tsx.txt` (localCopyButton, s2 CSS, s2Flow/s2Tabs/s2Checklist/s2Prompt), thêm `table`, `download`, `cover`, `closing`. `export default course.slides.map(s => () => slide(s))`.

### Task 4: Build, kiểm tra, commit (lead)
- [ ] `node scripts/build-course-deck.cjs ai-for-managers`; so sha Web Dev (không đổi).
- [ ] `npm run lint && npm test`.
- [ ] Commit.
