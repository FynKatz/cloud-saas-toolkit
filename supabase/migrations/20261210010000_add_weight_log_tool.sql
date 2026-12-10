-- 每日体重记录（weight-log）接入为私有工具。
-- data_scope=private：每人只能读写自己的记录，与 todo 同构。
-- 幂等：tools / role_permissions / 表 / 策略均可重复执行。

begin;

insert into public.tools
  (id, name, category, route, icon, description, data_scope, writable, sort_order)
values
  (
    'weight-log',
    '体重记录',
    '健康生活',
    'tools/weight-log',
    'Scale',
    '记录每日体重并查看趋势',
    'private',
    true,
    14
  )
on conflict (id) do update set
  name = excluded.name,
  category = excluded.category,
  route = excluded.route,
  icon = excluded.icon,
  description = excluded.description,
  data_scope = excluded.data_scope,
  writable = excluded.writable,
  sort_order = excluded.sort_order;

create table if not exists public.body_weight_records (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  weight_kg numeric(5,2) not null check (weight_kg > 0 and weight_kg < 500),
  recorded_on date not null default current_date,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, recorded_on)
);

alter table public.body_weight_records enable row level security;

drop policy if exists body_weight_records_select_own on public.body_weight_records;
create policy body_weight_records_select_own on public.body_weight_records
  for select to authenticated
  using (user_id = auth.uid() and public.has_tool_permission('weight-log', 'view'));

drop policy if exists body_weight_records_insert_own on public.body_weight_records;
create policy body_weight_records_insert_own on public.body_weight_records
  for insert to authenticated
  with check (user_id = auth.uid() and public.has_tool_permission('weight-log', 'edit'));

drop policy if exists body_weight_records_update_own on public.body_weight_records;
create policy body_weight_records_update_own on public.body_weight_records
  for update to authenticated
  using (user_id = auth.uid() and public.has_tool_permission('weight-log', 'edit'))
  with check (user_id = auth.uid() and public.has_tool_permission('weight-log', 'edit'));

drop policy if exists body_weight_records_delete_own on public.body_weight_records;
create policy body_weight_records_delete_own on public.body_weight_records
  for delete to authenticated
  using (user_id = auth.uid() and public.has_tool_permission('weight-log', 'edit'));

drop trigger if exists body_weight_records_set_updated_at on public.body_weight_records;
create trigger body_weight_records_set_updated_at before update on public.body_weight_records
  for each row execute function public.set_updated_at();

insert into public.role_permissions (role_id, tool_id, access_level)
values
  ('00000000-0000-0000-0000-000000000002', 'weight-log', 'edit')
on conflict (role_id, tool_id) do update
  set access_level = excluded.access_level;

commit;

-- 校验：
-- select id, name, category, route, icon, data_scope, writable, sort_order
-- from public.tools where id = 'weight-log';
-- select role_id, tool_id, access_level
-- from public.role_permissions where tool_id = 'weight-log';

-- 回滚：
-- delete from public.role_permissions where tool_id = 'weight-log';
-- drop table if exists public.body_weight_records;
-- delete from public.tools where id = 'weight-log';
