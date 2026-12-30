begin;
create table public.member_directory (
 owner uuid primary key references auth.users(id) on delete cascade,
 username text not null unique default ('maker_' || left(replace(gen_random_uuid()::text,'-',''),20))
   check (username ~ '^[a-z0-9][a-z0-9_]{2,29}$'),
 display_name text not null default '' check (char_length(display_name) <= 80),
 bio text not null default '' check (char_length(bio) <= 500),
 discoverable boolean not null default false,
 allow_messages boolean not null default false,
 check (not discoverable or char_length(btrim(display_name)) > 0)
);
alter table public.member_directory enable row level security;
revoke all on public.member_directory from public, anon, authenticated;
grant select on public.member_directory to authenticated;
grant update(username,display_name,bio,discoverable,allow_messages) on public.member_directory to authenticated;
create policy members_own_read on public.member_directory for select to authenticated using (owner = auth.uid());
create policy members_own_edit on public.member_directory for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

create function public.init_member_directory() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 insert into public.member_directory(owner) values(new.id) on conflict(owner) do nothing;
 return new;
end;
$$;
revoke all on function public.init_member_directory() from public, anon, authenticated;
create trigger opendiy_init_member_directory after insert on auth.users
for each row execute function public.init_member_directory();
insert into public.member_directory(owner) select id from auth.users on conflict(owner) do nothing;

create function public.search_opendiy_members(query text)
returns table(username text, display_name text, bio text, allow_messages boolean)
language sql stable security definer set search_path = '' as $$
 select m.username, m.display_name, m.bio,m.allow_messages from public.member_directory m
 cross join (select lower(left(ltrim(btrim(coalesce(query,'')),'@'),80)) as q) args
 where auth.uid() is not null and m.discoverable and char_length(args.q)>=2
 and (strpos(m.username,args.q)>0 or strpos(lower(m.display_name),args.q)>0)
 order by (m.username=args.q) desc,m.username
 limit 30;
$$;
create function public.get_opendiy_member(handle text)
returns table(username text, display_name text, bio text, allow_messages boolean)
language sql stable security definer set search_path = '' as $$
 select m.username, m.display_name, m.bio,m.allow_messages from public.member_directory m
 where auth.uid() is not null and m.discoverable and m.username=lower(ltrim(btrim(handle),'@'))
 limit 1;
$$;
revoke all on function public.search_opendiy_members(text),public.get_opendiy_member(text) from public,anon,authenticated;
grant execute on function public.search_opendiy_members(text),public.get_opendiy_member(text) to authenticated;
create table public.member_threads (
 id uuid primary key default gen_random_uuid(),
 a uuid not null references public.member_directory(owner) on delete cascade,
 b uuid not null references public.member_directory(owner) on delete cascade,
 unique(a,b), check(a<b),
 created_at timestamptz not null default now()
);
create table public.member_messages (
 id bigint generated always as identity primary key,
 thread_id uuid not null references public.member_threads(id) on delete cascade,
 sender uuid not null references public.member_directory(owner) on delete cascade,
 body text not null check(char_length(btrim(body)) between 1 and 2000),
 created_at timestamptz not null default now()
);
create index member_messages_thread_id on public.member_messages(thread_id,id desc);
create index member_threads_b on public.member_threads(b);
create table public.member_blocks (
 owner uuid not null references public.member_directory(owner) on delete cascade,
 blocked uuid not null references public.member_directory(owner) on delete cascade,
 primary key(owner,blocked),check(owner<>blocked)
);
alter table public.member_threads enable row level security;
alter table public.member_messages enable row level security;
alter table public.member_blocks enable row level security;
revoke all on public.member_threads,public.member_messages,public.member_blocks from public,anon,authenticated;
create function public.member_chat_allowed(x uuid,y uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select x<>y and (select count(*)=2 from public.member_directory d where d.owner in(x,y) and d.discoverable and d.allow_messages)
 and not exists(select 1 from public.member_blocks b where (b.owner=x and b.blocked=y) or (b.owner=y and b.blocked=x))
$$;
revoke all on function public.member_chat_allowed(uuid,uuid) from public,anon,authenticated;
create function public.open_member_chat(handle text) returns uuid
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); other uuid; result uuid;
begin
 select owner into other from public.member_directory where username=lower(ltrim(btrim(handle),'@')) and discoverable;
 if me is null or other is null or not public.member_chat_allowed(me,other) then raise exception 'CHAT_UNAVAILABLE'; end if;
 insert into public.member_threads(a,b) values(least(me,other),greatest(me,other)) on conflict(a,b) do nothing;
 select id into result from public.member_threads where a=least(me,other) and b=greatest(me,other);
 return result;
end $$;
create function public.list_member_chats()
returns table(thread_id uuid, username text, display_name text, last_body text, last_at timestamptz, can_send boolean, is_blocked boolean)
language sql stable security definer set search_path='' as $$
 select t.id,d.username,d.display_name,m.body,coalesce(m.created_at,t.created_at),
 public.member_chat_allowed(auth.uid(),d.owner),exists(select 1 from public.member_blocks k where k.owner=auth.uid() and k.blocked=d.owner)
 from public.member_threads t join public.member_directory d on d.owner=case when t.a=auth.uid() then t.b else t.a end
 left join lateral (select body,created_at from public.member_messages where thread_id=t.id order by id desc limit 1) m on true
 where auth.uid() in(t.a,t.b)
 order by coalesce(m.created_at,t.created_at) desc limit 100
$$;
create function public.read_member_chat(thread uuid,before_id bigint default null)
returns table(id bigint,body text,created_at timestamptz,mine boolean)
language sql stable security definer set search_path='' as $$
 select m.id,m.body,m.created_at,m.sender=auth.uid() from public.member_messages m
 join public.member_threads t on t.id=m.thread_id
 where t.id=thread and auth.uid() in(t.a,t.b) and (before_id is null or m.id<before_id)
 order by m.id desc limit 100
$$;
create function public.send_member_message(thread uuid, message text) returns bigint
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); other uuid; result bigint;
begin
 select case when a=me then b else a end into other from public.member_threads where id=thread and me in(a,b);
 if me is null or other is null or not public.member_chat_allowed(me,other) then raise exception 'CHAT_UNAVAILABLE'; end if;
 if char_length(btrim(coalesce(message,''))) not between 1 and 2000 then raise exception 'INVALID_MESSAGE'; end if;
 perform pg_advisory_xact_lock(hashtextextended(me::text,0));
 if (select count(*) from public.member_messages where sender=me and created_at>now()-interval '1 minute')>=30 then raise exception 'RATE_LIMIT'; end if;
 insert into public.member_messages(thread_id,sender,body) values(thread,me,btrim(message)) returning id into result;
 return result;
end $$;
create index member_messages_sender_rate on public.member_messages(sender,created_at desc);
create function public.block_member_chat(thread uuid,blocked_state boolean) returns void
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); other uuid;
begin
 select case when a=me then b else a end into other from public.member_threads where id=thread and me in(a,b);
 if other is null then raise exception 'CHAT_UNAVAILABLE'; end if;
 if blocked_state then insert into public.member_blocks(owner,blocked) values(me,other) on conflict do nothing;
 else delete from public.member_blocks where owner=me and blocked=other; end if;
end $$;
revoke all on function public.open_member_chat(text),public.list_member_chats(),public.read_member_chat(uuid,bigint),public.send_member_message(uuid,text),public.block_member_chat(uuid,boolean) from public,anon,authenticated;
grant execute on function public.open_member_chat(text),public.list_member_chats(),public.read_member_chat(uuid,bigint),public.send_member_message(uuid,text),public.block_member_chat(uuid,boolean) to authenticated;
commit;
