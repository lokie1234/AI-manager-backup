-- Registers the AI for Managers course whose compiled sections are bound by ID
-- in course-content/sources.json. Existing rows are left untouched.
insert into public.courses (id, slug, title, description, status)
values (
  '5f0c2a91-7b3e-4d8a-9c61-2e4b8f1d7a30',
  'ai-for-managers',
  'AI for Managers',
  'Làm chủ AI · Nâng tầm quản lý · Bứt phá hiệu suất doanh nghiệp.',
  'active'
)
on conflict do nothing;

insert into public.course_sections (id, course_id, section_key, title, position, status, content_type, slide_count)
values
  ('8d2e6b14-3c7a-4f59-a0e2-91b7c5d3e8f4', '5f0c2a91-7b3e-4d8a-9c61-2e4b8f1d7a30', 'ai-for-managers-section-1', 'Buổi 1 · Điều hành, đào tạo và dữ liệu với AI', 1, 'active', 'tsx', 27),
  ('c41f9a73-6e28-4b1d-8f05-7a3d2c9e6b18', '5f0c2a91-7b3e-4d8a-9c61-2e4b8f1d7a30', 'ai-for-managers-section-2', 'Buổi 2 · Ra quyết định và xây dựng web app với AI', 2, 'active', 'tsx', 20)
on conflict do nothing;
