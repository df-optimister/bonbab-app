-- =====================================================
-- BONBAB — Remove daily stamp cap (2026-08-16, follow-up to the security
-- fix pass earlier the same day)
-- =====================================================
-- Product decision: the "up to 2 stamps/day via self-scan" cap was a
-- placeholder policy for the customer-scans-the-store-QR flow. It doesn't
-- fit the planned Square POS integration (see reference/BONBAB_PROJECT_
-- MASTER.md section 7-D and the detailed plan at
-- C:\Users\HP\.claude\plans\fuzzy-stargazing-hamster.md), where stamps
-- would eventually be awarded server-side via Square webhook based on
-- actual purchased quantity, not a per-scan client action. Removing the
-- cap now, permanently, per explicit product decision (not waiting for
-- the POS integration to land first).
--
-- Same DROP+CREATE requirement as the earlier fix today: even though this
-- edit doesn't change add_stamp's parameter list, DROP+CREATE (not
-- CREATE OR REPLACE) is used for consistency and to guarantee no stale
-- overload can linger from a partial apply.
DROP FUNCTION IF EXISTS add_stamp(TEXT, TEXT);

CREATE FUNCTION add_stamp(p_source TEXT, p_scanned_value TEXT DEFAULT NULL)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_uid          UUID    := auth.uid();
  current_stamps INTEGER;
  STAMP_GOAL     CONSTANT INTEGER := 10;
  -- Mirrors QRScreen.js's STORE_QR_VALUE constant and normalizeQrValue().
  -- Not true non-forgeability (the string is still visible in the client
  -- bundle) — see the 2026-08-16 security-fix-pass notes for the full
  -- reasoning. Unaffected by this daily-cap removal.
  STORE_QR_VALUE CONSTANT TEXT := 'BONBAB-STORE-CHECKIN';
BEGIN
  IF v_uid IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'unauthorized');
  END IF;

  -- Advisory lock kept even without a daily cap: it still protects the
  -- STAMP_GOAL check below from the same class of race (two concurrent
  -- calls both reading current_stamps as 9 and both inserting would push
  -- the count to 11, past the goal).
  PERFORM pg_advisory_xact_lock(hashtext(v_uid::text));

  IF p_source = 'store' THEN
    IF p_scanned_value IS NULL
       OR regexp_replace(upper(trim(p_scanned_value)), '[‐-―]', '-', 'g')
          <> STORE_QR_VALUE
    THEN
      RETURN json_build_object('success', false, 'error', 'invalid_qr');
    END IF;
  END IF;

  current_stamps := get_current_stamps();

  IF current_stamps >= STAMP_GOAL THEN
    RETURN json_build_object('success', false, 'error', 'reward_ready');
  END IF;

  INSERT INTO stamps (customer_id, source, branch)
  VALUES (v_uid, p_source, 'Fleet St');

  RETURN json_build_object('success', true, 'new_count', current_stamps + 1);
END;
$$;

GRANT EXECUTE ON FUNCTION add_stamp(TEXT, TEXT) TO authenticated;
