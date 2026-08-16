// Single source of truth for the loyalty program's stamp math — must match
// the STAMP_GOAL constant declared inside the add_stamp/redeem_reward
// Postgres functions (reference/supabase-schema.sql and the latest
// reference/supabase-schema-additions-*.sql). The server is the real
// source of truth; this mirrors it for client-side display/UX only.
//
// No daily scan cap as of 2026-08-16 (reference/supabase-schema-
// additions-2026-08-16b.sql) — the earlier 2/day limit was a placeholder
// for the self-scan flow and doesn't fit the planned Square POS
// integration (server-awarded stamps per purchase, see master doc
// section 7-D). Removed permanently, not tied to that integration landing.
export const STAMP_GOAL = 10;
