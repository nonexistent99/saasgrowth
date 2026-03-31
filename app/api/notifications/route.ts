import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";

export async function GET() {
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

  const { data: notifications } = await supabase
    .from("notifications")
    .select("*")
    .eq("agency_id", profile.agency_id)
    .order("created_at", { ascending: false })
    .limit(30);

  const { count: unreadCount } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("agency_id", profile.agency_id)
    .eq("is_read", false);

  return NextResponse.json({
    notifications: notifications ?? [],
    unread_count: unreadCount ?? 0,
  });
}

// PATCH: mark notification(s) as read
export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { notification_id, mark_all } = body;

  const { data: profile } = await supabase
    .from("profiles")
    .select("agency_id")
    .eq("id", user.id)
    .single();
  if (!profile?.agency_id)
    return NextResponse.json({ error: "No agency" }, { status: 400 });

  if (mark_all) {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("agency_id", profile.agency_id)
      .eq("is_read", false);
  } else if (notification_id) {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notification_id)
      .eq("agency_id", profile.agency_id);
  }

  return NextResponse.json({ success: true });
}
