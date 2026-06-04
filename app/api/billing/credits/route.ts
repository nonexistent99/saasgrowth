import { createClient } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe";
import { CREDIT_PACKAGES } from "@/lib/credit-packages";
import { getCreditInfo } from "@/services/credit-service";
import { NextResponse, type NextRequest } from "next/server";

// GET: return credit balance + history
export async function GET() {
  const supabase = await createClient();
  
  // Se Supabase não está configurado, retorna dados de demonstração
  if (!supabase) {
    return NextResponse.json({
      balance: 100,
      history: [
        { id: "1", amount: 100, type: "bonus", description: "Creditos de boas-vindas", created_at: new Date().toISOString() },
      ],
    });
  }
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("agency_id")
    .eq("id", user.id)
    .single();
  if (!profile?.agency_id)
    return NextResponse.json({ error: "No agency" }, { status: 400 });

  const info = await getCreditInfo(supabase, profile.agency_id);
  return NextResponse.json(info);
}

// POST: create Stripe checkout session for credit purchase
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("agency_id")
    .eq("id", user.id)
    .single();
  if (!profile?.agency_id)
    return NextResponse.json({ error: "No agency" }, { status: 400 });

  const body = await request.json();
  const { packageId } = body;

  const pkg = CREDIT_PACKAGES.find((p) => p.id === packageId);
  if (!pkg) {
    return NextResponse.json({ error: "Pacote nao encontrado" }, { status: 400 });
  }

  const origin = request.headers.get("origin") || "https://localhost:3000";

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "brl",
          product_data: {
            name: pkg.name,
            description: `${pkg.credits} creditos para usar no GrowthOS`,
          },
          unit_amount: pkg.priceInCents,
        },
        quantity: 1,
      },
    ],
    metadata: {
      agency_id: profile.agency_id,
      package_id: pkg.id,
      credits: String(pkg.credits),
      type: "credit_purchase",
    },
    success_url: `${origin}?billing=success&credits=${pkg.credits}`,
    cancel_url: `${origin}?billing=cancelled`,
  });

  return NextResponse.json({ url: session.url });
}
