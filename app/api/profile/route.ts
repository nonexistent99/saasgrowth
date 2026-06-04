import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";

// Dados de demonstração quando Supabase não está configurado
function getDemoProfile() {
  return {
    id: "demo-user",
    full_name: "Usuario Demo",
    email: "demo@exemplo.com",
    agency_id: "demo-agency",
    onboarding_completed: true,
    role: "user",
    agencies: { name: "Demo Agency", monthly_goal: 50000, avg_ticket: 2000, conversion_rate: 0.25 },
    subscription: { plan: "free", searches_used: 3, searches_limit: 10, ai_credits_used: 5, ai_credits_limit: 20 },
  };
}

export async function GET() {
  const supabase = await createClient();
  
  // Se Supabase não está configurado, retorna dados de demonstração
  if (!supabase) {
    return NextResponse.json(getDemoProfile());
  }
  
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, agency_id, onboarding_completed, role, agencies(*)")
    .eq("id", user.id)
    .single();

  if (!profile)
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("agency_id", profile.agency_id)
    .single();

  return NextResponse.json({
    ...profile,
    email: user.email,
    subscription,
  });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();

  // Update profile fields
  const profileUpdate: Record<string, unknown> = {};
  if (body.full_name !== undefined) profileUpdate.full_name = body.full_name;
  if (body.onboarding_completed !== undefined) profileUpdate.onboarding_completed = body.onboarding_completed;

  if (Object.keys(profileUpdate).length > 0) {
    await supabase
      .from("profiles")
      .update(profileUpdate)
      .eq("id", user.id);
  }

  // Update agency fields
  if (body.agency_name !== undefined || body.monthly_goal !== undefined || body.avg_ticket !== undefined || body.conversion_rate !== undefined) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("agency_id")
      .eq("id", user.id)
      .single();

    if (profile?.agency_id) {
      const agencyUpdate: Record<string, unknown> = {};
      if (body.agency_name !== undefined) agencyUpdate.name = body.agency_name;
      if (body.monthly_goal !== undefined) agencyUpdate.monthly_goal = body.monthly_goal;
      if (body.avg_ticket !== undefined) agencyUpdate.avg_ticket = body.avg_ticket;
      if (body.conversion_rate !== undefined) agencyUpdate.conversion_rate = body.conversion_rate;

      await supabase
        .from("agencies")
        .update(agencyUpdate)
        .eq("id", profile.agency_id);
    }
  }

  return NextResponse.json({ success: true });
}
