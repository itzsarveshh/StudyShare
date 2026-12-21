-- ============================================================================
-- StudyShare — Complete Supabase PostgreSQL Schema, RLS, Storage & Seed Data
-- ============================================================================

-- Enable required extensions
create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default 'Student',
  role text not null default 'student' check (role in ('student', 'admin')),
  is_anonymous boolean not null default false,
  is_banned boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 80),
  parent_id uuid references public.folders(id) on delete cascade,
  slug text not null,
  is_default boolean not null default false,
  sort_order integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_folders_unique_name_per_parent
  on public.folders (coalesce(parent_id, '00000000-0000-0000-0000-000000000000'::uuid), lower(name));

create index if not exists idx_folders_parent_id on public.folders(parent_id);

create table if not exists public.files (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 255),
  description text check (description is null or char_length(description) <= 1000),
  storage_path text not null unique,
  file_size bigint not null check (file_size > 0 and file_size <= 26214400),
  mime_type text not null,
  extension text not null check (extension in ('pdf','doc','docx','ppt','pptx','jpg','jpeg','png','txt','zip')),
  folder_id uuid not null references public.folders(id) on delete cascade,
  uploader_id uuid references public.profiles(id) on delete set null,
  uploader_name text not null default 'Anonymous',
  is_anonymous_upload boolean not null default false,
  download_count integer not null default 0 check (download_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_files_folder_id on public.files(folder_id);
create index if not exists idx_files_uploader_id on public.files(uploader_id);
create index if not exists idx_files_created_at on public.files(created_at desc);
create index if not exists idx_files_download_count on public.files(download_count desc);
create index if not exists idx_files_extension on public.files(extension);

create table if not exists public.file_reports (
  id uuid primary key default gen_random_uuid(),
  file_id uuid not null references public.files(id) on delete cascade,
  reporter_id uuid references public.profiles(id) on delete set null,
  reason text not null check (char_length(trim(reason)) between 1 and 200),
  details text check (details is null or char_length(details) <= 1000),
  status text not null default 'pending' check (status in ('pending', 'resolved', 'dismissed')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_file_reports_status on public.file_reports(status);
create index if not exists idx_file_reports_file_id on public.file_reports(file_id);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  actor_name text not null default 'System',
  action text not null,
  target_type text not null check (target_type in ('file', 'folder', 'user', 'report')),
  target_id text,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_logs_created_at on public.activity_logs(created_at desc);

-- ----------------------------------------------------------------------------
-- 2. SECURITY HELPER FUNCTIONS & TRIGGERS
-- ----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and is_banned = false
  );
$$;

create or replace function public.is_not_banned()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and is_banned = false
  );
$$;

-- Automatically create a profile row when a new auth user signs up (including anonymous)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_anon boolean;
  v_name text;
begin
  v_is_anon := coalesce(new.is_anonymous, false);
  if v_is_anon then
    v_name := 'Anonymous';
  else
    v_name := coalesce(
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Student'
    );
  end if;

  insert into public.profiles (id, email, full_name, role, is_anonymous)
  values (new.id, new.email, v_name, 'student', v_is_anon)
  on conflict (id) do update
    set email = excluded.email,
        is_anonymous = excluded.is_anonymous;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Enforce upload security, anonymous limits, and uploader identity server-side
create or replace function public.enforce_upload_security()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles%rowtype;
  v_recent_anon_uploads integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required to upload files.';
  end if;

  select * into v_profile from public.profiles where id = auth.uid();
  if not found then
    raise exception 'User profile not found.';
  end if;

  if v_profile.is_banned then
    raise exception 'Your account has been suspended from uploading.';
  end if;

  new.uploader_id := auth.uid();

  if v_profile.is_anonymous then
    new.is_anonymous_upload := true;
    new.uploader_name := 'Anonymous';

    -- 10 MB limit for anonymous uploads
    if new.file_size > 10485760 then
      raise exception 'Guest uploads are limited to 10 MB per file.';
    end if;

    -- Rate limit: max 3 uploads per hour per anonymous user
    select count(*) into v_recent_anon_uploads
    from public.files
    where uploader_id = auth.uid()
      and created_at > now() - interval '1 hour';

    if v_recent_anon_uploads >= 3 then
      raise exception 'Guest upload rate limit reached (max 3 files per hour). Sign in for higher limits.';
    end if;
  else
    new.is_anonymous_upload := false;
    new.uploader_name := v_profile.full_name;

    -- 25 MB limit for registered students
    if new.file_size > 26214400 then
      raise exception 'Maximum file size is 25 MB.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_upload_security on public.files;
create trigger trg_enforce_upload_security
  before insert on public.files
  for each row execute function public.enforce_upload_security();

-- Prevent non-admins from escalating their own role or unbanning themselves
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    new.role := old.role;
    new.is_banned := old.is_banned;
    new.is_anonymous := old.is_anonymous;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_fields on public.profiles;
create trigger trg_protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- Atomic download counter RPC (callable by any authenticated/guest user)
create or replace function public.increment_download_count(p_file_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required.';
  end if;

  update public.files
  set download_count = download_count + 1
  where id = p_file_id;
end;
$$;

-- Admin-only statistics RPC
create or replace function public.get_admin_stats()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Admin privileges required.';
  end if;

  select jsonb_build_object(
    'totalFiles', (select count(*) from public.files),
    'totalDownloads', (select coalesce(sum(download_count), 0) from public.files),
    'totalUsers', (select count(*) from public.profiles where is_anonymous = false),
    'anonymousUploads', (select count(*) from public.files where is_anonymous_upload = true),
    'pendingReports', (select count(*) from public.file_reports where status = 'pending'),
    'totalStorageBytes', (select coalesce(sum(file_size), 0) from public.files),
    'storageQuotaBytes', 1073741824
  ) into v_result;

  return v_result;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.folders enable row level security;
alter table public.files enable row level security;
alter table public.file_reports enable row level security;
alter table public.activity_logs enable row level security;

-- PROFILES
create policy "Users can view own profile and admins view all"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users can update own profile and admins update any"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- FOLDERS
create policy "Authenticated and guest users can view folders"
  on public.folders for select
  using (auth.uid() is not null);

create policy "Only admins can create folders"
  on public.folders for insert
  with check (public.is_admin());

create policy "Only admins can update folders"
  on public.folders for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Only admins can delete folders"
  on public.folders for delete
  using (public.is_admin());

-- FILES
create policy "Authenticated and guest users can view files"
  on public.files for select
  using (auth.uid() is not null);

create policy "Non-banned users can upload files"
  on public.files for insert
  with check (
    auth.uid() is not null
    and public.is_not_banned()
    and uploader_id = auth.uid()
  );

create policy "Users can update own files and admins can update any"
  on public.files for update
  using (public.is_admin() or uploader_id = auth.uid())
  with check (public.is_admin() or uploader_id = auth.uid());

create policy "Users can delete own files and admins can delete any"
  on public.files for delete
  using (public.is_admin() or uploader_id = auth.uid());

-- FILE REPORTS
create policy "Non-banned users can submit file reports"
  on public.file_reports for insert
  with check (
    auth.uid() is not null
    and public.is_not_banned()
    and reporter_id = auth.uid()
  );

create policy "Only admins can view file reports"
  on public.file_reports for select
  using (public.is_admin());

create policy "Only admins can update file reports"
  on public.file_reports for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Only admins can delete file reports"
  on public.file_reports for delete
  using (public.is_admin());

-- ACTIVITY LOGS
create policy "Only admins can view activity logs"
  on public.activity_logs for select
  using (public.is_admin());

create policy "Authenticated users can append own activity logs"
  on public.activity_logs for insert
  with check (auth.uid() is not null and user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 4. PRIVATE STORAGE BUCKET & STORAGE POLICIES
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'study-files',
  'study-files',
  false,
  26214400,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'image/jpeg',
    'image/png',
    'text/plain',
    'application/zip',
    'application/x-zip-compressed'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = 26214400;

create policy "Authenticated and guest users can read study files"
  on storage.objects for select
  using (
    bucket_id = 'study-files'
    and auth.uid() is not null
  );

create policy "Users can upload into their own uid folder"
  on storage.objects for insert
  with check (
    bucket_id = 'study-files'
    and auth.uid() is not null
    and public.is_not_banned()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can delete own objects and admins can delete any"
  on storage.objects for delete
  using (
    bucket_id = 'study-files'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

-- ----------------------------------------------------------------------------
-- 5. SEED DEFAULT FOLDERS & UNIT 1-5 SUBFOLDERS
-- ----------------------------------------------------------------------------

do $$
declare
  v_subjects text[] := array[
    'Engineering Physics',
    'Mathematics-I',
    'Basic Computer Engineering',
    'Basic Mechanical Engineering',
    'Basic Civil Engineering'
  ];
  v_extras text[] := array[
    'Assignments',
    'Previous Year Questions',
    'Notes and Reference Books'
  ];
  v_name text;
  v_slug text;
  v_parent_id uuid;
  v_idx integer := 0;
  v_unit integer;
begin
  -- Insert 5 subject folders + Unit 1..5 subfolders
  foreach v_name in array v_subjects loop
    v_idx := v_idx + 1;
    v_slug := trim(both '-' from regexp_replace(lower(v_name), '[^a-z0-9]+', '-', 'g'));

    select id into v_parent_id from public.folders where parent_id is null and lower(name) = lower(v_name);
    if v_parent_id is null then
      insert into public.folders (name, parent_id, slug, is_default, sort_order)
      values (v_name, null, v_slug, true, v_idx)
      returning id into v_parent_id;
    end if;

    for v_unit in 1..5 loop
      if not exists (
        select 1 from public.folders where parent_id = v_parent_id and lower(name) = lower('Unit ' || v_unit)
      ) then
        insert into public.folders (name, parent_id, slug, is_default, sort_order)
        values ('Unit ' || v_unit, v_parent_id, v_slug || '-unit-' || v_unit, true, v_unit);
      end if;
    end loop;
  end loop;

  -- Insert 3 general folders
  foreach v_name in array v_extras loop
    v_idx := v_idx + 1;
    v_slug := trim(both '-' from regexp_replace(lower(v_name), '[^a-z0-9]+', '-', 'g'));

    if not exists (select 1 from public.folders where parent_id is null and lower(name) = lower(v_name)) then
      insert into public.folders (name, parent_id, slug, is_default, sort_order)
      values (v_name, null, v_slug, true, v_idx);
    end if;
  end loop;
end;
$$;
