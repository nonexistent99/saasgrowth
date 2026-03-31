import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";
import { checkAgencyAccess, incrementUsage, updateAiCostEstimate } from "@/lib/usage-guard";
import { deductCredits } from "@/services/credit-service";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Nao autorizado" }, { status: 401 });

  const guard = await checkAgencyAccess(supabase, user.id, "ANALYZE_LEAD");
  if (!guard.allowed) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const { agencyId } = guard;

  // Check if analysis already exists
  const { data: existing } = await supabase
    .from("lead_analysis")
    .select("*")
    .eq("lead_id", id)
    .single();

  if (existing) {
    return NextResponse.json({ analysis: existing, from_cache: true });
  }

  // Fetch lead
  const { data: lead, error: leadError } = await supabase
    .from("leads")
    .select("*")
    .eq("id", id)
    .eq("agency_id", agencyId)
    .is("deleted_at", null)
    .single();

  if (leadError || !lead) {
    return NextResponse.json({ error: "Lead nao encontrado" }, { status: 404 });
  }

  // Build premium analysis prompt
  const openingHours = lead.opening_hours ? JSON.stringify(lead.opening_hours) : "Nao disponivel";
  const prompt = `Analise esta empresa e forneça insights estrategicos de vendas.

Empresa: ${lead.name}
Cidade: ${lead.city}
Nicho: ${lead.niche}
Avaliacao Google: ${lead.rating}/5 (${lead.reviews_count || lead.reviews || 0} avaliacoes)
Tem site: ${lead.has_website ? "Sim" : "Nao"}
Website: ${lead.website || "Nenhum"}
Horario de funcionamento: ${openingHours}

Responda EXATAMENTE neste formato (use os marcadores como separadores):

OPPORTUNITY_SCORE: (numero de 0 a 100)
MARKETING_WEAKNESS: (descreva as fraquezas de marketing desta empresa em 2-3 frases)
COLD_CALL_SCRIPT: (script de ligacao fria persuasivo de 100-150 palavras, incluindo abertura, proposta de valor e fechamento)
OFFER_STRATEGY: (estrategia de oferta especifica para este tipo de negocio em 2-3 frases)
BEST_CONTACT_TIME: (melhor horario para ligar, considerando o horario de funcionamento e tipo de negocio)`;

  let opportunityScore = 0;
  let marketingWeakness = "";
  let coldCallScript = "";
  let offerStrategy = "";
  let bestContactTime = "";
  let rawResponse = "";
  let tokensUsed = 0;

  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY;

  if (geminiKey) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { maxOutputTokens: 600, temperature: 0.7 },
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        rawResponse = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
        tokensUsed = data.usageMetadata?.totalTokenCount || Math.ceil((prompt.length + rawResponse.length) / 4);

        // Parse response
        const scoreMatch = rawResponse.match(/OPPORTUNITY_SCORE:\s*(\d+)/);
        opportunityScore = scoreMatch ? parseInt(scoreMatch[1], 10) : 65;

        const weaknessMatch = rawResponse.match(/MARKETING_WEAKNESS:\s*([\s\S]*?)(?=COLD_CALL_SCRIPT:|$)/);
        marketingWeakness = weaknessMatch ? weaknessMatch[1].trim() : "";

        const scriptMatch = rawResponse.match(/COLD_CALL_SCRIPT:\s*([\s\S]*?)(?=OFFER_STRATEGY:|$)/);
        coldCallScript = scriptMatch ? scriptMatch[1].trim() : "";

        const strategyMatch = rawResponse.match(/OFFER_STRATEGY:\s*([\s\S]*?)(?=BEST_CONTACT_TIME:|$)/);
        offerStrategy = strategyMatch ? strategyMatch[1].trim() : "";

        const timeMatch = rawResponse.match(/BEST_CONTACT_TIME:\s*([\s\S]*?)$/);
        bestContactTime = timeMatch ? timeMatch[1].trim() : "";
      }
    } catch {
      // Fall through to template
    }
  }

  // Fallback
  if (!marketingWeakness) {
    opportunityScore = calculateFallbackScore(lead);
    marketingWeakness = `A empresa ${lead.name} opera no segmento de ${lead.niche} e ${!lead.has_website ? "nao possui website, perdendo visibilidade online" : "possui website mas pode melhorar SEO"}. Com ${lead.rating} de avaliacao, ha espaco para melhorias.`;
    coldCallScript = `Ola, bom dia! Meu nome e [Seu Nome], sou consultor de marketing digital especializado em ${lead.niche.toLowerCase()}. Encontrei a ${lead.name} atraves de uma pesquisa de mercado em ${lead.city}. Notei que vocês tem uma boa reputacao com ${lead.reviews || 0} avaliacoes, mas ha oportunidades significativas para aumentar o fluxo de clientes com presenca digital profissional. Empresas como a sua estao dobrando o faturamento em 90 dias com estrategias que posso apresentar em apenas 15 minutos. Posso agendar uma conversa rapida essa semana?`;
    offerStrategy = `Oferecer pacote inicial com gestao de redes sociais + Google Meu Negocio otimizado. Foco em resultados mensuraveis com meta de 30% mais clientes em 60 dias.`;
    bestContactTime = suggestCallTime(lead.opening_hours, lead.niche);
    tokensUsed = 200;
  }

  if (!bestContactTime) {
    bestContactTime = suggestCallTime(lead.opening_hours, lead.niche);
  }

  // Save analysis
  const { data: analysis, error: insertError } = await supabase
    .from("lead_analysis")
    .insert({
      lead_id: id,
      agency_id: agencyId,
      opportunity_score: opportunityScore,
      marketing_weakness: marketingWeakness,
      cold_call_script: coldCallScript,
      offer_strategy: offerStrategy,
      best_contact_time: bestContactTime,
      raw_response: rawResponse,
    })
    .select()
    .single();

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  // Update lead opportunity score
  await supabase.from("leads").update({ opportunity_score: opportunityScore, score_ia: opportunityScore }).eq("id", id);

  // Deduct credits
  await deductCredits(supabase, agencyId, "ANALYZE_LEAD", `Analise premium: ${lead.name}`);

  // Log usage
  if (tokensUsed > 0) {
    await incrementUsage(supabase, agencyId, "ANALYZE_LEAD", guard.subscription);
    await updateAiCostEstimate(supabase, agencyId, tokensUsed);
    await supabase.from("ai_usage_log").insert({
      agency_id: agencyId,
      lead_id: id,
      action: "analyze_lead",
      tokens_used: tokensUsed,
      credits_consumed: 5,
    });
  }

  // Create notification
  await supabase.from("notifications").insert({
    agency_id: agencyId,
    type: "lead_analyzed",
    title: "Lead analisado",
    message: `Analise premium de "${lead.name}" concluida. Score: ${opportunityScore}/100`,
    metadata: { lead_id: id, lead_name: lead.name },
  });

  return NextResponse.json({ analysis, from_cache: false });
}

function suggestCallTime(openingHours: unknown, niche: string): string {
  const nicheLower = niche.toLowerCase();

  // Restaurant/food: call before lunch rush
  if (nicheLower.includes("restaurante") || nicheLower.includes("pizzaria") || nicheLower.includes("lanchonete") || nicheLower.includes("bar")) {
    return "10:00 - 10:30 (antes do rush do almoco)";
  }

  // Health/dental: early morning before patients
  if (nicheLower.includes("clinica") || nicheLower.includes("dentista") || nicheLower.includes("medic") || nicheLower.includes("consultorio")) {
    return "08:00 - 08:30 (antes dos primeiros pacientes)";
  }

  // Retail/store: right after opening
  if (nicheLower.includes("loja") || nicheLower.includes("comercio") || nicheLower.includes("mercado")) {
    return "09:30 - 10:00 (logo apos abertura, antes do movimento)";
  }

  // Beauty/salon
  if (nicheLower.includes("salao") || nicheLower.includes("barbearia") || nicheLower.includes("estetica")) {
    return "09:00 - 09:30 (inicio do expediente, sem clientes)";
  }

  // If we have opening hours data, suggest 30 min before opening
  if (openingHours && typeof openingHours === "object") {
    return "08:30 - 09:00 (30 min antes da abertura)";
  }

  return "09:00 - 10:00 (horario comercial, inicio do expediente)";
}

function calculateFallbackScore(lead: Record<string, unknown>): number {
  let score = 50;
  const rating = Number(lead.rating ?? 0);
  const reviews = Number(lead.reviews_count ?? lead.reviews ?? 0);
  if (!lead.has_website) score += 20;
  if (rating < 4) score += 10;
  if (reviews < 50) score += 10;
  if (reviews < 20) score += 5;
  return Math.min(score, 100);
}
