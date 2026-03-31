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
    .select("agency_id")
    .eq("id", user.id)
    .single();
  if (!profile?.agency_id)
    return NextResponse.json({ error: "No agency" }, { status: 400 });

  const { data, error } = await supabase
    .from("deals")
    .select("*, leads(name, niche)")
    .eq("agency_id", profile.agency_id)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("agency_id")
    .eq("id", user.id)
    .single();
  if (!profile?.agency_id)
    return NextResponse.json({ error: "No agency" }, { status: 400 });

  const body = await request.json();
  const { data, error } = await supabase
    .from("deals")
    .insert({
      ...body,
      agency_id: profile.agency_id,
    })
    .select("*, leads(name, niche)")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Update lead status
  if (body.lead_id && body.status === "closed_won") {
    await supabase
      .from("leads")
      .update({ status: "closed_won" })
      .eq("id", body.lead_id);
  }

  return NextResponse.json(data);
}
