import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";
import { checkAgencyAccess, incrementUsage, updateAiCostEstimate } from "@/lib/usage-guard";
import { generateMusic } from "@/services/music-service";
import { deductCredits } from "@/services/credit-service";

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json({ error: "Nao autorizado" }, { status: 401 });

  // Centralized access control
  const guard = await checkAgencyAccess(supabase, user.id, "GENERATE_MUSIC");
  if (!guard.allowed) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const { subscription, agencyId } = guard;

  // Parse body
  const body = await request.json();
  const { company_name, niche, tone, style } = body;
  if (!company_name || !niche)
    return NextResponse.json(
      { error: "Nome da empresa e nicho sao obrigatorios" },
      { status: 400 }
    );

  // Use music service (handles caching + fallback)
  const result = await generateMusic(supabase, {
    companyName: company_name,
    niche,
    style: style || "pop",
    tone: tone || "animado",
  });

  // Save project to DB
  const { data: project, error: insertError } = await supabase
    .from("music_projects")
    .insert({
      agency_id: agencyId,
      company_name,
      niche,
      style: style || "pop",
      tone: tone || "animado",
      lyrics: result.lyrics,
      short_version: result.shortVersion,
      slogan: result.slogan,
      alt_version: result.altVersion,
    })
    .select()
    .single();

  if (insertError) {
    return NextResponse.json(
      { error: "Erro ao salvar projeto: " + insertError.message },
      { status: 500 }
    );
  }

  // Only increment usage + cost if not from cache
  if (!result.fromCache) {
    await incrementUsage(supabase, agencyId, "GENERATE_MUSIC", subscription);
    await updateAiCostEstimate(supabase, agencyId, result.tokensUsed);

    await deductCredits(supabase, agencyId, "GENERATE_MUSIC", `Jingle: ${company_name}`);
    await supabase.from("ai_usage_log").insert({
      agency_id: agencyId,
      action: "generate_music",
      tokens_used: result.tokensUsed,
      credits_consumed: 10,
    });
  }

  const used = result.fromCache
    ? Number(subscription.music_used ?? 0)
    : Number(subscription.music_used ?? 0) + 1;

  return NextResponse.json({
    project,
    from_cache: result.fromCache,
    music_used: used,
    music_limit: Number(subscription.music_limit ?? 3),
  });
}
