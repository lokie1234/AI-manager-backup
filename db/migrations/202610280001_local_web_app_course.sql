-- Registers the Web App Development course whose compiled sections are bound by ID
-- in course-content/sources.json. Existing rows are left untouched.
insert into public.courses (id, slug, title, description, status)
values (
  'a857595d-def0-4543-9216-a680c6abfe26',
  'web-app-development',
  'AI-Powered Web App Development & Deployment',
  'Hiểu công cụ, làm chủ quy trình và sử dụng AI để phát triển, quản lý, triển khai ứng dụng web.',
  'active'
)
on conflict do nothing;

insert into public.course_sections (id, course_id, section_key, title, position, status, content_type, slide_count)
values
  ('47c1183e-a26e-4c5d-9937-88ec5a755a32', 'a857595d-def0-4543-9216-a680c6abfe26', 'web-app-development-section-1', 'Section 1 · Làm chủ VS Code, Node.js, Git và GitHub', 1, 'active', 'tsx', 30),
  ('2faaf285-a215-4874-a367-82c84ce46b2e', 'a857595d-def0-4543-9216-a680c6abfe26', 'web-app-development-section-2', 'Section 2', 2, 'active', 'tsx', 22)
on conflict do nothing;
