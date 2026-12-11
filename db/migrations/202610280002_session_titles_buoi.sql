-- Sessions are presented as "Buổi N" (e.g. "Section 1 · X" becomes "Buổi 1 · X").
update public.course_sections
set title = regexp_replace(title, '^Section\s+(\d+)', 'Buổi \1'), updated_at = now()
where title ~ '^Section\s+\d+';
