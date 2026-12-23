-- Public presentation images only. Keep recruitment records in their original private bucket.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('welcome-slides','welcome-slides',true,1572864,array['image/webp']);

create policy welcome_slide_upload on storage.objects for insert to authenticated
with check (bucket_id='welcome-slides' and name ~ '^slides/[0-9a-f-]{36}\.webp$'
 and exists (select 1 from public.user_roles where user_id=(select auth.uid()) and role='admin'));

insert into public.app_settings(key,value) values ('welcome_slides',
'{"enabled":true,"revision":1,"items":[{"path":"campus","alt":"มหาวิทยาลัยเทคโนโลยีราชมงคลอีสาน วิทยาเขตขอนแก่น"},{"path":"guide","alt":"ขั้นตอนการสมัครงาน"}]}'::jsonb);

create function private.save_welcome_slides(p_value jsonb,p_revision integer)
returns integer language plpgsql security definer set search_path='' as $$
declare item jsonb; paths text[]:='{}'; new_revision integer;
begin
 if not exists(select 1 from public.user_roles where user_id=auth.uid() and role='admin')
 then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 if jsonb_typeof(p_value) is distinct from 'object'
    or jsonb_typeof(p_value->'enabled') is distinct from 'boolean'
    or jsonb_typeof(p_value->'items') is distinct from 'array'
    or length(p_value::text)>12000 then raise exception 'INVALID_SLIDES'; end if;
 if jsonb_array_length(p_value->'items') not between 1 and 10 then raise exception 'INVALID_COUNT'; end if;
 for item in select jsonb_array_elements(p_value->'items') loop
   if jsonb_typeof(item) is distinct from 'object'
      or jsonb_typeof(item->'path') is distinct from 'string'
      or jsonb_typeof(item->'alt') is distinct from 'string'
      or item - array['path','alt'] <> '{}'::jsonb
      or length(trim(item->>'alt')) not between 1 and 180
      or (item->>'path')=any(paths)
   then raise exception 'INVALID_SLIDE'; end if;
   if item->>'path' not in ('campus','guide') and (
     item->>'path' !~ '^slides/[0-9a-f-]{36}\.webp$'
     or not exists(select 1 from storage.objects where bucket_id='welcome-slides' and name=item->>'path')
   ) then raise exception 'MISSING_IMAGE'; end if;
   paths:=array_append(paths,item->>'path');
 end loop;
 update public.app_settings set value=jsonb_build_object('enabled',p_value->'enabled','items',p_value->'items','revision',p_revision+1),
 updated_at=now() where key='welcome_slides' and (value->>'revision')::int=p_revision
 returning (value->>'revision')::integer into new_revision;
 if not found then raise exception 'WELCOME_CONFLICT'; end if;
 insert into public.audit_logs(actor_id,entity,action,metadata)
 values(auth.uid(),'app_settings','save',jsonb_build_object('key','welcome_slides','revision',new_revision,'count',cardinality(paths)));
 return new_revision;
end;
$$;
revoke all on function private.save_welcome_slides(jsonb,integer) from public,anon,authenticated;
grant execute on function private.save_welcome_slides(jsonb,integer) to authenticated;
create function public.save_welcome_slides(p_value jsonb,p_revision integer)
returns integer language sql security invoker set search_path='' as $$
 select private.save_welcome_slides(p_value,p_revision);
$$;
revoke all on function public.save_welcome_slides(jsonb,integer) from public,anon,authenticated;
grant execute on function public.save_welcome_slides(jsonb,integer) to authenticated;
