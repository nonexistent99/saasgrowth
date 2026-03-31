import { SupabaseClient } from "@supabase/supabase-js";
import crypto from "crypto";

type Lead = {
  name: string;
  city: string;
  niche: string;
  rating: number;
  reviews_count?: number;
  reviews?: number;
};

type ScriptResult = {
  script: string;
  tokensUsed: number;
  fromCache: boolean;
};

/**
 * Generate (or retrieve cached) sales script for a lead.
 * Abstracts AI provider so Gemini can be swapped for another model.
 */
export async function generateScript(
  supabase: SupabaseClient,
  lead: Lead
): Promise<ScriptResult> {
  // 1. Build cache key: name + niche + city + rating bucket
  const ratingBucket = Math.floor(Number(lead.rating ?? 0));
  const hashInput = `${lead.name.toLowerCase().trim()}:${lead.niche.toLowerCase().trim()}:${lead.city.toLowerCase().trim()}:${ratingBucket}`;
  const hashKey = crypto.createHash("md5").update(hashInput).digest("hex");

  // 2. Check ai_script_cache
  const { data: cached } = await supabase
    .from("ai_script_cache")
    .select("*")
    .eq("hash_key", hashKey)
    .single();

  if (cached) {
    return {
      script: cached.generated_script,
      tokensUsed: 0, // no cost - cached
      fromCache: true,
    };
  }

  // 3. Build prompt
  const reviewsNum = lead.reviews_count || lead.reviews || 0;
  const prompt = `Crie um script de abordagem comercial curto e persuasivo.

Empresa: ${lead.name}
Cidade: ${lead.city}
Nicho: ${lead.niche}
Avaliacao: ${lead.rating}
Numero de avaliacoes: ${reviewsNum}

O objetivo e marcar reuniao.
Tom profissional, direto e persuasivo.
Maximo 120 palavras.`;

  // 4. Call AI provider (Gemini 1.5 Flash)
  let scriptText = "";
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
            generationConfig: { maxOutputTokens: 300, temperature: 0.7 },
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        scriptText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
        tokensUsed =
          data.usageMetadata?.totalTokenCount ||
          Math.ceil((prompt.length + scriptText.length) / 4);
      }
    } catch {
      // Fall through to template
    }
  }

  // 5. Fallback template
  if (!scriptText) {
    scriptText = `Ola! Tudo bem? Meu nome e [Seu Nome], sou especialista em marketing digital para ${lead.niche.toLowerCase()}s. Encontrei a ${lead.name} durante uma pesquisa de mercado em ${lead.city} e fiquei impressionado com as ${reviewsNum} avaliacoes de clientes. Percebi que ha uma grande oportunidade para aumentar ainda mais o fluxo de clientes usando estrategias digitais. Muitas empresas do seu segmento ja estao dobrando o faturamento com presenca online profissional. Posso te mostrar em 15 minutos como isso funcionaria para a ${lead.name}. Podemos agendar uma conversa rapida?`;
    tokensUsed = 100;
  }

  // 6. Save to cache
  await supabase.from("ai_script_cache").upsert(
    {
      hash_key: hashKey,
      generated_script: scriptText,
      tokens_used: tokensUsed,
      created_at: new Date().toISOString(),
    },
    { onConflict: "hash_key" }
  );

  return { script: scriptText, tokensUsed, fromCache: false };
}
