// Changes the CALLING user's own login email. Server-side reauth (same
// pattern as change-password) closes the gap where a client-only reauth
// step doesn't actually gate the API call that matters.
//
// Design decision (2026-08-16, "Option A" in the fix-pass plan): applies
// the email change immediately via the admin API (email_confirm: true) —
// it does NOT require a confirmation click on the new address, unlike the
// old client-side supabase.auth.updateUser({email}, {emailRedirectTo}) flow
// did. This is an intentional, user-visible behavior change, acceptable
// right now because (a) the "Secure email change" dashboard toggle is
// already off for this project, and (b) SendGrid custom SMTP isn't live
// yet, so a second confirmation email couldn't be delivered anyway. Once
// SendGrid is live, reconsider a double-opt-in flow ("Option B" in the
// plan) and re-enable "Secure email change" as a compensating control —
// see HANDOFF.md's known-gaps section.
//
// The client still separately invokes notify-email-change to alert the
// OLD address, unchanged from before.
import { requireUser, reauthWithPassword } from '../_shared/requireUser.ts';

function isPlausibleEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

Deno.serve(async (req) => {
  const ctx = await requireUser(req);
  if (ctx instanceof Response) return ctx;
  const { user, adminClient, supabaseUrl, anonKey } = ctx;

  let body: { currentPassword?: string; newEmail?: string } = {};
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'invalid_body' }), { status: 400 });
  }

  const { currentPassword, newEmail } = body;
  if (!currentPassword || !newEmail) {
    return new Response(JSON.stringify({ error: 'missing_fields' }), { status: 400 });
  }
  if (!isPlausibleEmail(newEmail)) {
    return new Response(JSON.stringify({ error: 'invalid_email' }), { status: 400 });
  }
  if (!user.email) {
    return new Response(JSON.stringify({ error: 'no_email_on_account' }), { status: 400 });
  }

  const { error: reauthError } = await reauthWithPassword(supabaseUrl, anonKey, user.email, currentPassword);
  if (reauthError) {
    return new Response(JSON.stringify({ error: 'current_password_incorrect' }), { status: 401 });
  }

  const oldEmail = user.email;

  const { error: updateError } = await adminClient.auth.admin.updateUserById(user.id, {
    email: newEmail,
    email_confirm: true,
  });
  if (updateError) {
    return new Response(JSON.stringify({ error: 'update_failed' }), { status: 500 });
  }

  return new Response(JSON.stringify({ success: true, oldEmail, newEmail }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
