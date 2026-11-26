-- Push reminders and home-screen widget access.

-- One row per device/browser that allowed notifications.
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- When to remind each user, in their own time zone.
create table public.reminder_settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  enabled boolean not null default false,
  times text[] not null default '{09:00,20:00}',
  timezone text not null default 'UTC',
  updated_at timestamptz not null default now()
);

-- Which reminder slots were already sent, so each one goes out once per day.
create table public.reminder_sends (
  user_id uuid not null references auth.users on delete cascade,
  sent_on date not null,
  slot text not null,
  primary key (user_id, sent_on, slot)
);

-- Private key that lets a home-screen widget read a user's summary.
create table public.widget_tokens (
  token text primary key default encode(extensions.gen_random_bytes(24), 'hex'),
  user_id uuid not null unique default auth.uid() references auth.users on delete cascade,
  timezone text not null default 'UTC',
  created_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['push_subscriptions', 'reminder_settings', 'widget_tokens'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- Only the reminder function (service role) touches this table.
alter table public.reminder_sends enable row level security;

-- Run the reminder function every 15 minutes.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'daybook-reminders',
  '*/15 * * * *',
  $$ select net.http_post(
       url := 'https://wctxruiicegimmdnjpmf.supabase.co/functions/v1/send-reminders',
       headers := '{"Content-Type": "application/json"}'::jsonb,
       body := '{}'::jsonb
     ) $$
);
