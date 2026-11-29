-- Endurecimento de segurança (fase A) — não destrutivo.
--
-- 1. Funções seguras: nome do hóspede (para toda a equipa) e custos de mão de
--    obra (só Equipas/Relatórios), em vez de colunas abertas a todos.
-- 2. Ficha completa dos hóspedes (documento, telefone, e-mail...) só para
--    quem tem Hóspedes, Reservas, Marketing ou Relatórios; dados do check-in
--    online só para Reservas/Hóspedes.
-- 3. O trigger de custos da manutenção passa a correr com privilégios do
--    dono (prepara a fase B, que esconde o valor/hora da equipa).
-- 4. Desempenho: as verificações de permissão nas regras de acesso passam a
--    ser avaliadas uma vez por consulta, e não uma vez por linha.

create or replace function public.guest_names(p_ids uuid[])
returns table (id uuid, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select g.id, g.name
  from public.guests g
  where g.id = any (p_ids)
    and public.is_active_staff();
$$;
revoke all on function public.guest_names(uuid[]) from public, anon;
grant execute on function public.guest_names(uuid[]) to authenticated;

create or replace function public.labor_costs()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when public.has_permission('equipas', 'relatorios') then jsonb_build_object(
      'rates', coalesce((
        select jsonb_agg(jsonb_build_object('id', s.id, 'hourly_rate', s.hourly_rate))
        from public.staff s
      ), '[]'::jsonb),
      'maintenance', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', m.id,
          'hourly_rate_snapshot', m.hourly_rate_snapshot,
          'total_cost', m.total_cost))
        from public.maintenance_issues m
      ), '[]'::jsonb))
    else jsonb_build_object('rates', '[]'::jsonb, 'maintenance', '[]'::jsonb)
  end;
$$;
revoke all on function public.labor_costs() from public, anon;
grant execute on function public.labor_costs() to authenticated;

alter policy guests_select on public.guests
  using ((select public.has_permission('hospedes', 'reservas', 'marketing', 'relatorios')));

alter policy booking_checkin_guests_select on public.booking_checkin_guests
  using ((select public.has_permission('reservas', 'hospedes')));

alter function public.track_maintenance_issue_timing() security definer;

alter policy bookings_select on public.bookings using (( SELECT public.is_active_staff()));
alter policy bookings_write on public.bookings using (( SELECT public.has_permission(VARIADIC ARRAY['reservas'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['reservas'::text])));
alter policy cash_transactions_select on public.cash_transactions using (( SELECT public.is_active_staff()));
alter policy cash_transactions_write on public.cash_transactions using (( SELECT public.has_permission(VARIADIC ARRAY['caixa'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['caixa'::text])));
alter policy cleaning_checklist_template_select on public.cleaning_checklist_template using (( SELECT public.is_active_staff()));
alter policy cleaning_checklist_template_write on public.cleaning_checklist_template using (( SELECT public.has_permission(VARIADIC ARRAY['equipas'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['equipas'::text])));
alter policy cleaning_task_items_delete on public.cleaning_task_items using (( SELECT public.has_permission(VARIADIC ARRAY['equipas'::text, 'limpeza'::text])));
alter policy cleaning_task_items_insert on public.cleaning_task_items with check (( SELECT public.has_permission(VARIADIC ARRAY['equipas'::text, 'limpeza'::text])));
alter policy cleaning_task_items_select on public.cleaning_task_items using (( SELECT public.is_active_staff()));
alter policy cleaning_task_items_update on public.cleaning_task_items using ((( SELECT public.has_permission(VARIADIC ARRAY['equipas'::text, 'limpeza'::text])) OR (EXISTS ( SELECT 1 FROM public.cleaning_tasks t WHERE ((t.id = cleaning_task_items.task_id) AND (t.assigned_to = ( SELECT auth.uid() AS uid))))))) with check ((( SELECT public.has_permission(VARIADIC ARRAY['equipas'::text, 'limpeza'::text])) OR (EXISTS ( SELECT 1 FROM public.cleaning_tasks t WHERE ((t.id = cleaning_task_items.task_id) AND (t.assigned_to = ( SELECT auth.uid() AS uid)))))));
alter policy cleaning_tasks_delete on public.cleaning_tasks using (( SELECT public.has_permission(VARIADIC ARRAY['equipas'::text, 'limpeza'::text])));
alter policy cleaning_tasks_insert on public.cleaning_tasks with check (( SELECT public.has_permission(VARIADIC ARRAY['equipas'::text, 'limpeza'::text])));
alter policy cleaning_tasks_select on public.cleaning_tasks using (( SELECT public.is_active_staff()));
alter policy cleaning_tasks_update on public.cleaning_tasks using ((( SELECT public.has_permission(VARIADIC ARRAY['equipas'::text, 'limpeza'::text])) OR (assigned_to = ( SELECT auth.uid() AS uid)))) with check ((( SELECT public.has_permission(VARIADIC ARRAY['equipas'::text, 'limpeza'::text])) OR (assigned_to = ( SELECT auth.uid() AS uid))));
alter policy contact_messages_select on public.contact_messages using (( SELECT public.is_active_staff()));
alter policy contact_messages_write on public.contact_messages using (( SELECT public.has_permission(VARIADIC ARRAY['marketing'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['marketing'::text])));
alter policy crm_guest_tags_all on public.crm_guest_tags using (( SELECT public.has_permission(VARIADIC ARRAY['hospedes'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['hospedes'::text])));
alter policy crm_interactions_all on public.crm_interactions using (( SELECT public.has_permission(VARIADIC ARRAY['hospedes'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['hospedes'::text])));
alter policy crm_leads_all on public.crm_leads using (( SELECT public.has_permission(VARIADIC ARRAY['hospedes'::text, 'marketing'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['hospedes'::text, 'marketing'::text])));
alter policy crm_segments_all on public.crm_segments using (( SELECT public.has_permission(VARIADIC ARRAY['hospedes'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['hospedes'::text])));
alter policy crm_tag_rules_all on public.crm_tag_rules using (( SELECT public.has_permission(VARIADIC ARRAY['hospedes'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['hospedes'::text])));
alter policy crm_tags_all on public.crm_tags using (( SELECT public.has_permission(VARIADIC ARRAY['hospedes'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['hospedes'::text])));
alter policy crm_tasks_all on public.crm_tasks using (( SELECT public.has_permission(VARIADIC ARRAY['hospedes'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['hospedes'::text])));
alter policy email_flow_steps_select on public.email_flow_steps using (( SELECT public.is_active_staff()));
alter policy email_flow_steps_write on public.email_flow_steps using (( SELECT public.has_permission(VARIADIC ARRAY['marketing'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['marketing'::text])));
alter policy email_flows_select on public.email_flows using (( SELECT public.is_active_staff()));
alter policy email_flows_write on public.email_flows using (( SELECT public.has_permission(VARIADIC ARRAY['marketing'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['marketing'::text])));
alter policy email_list_members_select on public.email_list_members using (( SELECT public.is_active_staff()));
alter policy email_list_members_write on public.email_list_members using (( SELECT public.has_permission(VARIADIC ARRAY['marketing'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['marketing'::text])));
alter policy email_lists_select on public.email_lists using (( SELECT public.is_active_staff()));
alter policy email_lists_write on public.email_lists using (( SELECT public.has_permission(VARIADIC ARRAY['marketing'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['marketing'::text])));
alter policy email_sends_select on public.email_sends using (( SELECT public.is_active_staff()));
alter policy email_templates_select on public.email_templates using (( SELECT public.is_active_staff()));
alter policy email_templates_write on public.email_templates using (( SELECT public.has_permission(VARIADIC ARRAY['marketing'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['marketing'::text])));
alter policy guests_write on public.guests using (( SELECT public.has_permission(VARIADIC ARRAY['hospedes'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['hospedes'::text])));
alter policy ical_conflicts_select on public.ical_conflicts using (( SELECT public.is_active_staff()));
alter policy ical_conflicts_update on public.ical_conflicts using (( SELECT public.has_permission(VARIADIC ARRAY['quartos'::text, 'reservas'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['quartos'::text, 'reservas'::text])));
alter policy ical_feeds_select on public.ical_feeds using (( SELECT public.is_active_staff()));
alter policy ical_feeds_write on public.ical_feeds using (( SELECT public.has_permission(VARIADIC ARRAY['quartos'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['quartos'::text])));
alter policy integration_settings_select on public.integration_settings using (( SELECT public.is_admin()));
alter policy inventory_items_select on public.inventory_items using (( SELECT public.is_active_staff()));
alter policy inventory_items_write on public.inventory_items using (( SELECT public.has_permission(VARIADIC ARRAY['inventario'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['inventario'::text])));
alter policy inventory_movements_delete on public.inventory_movements using (( SELECT public.has_permission(VARIADIC ARRAY['inventario'::text])));
alter policy inventory_movements_insert on public.inventory_movements with check (( SELECT public.has_permission(VARIADIC ARRAY['inventario'::text])));
alter policy inventory_movements_select on public.inventory_movements using (( SELECT public.is_active_staff()));
alter policy maintenance_issues_delete on public.maintenance_issues using (( SELECT public.has_permission(VARIADIC ARRAY['equipas'::text, 'manutencao'::text])));
alter policy maintenance_issues_insert on public.maintenance_issues with check (( SELECT public.has_permission(VARIADIC ARRAY['equipas'::text, 'manutencao'::text])));
alter policy maintenance_issues_select on public.maintenance_issues using (( SELECT public.is_active_staff()));
alter policy maintenance_issues_update on public.maintenance_issues using ((( SELECT public.has_permission(VARIADIC ARRAY['equipas'::text, 'manutencao'::text])) OR (assigned_to = ( SELECT auth.uid() AS uid)))) with check ((( SELECT public.has_permission(VARIADIC ARRAY['equipas'::text, 'manutencao'::text])) OR (assigned_to = ( SELECT auth.uid() AS uid))));
alter policy newsletter_subscribers_select on public.newsletter_subscribers using (( SELECT public.is_active_staff()));
alter policy newsletter_subscribers_write on public.newsletter_subscribers using (( SELECT public.has_permission(VARIADIC ARRAY['marketing'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['marketing'::text])));
alter policy payments_select on public.payments using (( SELECT public.is_active_staff()));
alter policy payments_write on public.payments using (( SELECT public.has_permission(VARIADIC ARRAY['reservas'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['reservas'::text])));
alter policy properties_select on public.properties using (( SELECT public.is_active_staff()));
alter policy properties_write on public.properties using (( SELECT public.has_permission(VARIADIC ARRAY['quartos'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['quartos'::text])));
alter policy room_daily_prices_select on public.room_daily_prices using (( SELECT public.is_active_staff()));
alter policy room_daily_prices_write on public.room_daily_prices using (( SELECT public.has_permission(VARIADIC ARRAY['quartos'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['quartos'::text])));
alter policy room_rate_periods_select on public.room_rate_periods using (( SELECT public.is_active_staff()));
alter policy room_rate_periods_write on public.room_rate_periods using (( SELECT public.has_permission(VARIADIC ARRAY['quartos'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['quartos'::text])));
alter policy room_typologies_select on public.room_typologies using (( SELECT public.is_active_staff()));
alter policy room_typologies_write on public.room_typologies using (( SELECT public.has_permission(VARIADIC ARRAY['quartos'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['quartos'::text])));
alter policy rooms_select on public.rooms using (( SELECT public.is_active_staff()));
alter policy rooms_write on public.rooms using (( SELECT public.has_permission(VARIADIC ARRAY['quartos'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['quartos'::text])));
alter policy site_reviews_select on public.site_reviews using (( SELECT public.is_active_staff()));
alter policy site_reviews_write on public.site_reviews using (( SELECT public.has_permission(VARIADIC ARRAY['marketing'::text]))) with check (( SELECT public.has_permission(VARIADIC ARRAY['marketing'::text])));
alter policy staff_delete on public.staff using (( SELECT public.is_admin()));
alter policy staff_insert on public.staff with check (( SELECT public.is_admin()));
alter policy staff_select on public.staff using (( SELECT public.is_active_staff()));
alter policy staff_update on public.staff using (( SELECT public.is_admin())) with check (( SELECT public.is_admin()));
