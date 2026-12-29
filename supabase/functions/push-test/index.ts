// "Send a test" in Settings: sends one notification to this phone straight away, and says what's
// wrong when it can't. Adapted from Circle's push-test.
import { createClient } from "npm:@supabase/supabase-js@2";

import { initWebPush, sendPushToSubs } from "../_shared/webpush.ts";
import { preflight, reply } from "../_shared/http.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return preflight();

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  // This function checks the caller itself (verify_jwt is off in config.toml).
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const {
    data: { user },
  } = await db.auth.getUser(token);
  if (!user) return reply(401, { error: "sign_in_first" });

  const { endpoint } = (await req.json().catch(() => null)) ?? {};
  if (typeof endpoint !== "string" || !endpoint) return reply(400, { error: "bad_request" });

  if (initWebPush()) return reply(200, { result: "keys_missing" });

  const { data: subs, error } = await db
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("owner_id", user.id)
    .eq("endpoint", endpoint);
  if (error) return reply(500, { error: "try_again" });
  if (!subs.length) return reply(200, { result: "not_registered" });

  const res = await sendPushToSubs(db, subs, {
    title: "Chalk",
    body: "Notifications work on this phone. Your reminders will arrive here.",
    url: "/settings",
    tag: "chalk-test",
  });

  const code = res.codes[0];
  const result = res.sent
    ? "sent"
    : code === 404 || code === 410
      ? "expired"
      : code === 401 || code === 403 || /VapidPkHashMismatch|mismatch/i.test(res.errors[0] ?? "")
        ? "keys_mismatch"
        : "failed";

  return reply(200, { result, detail: res.errors[0] });
});
