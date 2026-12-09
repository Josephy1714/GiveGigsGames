alter table public.asset_hub_tasks
  drop constraint if exists asset_hub_tasks_task_type_check;

alter table public.asset_hub_tasks
  add constraint asset_hub_tasks_task_type_check
  check (task_type in ('objective_plan','asset_search','source_discovery','source_health','asset_acquisition'));

create or replace function public.asset_hub_storage_usage(p_bucket_id text)
returns table(object_count bigint, total_bytes bigint)
language sql
security invoker
set search_path = public, storage
as $$
  select count(*)::bigint,
         coalesce(sum(nullif(metadata->>'size', '')::bigint), 0)::bigint
  from storage.objects
  where bucket_id = p_bucket_id;
$$;

revoke all on function public.asset_hub_storage_usage(text) from public, anon, authenticated;
grant execute on function public.asset_hub_storage_usage(text) to service_role;
