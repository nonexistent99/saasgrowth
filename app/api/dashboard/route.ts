import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { calculateAgencyPerformance, generateAlerts } from "@/services/performance-engine";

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

  const agencyId = profile.agency_id;

  // Fetch agency settings
  const { data: agency } = await supabase
    .from("agencies")
    .select("*")
    .eq("id", agencyId)
    .single();

  // Fetch subscription
  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("agency_id", agencyId)
    .single();

  // Server-side performance calculation (NEVER in frontend)
  const performance = await calculateAgencyPerformance(supabase, agencyId);

  // Generate alerts (async, won't block response)
  generateAlerts(supabase, agencyId).catch(() => {});

  // Counts + aggregates
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const { count: leadsCount } = await supabase
    .from("leads")
    .select("*", { count: "exact", head: true })
    .eq("agency_id", agencyId)
    .is("deleted_at", null);

  const { count: meetingsCount } = await supabase
    .from("meetings")
    .select("*", { count: "exact", head: true })
    .eq("agency_id", agencyId)
    .gte("created_at", startOfMonth);

  const { data: closedDeals } = await supabase
    .from("deals")
    .select("value")
    .eq("agency_id", agencyId)
    .eq("status", "closed_won")
    .gte("created_at", startOfMonth);

  const revenue = closedDeals?.reduce((sum, d) => sum + Number(d.value), 0) ?? 0;
  const salesClosed = closedDeals?.length ?? 0;

  // Monthly performance history
  const { data: history } = await supabase
    .from("monthly_performance")
    .select("*")
    .eq("agency_id", agencyId)
    .order("month", { ascending: true })
    .limit(6);

  // Recent activity
  const { data: recentLeads } = await supabase
    .from("leads")
    .select("id, name, niche, status, created_at")
    .eq("agency_id", agencyId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(5);

  const { data: recentDeals } = await supabase
    .from("deals")
    .select("id, value, status, closed_at, created_at, leads(name, niche)")
    .eq("agency_id", agencyId)
    .order("created_at", { ascending: false })
    .limit(5);

  // Insights: New leads without contact
  const { count: newLeadsCount } = await supabase
    .from("leads")
    .select("*", { count: "exact", head: true })
    .eq("agency_id", agencyId)
    .eq("status", "new")
    .is("deleted_at", null);

  // Top niche
  const { data: nicheData } = await supabase
    .from("leads")
    .select("niche")
    .eq("agency_id", agencyId)
    .is("deleted_at", null);

  let topNiche = "N/A";
  if (nicheData && nicheData.length > 0) {
    const nicheCounts: Record<string, number> = {};
    for (const l of nicheData) {
      nicheCounts[l.niche] = (nicheCounts[l.niche] || 0) + 1;
    }
    topNiche = Object.entries(nicheCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "N/A";
  }

  // Fetch active alerts
  const { data: alerts } = await supabase
    .from("agency_alerts")
    .select("*")
    .eq("agency_id", agencyId)
    .eq("is_read", false)
    .order("created_at", { ascending: false })
    .limit(10);

  const monthlyGoal = Number(agency?.monthly_goal ?? 10000);
  const avgTicket = Number(agency?.avg_ticket ?? 1500);
  const conversionRate = Number(agency?.conversion_rate ?? 0.3);

  return NextResponse.json({
    agency,
    subscription,
    metrics: {
      revenue,
      leadsCount: leadsCount ?? 0,
      meetingsCount: meetingsCount ?? 0,
      salesClosed,
      monthlyGoal,
      avgTicket,
      conversionRate: conversionRate * 100,
    },
    performance,
    insights: {
      newLeadsCount: newLeadsCount ?? 0,
      meetingsNeeded: performance.meetingsNeeded,
      topNiche,
      aiCreditsUsed: subscription?.ai_credits_used ?? 0,
      aiCreditsLimit: subscription?.ai_credits_limit ?? 20,
      musicUsed: subscription?.music_used ?? 0,
      musicLimit: subscription?.music_limit ?? 3,
      searchesUsed: subscription?.searches_used ?? 0,
      searchesLimit: subscription?.searches_limit ?? 10,
      projectedRevenue: performance.projectedRevenue,
      dailyMeetingsRequired: performance.dailyMeetingsRequired,
      dailyContactsRequired: performance.dailyContactsRequired,
      contractsNeeded: performance.contractsNeeded,
      leadsNeeded: performance.leadsNeeded,
    },
    alerts: alerts ?? [],
    history: history ?? [],
    recentLeads: recentLeads ?? [],
    recentDeals: recentDeals ?? [],
  });
}
