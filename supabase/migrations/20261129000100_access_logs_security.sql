-- Replace the unsafe direct-read policy. Test existing flows in staging before production.
BEGIN;
CREATE OR REPLACE FUNCTION public.can_read_access_log(p_fran_id uuid, p_home_id uuid, p_guard_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND (
    EXISTS (
      SELECT 1 FROM public.user_memberships m
      WHERE m.user_id = auth.uid() AND m.is_active AND (
        m.role = 'superadmin'
        OR (m.role = 'admin' AND m.fran_id = p_fran_id AND (
          m.scope_coto_id IS NULL OR EXISTS (
            SELECT 1 FROM public.homes h JOIN public.cotos c
              ON c.id = h.scope_coto_id AND c.fran_id = h.fran_id
            WHERE h.id = p_home_id AND h.fran_id = p_fran_id AND c.id = m.scope_coto_id
          )
        ))
        OR (m.role = 'guard' AND m.fran_id = p_fran_id AND p_guard_id = auth.uid())
      )
    )
    OR EXISTS (
      SELECT 1 FROM public.home_members hm JOIN public.homes h ON h.id = hm.home_id
      WHERE hm.home_id = p_home_id AND h.fran_id = p_fran_id
        AND hm.user_id = auth.uid() AND hm.is_active
    )
  );
$$;
REVOKE ALL ON FUNCTION public.can_read_access_log(uuid,uuid,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_read_access_log(uuid,uuid,uuid) TO authenticated;
DROP POLICY IF EXISTS access_logs_select_member ON public.access_logs;
CREATE POLICY access_logs_select_member ON public.access_logs FOR SELECT TO authenticated
USING (public.can_read_access_log(fran_id, home_id, guard_id));
ALTER TABLE public.homes_backup_20260425 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.home_members_backup_20260425 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.homes_backup_20260425, public.home_members_backup_20260425 FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.list_guards(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.list_cotos(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.list_cotos_manage(uuid) FROM PUBLIC, anon;
COMMIT;
