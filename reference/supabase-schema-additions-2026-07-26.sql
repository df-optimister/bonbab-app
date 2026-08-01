-- =====================================================
-- BONBAB — Push notification token storage
-- Run this in: Supabase Dashboard > SQL Editor
-- =====================================================

ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS push_token TEXT;

-- No new GRANT needed: customers already has
-- GRANT SELECT, INSERT, UPDATE ON public.customers TO authenticated;
-- (added 2026-07-26 to fix the QR-scan foreign-key bug) which covers this
-- new column too — GRANT is table-level, not column-level.
