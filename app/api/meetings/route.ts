import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";
import { checkAgencyAccess } from "@/lib/usage-guard";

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
  const dateStr = url.searchParams.get("date");
  const dateStart = url.searchParams.get("date_start");
  const dateEnd = url.searchParams.get("date_end");

  let query = supabase
    .from("meetings")
    .select("*, leads(name, niche, phone)")
    .eq("agency_id", profile.agency_id)
    .order("scheduled_at", { ascending: true });

  if (dateStr) {
    const start = new Date(dateStr);
    start.setHours(0, 0, 0, 0);
    const end = new Date(dateStr);
    end.setHours(23, 59, 59, 999);
    query = query.gte("scheduled_at", start.toISOString()).lte("scheduled_at", end.toISOString());
  } else if (dateStart && dateEnd) {
    const start = new Date(dateStart);
    start.setHours(0, 0, 0, 0);
    const end = new Date(dateEnd);
    end.setHours(23, 59, 59, 999);
    query = query.gte("scheduled_at", start.toISOString()).lte("scheduled_at", end.toISOString());
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Centralized access control
  const guard = await checkAgencyAccess(supabase, user.id, "CREATE_MEETING");
  if (!guard.allowed) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const body = await request.json();

  // Enrich meeting with lead data if lead_id provided
  let enrichedData: Record<string, unknown> = {
    ...body,
    agency_id: guard.agencyId,
  };

  if (body.lead_id) {
    const { data: lead } = await supabase
      .from("leads")
      .select("name, phone, rating, script")
      .eq("id", body.lead_id)
      .single();

    if (lead) {
      enrichedData = {
        ...enrichedData,
        company_name: lead.name,
        phone: lead.phone,
        rating: lead.rating,
        script: lead.script,
      };
    }
  }

  const { data, error } = await supabase
    .from("meetings")
    .insert(enrichedData)
    .select("*, leads(name, niche, phone)")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Update lead status to meeting_scheduled via pipeline
  if (body.lead_id) {
    await supabase
      .from("leads")
      .update({ status: "meeting_scheduled" })
      .eq("id", body.lead_id);

    // Create notification
    await supabase.from("notifications").insert({
      agency_id: guard.agencyId,
      type: "meeting_scheduled",
      title: "Reuniao agendada",
      message: `Reuniao com "${data.leads?.name || data.company_name}" agendada.`,
      metadata: { meeting_id: data.id, lead_id: body.lead_id },
    });
  }

  return NextResponse.json(data);
}
