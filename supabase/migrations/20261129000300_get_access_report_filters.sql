-- Access report filter options. Apply in DEV first; no data changes.
BEGIN;

CREATE OR REPLACE FUNCTION public.get_access_report_filters(
    p_fran_id uuid DEFAULT NULL,
    p_coto_id uuid DEFAULT NULL,
    p_from timestamptz DEFAULT NULL,
    p_to timestamptz DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_uid uuid := auth.uid();
    v_response jsonb;
BEGIN
    IF v_uid IS NULL OR NOT EXISTS (
        SELECT 1 FROM public.user_memberships m
        WHERE m.user_id = v_uid AND m.is_active
          AND m.role IN ('admin', 'superadmin')
    ) THEN
        RAISE EXCEPTION 'access_report_not_allowed' USING ERRCODE = '42501';
    END IF;
    IF (p_from IS NULL) <> (p_to IS NULL)
       OR (p_from IS NOT NULL AND (
           NOT isfinite(p_from) OR NOT isfinite(p_to) OR p_from >= p_to
       )) THEN
        RAISE EXCEPTION 'invalid_date_range' USING ERRCODE = '22023';
    END IF;

    WITH memberships AS MATERIALIZED (
        SELECT m.role, m.fran_id, m.scope_coto_id
        FROM public.user_memberships m
        WHERE m.user_id = v_uid AND m.is_active
          AND m.role IN ('admin', 'superadmin')
    ), allowed_frans AS MATERIALIZED (
        SELECT f.id, f.name
        FROM public.fran f
        WHERE EXISTS (
            SELECT 1 FROM memberships m
            WHERE m.role = 'superadmin'
               OR (m.role = 'admin' AND m.fran_id = f.id
                   AND (m.scope_coto_id IS NULL OR EXISTS (
                       SELECT 1 FROM public.cotos c
                       WHERE c.id = m.scope_coto_id AND c.fran_id = f.id
                   )))
        )
    ), allowed_cotos AS MATERIALIZED (
        SELECT c.id, c.name, c.fran_id
        FROM public.cotos c
        JOIN allowed_frans f ON f.id = c.fran_id
        WHERE (p_fran_id IS NULL OR c.fran_id = p_fran_id)
          AND EXISTS (
              SELECT 1 FROM memberships m
              WHERE m.role = 'superadmin'
                 OR (m.role = 'admin' AND m.fran_id = c.fran_id
                     AND (m.scope_coto_id IS NULL OR m.scope_coto_id = c.id))
          )
    ), scoped_logs AS MATERIALIZED (
        SELECT al.reason, al.meta->>'device_id' AS device_id,
               al.meta->>'device_label' AS device_label
        FROM public.access_logs al
        JOIN allowed_frans f ON f.id = al.fran_id
        LEFT JOIN public.homes h ON h.id = al.home_id AND h.fran_id = al.fran_id
        LEFT JOIN public.cotos c ON c.id = h.scope_coto_id AND c.fran_id = al.fran_id
        WHERE (p_fran_id IS NULL OR al.fran_id = p_fran_id)
          AND (p_coto_id IS NULL OR c.id = p_coto_id)
          AND (p_from IS NULL OR (al.scanned_at >= p_from AND al.scanned_at < p_to))
          AND EXISTS (
              SELECT 1 FROM memberships m
              WHERE m.role = 'superadmin'
                 OR (m.role = 'admin' AND m.fran_id = al.fran_id
                     AND (m.scope_coto_id IS NULL OR m.scope_coto_id = c.id))
          )
    ), reasons AS (
        SELECT DISTINCT reason FROM scoped_logs
        WHERE reason IS NOT NULL AND btrim(reason) <> '' AND reason = btrim(reason)
    ), devices AS (
        -- Use historic IDs, not current device assignments, for historical reports.
        -- IDs are text because the log metadata is JSON, not a foreign key.
        SELECT device_id AS value,
               COALESCE(min(NULLIF(btrim(device_label), '')), device_id) AS label
        FROM scoped_logs
        WHERE device_id IS NOT NULL AND btrim(device_id) <> ''
          AND device_id = btrim(device_id)
        GROUP BY device_id
    )
    SELECT jsonb_build_object(
        'frans', COALESCE((SELECT jsonb_agg(to_jsonb(f) ORDER BY f.name, f.id) FROM allowed_frans f), '[]'::jsonb),
        'cotos', COALESCE((SELECT jsonb_agg(to_jsonb(c) ORDER BY c.name, c.id) FROM allowed_cotos c), '[]'::jsonb),
        'results', jsonb_build_array('granted', 'denied'),
        'methods', jsonb_build_array('qr', 'pin', 'search'),
        'eventTypes', jsonb_build_array('entry', 'exit'),
        'inviteTypes', jsonb_build_array('visitor', 'service', 'delivery'),
        'reasons', COALESCE((SELECT jsonb_agg(r.reason ORDER BY r.reason) FROM reasons r), '[]'::jsonb),
        'devices', COALESCE((SELECT jsonb_agg(to_jsonb(d) ORDER BY d.label, d.value) FROM devices d), '[]'::jsonb)
    ) INTO v_response;
    RETURN v_response;
END;
$$;

REVOKE ALL ON FUNCTION public.get_access_report_filters(uuid,uuid,timestamptz,timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_access_report_filters(uuid,uuid,timestamptz,timestamptz) TO authenticated;
COMMIT;
