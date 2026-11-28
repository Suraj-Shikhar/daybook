-- Optional daily nudge per skill when no session was logged that day (sent by send-reminders).
alter table public.skills
  add column remind_at text check (remind_at ~ '^\d{2}:\d{2}$'),
  add column timezone text not null default 'UTC';
