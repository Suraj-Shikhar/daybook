-- Daybook schema. Paste this whole file into Supabase → SQL Editor → Run.

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  done boolean not null default false,
  due_date date not null default current_date,
  created_at timestamptz not null default now()
);

create table public.ideas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  text text not null,
  created_at timestamptz not null default now()
);

create table public.reels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  url text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

-- A skill with a recurring target, e.g. "Rust: 10 hours per week".
create table public.skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  target_hours numeric not null check (target_hours > 0),
  period text not null default 'week' check (period in ('week', 'month')),
  created_at timestamptz not null default now()
);

-- Hours spent on a skill on a given day.
create table public.skill_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  skill_id uuid not null references public.skills on delete cascade,
  hours numeric not null check (hours > 0),
  logged_on date not null default current_date,
  note text not null default '',  -- what was covered
  created_at timestamptz not null default now()
);

-- Learning content for a skill: topics to cover and links (courses, docs, videos).
create table public.skill_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  skill_id uuid not null references public.skills on delete cascade,
  text text not null,
  url text not null default '',
  done boolean not null default false,
  created_at timestamptz not null default now()
);

-- Every user only sees their own rows; every table syncs live across devices.
do $$
declare t text;
begin
  foreach t in array array['tasks', 'ideas', 'reels', 'skills', 'skill_logs', 'skill_items'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('create index on public.%I (user_id)', t);
    execute format('alter publication supabase_realtime add table public.%I', t);
  end loop;
end $$;
