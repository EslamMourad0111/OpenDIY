-- OpenDIY 33. Run after v31. No private studio records are granted to other members.
begin;
alter table public.member_directory
 add column if not exists share_avatar boolean not null default false,
 add column if not exists share_cover boolean not null default false,
 add column if not exists age_at_entry smallint check(age_at_entry between 13 and 150);
grant update(share_avatar,share_cover) on public.member_directory to authenticated;
revoke update(discoverable) on public.member_directory from authenticated;
-- Owner-only age, never part of search/profile projections. Google members complete it after OAuth.
create or replace function public.record_member_age(birthdate date) returns void
language plpgsql security definer set search_path='' as $$
declare years integer := extract(year from age((now() at time zone 'Africa/Cairo')::date,birthdate));
begin
 if auth.uid() is null or years is null or years not between 13 and 150 or birthdate<date '1900-01-01' then raise exception 'INVALID_DATE'; end if;
 update public.member_directory set age_at_entry=years where owner=auth.uid() and age_at_entry is null;
 if not found then raise exception 'NO_PENDING_DOB'; end if;
end $$;
revoke all on function public.record_member_age(date) from public,anon;
grant execute on function public.record_member_age(date) to authenticated;
create or replace function public.init_member_directory() returns trigger
language plpgsql security definer set search_path='' as $$
declare n text:=left(btrim(coalesce(nullif(new.raw_user_meta_data->>'display_name',''),nullif(new.raw_user_meta_data->>'full_name',''),nullif(new.raw_user_meta_data->>'name',''),'')),80);
begin
 insert into public.member_directory(owner,display_name,discoverable,age_at_entry)
 values(new.id,n,n<>'',case when (new.raw_user_meta_data->>'opendiy_age') ~ '^[0-9]{2,3}$' then
  case when (new.raw_user_meta_data->>'opendiy_age')::integer between 13 and 150 then (new.raw_user_meta_data->>'opendiy_age')::smallint end end)
 on conflict(owner) do nothing;
 return new;
end $$;

-- Mandatory handles. Preserve the previous audience for legacy names, bios and private projects.
-- Saving a new display name explicitly publishes the name, not hidden bio or old projects.
alter table public.member_directory add column if not exists listed_name boolean not null default false;
create or replace function public.set_opendiy_display_name(new_name text) returns text
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); n text:=btrim(coalesce(new_name,''));
begin
 if me is null or char_length(n) not between 1 and 80 then raise exception 'INVALID_NAME'; end if;
 update public.maker_studios set portfolio=jsonb_set(portfolio,'{name}',to_jsonb(n),true),revision=revision+1 where owner=me;
 update public.member_directory set display_name=n,listed_name=true where owner=me;
 if not found then raise exception 'MEMBER_NOT_FOUND'; end if;
 update public.profiles set display_name=n where id=me;
 return n;
end $$;
create or replace function public.search_opendiy_members(query text)
returns table(username text,display_name text,bio text,allow_messages boolean)
language sql stable security definer set search_path='' as $$
 select m.username,coalesce(nullif(m.display_name,''),m.username),m.bio,m.allow_messages
 from (select d.username,
  case when d.discoverable or d.listed_name or d.owner=auth.uid() then d.display_name else d.username end display_name,
  case when d.discoverable or d.owner=auth.uid() then d.bio else '' end bio,
  d.discoverable and d.allow_messages as allow_messages
  from public.member_directory d where not exists(select 1 from public.member_blocks b where
    (b.owner=auth.uid() and b.blocked=d.owner) or (b.owner=d.owner and b.blocked=auth.uid()))) m
 cross join (select public.opendiy_name_key(left(ltrim(btrim(coalesce(query,'')),'@'),80)) q) args
 cross join lateral (select public.opendiy_name_key(m.display_name) n) names
 where auth.uid() is not null and args.q<>''
 and (m.username=args.q or names.n=args.q or (char_length(args.q)>=2 and
 (strpos(m.username,args.q)>0 or not exists(
  select 1 from unnest(string_to_array(args.q,' ')) as word(w)
  where strpos(names.n,word.w)=0 and not exists(
   select 1 from unnest(string_to_array(names.n,' ')) as nm(nw)
   where ((word.w ~ '[ء-ي]' and nm.nw ~ '[a-z]') or (word.w ~ '[a-z]' and nm.nw ~ '[ء-ي]'))
   and char_length(public.opendiy_name_sound(word.w))>=2
   and public.opendiy_name_sound(word.w)=public.opendiy_name_sound(nm.nw)
  )
 ))))
 order by (names.n=args.q or m.username=args.q) desc,(strpos(names.n,args.q)=1) desc,m.username limit 30
$$;
create or replace function public.get_opendiy_member(handle text)
returns table(username text,display_name text,bio text,allow_messages boolean)
language sql stable security definer set search_path='' as $$
 select m.username,coalesce(nullif(m.display_name,''),m.username),m.bio,m.allow_messages
 from (select d.username,
  case when d.discoverable or d.listed_name or d.owner=auth.uid() then d.display_name else d.username end display_name,
  case when d.discoverable or d.owner=auth.uid() then d.bio else '' end bio,
  d.discoverable and d.allow_messages as allow_messages
  from public.member_directory d where not exists(select 1 from public.member_blocks b where
    (b.owner=auth.uid() and b.blocked=d.owner) or (b.owner=d.owner and b.blocked=auth.uid()))) m
 where auth.uid() is not null and m.username=lower(ltrim(btrim(handle),'@')) limit 1
$$;

create or replace function public.member_media(handles text[],include_cover boolean default false)
returns table(username text,avatar text,cover text)
language sql stable security definer set search_path='' as $$
 select d.username,
 case when (d.owner=auth.uid() or d.share_avatar)
  and length(s.portfolio->>'avatar')<=400000 and s.portfolio->>'avatar' like 'data:image/jpeg;base64,/%'
  then s.portfolio->>'avatar' end,
 case when include_cover and cardinality(handles)=1 and (d.owner=auth.uid() or d.share_cover)
  and length(s.portfolio->>'cover')<=1800000 and s.portfolio->>'cover' like 'data:image/jpeg;base64,/%'
  then s.portfolio->>'cover' end
 from public.member_directory d join public.maker_studios s on s.owner=d.owner
 where auth.uid() is not null and cardinality(handles) between 1 and 30 and d.username=any(handles)
 and not exists(select 1 from public.member_blocks b where
    (b.owner=auth.uid() and b.blocked=d.owner) or (b.owner=d.owner and b.blocked=auth.uid()))
$$;
revoke all on function public.member_media(text[],boolean),public.get_opendiy_member(text),public.search_opendiy_members(text) from public,anon;
grant execute on function public.member_media(text[],boolean),public.get_opendiy_member(text),public.search_opendiy_members(text) to authenticated;
notify pgrst, 'reload schema';
commit;
