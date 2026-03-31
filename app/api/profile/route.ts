import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";

export async function GET() {
  const supabase = await createClient();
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
