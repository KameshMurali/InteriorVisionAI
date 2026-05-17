create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  avatar_url text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  texture_url text,
  preview_image_url text,
  properties jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.projects (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_name text not null,
  property_type text not null,
  floor_plan_url text,
  thumbnail_url text,
  status text not null default 'draft',
  notes text,
  dimensions_note text,
  last_selected_room_id uuid,
  style_preset_id text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.project_rooms (
  id uuid primary key,
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  type text not null,
  polygon_points jsonb not null,
  dimensions jsonb not null,
  wall_height numeric not null default 3,
  ceiling_height numeric not null default 3,
  floor_height numeric not null default 0,
  wall_thickness numeric not null default 0.18,
  door_count integer not null default 0,
  window_count integer not null default 0,
  floor_material_id text,
  wall_material_id text,
  ceiling_material_id text,
  wall_color text not null default '#F7F2EB',
  ceiling_color text not null default '#FFF9F2',
  floor_color text not null default '#E9E0D2',
  preset_id text,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.room_objects (
  id uuid primary key,
  room_id uuid not null references public.project_rooms(id) on delete cascade,
  category text not null,
  name text not null,
  model_url text,
  primitive text not null,
  size jsonb not null,
  position jsonb not null,
  rotation jsonb not null,
  scale jsonb not null,
  material_id text,
  color text not null default '#FFFFFF',
  locked boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.project_assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  asset_type text not null,
  storage_path text not null,
  mime_type text not null,
  size_in_bytes bigint,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_projects_user_id on public.projects(user_id);
create index if not exists idx_project_rooms_project_id on public.project_rooms(project_id);
create index if not exists idx_room_objects_room_id on public.room_objects(room_id);

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_rooms enable row level security;
alter table public.room_objects enable row level security;
alter table public.project_assets enable row level security;

create policy "profiles_select_own"
on public.profiles
for select
using (auth.uid() = id);

create policy "profiles_insert_own"
on public.profiles
for insert
with check (auth.uid() = id);

create policy "profiles_update_own"
on public.profiles
for update
using (auth.uid() = id);

create policy "projects_manage_own"
on public.projects
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "rooms_manage_own"
on public.project_rooms
for all
using (
  exists (
    select 1
    from public.projects p
    where p.id = project_id
      and p.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.projects p
    where p.id = project_id
      and p.user_id = auth.uid()
  )
);

create policy "objects_manage_own"
on public.room_objects
for all
using (
  exists (
    select 1
    from public.project_rooms r
    join public.projects p on p.id = r.project_id
    where r.id = room_id
      and p.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.project_rooms r
    join public.projects p on p.id = r.project_id
    where r.id = room_id
      and p.user_id = auth.uid()
  )
);

create policy "assets_manage_own"
on public.project_assets
for all
using (
  exists (
    select 1
    from public.projects p
    where p.id = project_id
      and p.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.projects p
    where p.id = project_id
      and p.user_id = auth.uid()
  )
);
