// Sends a "your account email is changing" notice to the user's CURRENT
// (pre-change) email address. Called by the app right after it requests an
// email change via the change-email function.
//
// The old address is read from the caller's own JWT (via requireUser()),
// never from the request body — this stops a caller from spoofing an
// arbitrary "old email" and spamming someone else's inbox.
import { requireUser } from '../_shared/requireUser.ts';

const SENDGRID_API_KEY = Deno.env.get('SENDGRID_API_KEY');
const FROM_ADDRESS = Deno.env.get('NOTIFY_FROM_ADDRESS') ?? 'noreply@bonbab.com';

// F12 (2026-08-16): newEmail (and oldEmail, for consistency) come straight
// from request/JWT data with no HTML-escaping before this fix — recipient
// is JWT-locked so this wasn't a mass-phishing vector, but it mattered on a
// compromised/transferred device that could inject markup into its own
// notice email.
function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

Deno.serve(async (req) => {
  const ctx = await requireUser(req);
  if (ctx instanceof Response) return ctx;
  const { user } = ctx;

  if (!user.email) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 });
  }

  let body: { newEmail?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'invalid_body' }), { status: 400 });
  }

  const newEmail = body.newEmail;
  if (!newEmail || typeof newEmail !== 'string') {
    return new Response(JSON.stringify({ error: 'missing_new_email' }), { status: 400 });
  }

  const oldEmail = user.email;

  if (!SENDGRID_API_KEY) {
    return new Response(JSON.stringify({ error: 'email_provider_not_configured' }), { status: 500 });
  }

  const safeOldEmail = escapeHtml(oldEmail);
  const safeNewEmail = escapeHtml(newEmail);

  const sendgridRes = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${SENDGRID_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: oldEmail }] }],
      from: { email: FROM_ADDRESS, name: 'BONBAB' },
      subject: 'Your BONBAB account email is changing',
      content: [
        {
          type: 'text/html',
          value: `
            <p>We received a request to change the login email on your BONBAB loyalty account from <strong>${safeOldEmail}</strong> to <strong>${safeNewEmail}</strong>.</p>
            <p>If you made this request, no action is needed here — the change completes once the new address is confirmed.</p>
            <p>If you did <strong>not</strong> request this, please contact us right away and change your password.</p>
          `,
        },
      ],
    }),
  });

  if (!sendgridRes.ok) {
    const detail = await sendgridRes.text();
    return new Response(JSON.stringify({ error: 'email_send_failed', detail }), { status: 502 });
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
