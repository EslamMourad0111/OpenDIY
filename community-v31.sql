begin;
-- Cross-script name matching for common Arabic/Latin transliterations.
-- Use an explicit, unambiguous mapping for Arabic letters, including ة and terminal ه.
create or replace function public.opendiy_name_sound(value text) returns text
language plpgsql immutable set search_path='' as $$
declare v text:=public.opendiy_name_key(value); i integer; letter text; out text:=''; mapped text;
begin
 v:=replace(replace(replace(replace(replace(replace(v,'kh','x'),'sh','c'),'gh','g'),'th','v'),'ph','f'),'ch','c');
 for i in 1..char_length(v) loop
 letter:=substr(v,i,1);
 mapped:=case letter when 'ا' then '' when 'ب' then 'b' when 'ت' then 't' when 'ث' then 'v' when 'ج' then 'j' when 'ح' then 'h' when 'خ' then 'x' when 'د' then 'd' when 'ذ' then 'z' when 'ر' then 'r' when 'ز' then 'z' when 'س' then 's' when 'ش' then 'c' when 'ص' then 's' when 'ض' then 'd' when 'ط' then 't' when 'ظ' then 'z' when 'ع' then 'q' when 'غ' then 'g' when 'ف' then 'f' when 'ق' then 'k' when 'ك' then 'k' when 'ل' then 'l' when 'م' then 'm' when 'ن' then 'n' when 'ه' then 'h' when 'و' then '' when 'ي' then '' when 'ة' then '' when 'ؤ' then '' when 'ئ' then '' when 'ء' then '' when 'q' then 'k' else letter end;
 out:=out||mapped;
 end loop;
 out:=regexp_replace(out,'[^a-z]','','g');
 out:=regexp_replace(out,'[aeiouy]','','g');
 out:=regexp_replace(out,'(.)\1+','\1','g');
 if char_length(out)>2 and right(out,1)='h' then out:=left(out,-1); end if;
 return out;
end $$;
revoke all on function public.opendiy_name_sound(text) from public,anon,authenticated;
create or replace function public.search_opendiy_members(query text)
returns table(username text,display_name text,bio text,allow_messages boolean)
language sql stable security definer set search_path='' as $$
 select m.username,coalesce(nullif(m.display_name,''),m.username),m.bio,m.allow_messages
 from public.member_directory m
 cross join (select public.opendiy_name_key(left(ltrim(btrim(coalesce(query,'')),'@'),80)) q) args
 cross join lateral (select public.opendiy_name_key(m.display_name) n) names
 where auth.uid() is not null and (m.discoverable or m.owner=auth.uid()) and args.q<>''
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
create or replace function public.opendiy_reserved_handle(value text) returns boolean
language sql immutable set search_path='' as $$
 select value=any(array['index','profile','profiles','settings','members','search','chat','content','community','about','courses','help','privacy','assets','js','src','licenses','api','admin','404','login','signup','account','marketplace','projects','following','waitlist','robots','sitemap'])
$$;
revoke all on function public.opendiy_reserved_handle(text) from public,anon,authenticated;
create or replace function public.check_opendiy_handle() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' then
  if public.opendiy_reserved_handle(new.username) then raise exception 'RESERVED_USERNAME'; end if;
 elsif new.username is distinct from old.username and public.opendiy_reserved_handle(new.username) then raise exception 'RESERVED_USERNAME';
 end if;
 return new;
end $$;
revoke all on function public.check_opendiy_handle() from public,anon,authenticated;
drop trigger if exists check_opendiy_handle on public.member_directory;
create trigger check_opendiy_handle before insert or update of username on public.member_directory for each row execute function public.check_opendiy_handle();
-- One atomic name edit updates member directory, private studio and existing account profile.
create or replace function public.set_opendiy_display_name(new_name text) returns text
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); n text:=btrim(coalesce(new_name,''));
begin
 if me is null or char_length(n) not between 1 and 80 then raise exception 'INVALID_NAME'; end if;
 update public.maker_studios set portfolio=jsonb_set(portfolio,'{name}',to_jsonb(n),true),revision=revision+1 where owner=me;
 update public.member_directory set display_name=n where owner=me;
 if not found then raise exception 'MEMBER_NOT_FOUND'; end if;
 update public.profiles set display_name=n where id=me;
 return n;
end $$;
revoke all on function public.set_opendiy_display_name(text) from public,anon,authenticated;
grant execute on function public.set_opendiy_display_name(text) to authenticated;
commit;
