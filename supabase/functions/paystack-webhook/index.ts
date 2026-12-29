// Paystack calls this when a payment succeeds, even if the customer never comes back to the order page.
// Put its address in Paystack: Settings > API Keys & Webhooks > Webhook URL:
//   https://<project-ref>.supabase.co/functions/v1/paystack-webhook
// Adapted from Circle's paystack-webhook.
import { createClient } from "npm:@supabase/supabase-js@2";

import { signedByPaystack } from "../_shared/signature.ts";
import { completeDeposit } from "../_shared/deposit.ts";

Deno.serve(async (req) => {
  const body = await req.text();
  const secret = Deno.env.get("PAYSTACK_SECRET_KEY") ?? "";
  if (!(await signedByPaystack(body, req.headers.get("x-paystack-signature"), secret))) {
    return new Response("bad signature", { status: 401 });
  }

  const event = JSON.parse(body);
  if (event.event !== "charge.success" || event.data?.status !== "success") return new Response("ignored");

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  try {
    const counted = await completeDeposit(db, String(event.data.reference ?? ""), Number(event.data.amount), String(event.data.currency));
    if (!counted) console.log("Nothing to add for", event.data.reference);
    return new Response("ok");
  } catch (error) {
    console.error(error);
    return new Response("try again", { status: 500 }); // Paystack sends it again later
  }
});
