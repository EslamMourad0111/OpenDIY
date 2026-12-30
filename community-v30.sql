begin;
-- Public names are deliberately separate from private portfolio information.
create or replace function public.opendiy_name_key(value text) returns text
language sql immutable set search_path='' as $$
 select btrim(regexp_replace(translate(regexp_replace(lower(coalesce(value,'')), '[ًٌٍَُِّْـٰ]', '', 'g'), 'أإآٱى', 'ااااي'), '[[:space:]]+', ' ', 'g'))
$$;
revoke all on function public.opendiy_name_key(text) from public,anon,authenticated;

-- SQL NULL in metadata must not become a NULL boolean.
create or replace function public.init_member_directory() returns trigger
language plpgsql security definer set search_path='' as $$
declare n text:=left(btrim(coalesce(nullif(new.raw_user_meta_data->>'display_name',''),nullif(new.raw_user_meta_data->>'full_name',''),nullif(new.raw_user_meta_data->>'name',''),'')),80);
begin
 insert into public.member_directory(owner,display_name,discoverable)
 values(new.id,n,n<>'' and coalesce(new.raw_user_meta_data->'opendiy_discovery_consent'='true'::jsonb,false))
 on conflict(owner) do nothing;
 return new;
end $$;
-- Fill missing names only, never change existing privacy choices.
update public.member_directory d set display_name=left(btrim(coalesce(nullif(btrim(s.portfolio->>'name'),''),nullif(btrim(pr.display_name),''),nullif(btrim(u.raw_user_meta_data->>'display_name'),''),nullif(btrim(u.raw_user_meta_data->>'full_name'),''),nullif(btrim(u.raw_user_meta_data->>'name'),''),'')),80)
from auth.users u left join public.maker_studios s on s.owner=u.id left join public.profiles pr on pr.id=u.id
where d.owner=u.id and btrim(d.display_name)='';
create or replace function public.sync_studio_directory_name() returns trigger
language plpgsql security definer set search_path='' as $$
declare n text:=left(btrim(coalesce(new.portfolio->>'name','')),80);
begin
 if n<>'' then
  if tg_op='INSERT' then
   update public.member_directory set display_name=n where owner=new.owner and btrim(display_name)='';
  elsif new.portfolio->>'name' is distinct from old.portfolio->>'name' then
   update public.member_directory set display_name=n where owner=new.owner;
  end if;
 end if;
 return new;
end $$;
revoke all on function public.sync_studio_directory_name() from public,anon,authenticated;
drop trigger if exists sync_studio_directory_name on public.maker_studios;
create trigger sync_studio_directory_name after insert or update of portfolio on public.maker_studios for each row execute function public.sync_studio_directory_name();

create or replace function public.search_opendiy_members(query text)
returns table(username text,display_name text,bio text,allow_messages boolean)
language sql stable security definer set search_path='' as $$
 select m.username,coalesce(nullif(m.display_name,''),m.username),m.bio,m.allow_messages
 from public.member_directory m
 cross join (select public.opendiy_name_key(left(ltrim(btrim(coalesce(query,'')),'@'),80)) q) args
 cross join lateral (select public.opendiy_name_key(m.display_name) n) names
 where auth.uid() is not null and (m.discoverable or m.owner=auth.uid()) and args.q<>''
 and (m.username=args.q or names.n=args.q or (char_length(args.q)>=2 and
 (strpos(m.username,args.q)>0 or not exists(select 1 from unnest(string_to_array(args.q,' ')) as word(w) where strpos(names.n,word.w)=0))))
 order by (names.n=args.q or m.username=args.q) desc,(strpos(names.n,args.q)=1) desc,m.username
 limit 30
$$;
create or replace function public.get_opendiy_member(handle text)
returns table(username text,display_name text,bio text,allow_messages boolean)
language sql stable security definer set search_path='' as $$
 select m.username,coalesce(nullif(m.display_name,''),m.username),m.bio,m.allow_messages
 from public.member_directory m
 where auth.uid() is not null and (m.discoverable or m.owner=auth.uid()) and m.username=lower(ltrim(btrim(handle),'@')) limit 1
$$;
create table if not exists public.member_follows (
 follower uuid not null references public.member_directory(owner) on delete cascade,
 followed uuid not null references public.member_directory(owner) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(follower,followed),check(follower<>followed)
);
create index if not exists member_follows_followed_idx on public.member_follows(followed);
alter table public.member_follows enable row level security;
revoke all on public.member_follows from public,anon,authenticated;
create or replace function public.member_follow_state(handle text)
returns table(following boolean,followers bigint,is_own boolean)
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.member_follows f where f.follower=auth.uid() and f.followed=d.owner),
 (select count(*) from public.member_follows f where f.followed=d.owner), d.owner=auth.uid()
 from public.member_directory d where auth.uid() is not null and (d.discoverable or d.owner=auth.uid())
 and d.username=lower(ltrim(btrim(handle),'@'))
$$;
create or replace function public.set_member_follow(handle text,follow_state boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); other uuid;
begin
 select owner into other from public.member_directory where username=lower(ltrim(btrim(handle),'@')) and (discoverable or not follow_state);
 if me is null or other is null or me=other or follow_state is null then raise exception 'FOLLOW_UNAVAILABLE'; end if;
 if follow_state then
 insert into public.member_follows(follower,followed) values(me,other) on conflict do nothing;
 else delete from public.member_follows where follower=me and followed=other;
 end if;
 return follow_state;
end $$;

-- Only explicitly published projects, with a narrow allowlist of fields.
create or replace function public.member_public_projects(handle text)
returns table(project_id text,title text,body text,image text,published_at text)
language sql stable security definer set search_path='' as $$
 select left(p->>'id',80),left(p->>'title',80),left(p->>'body',2000),
 case when left(p->>'image',23)='data:image/jpeg;base64,' and length(p->>'image')<=350000 then p->>'image' else null end,
 left(p->>'publishedAt',40)
 from public.member_directory d join public.maker_studios s on s.owner=d.owner
 cross join lateral jsonb_array_elements(case when jsonb_typeof(s.portfolio->'projects')='array' then s.portfolio->'projects' else '[]'::jsonb end) p
 where auth.uid() is not null and (d.discoverable or d.owner=auth.uid())
 and d.username=lower(ltrim(btrim(handle),'@')) and p->'published'='true'::jsonb
 and jsonb_typeof(p->'title')='string' and jsonb_typeof(p->'id')='string'
 order by left(p->>'publishedAt',40) desc nulls last limit 30
$$;
create or replace function public.followed_member_projects()
returns table(username text,display_name text,project_id text,title text,body text,image text,published_at text)
language sql stable security definer set search_path='' as $$
 select d.username,d.display_name,left(p->>'id',80),left(p->>'title',80),left(p->>'body',2000),
 case when left(p->>'image',23)='data:image/jpeg;base64,' and length(p->>'image')<=350000 then p->>'image' else null end,
 left(p->>'publishedAt',40)
 from public.member_follows f join public.member_directory d on d.owner=f.followed join public.maker_studios s on s.owner=d.owner
 cross join lateral jsonb_array_elements(case when jsonb_typeof(s.portfolio->'projects')='array' then s.portfolio->'projects' else '[]'::jsonb end) p
 where auth.uid() is not null and f.follower=auth.uid() and d.discoverable and p->'published'='true'::jsonb
 and jsonb_typeof(p->'title')='string' and jsonb_typeof(p->'id')='string'
 order by left(p->>'publishedAt',40) desc nulls last,d.username limit 30
$$;
create or replace function public.followed_members()
returns table(username text,display_name text,bio text,allow_messages boolean)
language sql stable security definer set search_path='' as $$
 select d.username,d.display_name,d.bio,d.allow_messages
 from public.member_follows f join public.member_directory d on d.owner=f.followed
 where auth.uid() is not null and f.follower=auth.uid() and d.discoverable
 order by f.created_at desc limit 100
$$;
revoke all on function public.member_follow_state(text),public.set_member_follow(text,boolean),public.member_public_projects(text),public.followed_member_projects(),public.followed_members() from public,anon,authenticated;
grant execute on function public.member_follow_state(text),public.set_member_follow(text,boolean),public.member_public_projects(text),public.followed_member_projects(),public.followed_members() to authenticated;
commit;
