-- Course settings live as JSON in courses.description. Give AI for Managers the same
-- passcodes and folder as Applied Agentic AI; skip if an admin already saved settings.
update public.courses
set language_label = 'vi',
    description = jsonb_build_object(
      'globalAccessCodes', '{}'::jsonb,
      'learningIdentityPolicy', coalesce(core.meta -> 'learningIdentityPolicy', '{"enabled":false,"fields":[]}'::jsonb),
      'hidden', false, 'hiddenSectionIds', '[]'::jsonb, 'terminableSectionIds', '[]'::jsonb,
      'summary', 'Làm chủ AI · Nâng tầm quản lý · Bứt phá hiệu suất doanh nghiệp.',
      'allowedEmails', coalesce(core.meta -> 'allowedEmails', '[]'::jsonb),
      'passcode', coalesce(core.meta ->> 'passcode', ''),
      'facilitatorPasscode', coalesce(core.meta ->> 'facilitatorPasscode', ''),
      'sectionAccessCodes', '{}'::jsonb, 'sectionPasscodes', '{}'::jsonb, 'sectionTemplates', '{}'::jsonb,
      'unlocked', false,
      'folderGroupId', coalesce(core.meta ->> 'folderGroupId', 'fg-ai-agentic'),
      'folderGroupName', coalesce(core.meta ->> 'folderGroupName', 'Chương Trình AI & Agentic'),
      'folderOrder', coalesce((core.meta ->> 'folderOrder')::int, 1)
    )::text,
    updated_at = now()
from (select coalesce((select description::jsonb from public.courses where slug = 'applied-agentic-ai' and description like '{%'), '{}'::jsonb) as meta) core
where slug = 'ai-for-managers' and coalesce(description, '') not like '{%';
