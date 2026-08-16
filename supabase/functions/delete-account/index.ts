// Permanently deletes the CALLING user's own account (self-delete only).
// The target user is always read from the caller's own JWT via
// requireUser() — never from the request body — so this endpoint can't be
// used to delete someone else's account.
//
// customers / stamps / reward_redemptions / notice_dismissals all cascade
// delete via their FK chain to auth.users(id), so deleting the auth user is
// enough to remove everything.
//
// F10 (2026-08-16): requires currentPassword and verifies it server-side
// before deleting — previously this endpoint only required a valid bearer
// token, so a leaked/stolen JWT alone was enough to irreversibly delete an
// account with no password check at all.
import { requireUser, reauthWithPassword } from '../_shared/requireUser.ts';

Deno.serve(async (req) => {
  const ctx = await requireUser(req);
  if (ctx instanceof Response) return ctx;
  const { user, adminClient, supabaseUrl, anonKey } = ctx;

  let body: { reason?: string; currentPassword?: string } = {};
  try {
    body = await req.json();
  } catch {
    // reason is optional, but currentPassword is required — the empty-body
    // case below will 400 on the missing-password check.
  }

  if (!body.currentPassword) {
    return new Response(JSON.stringify({ error: 'missing_fields' }), { status: 400 });
  }
  if (!user.email) {
    return new Response(JSON.stringify({ error: 'no_email_on_account' }), { status: 400 });
  }

  const { error: reauthError } = await reauthWithPassword(supabaseUrl, anonKey, user.email, body.currentPassword);
  if (reauthError) {
    return new Response(JSON.stringify({ error: 'current_password_incorrect' }), { status: 401 });
  }

  if (body.reason) {
    await adminClient.from('account_deletion_feedback').insert({ reason: body.reason });
  }

  const { error: deleteError } = await adminClient.auth.admin.deleteUser(user.id);

  if (deleteError) {
    return new Response(JSON.stringify({ error: deleteError.message }), { status: 500 });
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
