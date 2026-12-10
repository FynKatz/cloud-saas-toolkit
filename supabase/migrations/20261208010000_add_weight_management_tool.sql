-- 体重管理方案（减脂餐一页纸）接入为全局工具。
--
-- 可见范围：admin（is_admin 自动全量 edit）+ 家庭成员 view。
-- 页面只读展示营养方案，data_scope 用 none，不建业务表。
-- 幂等：tools 与 role_permissions 均 upsert，重复执行不产生新行。

begin;

insert into public.tools
  (id, name, category, route, icon, description, data_scope, writable, sort_order)
values
  (
    'weight-management',
    '体重管理方案',
    '健康生活',
    'tools/weight-management',
    'Activity',
    '按月查看体重管理营养方案',
    'none',
    false,
    13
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

insert into public.role_permissions (role_id, tool_id, access_level)
values
  ('00000000-0000-0000-0000-000000000002', 'weight-management', 'view')
on conflict (role_id, tool_id) do update
  set access_level = excluded.access_level;

commit;

-- 校验：
-- select id, name, category, route, icon, data_scope, writable, sort_order
-- from public.tools where id = 'weight-management';
-- select role_id, tool_id, access_level
-- from public.role_permissions where tool_id = 'weight-management';

-- 回滚：
-- delete from public.role_permissions where tool_id = 'weight-management';
-- delete from public.tools where id = 'weight-management';
