// Changes the CALLING user's own password. Server-side reauth closes the
// gap that a client-only "signInWithPassword then updateUser" flow can't:
// anyone holding a valid JWT could otherwise call PUT /auth/v1/user
// directly with no password check at all. The target user is always read
// from the caller's own JWT via requireUser() — never from the request
// body — so this endpoint can't be used to change someone else's password.
import { requireUser, reauthWithPassword } from '../_shared/requireUser.ts';

Deno.serve(async (req) => {
  const ctx = await requireUser(req);
  if (ctx instanceof Response) return ctx;
  const { user, adminClient, supabaseUrl, anonKey } = ctx;

  let body: { currentPassword?: string; newPassword?: string } = {};
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'invalid_body' }), { status: 400 });
  }

  const { currentPassword, newPassword } = body;
  if (!currentPassword || !newPassword) {
    return new Response(JSON.stringify({ error: 'missing_fields' }), { status: 400 });
  }
  if (newPassword.length < 6) {
    return new Response(JSON.stringify({ error: 'weak_password' }), { status: 400 });
  }
  if (!user.email) {
    return new Response(JSON.stringify({ error: 'no_email_on_account' }), { status: 400 });
  }

  const { error: reauthError } = await reauthWithPassword(supabaseUrl, anonKey, user.email, currentPassword);
  if (reauthError) {
    return new Response(JSON.stringify({ error: 'current_password_incorrect' }), { status: 401 });
  }

  const { error: updateError } = await adminClient.auth.admin.updateUserById(user.id, {
    password: newPassword,
  });
  if (updateError) {
    // Surface GoTrue's actual reason (e.g. the project's password-strength
    // policy: "Password should contain at least one character of each:
    // lowercase, uppercase, digit, symbol") instead of a bare generic
    // failure — the client can't tell the user what to fix otherwise.
    const isWeak = updateError.code === 'weak_password' || /password/i.test(updateError.message || '');
    return new Response(
      JSON.stringify({ error: isWeak ? 'weak_password' : 'update_failed', message: updateError.message }),
      { status: 422 }
    );
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
