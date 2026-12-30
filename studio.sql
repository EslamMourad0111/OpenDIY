begin;
create table public.maker_studios (
 owner uuid primary key references auth.users(id) on delete cascade default auth.uid(),
 portfolio jsonb not null check(jsonb_typeof(portfolio)='object' and octet_length(portfolio::text)<=4000000),
 revision integer not null default 1
);
alter table public.maker_studios enable row level security;
revoke all on public.maker_studios from anon, authenticated;
grant select,insert,update on public.maker_studios to authenticated;
create policy studio_owner on public.maker_studios for all to authenticated
 using (owner=auth.uid()) with check (owner=auth.uid());
commit;
