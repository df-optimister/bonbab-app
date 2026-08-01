// Sends a "your account email is changing" notice to the user's CURRENT
// (pre-change) email address. Called by the app right after it requests an
// email change via supabase.auth.updateUser({ email }).
//
// The old address is read from the caller's own JWT (via auth.getUser()),
// never from the request body — this stops a caller from spoofing an
// arbitrary "old email" and spamming someone else's inbox.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const SENDGRID_API_KEY = Deno.env.get('SENDGRID_API_KEY');
const FROM_ADDRESS = Deno.env.get('NOTIFY_FROM_ADDRESS') ?? 'noreply@bonbab.com';

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'method_not_allowed' }), { status: 405 });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'missing_authorization' }), { status: 401 });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } }
  );

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user?.email) {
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
            <p>We received a request to change the login email on your BONBAB loyalty account from <strong>${oldEmail}</strong> to <strong>${newEmail}</strong>.</p>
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
