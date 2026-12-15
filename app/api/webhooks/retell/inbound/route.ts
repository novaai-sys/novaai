import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyRetellSignature } from "@/lib/dispatcher/retell-webhook";
import { MIN_BILLABLE_CALL_SECONDS } from "@/lib/dispatcher/plans";
import { lineAccess } from "@/lib/dispatcher/line-access";

/**
 * POST /api/webhooks/retell/inbound
 *
 * Retell calls this for every inbound call, before the call connects. This
 * is the only point where a call can still be stopped. It is configured per
 * phone number in the Retell dashboard (Phone Numbers > Inbound webhook).
 *
 * If the business behind the number is out of trial and not paying, the call
 * goes to RETELL_UNAVAILABLE_AGENT_ID, a separate Retell agent that politely
 * says the line is temporarily unavailable. If that variable isn't set, the
 * call is declined instead.
 *
 * Any call we can't check (unknown number, database error) is answered as
 * normal, so a fault here never silences a paying customer.
 */

const answer = () => NextResponse.json({ call_inbound: {} });

export async function POST(req: Request) {
  const raw = await req.text();
  const key = process.env.RETELL_WEBHOOK_KEY || process.env.RETELL_API_KEY || "";
  if (!verifyRetellSignature(raw, req.headers.get("x-retell-signature"), key)) {
    console.warn("[retell-inbound] invalid signature");
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let agentId = "";
  try {
    agentId = String(JSON.parse(raw)?.call_inbound?.agent_id ?? "");
  } catch {
    return answer();
  }
  if (!agentId) return answer();

  try {
    const db = createAdminClient();
    const { data: biz, error } = await db
      .from("businesses")
      .select("id, created_at, subscription_status")
      .eq("retell_agent_id", agentId)
      .maybeSingle();
    if (error) throw error;
    if (!biz) return answer();

    const { count, error: countError } = await db
      .from("calls")
      .select("call_id", { count: "exact", head: true })
      .eq("business_id", biz.id)
      .gte("created_at", biz.created_at)
      .gt("duration_ms", MIN_BILLABLE_CALL_SECONDS * 1000);
    if (countError) throw countError;

    const access = lineAccess({
      subscriptionStatus: biz.subscription_status,
      trialStartedAt: biz.created_at,
      trialCallsUsed: count ?? 0,
    });
    if (access.allowed) return answer();

    console.info(`[retell-inbound] line unavailable (${access.reason}) for business ${biz.id}`);
    const unavailable = process.env.RETELL_UNAVAILABLE_AGENT_ID;
    return NextResponse.json({
      call_inbound: unavailable ? { override_agent_id: unavailable } : { reject: true },
    });
  } catch (e) {
    console.error("[retell-inbound] check failed, answering normally", e);
    return answer();
  }
}
