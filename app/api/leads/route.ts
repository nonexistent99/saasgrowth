import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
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

  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const search = url.searchParams.get("search");

  let query = supabase
    .from("leads")
    .select("*")
    .eq("agency_id", profile.agency_id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (status && status !== "all") query = query.eq("status", status);
  if (search) query = query.ilike("name", `%${search}%`);

  const { data, error } = await query.limit(200);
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
  const leads = Array.isArray(body) ? body : [body];

  const leadsWithAgency = leads.map((lead) => ({
    agency_id: profile.agency_id,
    name: lead.name,
    phone: lead.phone || null,
    city: lead.city || null,
    niche: lead.niche || null,
    rating: lead.rating || 0,
    reviews: lead.reviews || lead.reviews_count || 0,
    reviews_count: lead.reviews_count || lead.reviews || 0,
    has_website: lead.has_website ?? false,
    instagram_active: lead.instagram_active ?? false,
    score_ia: lead.score_ia || lead.opportunity_score || 0,
    opportunity_score: lead.opportunity_score || lead.score_ia || 0,
    status: lead.status || "new",
    place_id: lead.place_id || null,
    address: lead.address || null,
    website: lead.website || null,
  }));

  const { data, error } = await supabase
    .from("leads")
    .insert(leadsWithAgency)
    .select();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
