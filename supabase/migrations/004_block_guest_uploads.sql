-- ============================================================================
-- StudyShare — Migration 004: Block Guest/Anonymous File Uploads & Deletes
--
-- Security guarantees:
--   1. Only authenticated, NON-ANONYMOUS, NON-BANNED users may upload files
--      to public.files or the private 'study-files' Storage bucket.
--   2. Guests / anonymous visitors retain READ & DOWNLOAD access to existing
--      approved files and folders.
--   3. Guests cannot delete files. Students can delete only their own uploads.
--      Admins (role = 'admin', non-banned) can delete any file.
--   4. RLS remains strictly enabled; no service-role key required.
--   5. Idempotent: safe to run more than once.
-- ============================================================================

-- Helper: true only for registered (non-anonymous), non-banned accounts
create or replace function public.is_registered_user()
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
      and is_anonymous = false
      and is_banned = false
  );
$$;

-- Tighten upload security trigger: block anonymous/guest uploads server-side
create or replace function public.enforce_upload_security()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles%rowtype;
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

  if v_profile.is_anonymous then
    raise exception 'Registered student account required to upload files. Please sign in or register.';
  end if;

  new.uploader_id := auth.uid();
  new.is_anonymous_upload := false;
  new.uploader_name := v_profile.full_name;

  -- 25 MB limit for registered students & admins
  if new.file_size > 26214400 then
    raise exception 'Maximum file size is 25 MB.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_upload_security on public.files;
create trigger trg_enforce_upload_security
  before insert on public.files
  for each row execute function public.enforce_upload_security();

-- Update public.files INSERT & DELETE RLS policies
drop policy if exists "Non-banned users can upload files" on public.files;
drop policy if exists "Only registered non-banned users can upload files" on public.files;
create policy "Only registered non-banned users can upload files"
  on public.files for insert
  to authenticated
  with check (
    auth.uid() is not null
    and public.is_registered_user()
    and uploader_id = auth.uid()
  );

drop policy if exists "Users can update own files and admins can update any" on public.files;
create policy "Users can update own files and admins can update any"
  on public.files for update
  to authenticated
  using (public.is_admin() or (public.is_registered_user() and uploader_id = auth.uid()))
  with check (public.is_admin() or (public.is_registered_user() and uploader_id = auth.uid()));

drop policy if exists "Users can delete own files and admins can delete any" on public.files;
create policy "Users can delete own files and admins can delete any"
  on public.files for delete
  to authenticated
  using (public.is_admin() or (public.is_registered_user() and uploader_id = auth.uid()));

-- Update storage.objects INSERT & DELETE RLS policies for private 'study-files' bucket
drop policy if exists "Users can upload into their own uid folder" on storage.objects;
drop policy if exists "Only registered non-banned users can upload study files" on storage.objects;
create policy "Only registered non-banned users can upload study files"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'study-files'
    and auth.uid() is not null
    and public.is_registered_user()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own objects and admins can delete any" on storage.objects;
create policy "Users can delete own objects and admins can delete any"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'study-files'
    and (
      public.is_admin()
      or (
        public.is_registered_user()
        and (storage.foldername(name))[1] = auth.uid()::text
      )
    )
  );
