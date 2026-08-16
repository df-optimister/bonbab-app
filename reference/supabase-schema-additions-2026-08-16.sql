-- =====================================================
-- BONBAB — Security/correctness fix pass (2026-08-16)
-- Findings F1, F6, F8, F11, F13 from the claude-security scan.
-- Run this in: Supabase Dashboard > SQL Editor
-- =====================================================

-- -----------------------------------------------------
-- F1 + F6: add_stamp — server-side QR proof + per-customer advisory lock
-- -----------------------------------------------------
-- IMPORTANT: this changes add_stamp's parameter list (adds p_scanned_value).
-- CREATE OR REPLACE FUNCTION does NOT replace a function when the parameter
-- list changes — Postgres treats it as a new overload, which would leave
-- the old, unpatched single-argument add_stamp(TEXT) callable side by side.
-- The DROP below is required, not optional.
DROP FUNCTION IF EXISTS add_stamp(TEXT);

CREATE FUNCTION add_stamp(p_source TEXT, p_scanned_value TEXT DEFAULT NULL)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_uid          UUID    := auth.uid();
  today_count    INTEGER;
  current_stamps INTEGER;
  DAILY_LIMIT    CONSTANT INTEGER := 2;
  STAMP_GOAL     CONSTANT INTEGER := 10;
  -- Mirrors QRScreen.js's STORE_QR_VALUE constant and normalizeQrValue().
  -- This raises the bar from "any JWT holder can call the RPC directly with
  -- p_source='store'" to "must know the literal QR text embedded in the app
  -- bundle" — it is NOT true non-forgeability (the string is still visible
  -- in the client bundle). Real non-forgeability needs a server-issued
  -- rotating code, which is future work, not done here.
  STORE_QR_VALUE CONSTANT TEXT := 'BONBAB-STORE-CHECKIN';
BEGIN
  IF v_uid IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'unauthorized');
  END IF;

  -- F6: serialize concurrent add_stamp calls for the same customer so two
  -- racing requests can't both read the same pre-insert COUNT and both pass
  -- the DAILY_LIMIT check. Released automatically at transaction end.
  PERFORM pg_advisory_xact_lock(hashtext(v_uid::text));

  -- F1: 'store' scans must prove the client actually saw the store QR text.
  -- Normalization mirrors QRScreen.js's normalizeQrValue() exactly: trim,
  -- uppercase, collapse the U+2010-U+2015 dash-punctuation block to a plain
  -- hyphen. Keep this in sync if normalizeQrValue() ever changes.
  IF p_source = 'store' THEN
    IF p_scanned_value IS NULL
       OR regexp_replace(upper(trim(p_scanned_value)), '[‐-―]', '-', 'g')
          <> STORE_QR_VALUE
    THEN
      RETURN json_build_object('success', false, 'error', 'invalid_qr');
    END IF;
  END IF;
  -- 'staff' path: no scanned-value check, trust model unchanged by this fix.
  -- The only production-reachable trigger for it is removed separately (F2,
  -- client-side __DEV__ guard on the demo "Staff Scanned" button).

  SELECT COUNT(*) INTO today_count
  FROM stamps
  WHERE customer_id = v_uid
    AND scanned_at::DATE = CURRENT_DATE;

  IF today_count >= DAILY_LIMIT THEN
    RETURN json_build_object('success', false, 'error', 'daily_limit_reached');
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

-- DROP FUNCTION wipes any existing grant, and no GRANT for add_stamp exists
-- in any committed reference file (grant-drift issue tracked in HANDOFF.md)
-- — re-assert explicitly rather than assume it survives.
GRANT EXECUTE ON FUNCTION add_stamp(TEXT, TEXT) TO authenticated;

-- -----------------------------------------------------
-- F8: account_deletion_feedback should not be client-writable
-- -----------------------------------------------------
-- The only actual writer is delete-account's service-role admin client,
-- which bypasses RLS/grants entirely. This authenticated-role INSERT
-- policy+grant served no purpose except letting any logged-in user spam
-- unbounded rows with no rate limit and no per-user linkage.
DROP POLICY IF EXISTS "insert_own_deletion_feedback" ON account_deletion_feedback;
REVOKE INSERT ON account_deletion_feedback FROM authenticated;

-- -----------------------------------------------------
-- F11: column-scope the customers UPDATE grant
-- -----------------------------------------------------
-- own_customer's RLS (schema.sql:38-39) is row-scoped (auth.uid() = id) but
-- not column-scoped, and the live grant (applied ad hoc, never committed to
-- a file) is table-wide UPDATE — nothing at the DB layer stops a direct API
-- call from PATCHing member_id/created_at on the caller's own row.
--
-- PRE-FLIGHT: reference/*.sql is a known-incomplete mirror of the live
-- schema. Run this SELECT first and confirm all 4 columns below actually
-- exist — GRANT UPDATE (col_list) errors on any unknown column name, which
-- would abort this entire migration transaction.
--   SELECT column_name FROM information_schema.columns WHERE table_name = 'customers'
--   AND column_name IN ('email_pref_general','email_pref_personalised','analytics_opt_in','push_token');
REVOKE UPDATE ON customers FROM authenticated;
GRANT UPDATE (
  name, first_name, last_name, phone, country, address, gender,
  email_pref_general, email_pref_personalised, analytics_opt_in, push_token
) ON customers TO authenticated;
-- id, member_id, created_at intentionally excluded: identity/audit fields,
-- never client-writable. SELECT/INSERT grants on customers/stamps/
-- reward_redemptions are untouched here — out of scope for this finding.

-- -----------------------------------------------------
-- F13: marketing-consent defaults should be opt-in, not opt-out
-- -----------------------------------------------------
-- Privacy Statement screen states marketing consent is opt-in; the schema
-- defaulted both preference columns to true, contradicting that. Per
-- product decision (2026-08-16): flip the DEFAULT for future signups only —
-- do NOT retroactively update existing rows (real customers haven't
-- launched yet, but this migration shouldn't silently rewrite whatever test
-- data already exists either).
ALTER TABLE customers ALTER COLUMN email_pref_general SET DEFAULT false;
ALTER TABLE customers ALTER COLUMN email_pref_personalised SET DEFAULT false;
