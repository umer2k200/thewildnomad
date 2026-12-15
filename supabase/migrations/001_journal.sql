-- Insert the sole Auth user id in seed.sql. Authenticated clients cannot create owners.
create table public.journal (
 id smallint primary key check (id = 1),
 owner_id uuid not null references auth.users(id),
 revision integer not null default 0 check (revision >= 0),
 content jsonb not null check (
   jsonb_typeof(content) = 'object' and
   content ?& array['rides','stories','bikes','entries','plans'] and
   jsonb_typeof(content->'rides') = 'array' and
   jsonb_typeof(content->'stories') = 'array' and
   jsonb_typeof(content->'entries') = 'array' and
   jsonb_typeof(content->'plans') = 'array' and
   jsonb_typeof(content->'bikes') = 'array'
 )
);
alter table public.journal enable row level security;
revoke all on public.journal from public, anon, authenticated;
grant select on public.journal to authenticated, service_role;
grant update (content,revision) on public.journal to authenticated;
create policy read_own on public.journal for select to authenticated using ((select auth.uid()) = owner_id);
create policy edit_own on public.journal for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
