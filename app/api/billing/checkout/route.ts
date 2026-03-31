import { createClient } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe";
import { NextResponse, type NextRequest } from "next/server";

const PLANS: Record<string, { priceInCents: number; searches: number; aiCredits: number }> = {
  starter: { priceInCents: 9700, searches: 50, aiCredits: 50 },
  pro: { priceInCents: 19700, searches: 200, aiCredits: 200 },
  enterprise: { priceInCents: 49700, searches: 99999, aiCredits: 99999 },
};

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { planId } = await request.json();
  const plan = PLANS[planId];
  if (!plan) return NextResponse.json({ error: "Invalid plan" }, { status: 400 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("agency_id")
    .eq("id", user.id)
    .single();
  if (!profile?.agency_id)
    return NextResponse.json({ error: "No agency" }, { status: 400 });

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "brl",
          product_data: {
            name: `Plano ${planId.charAt(0).toUpperCase() + planId.slice(1)}`,
            description: `GrowthOS - ${plan.searches} buscas, ${plan.aiCredits} creditos IA`,
          },
          unit_amount: plan.priceInCents,
        },
        quantity: 1,
      },
    ],
    metadata: {
      agency_id: profile.agency_id,
      plan_id: planId,
      user_id: user.id,
    },
    customer_email: user.email,
    success_url: `${request.nextUrl.origin}/?billing=success&plan=${planId}`,
    cancel_url: `${request.nextUrl.origin}/?billing=cancelled`,
  });

  return NextResponse.json({ url: session.url });
}
