-- =========================================================
-- Gryffindor Yearbook — ตั้งค่า Supabase (รันครั้งเดียวใน SQL Editor)
-- ทุกคนอ่านข้อมูลได้ · เฉพาะบัญชีที่อยู่ในตาราง admins เท่านั้นที่แก้ไข/อัปโหลดรูปได้
-- รันซ้ำได้ ไม่ทำให้ข้อมูลเดิมหาย
-- =========================================================

-- 1) ตารางเก็บข้อมูลเว็บทั้งหมด (1 แถว id = 'main' เก็บเป็น JSON)
create table if not exists public.yearbook (
  id         text primary key,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

-- 2) รายชื่อแอดมิน (อ้างอิงบัญชีใน Authentication > Users)
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.yearbook enable row level security;
alter table public.admins   enable row level security;

-- ฟังก์ชันเช็กว่าผู้ใช้ที่ล็อคอินอยู่เป็นแอดมินหรือไม่
create or replace function public.is_yearbook_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- 3) สิทธิ์ของตาราง yearbook
drop policy if exists "yearbook: everyone can read" on public.yearbook;
create policy "yearbook: everyone can read"
  on public.yearbook for select
  using (true);

drop policy if exists "yearbook: admins can insert" on public.yearbook;
create policy "yearbook: admins can insert"
  on public.yearbook for insert
  to authenticated
  with check (public.is_yearbook_admin());

drop policy if exists "yearbook: admins can update" on public.yearbook;
create policy "yearbook: admins can update"
  on public.yearbook for update
  to authenticated
  using (public.is_yearbook_admin())
  with check (public.is_yearbook_admin());

-- แอดมินดูได้เฉพาะแถวของตัวเอง (ใช้ตอนล็อคอินเพื่อเช็กสิทธิ์)
drop policy if exists "admins: read own row" on public.admins;
create policy "admins: read own row"
  on public.admins for select
  to authenticated
  using (user_id = auth.uid());

-- 4) ที่เก็บรูป (Storage bucket ชื่อ yearbook — เปิดให้ทุกคนดูรูปได้)
insert into storage.buckets (id, name, public)
values ('yearbook', 'yearbook', true)
on conflict (id) do update set public = true;

drop policy if exists "yearbook images: everyone can view" on storage.objects;
create policy "yearbook images: everyone can view"
  on storage.objects for select
  using (bucket_id = 'yearbook');

drop policy if exists "yearbook images: admins can upload" on storage.objects;
create policy "yearbook images: admins can upload"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'yearbook' and public.is_yearbook_admin());

drop policy if exists "yearbook images: admins can update" on storage.objects;
create policy "yearbook images: admins can update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'yearbook' and public.is_yearbook_admin());

drop policy if exists "yearbook images: admins can delete" on storage.objects;
create policy "yearbook images: admins can delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'yearbook' and public.is_yearbook_admin());

-- =========================================================
-- 5) เพิ่มแอดมิน — ทำหลังจากสร้างบัญชีใน Authentication > Users แล้ว
--    เปลี่ยนอีเมลด้านล่างเป็นอีเมลของแอดมิน แล้วรันเฉพาะบรรทัดนี้
-- =========================================================
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'admin@example.com'
-- on conflict do nothing;
