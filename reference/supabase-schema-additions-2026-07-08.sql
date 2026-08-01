-- =====================================================
-- BONBAB Loyalty App — Schema additions (2026-07-08)
-- Run this in: Supabase Dashboard > SQL Editor
-- Adds: inbox notices, email/analytics preferences, account deletion feedback
-- =====================================================

-- ── Email + analytics preferences on customers ──────────
ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS email_pref_general     BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS email_pref_personalised BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS analytics_opt_in        BOOLEAN NOT NULL DEFAULT false;

-- ── Notices (admin-authored announcements / event notices) ──
-- No admin dashboard exists yet (Phase 4) — for now, insert new notices
-- manually here in the SQL editor, e.g.:
--   INSERT INTO notices (title, body, type) VALUES ('Double Stamp Weekend', 'This Sat-Sun only!', 'event');
CREATE TABLE IF NOT EXISTS notices (
  id          UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  title       TEXT        NOT NULL,
  body        TEXT        NOT NULL,
  type        TEXT        NOT NULL DEFAULT 'announcement' CHECK (type IN ('announcement', 'event')),
  active      BOOLEAN     NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE notices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "read_active_notices" ON notices
  FOR SELECT USING (auth.role() = 'authenticated' AND active = true);

-- RLS policies alone are NOT enough — Postgres also requires the base table
-- GRANT before RLS is even evaluated. New tables in this project don't
-- inherit it automatically (unlike customers/stamps/reward_redemptions,
-- which got it from the project's initial setup), so it must be explicit.
GRANT SELECT ON notices TO authenticated;

-- ── Per-customer notice dismissals ("delete" = hide for that user only) ──
CREATE TABLE IF NOT EXISTS notice_dismissals (
  customer_id   UUID        REFERENCES customers(id) ON DELETE CASCADE NOT NULL,
  notice_id     UUID        REFERENCES notices(id) ON DELETE CASCADE NOT NULL,
  dismissed_at  TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (customer_id, notice_id)
);

ALTER TABLE notice_dismissals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own_dismissals_select" ON notice_dismissals
  FOR SELECT USING (auth.uid() = customer_id);

CREATE POLICY "own_dismissals_insert" ON notice_dismissals
  FOR INSERT WITH CHECK (auth.uid() = customer_id);

GRANT SELECT, INSERT ON notice_dismissals TO authenticated;

-- ── Account deletion feedback ────────────────────────────
-- Deliberately NOT linked to customers (no FK) — the customer row is gone
-- by the time this matters. Just the reason + a timestamp for business
-- analysis, logged right before the account is deleted.
CREATE TABLE IF NOT EXISTS account_deletion_feedback (
  id          UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  reason      TEXT        NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE account_deletion_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "insert_own_deletion_feedback" ON account_deletion_feedback
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

GRANT INSERT ON account_deletion_feedback TO authenticated;
