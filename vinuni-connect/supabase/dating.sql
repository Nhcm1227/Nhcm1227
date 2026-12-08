-- VinUni Connect: Hẹn hò (chạy SAU schema.sql, trong Supabase → SQL Editor)
-- Nguyên tắc riêng tư: không ai đọc trực tiếp được bảng hẹn hò của người khác.
-- Mọi thứ đi qua các hàm bên dưới (security definer), chỉ trả về đúng thứ cần thiết.

create table if not exists public.dating_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  enabled boolean not null default true,
  gender text not null check (gender in ('male','female','other')),
  interested_in text not null check (interested_in in ('male','female','everyone')),
  bio text not null default '' check (char_length(bio) <= 500),
  interests text not null default '' check (char_length(interests) <= 200),
  contact text not null default '' check (char_length(contact) <= 100), -- chỉ lộ ra khi đã ghép đôi
  confirmed_adult boolean not null check (confirmed_adult),
  created_at timestamptz not null default now()
);

create table if not exists public.dating_likes (
  from_id uuid not null references public.profiles(id) on delete cascade,
  to_id uuid not null references public.profiles(id) on delete cascade,
  liked boolean not null,
  created_at timestamptz not null default now(),
  primary key (from_id, to_id),
  check (from_id <> to_id)
);

create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 1000),
  created_at timestamptz not null default now()
);

alter table public.dating_profiles enable row level security;
alter table public.dating_likes enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;

drop policy if exists "own dating profile" on public.dating_profiles;
create policy "own dating profile" on public.dating_profiles for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own likes read" on public.dating_likes;
create policy "own likes read" on public.dating_likes for select to authenticated using (from_id = auth.uid());
drop policy if exists "own blocks" on public.blocks;
create policy "own blocks" on public.blocks for all to authenticated
  using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());
drop policy if exists "insert reports" on public.reports;
create policy "insert reports" on public.reports for insert to authenticated with check (reporter_id = auth.uid());

create or replace function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from blocks where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a));
$$;

-- Người phù hợp: hai chiều giới tính khớp, chưa quẹt, không chặn nhau
create or replace function public.dating_candidates()
returns table (user_id uuid, full_name text, major text, class_year text, gender text, bio text, interests text)
language sql stable security definer set search_path = public as $$
  with me as (select * from dating_profiles where user_id = auth.uid() and enabled)
  select p.user_id, pr.full_name, pr.major, pr.class_year, p.gender, p.bio, p.interests
  from dating_profiles p
  join profiles pr on pr.id = p.user_id
  cross join me
  where p.enabled and p.user_id <> me.user_id
    and (me.interested_in = 'everyone' or p.gender = me.interested_in)
    and (p.interested_in = 'everyone' or me.gender = p.interested_in)
    and not exists (select 1 from dating_likes l where l.from_id = me.user_id and l.to_id = p.user_id)
    and not is_blocked(me.user_id, p.user_id)
  order by random()
  limit 20;
$$;

-- Quẹt: trả về true nếu thành cặp
create or replace function public.dating_swipe(target uuid, is_like boolean)
returns boolean
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null or target = me then return false; end if;
  if not exists (select 1 from dating_profiles where user_id = me and enabled) then return false; end if;
  if not exists (select 1 from dating_profiles where user_id = target and enabled) then return false; end if;
  insert into dating_likes (from_id, to_id, liked) values (me, target, is_like)
    on conflict (from_id, to_id) do nothing;
  return is_like and exists (select 1 from dating_likes where from_id = target and to_id = me and liked);
end;
$$;

-- Danh sách đã ghép đôi (kèm liên hệ)
create or replace function public.dating_matches()
returns table (user_id uuid, full_name text, major text, class_year text, bio text, contact text, email text, matched_at timestamptz)
language sql stable security definer set search_path = public as $$
  select pr.id, pr.full_name, pr.major, pr.class_year, coalesce(dp.bio, ''), coalesce(dp.contact, ''), pr.email,
         greatest(a.created_at, b.created_at)
  from dating_likes a
  join dating_likes b on b.from_id = a.to_id and b.to_id = a.from_id and b.liked
  join profiles pr on pr.id = a.to_id
  left join dating_profiles dp on dp.user_id = a.to_id
  where a.from_id = auth.uid() and a.liked and not is_blocked(a.from_id, a.to_id)
  order by 8 desc;
$$;

revoke execute on function public.dating_candidates(), public.dating_swipe(uuid, boolean),
  public.dating_matches(), public.is_blocked(uuid, uuid) from anon, public;
grant execute on function public.dating_candidates(), public.dating_swipe(uuid, boolean),
  public.dating_matches() to authenticated;
