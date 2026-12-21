-- Reuse public settings reads. The only write route is restricted to the admin role.
insert into public.app_settings(key,value) values ('festival_themes',
'{"enabled":true,"revision":1,"items":[{"id":"christmas","enabled":true,"annual":true,"start":"2026-12-01","end":"2026-12-31","density":2,"message":"สุขสันต์วันคริสต์มาส จาก แผนกงานบริหารงานบุคคล"}]}'::jsonb)
on conflict (key) do nothing;

create function private.save_festival_themes(p_value jsonb, p_revision integer)
returns integer language plpgsql security definer set search_path=''
as $$
declare
  item jsonb;
  seen text[] := '{}';
  v_rev integer;
begin
  if not exists (select 1 from public.user_roles where user_id=auth.uid() and role='admin')
    then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if p_value is null or jsonb_typeof(p_value) is distinct from 'object'
    or jsonb_typeof(p_value->'enabled') is distinct from 'boolean'
    or jsonb_typeof(p_value->'items') is distinct from 'array'
    or length(p_value::text)>24000
    then raise exception 'INVALID_FESTIVAL_CONFIG'; end if;
  if jsonb_array_length(p_value->'items') <> 24 then raise exception 'INVALID_FESTIVAL_COUNT'; end if;
  for item in select jsonb_array_elements(p_value->'items') loop
    if jsonb_typeof(item) is distinct from 'object'
       or not (item ?& array['id','enabled','annual','start','end','density','message'])
       or item - array['id','enabled','annual','start','end','density','message'] <> '{}'::jsonb
       or jsonb_typeof(item->'id') <> 'string'
       or (item->>'id') not in ('newyear','children','lunar','love','makha','songkran','plough','visakha','queen','lent','king','mother','memorial','halloween','krathong','father','christmas','countdown','khon','silk','rocket','candle','degree','campus')
       or (item->>'id')=any(seen)
       or jsonb_typeof(item->'enabled') <> 'boolean'
       or jsonb_typeof(item->'annual') <> 'boolean'
       or jsonb_typeof(item->'message') <> 'string'
       or length(btrim(item->>'message')) not between 1 and 160
       or jsonb_typeof(item->'density') <> 'number'
       or (item->>'density') not in ('0','1','2','3')
       or jsonb_typeof(item->'start') <> 'string'
       or jsonb_typeof(item->'end') <> 'string'
      then raise exception 'INVALID_FESTIVAL'; end if;
    seen:=array_append(seen,item->>'id');
    if (item->>'enabled')::boolean or item->>'start'<>'' or item->>'end'<>'' then
      if item->>'start' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
         or item->>'end' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
         or (item->>'end')::date < (item->>'start')::date
         or ((item->>'annual')::boolean and left(item->>'start',4)<>left(item->>'end',4))
        then raise exception 'INVALID_FESTIVAL_DATE'; end if;
    end if;
  end loop;
  update public.app_settings
    set value=jsonb_build_object('enabled',p_value->'enabled','items',p_value->'items','revision',p_revision+1), updated_at=now()
    where key='festival_themes' and (value->>'revision')::integer=p_revision
    returning (value->>'revision')::integer into v_rev;
  if not found then raise exception 'FESTIVAL_VERSION_CONFLICT'; end if;
  insert into public.audit_logs(actor_id,entity,action,metadata)
    values(auth.uid(),'app_settings','save',jsonb_build_object('key','festival_themes','revision',v_rev));
  return v_rev;
end;
$$;
revoke all on function private.save_festival_themes(jsonb,integer) from public,anon,authenticated;
grant execute on function private.save_festival_themes(jsonb,integer) to authenticated;
create function public.save_festival_themes(p_value jsonb,p_revision integer)
returns integer language sql security invoker set search_path=''
as $$select private.save_festival_themes(p_value,p_revision)$$;
revoke all on function public.save_festival_themes(jsonb,integer) from public,anon,authenticated;
grant execute on function public.save_festival_themes(jsonb,integer) to authenticated;
notify pgrst,'reload schema';
