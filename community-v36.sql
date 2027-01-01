begin;
-- Member search and messaging. Bios, covers, projects and blocks keep their existing rules.
insert into public.member_directory(owner,display_name)
select id,left(btrim(coalesce(nullif(raw_user_meta_data->>'display_name',''),nullif(raw_user_meta_data->>'full_name',''),raw_user_meta_data->>'name','')),80)
from auth.users where not exists(select 1 from public.member_directory d where d.owner=auth.users.id)
on conflict(owner) do nothing;
create or replace function public.search_opendiy_members(query text)
returns table(username text,display_name text,bio text,allow_messages boolean)
language sql stable security definer set search_path='' as $$
 select m.username,coalesce(nullif(m.display_name,''),m.username),m.bio,m.allow_messages
 from (select d.username,
  d.display_name,
  case when d.discoverable or d.owner=auth.uid() then d.bio else '' end bio,
  d.owner<>auth.uid() as allow_messages
  from public.member_directory d where not exists(select 1 from public.member_blocks b where
    (b.owner=auth.uid() and b.blocked=d.owner) or (b.owner=d.owner and b.blocked=auth.uid()))) m
 cross join (select public.opendiy_name_key(left(ltrim(btrim(coalesce(query,'')),'@'),80)) q) args
 cross join lateral (select public.opendiy_name_key(m.display_name) n) names
 where auth.uid() is not null 
 and (args.q='' or m.username=args.q or names.n=args.q or (char_length(args.q)>=1 and
 (strpos(m.username,args.q)>0 or not exists(
  select 1 from unnest(string_to_array(args.q,' ')) as word(w)
  where strpos(names.n,word.w)=0 and not exists(
   select 1 from unnest(string_to_array(names.n,' ')) as nm(nw)
   where ((word.w ~ '[ء-ي]' and nm.nw ~ '[a-z]') or (word.w ~ '[a-z]' and nm.nw ~ '[ء-ي]'))
   and char_length(public.opendiy_name_sound(word.w))>=2
   and public.opendiy_name_sound(word.w)=public.opendiy_name_sound(nm.nw)
  )
 ))))
 order by (names.n=args.q or m.username=args.q) desc,(strpos(names.n,args.q)=1) desc,m.username
$$;
create or replace function public.get_opendiy_member(handle text)
returns table(username text,display_name text,bio text,allow_messages boolean)
language sql stable security definer set search_path='' as $$
 select m.username,coalesce(nullif(m.display_name,''),m.username),m.bio,m.allow_messages
 from (select d.username,
  d.display_name,
  case when d.discoverable or d.owner=auth.uid() then d.bio else '' end bio,
  d.owner<>auth.uid() as allow_messages
  from public.member_directory d where not exists(select 1 from public.member_blocks b where
    (b.owner=auth.uid() and b.blocked=d.owner) or (b.owner=d.owner and b.blocked=auth.uid()))) m
 where auth.uid() is not null and m.username=lower(ltrim(btrim(handle),'@')) limit 1
$$;

create or replace function public.member_chat_allowed(x uuid,y uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select x<>y and (select count(*)=2 from public.member_directory d where d.owner in(x,y))
 and not exists(select 1 from public.member_blocks b where (b.owner=x and b.blocked=y) or (b.owner=y and b.blocked=x))
$$;
revoke all on function public.member_chat_allowed(uuid,uuid) from public,anon,authenticated;
create or replace function public.open_member_chat(handle text) returns uuid
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); other uuid; result uuid;
begin
 select owner into other from public.member_directory where username=lower(ltrim(btrim(handle),'@'));
 if me is null or other is null or not public.member_chat_allowed(me,other) then raise exception 'CHAT_UNAVAILABLE'; end if;
 insert into public.member_threads(a,b) values(least(me,other),greatest(me,other)) on conflict(a,b) do nothing;
 select id into result from public.member_threads where a=least(me,other) and b=greatest(me,other);
 return result;
end $$;

-- No direct access to the card table. Changing avatar or username invalidates the card.
create table if not exists public.opendiy_photo_links(
 owner uuid primary key references public.member_directory(owner) on delete cascade,
 id uuid unique not null default gen_random_uuid(), handle text not null, photo_version text not null
);
alter table public.opendiy_photo_links enable row level security;
revoke all on public.opendiy_photo_links from public,anon,authenticated;
create or replace function public.share_opendiy_photo(enabled boolean) returns uuid
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); result uuid;
begin
 if me is null then raise exception 'SIGN_IN'; end if;
 if not enabled then delete from public.opendiy_photo_links where owner=me;return null;end if;
 insert into public.opendiy_photo_links as current_link(owner,handle,photo_version)
 select me,d.username,md5(s.portfolio->>'avatar') from public.member_directory d join public.maker_studios s on s.owner=d.owner
 where d.owner=me and length(s.portfolio->>'avatar')<=400000 and s.portfolio->>'avatar' like 'data:image/jpeg;base64,/9j/%'
 on conflict(owner) do update set id=case when current_link.handle=excluded.handle and current_link.photo_version=excluded.photo_version then current_link.id else gen_random_uuid() end,handle=excluded.handle,photo_version=excluded.photo_version
 returning id into result;
 if result is null then raise exception 'NO_PHOTO';end if;
 return result;
end $$;
create or replace function public.opendiy_card(token uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('username',d.username,'avatar',s.portfolio->>'avatar')
 from public.opendiy_photo_links l join public.member_directory d on d.owner=l.owner and d.username=l.handle
 join public.maker_studios s on s.owner=d.owner
 where l.id=token and l.photo_version=md5(s.portfolio->>'avatar')
$$;
revoke all on function public.share_opendiy_photo(boolean), public.opendiy_card(uuid),public.search_opendiy_members(text),public.get_opendiy_member(text),public.open_member_chat(text) from public,anon;
grant execute on function public.share_opendiy_photo(boolean),public.search_opendiy_members(text),public.get_opendiy_member(text),public.open_member_chat(text) to authenticated;
grant execute on function public.opendiy_card(uuid) to anon,authenticated;
notify pgrst,'reload schema';
commit;
select (select count(*) from auth.users)=(select count(*) from public.member_directory) as all_listed,
public.opendiy_card(gen_random_uuid()) is null as private_by_default,has_function_privilege('anon','public.open_member_chat(text)','execute')=false as members_only;
