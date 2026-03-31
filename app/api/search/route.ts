import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";
import { checkAgencyAccess, incrementUsage } from "@/lib/usage-guard";
import { searchLeads } from "@/services/search-service";
import { deductCredits } from "@/services/credit-service";

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json({ error: "Nao autorizado" }, { status: 401 });

  // Centralized access control
  const guard = await checkAgencyAccess(supabase, user.id, "SEARCH");
  if (!guard.allowed) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const { subscription, agencyId } = guard;

  // Parse body
  const body = await request.json();
  const { city, niche } = body;
  if (!city || !niche)
    return NextResponse.json(
      { error: "Cidade e nicho sao obrigatorios" },
      { status: 400 }
    );

  // Use search service (handles caching, dedup, scoring)
  try {
    const result = await searchLeads(supabase, agencyId, city, niche);

    // Increment usage + deduct credits + log search
    await incrementUsage(supabase, agencyId, "SEARCH", subscription);
    if (!result.fromCache) {
      await deductCredits(supabase, agencyId, "SEARCH", `Busca: ${city} - ${niche}`);
    }
    await supabase.from("search_logs").insert({
      agency_id: agencyId,
      user_id: user.id,
      query_city: city,
      query_niche: niche,
      results_count: result.leads.length,
      credits_used: result.fromCache ? 0 : 1,
    });

    const used = Number(subscription.searches_used ?? 0) + 1;
    const limit = Number(subscription.searches_limit ?? 10);

    return NextResponse.json({
      leads: result.leads,
      new_count: result.newCount,
      from_cache: result.fromCache,
      searches_used: used,
      searches_limit: limit,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
