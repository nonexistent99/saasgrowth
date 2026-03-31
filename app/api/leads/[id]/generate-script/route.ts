import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";
import { checkAgencyAccess, incrementUsage, updateAiCostEstimate } from "@/lib/usage-guard";
import { generateScript } from "@/services/ai-service";
import { deductCredits } from "@/services/credit-service";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json({ error: "Nao autorizado" }, { status: 401 });

  // Centralized access control
  const guard = await checkAgencyAccess(supabase, user.id, "GENERATE_SCRIPT");
  if (!guard.allowed) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const { subscription, agencyId } = guard;

  // Fetch lead
  const { data: lead, error: leadError } = await supabase
    .from("leads")
    .select("*")
    .eq("id", id)
    .eq("agency_id", agencyId)
    .is("deleted_at", null)
    .single();

  if (leadError || !lead)
    return NextResponse.json({ error: "Lead nao encontrado" }, { status: 404 });

  // Use AI service (handles caching + fallback)
  const result = await generateScript(supabase, lead);

  // Update lead with script
  await supabase.from("leads").update({ script: result.script }).eq("id", id);

  // Only increment usage + cost if not from cache
  if (!result.fromCache) {
    await incrementUsage(supabase, agencyId, "GENERATE_SCRIPT", subscription);
    await updateAiCostEstimate(supabase, agencyId, result.tokensUsed);

    // Deduct credits + log AI usage
    await deductCredits(supabase, agencyId, "GENERATE_SCRIPT", `Script: ${lead.name}`);
    await supabase.from("ai_usage_log").insert({
      agency_id: agencyId,
      lead_id: id,
      action: "generate_script",
      tokens_used: result.tokensUsed,
      credits_consumed: 3,
    });
  }

  const used = result.fromCache
    ? Number(subscription.ai_credits_used ?? 0)
    : Number(subscription.ai_credits_used ?? 0) + 1;

  return NextResponse.json({
    script: result.script,
    tokens_used: result.tokensUsed,
    from_cache: result.fromCache,
    ai_credits_used: used,
    ai_credits_limit: Number(subscription.ai_credits_limit ?? 20),
  });
}
