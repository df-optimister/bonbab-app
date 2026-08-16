// Shared helper for edge functions that must act on behalf of the CALLING
// user only. Every function in this project derives "who is calling" from
// the caller's own JWT (via auth.getUser()) — never from the request body —
// so a caller can never spoof another user's identity. See delete-account
// and notify-email-change for the original pattern this was extracted from.
import { createClient } from 'jsr:@supabase/supabase-js@2';

export interface AuthedRequest {
  supabaseUrl: string;
  anonKey: string;
  user: { id: string; email?: string };
  adminClient: ReturnType<typeof createClient>;
}

// Returns the authed context, or a Response to return immediately (401) on failure.
export async function requireUser(req: Request): Promise<AuthedRequest | Response> {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'method_not_allowed' }), { status: 405 });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'missing_authorization' }), { status: 401 });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data, error } = await callerClient.auth.getUser();
  if (error || !data.user) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  return { supabaseUrl, anonKey, user: data.user, adminClient };
}

// Verifies a password against the caller's own email using a FRESH,
// unauthenticated anon client — never the caller's JWT-scoped client, since
// signInWithPassword is a distinct credential check, not a JWT validation.
export function reauthWithPassword(
  supabaseUrl: string,
  anonKey: string,
  email: string,
  password: string
) {
  const freshAnon = createClient(supabaseUrl, anonKey);
  return freshAnon.auth.signInWithPassword({ email, password });
}
