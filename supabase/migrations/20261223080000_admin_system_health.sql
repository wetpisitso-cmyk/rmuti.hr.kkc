-- Only aggregate metrics cross the API boundary. No paths, names, tokens or messages.
create or replace function private.admin_system_health() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare result jsonb;
begin
  if not exists (
    select 1 from public.user_roles where user_id=auth.uid() and role='admin'
  ) then
    raise exception 'FORBIDDEN' using errcode='42501';
  end if;

  select jsonb_build_object(
    'dbBytes', pg_database_size(current_database()),
    'provider', (select provider from public.document_storage_config where key='applicant_uploads'),
    'storage', (
      select jsonb_build_object(
        'objects',count(*),
        'bytes',coalesce(sum(case when metadata->>'size' ~ '^[0-9]+$' then (metadata->>'size')::numeric end),0),
        'missing',count(*) filter(where coalesce(metadata->>'size','') !~ '^[0-9]+$'),
        'bucket',exists(select 1 from storage.buckets where id='application-files' and public=false)
      ) from storage.objects
    ),
    'drive', (
      select jsonb_build_object('files',count(*),'bytes',coalesce(sum(size_bytes),0))
      from public.application_documents where storage_path like '%/gdrive/%'
    ),
    'backup', (
      select jsonb_build_object(
        'verified',count(*) filter(where status='verified'),
        'failed',count(*) filter(where status='failed'),
        'last',max(verified_at) filter(where status='verified')
      ) from public.storage_drive_backup_manifest
    ),
    'cleanup', (
      select jsonb_build_object('total',count(*),'old',count(*) filter(where queued_at < now()-interval '24 hours'))
      from public.application_file_cleanup_queue
    ),
    'notifications', (select count(*) from public.notifications where created_at>=now()-interval '24 hours')
  ) into result;
  return result;
end;
$$;
revoke all on function private.admin_system_health() from public, anon, authenticated;
grant execute on function private.admin_system_health() to authenticated;

create or replace function public.admin_system_health() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select private.admin_system_health();
$$;
revoke all on function public.admin_system_health() from public, anon, authenticated;
grant execute on function public.admin_system_health() to authenticated;
