import { stripe } from "@/lib/stripe";
import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { addCredits } from "@/services/credit-service";

const PLAN_LIMITS: Record<string, { searches: number; aiCredits: number; music: number }> = {
  starter: { searches: 50, aiCredits: 50, music: 10 },
  pro: { searches: 200, aiCredits: 200, music: 50 },
  enterprise: { searches: 99999, aiCredits: 99999, music: 99999 },
};

export async function POST(request: NextRequest) {
  const body = await request.text();
  const sig = request.headers.get("stripe-signature");

  if (!sig) return NextResponse.json({ error: "No signature" }, { status: 400 });

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET || ""
    );
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  // Use service role for webhook (no user session)
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const agencyId = session.metadata?.agency_id;
    const planId = session.metadata?.plan_id;

    if (agencyId && planId) {
      const limits = PLAN_LIMITS[planId] || { searches: 10, aiCredits: 20, music: 3 };
      const periodEnd = new Date();
      periodEnd.setMonth(periodEnd.getMonth() + 1);

      await supabase
        .from("subscriptions")
        .update({
          plan: planId,
          status: "active",
          stripe_customer_id: session.customer as string,
          searches_limit: limits.searches,
          ai_credits_limit: limits.aiCredits,
          music_limit: limits.music,
          searches_used: 0,
          ai_credits_used: 0,
          music_used: 0,
          current_period_end: periodEnd.toISOString(),
        })
        .eq("agency_id", agencyId);
    }

    // Handle credit package purchases
    const purchaseType = session.metadata?.type;
    if (agencyId && purchaseType === "credit_purchase") {
      const credits = parseInt(session.metadata?.credits || "0", 10);
      if (credits > 0) {
        await addCredits(supabase, agencyId, credits, "purchase", session.id);

        // Create notification
        await supabase.from("notifications").insert({
          agency_id: agencyId,
          type: "credits_purchased",
          title: "Creditos adicionados",
          message: `${credits} creditos foram adicionados a sua conta.`,
        });
      }
    }
  }

  return NextResponse.json({ received: true });
}
