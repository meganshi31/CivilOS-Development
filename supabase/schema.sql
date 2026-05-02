create extension if not exists "uuid-ossp";

create table if not exists public.vehicles (
  id uuid primary key default uuid_generate_v4(),
  rego text not null,
  country text not null check (country in ('AU', 'NZ')),
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.vehicles
  alter column id set default uuid_generate_v4();

alter table public.vehicles
  alter column created_at set default now();

grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.vehicles to authenticated;
grant select, insert, update, delete on table public.vehicles to service_role;

alter table public.vehicles enable row level security;
alter table public.vehicles replica identity full;

drop policy if exists "Users can view their own vehicles" on public.vehicles;
create policy "Users can view their own vehicles"
on public.vehicles
for select
to authenticated
using (owner_id = auth.uid());

drop policy if exists "Users can insert their own vehicles" on public.vehicles;
create policy "Users can insert their own vehicles"
on public.vehicles
for insert
to authenticated
with check (owner_id = auth.uid());

drop policy if exists "Users can update their own vehicles" on public.vehicles;
create policy "Users can update their own vehicles"
on public.vehicles
for update
to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

drop policy if exists "Users can delete their own vehicles" on public.vehicles;
create policy "Users can delete their own vehicles"
on public.vehicles
for delete
to authenticated
using (owner_id = auth.uid());

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'vehicles'
  ) then
    alter publication supabase_realtime add table public.vehicles;
  end if;
end
$$;
