-- ============================================================================
-- StudyShare — Migration 005: Community Chat Space (Text-Only, RLS Protected)
--
-- Security guarantees:
--   1. Dedicated chat tables separated from files & private profiles.
--   2. Strictly plain-text messages (NO uploads/attachments columns or storage).
--   3. Guest display names are never trusted as verified identities or admin status.
--   4. Trigger enforces sender_type, user_id, length bounds, non-blank messages,
--      and rate limiting (max 5 msgs / 10 sec and 30 msgs / 5 min per user).
--   5. Only authorized admins (public.is_admin()) can delete messages or manage reports.
--   6. RLS enabled on all chat tables; idempotent migration.
-- ============================================================================

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  room text not null default 'general' check (room = 'general'),
  user_id uuid references public.profiles(id) on delete set null,
  display_name text not null check (char_length(trim(display_name)) between 1 and 40),
  sender_type text not null check (sender_type in ('student', 'admin', 'guest')),
  content text not null check (char_length(trim(content)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_messages_room_created
  on public.chat_messages (room, created_at desc);

create index if not exists idx_chat_messages_user_created
  on public.chat_messages (user_id, created_at desc);

create table if not exists public.chat_message_reports (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.chat_messages(id) on delete cascade,
  reporter_id uuid references public.profiles(id) on delete set null,
  reason text not null check (char_length(trim(reason)) between 1 and 200),
  status text not null default 'pending' check (status in ('pending', 'resolved', 'dismissed')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_message_reports_status
  on public.chat_message_reports (status);

create index if not exists idx_chat_message_reports_message_id
  on public.chat_message_reports (message_id);

-- Enforce identity, plain-text validation, and rate limits server-side
create or replace function public.enforce_chat_message_security()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles%rowtype;
  v_recent_10s integer;
  v_recent_5m integer;
  v_clean_content text;
  v_clean_name text;
begin
  if auth.uid() is null then
    raise exception 'Session required to send messages.';
  end if;

  select * into v_profile from public.profiles where id = auth.uid();
  if not found then
    raise exception 'User profile not found.';
  end if;

  if v_profile.is_banned then
    raise exception 'Your account is suspended from participating in chat.';
  end if;

  -- Force server-side room and user_id
  new.room := 'general';
  new.user_id := auth.uid();

  -- Sanitize and validate plain-text message content (reject blank / null bytes)
  v_clean_content := trim(replace(coalesce(new.content, ''), chr(0), ''));
  if char_length(v_clean_content) = 0 then
    raise exception 'Message cannot be empty.';
  end if;
  if char_length(v_clean_content) > 1000 then
    raise exception 'Message must be 1000 characters or fewer.';
  end if;
  new.content := v_clean_content;

  -- Server-enforced sender identity (never trust client sender_type)
  if v_profile.is_anonymous then
    v_clean_name := trim(replace(coalesce(new.display_name, ''), chr(0), ''));
    if char_length(v_clean_name) = 0 then
      raise exception 'Please enter a display name before sending a message.';
    end if;
    if char_length(v_clean_name) > 40 then
      raise exception 'Display name must be 40 characters or fewer.';
    end if;
    new.display_name := v_clean_name;
    new.sender_type := 'guest';
  else
    new.display_name := left(
      coalesce(nullif(trim(v_profile.full_name), ''), 'Student'),
      40
    );
    new.sender_type := case
      when v_profile.role = 'admin' then 'admin'
      else 'student'
    end;
  end if;

  -- Rate limit: max 5 messages per 10 seconds
  select count(*) into v_recent_10s
  from public.chat_messages
  where user_id = auth.uid()
    and created_at > now() - interval '10 seconds';

  if v_recent_10s >= 5 then
    raise exception 'You are sending messages too quickly. Please wait a few seconds.';
  end if;

  -- Rate limit: max 30 messages per 5 minutes
  select count(*) into v_recent_5m
  from public.chat_messages
  where user_id = auth.uid()
    and created_at > now() - interval '5 minutes';

  if v_recent_5m >= 30 then
    raise exception 'Chat rate limit reached (max 30 messages per 5 minutes). Please pause briefly.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_chat_message_security on public.chat_messages;
create trigger trg_enforce_chat_message_security
  before insert on public.chat_messages
  for each row execute function public.enforce_chat_message_security();

-- Enable Row Level Security
alter table public.chat_messages enable row level security;
alter table public.chat_message_reports enable row level security;

-- Lock down grants to least privilege
revoke all on public.chat_messages from anon, authenticated;
grant select, insert on public.chat_messages to authenticated;
grant delete on public.chat_messages to authenticated;

revoke all on public.chat_message_reports from anon, authenticated;
grant insert on public.chat_message_reports to authenticated;
grant select, update, delete on public.chat_message_reports to authenticated;

-- RLS Policies: chat_messages
drop policy if exists "Authenticated and guest users can read chat messages" on public.chat_messages;
create policy "Authenticated and guest users can read chat messages"
  on public.chat_messages for select
  to authenticated
  using (auth.uid() is not null);

drop policy if exists "Non-banned users can send chat messages" on public.chat_messages;
create policy "Non-banned users can send chat messages"
  on public.chat_messages for insert
  to authenticated
  with check (
    auth.uid() is not null
    and public.is_not_banned()
    and user_id = auth.uid()
  );

drop policy if exists "Only admins can delete chat messages" on public.chat_messages;
create policy "Only admins can delete chat messages"
  on public.chat_messages for delete
  to authenticated
  using (public.is_admin());

-- RLS Policies: chat_message_reports
drop policy if exists "Non-banned users can report chat messages" on public.chat_message_reports;
create policy "Non-banned users can report chat messages"
  on public.chat_message_reports for insert
  to authenticated
  with check (
    auth.uid() is not null
    and public.is_not_banned()
    and reporter_id = auth.uid()
  );

drop policy if exists "Only admins can view chat message reports" on public.chat_message_reports;
create policy "Only admins can view chat message reports"
  on public.chat_message_reports for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Only admins can update chat message reports" on public.chat_message_reports;
create policy "Only admins can update chat message reports"
  on public.chat_message_reports for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Only admins can delete chat message reports" on public.chat_message_reports;
create policy "Only admins can delete chat message reports"
  on public.chat_message_reports for delete
  to authenticated
  using (public.is_admin());

-- Enable Supabase Realtime for live chat updates (idempotent)
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'chat_messages'
  ) then
    alter publication supabase_realtime add table public.chat_messages;
  end if;
end;
$$;
