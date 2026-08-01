-- =====================================================
-- BONBAB Loyalty App — Supabase Schema
-- Run this in: Supabase Dashboard > SQL Editor
-- =====================================================

-- ── Tables ──────────────────────────────────────────

CREATE TABLE customers (
  id          UUID        REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  name        TEXT        NOT NULL DEFAULT 'Member',
  member_id   TEXT        UNIQUE NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE stamps (
  id           UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id  UUID        REFERENCES customers(id) ON DELETE CASCADE NOT NULL,
  source       TEXT        NOT NULL CHECK (source IN ('store', 'staff')),
  branch       TEXT        NOT NULL DEFAULT 'Fleet St',
  scanned_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE reward_redemptions (
  id           UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id  UUID        REFERENCES customers(id) ON DELETE CASCADE NOT NULL,
  name         TEXT        NOT NULL DEFAULT 'Free Item',
  branch       TEXT        NOT NULL DEFAULT 'Fleet St',
  redeemed_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── Row Level Security ───────────────────────────────

ALTER TABLE customers          ENABLE ROW LEVEL SECURITY;
ALTER TABLE stamps             ENABLE ROW LEVEL SECURITY;
ALTER TABLE reward_redemptions ENABLE ROW LEVEL SECURITY;

-- Customers: full access to own row only
CREATE POLICY "own_customer" ON customers
  FOR ALL USING (auth.uid() = id);

-- Stamps: read own stamps (writes go through RPC which is SECURITY DEFINER)
CREATE POLICY "own_stamps" ON stamps
  FOR SELECT USING (auth.uid() = customer_id);

-- Redemptions: read own redemptions
CREATE POLICY "own_redemptions" ON reward_redemptions
  FOR SELECT USING (auth.uid() = customer_id);

-- ── Helper Function ──────────────────────────────────

-- Returns how many stamps the current user has in the active cycle
-- (stamps since their last redemption, or all stamps if never redeemed)
CREATE OR REPLACE FUNCTION get_current_stamps()
RETURNS INTEGER
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT COUNT(*)::INTEGER
  FROM stamps
  WHERE customer_id = auth.uid()
    AND scanned_at > COALESCE(
      (SELECT MAX(redeemed_at) FROM reward_redemptions WHERE customer_id = auth.uid()),
      '1970-01-01'::TIMESTAMPTZ
    );
$$;

-- ── Core RPC: Add Stamp ──────────────────────────────

-- Atomic: validates daily cap (2/day) and stamp goal before inserting.
-- Returns { success: bool, error?: string, new_count?: int }
CREATE OR REPLACE FUNCTION add_stamp(p_source TEXT)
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
BEGIN
  IF v_uid IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'unauthorized');
  END IF;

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

-- ── Core RPC: Redeem Reward ──────────────────────────

-- Atomic: validates stamp count >= 10 before inserting a redemption row.
-- Returns { success: bool, error?: string }
CREATE OR REPLACE FUNCTION redeem_reward()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_uid          UUID    := auth.uid();
  current_stamps INTEGER;
  STAMP_GOAL     CONSTANT INTEGER := 10;
BEGIN
  IF v_uid IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'unauthorized');
  END IF;

  current_stamps := get_current_stamps();

  IF current_stamps < STAMP_GOAL THEN
    RETURN json_build_object('success', false, 'error', 'insufficient_stamps');
  END IF;

  INSERT INTO reward_redemptions (customer_id, name, branch)
  VALUES (v_uid, 'Free Item', 'Fleet St');

  RETURN json_build_object('success', true);
END;
$$;
