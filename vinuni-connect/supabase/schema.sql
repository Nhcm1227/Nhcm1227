-- VinUni Connect: chạy toàn bộ file này trong Supabase → SQL Editor (một lần).

-- ============ PROFILES ============
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  major text default '',
  class_year text default '',
  bio text default '',
  created_at timestamptz not null default now()
);

-- Chặn email ngoài trường (BEFORE INSERT) và tạo profile (AFTER INSERT)
create or replace function public.check_vinuni_email()
returns trigger
language plpgsql
as $$
begin
  if lower(new.email) not like '%@vinuni.edu.vn' then
    raise exception 'Chỉ chấp nhận email @vinuni.edu.vn';
  end if;
  return new;
end;
$$;

create or replace function public.create_profile()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists check_vinuni_email on auth.users;
drop trigger if exists create_profile on auth.users;
create trigger check_vinuni_email before insert on auth.users
  for each row execute function public.check_vinuni_email();
create trigger create_profile after insert on auth.users
  for each row execute function public.create_profile();

-- ============ POSTS ============
-- category: general | question | study | exam | project | startup
create table if not exists public.posts (
  id bigint generated always as identity primary key,
  author_id uuid not null references public.profiles(id) on delete cascade,
  category text not null default 'general'
    check (category in ('general','question','study','exam','project','startup')),
  title text not null check (char_length(title) between 1 and 200),
  content text not null default '' check (char_length(content) <= 10000),
  created_at timestamptz not null default now()
);
create index if not exists posts_created_idx on public.posts (created_at desc);
create index if not exists posts_category_idx on public.posts (category, created_at desc);

create table if not exists public.comments (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments (post_id, created_at);

create table if not exists public.likes (
  post_id bigint not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (post_id, user_id)
);

-- ============ DOCUMENTS ============
create table if not exists public.documents (
  id bigint generated always as identity primary key,
  uploader_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  course_code text not null default '',
  description text default '',
  file_path text not null,
  file_name text not null,
  created_at timestamptz not null default now()
);
create index if not exists documents_course_idx on public.documents (course_code);

-- ============ ROW LEVEL SECURITY ============
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.documents enable row level security;

-- Chỉ người đã đăng nhập mới xem được; chỉ chủ sở hữu mới sửa/xoá
drop policy if exists "read profiles" on public.profiles;
create policy "read profiles" on public.profiles for select to authenticated using (true);
drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "read posts" on public.posts;
create policy "read posts" on public.posts for select to authenticated using (true);
drop policy if exists "insert own posts" on public.posts;
create policy "insert own posts" on public.posts for insert to authenticated with check (author_id = auth.uid());
drop policy if exists "delete own posts" on public.posts;
create policy "delete own posts" on public.posts for delete to authenticated using (author_id = auth.uid());

drop policy if exists "read comments" on public.comments;
create policy "read comments" on public.comments for select to authenticated using (true);
drop policy if exists "insert own comments" on public.comments;
create policy "insert own comments" on public.comments for insert to authenticated with check (author_id = auth.uid());
drop policy if exists "delete own comments" on public.comments;
create policy "delete own comments" on public.comments for delete to authenticated using (author_id = auth.uid());

drop policy if exists "read likes" on public.likes;
create policy "read likes" on public.likes for select to authenticated using (true);
drop policy if exists "insert own likes" on public.likes;
create policy "insert own likes" on public.likes for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "delete own likes" on public.likes;
create policy "delete own likes" on public.likes for delete to authenticated using (user_id = auth.uid());

drop policy if exists "read documents" on public.documents;
create policy "read documents" on public.documents for select to authenticated using (true);
drop policy if exists "insert own documents" on public.documents;
create policy "insert own documents" on public.documents for insert to authenticated with check (uploader_id = auth.uid());
drop policy if exists "delete own documents" on public.documents;
create policy "delete own documents" on public.documents for delete to authenticated using (uploader_id = auth.uid());

-- ============ STORAGE (tài liệu) ============
insert into storage.buckets (id, name, public, file_size_limit)
values ('documents', 'documents', false, 20971520) -- 20 MB
on conflict (id) do nothing;

drop policy if exists "read document files" on storage.objects;
create policy "read document files" on storage.objects for select to authenticated
  using (bucket_id = 'documents');
drop policy if exists "upload own document files" on storage.objects;
create policy "upload own document files" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "delete own document files" on storage.objects;
create policy "delete own document files" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
