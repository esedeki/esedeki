-- Запусти этот скрипт целиком в Supabase: Project -> SQL Editor -> New query -> вставь -> Run

create extension if not exists "pgcrypto";

create table projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  active boolean default true,
  created_at timestamptz default now()
);

create table invoices (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  number text not null,
  date date not null,
  created_at timestamptz default now()
);

create table upd_docs (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid references invoices(id) on delete cascade,
  number text,
  date date,
  file_url text,
  file_type text,
  created_at timestamptz default now()
);

create table delivery_docs (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid references invoices(id) on delete cascade,
  number text,
  date date,
  file_url text,
  file_type text,
  created_at timestamptz default now()
);

create table certificates (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid references invoices(id) on delete cascade,
  name text,
  file_url text,
  file_type text,
  created_at timestamptz default now()
);

-- Включаем защиту доступа (RLS), но разрешаем всем, у кого есть публичный
-- ключ приложения (anon key), читать и писать данные. Это подходит для
-- внутреннего инструмента без отдельной системы логина.
alter table projects enable row level security;
alter table invoices enable row level security;
alter table upd_docs enable row level security;
alter table delivery_docs enable row level security;
alter table certificates enable row level security;

create policy "allow all - projects" on projects for all using (true) with check (true);
create policy "allow all - invoices" on invoices for all using (true) with check (true);
create policy "allow all - upd_docs" on upd_docs for all using (true) with check (true);
create policy "allow all - delivery_docs" on delivery_docs for all using (true) with check (true);
create policy "allow all - certificates" on certificates for all using (true) with check (true);

-- Хранилище файлов: создай бакет "documents" вручную в разделе Storage
-- (кнопка New bucket -> имя "documents" -> Public bucket = включено),
-- затем запусти это, чтобы разрешить загрузку/чтение файлов:

insert into storage.buckets (id, name, public)
values ('documents', 'documents', true)
on conflict (id) do nothing;

create policy "public read documents" on storage.objects
  for select using (bucket_id = 'documents');

create policy "public upload documents" on storage.objects
  for insert with check (bucket_id = 'documents');
