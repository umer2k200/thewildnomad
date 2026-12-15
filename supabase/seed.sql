-- Replace the placeholder with the single verified Supabase Auth UUID.
insert into public.journal (id,owner_id,content) values
(1,'REPLACE_WITH_OWNER_UUID',
 '{"rides":[],"stories":[],"bikes":[{"id":"gs150","name":"2015 Suzuki GS 150"}],"entries":[],"plans":[]}'::jsonb)
on conflict (id) do nothing;
