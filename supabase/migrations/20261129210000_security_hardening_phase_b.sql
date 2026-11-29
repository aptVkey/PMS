-- Endurecimento de segurança (fase B): valor/hora da equipa e custos de
-- manutenção deixam de ser legíveis pela API; só pela função labor_costs().

revoke select on public.staff from anon, authenticated;
grant select (id, name, email, role_label, permissions, active, created_at)
  on public.staff to authenticated;

revoke select on public.maintenance_issues from anon, authenticated;
grant select (id, room_id, location_label, title, description, priority, status,
  assigned_to, started_at, completed_at, created_at, updated_at)
  on public.maintenance_issues to authenticated;
