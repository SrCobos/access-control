-- Access report MVP: authorized administrative scope, exact total and stable pagination.
-- Apply to DEV first, as database owner. No historical data is modified.
BEGIN;

CREATE OR REPLACE FUNCTION public.get_access_report(
    p_from timestamptz,
    p_to timestamptz,
    p_fran_id uuid DEFAULT NULL,
    p_coto_id uuid DEFAULT NULL,
    p_result text DEFAULT NULL,
    p_method text DEFAULT NULL,
    p_event_type text DEFAULT NULL,
    p_invite_type text DEFAULT NULL,
    p_reason text DEFAULT NULL,
    p_home text DEFAULT NULL,
    p_resident text DEFAULT NULL,
    p_guest text DEFAULT NULL,
    p_guard text DEFAULT NULL,
    p_device text DEFAULT NULL,
    p_page integer DEFAULT 1,
    p_page_size integer DEFAULT 25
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

    IF p_from IS NULL OR p_to IS NULL OR NOT isfinite(p_from)
       OR NOT isfinite(p_to) OR p_from >= p_to THEN
        RAISE EXCEPTION 'invalid_date_range' USING ERRCODE = '22023';
    END IF;
    IF p_page IS NULL OR p_page < 1 OR p_page_size IS NULL
       OR p_page_size NOT BETWEEN 1 AND 100 THEN
        RAISE EXCEPTION 'invalid_pagination' USING ERRCODE = '22023';
    END IF;

    -- Explicit role/scope enforcement: this SECURITY DEFINER function does not
    -- rely on table RLS. Foreign filter IDs cannot expand the allowed scope.
    WITH memberships AS MATERIALIZED (
        SELECT m.role, m.fran_id, m.scope_coto_id
        FROM public.user_memberships m
        WHERE m.user_id = v_uid AND m.is_active
          AND m.role IN ('admin', 'superadmin')
    ), filtered AS MATERIALIZED (
        SELECT
            al.id, al.scanned_at,
            al.fran_id, f.name AS fran_name,
            c.id AS coto_id, c.name AS coto_name,
            h.id AS home_id, h.code AS home_code, h.street,
            i.created_by AS resident_id, rp.full_name AS resident_name,
            i.guest_name, al.guard_id, gp.full_name AS guard_name,
            i.invite_type, al.event_type::text AS event_type,
            al.result::text AS result, al.reason,
            al.meta->>'method' AS method,
            al.meta->>'device_id' AS device_id,
            al.meta->>'device_label' AS device_label
        FROM public.access_logs al
        JOIN public.fran f ON f.id = al.fran_id
        LEFT JOIN public.homes h ON h.id = al.home_id AND h.fran_id = al.fran_id
        LEFT JOIN public.cotos c ON c.id = h.scope_coto_id AND c.fran_id = al.fran_id
        LEFT JOIN public.invites i ON i.id = al.invite_id AND i.fran_id = al.fran_id AND i.home_id = h.id
        LEFT JOIN public.user_profiles rp ON rp.user_id = i.created_by
        LEFT JOIN public.user_profiles gp ON gp.user_id = al.guard_id
        WHERE al.scanned_at >= p_from AND al.scanned_at < p_to
          AND EXISTS (
              SELECT 1 FROM memberships m
              WHERE m.role = 'superadmin'
                 OR (m.role = 'admin' AND m.fran_id = al.fran_id
                     AND (m.scope_coto_id IS NULL OR m.scope_coto_id = c.id))
          )
          AND (p_fran_id IS NULL OR al.fran_id = p_fran_id)
          AND (p_coto_id IS NULL OR c.id = p_coto_id)
          AND (NULLIF(btrim(p_result), '') IS NULL OR al.result::text = btrim(p_result))
          AND (NULLIF(btrim(p_method), '') IS NULL OR al.meta->>'method' = btrim(p_method))
          AND (NULLIF(btrim(p_event_type), '') IS NULL OR al.event_type::text = btrim(p_event_type))
          AND (NULLIF(btrim(p_invite_type), '') IS NULL OR i.invite_type = btrim(p_invite_type))
          AND (NULLIF(btrim(p_reason), '') IS NULL OR al.reason = btrim(p_reason))
          AND (NULLIF(btrim(p_home), '') IS NULL OR strpos(lower(concat_ws(' ', h.street, h.code)), lower(btrim(p_home))) > 0)
          AND (NULLIF(btrim(p_resident), '') IS NULL OR strpos(lower(rp.full_name), lower(btrim(p_resident))) > 0)
          AND (NULLIF(btrim(p_guest), '') IS NULL OR strpos(lower(i.guest_name), lower(btrim(p_guest))) > 0)
          AND (NULLIF(btrim(p_guard), '') IS NULL OR strpos(lower(gp.full_name), lower(btrim(p_guard))) > 0)
          AND (NULLIF(btrim(p_device), '') IS NULL OR strpos(lower(concat_ws(' ', al.meta->>'device_label', al.meta->>'device_id')), lower(btrim(p_device))) > 0)
    ), totals AS (
        SELECT count(*) AS n FROM filtered
    ), page_rows AS (
        SELECT * FROM filtered
        ORDER BY scanned_at DESC, id DESC
        LIMIT p_page_size OFFSET ((p_page::bigint - 1) * p_page_size)
    )
    SELECT jsonb_build_object(
        'total', totals.n,
        'page', p_page,
        'pageSize', p_page_size,
        'totalPages', ceil(totals.n::numeric / p_page_size)::bigint,
        'items', COALESCE((SELECT jsonb_agg(to_jsonb(r) ORDER BY r.scanned_at DESC, r.id DESC) FROM page_rows r), '[]'::jsonb)
    ) INTO v_response
    FROM totals;

    RETURN v_response;
END;
$$;

REVOKE ALL ON FUNCTION public.get_access_report(timestamptz,timestamptz,uuid,uuid,text,text,text,text,text,text,text,text,text,text,integer,integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_access_report(timestamptz,timestamptz,uuid,uuid,text,text,text,text,text,text,text,text,text,text,integer,integer) TO authenticated;
COMMIT;
