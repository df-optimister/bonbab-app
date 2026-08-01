-- =====================================================
-- BONBAB Loyalty App — Schema additions (2026-07-09)
-- Adds: gender column on customers (now required at signup)
-- =====================================================

ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS gender TEXT;

-- Not NOT NULL — same rationale as phone/address (2026-07-06): making it
-- required at the app/UI layer only avoids breaking pre-existing accounts
-- created before this field existed.
