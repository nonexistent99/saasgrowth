import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { alert_id } = body;

  if (!alert_id) {
    return NextResponse.json({ error: "alert_id required" }, { status: 400 });
  }

  const { error } = await supabase
    .from("agency_alerts")
    .update({ is_read: true })
    .eq("id", alert_id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
