// AI-vurdering for Netlify-udgaven af planlæggeren.
// Browseren sender opgaven (prompten) hertil; funktionen kalder Claude med nøglen fra
// miljøvariablen ANTHROPIC_API_KEY, som aldrig forlader serveren.
// Adgang kræver adgangskoden i miljøvariablen AI_ADGANGSKODE (sendes i headeren x-adgangskode).
//
// GET  /.netlify/functions/ai  -> {klar:true|false}  (om nøgle og adgangskode er sat op)
// POST /.netlify/functions/ai  {prompt, niveau:'complex'|'default'}  -> {data:<JSON fra Claude>} eller {fejl:<kode>}
import Anthropic from "@anthropic-ai/sdk";
import { createHash, timingSafeEqual } from "node:crypto";

const MODEL = "claude-opus-5-5";
const MAX_PROMPT = 200_000; // tegn; studieordningen kan fylde meget
// Loft over svarlængden (tokens, inkl. Claudes tænkning). Vurderingen er det store svar.
const LOFT = { complex: { max_tokens: 12_000, effort: "medium" }, default: { max_tokens: 4_000, effort: "low" } };
const SYSTEM =
  "Du er en erfaren didaktiker, der hjælper en underviser på en videregående uddannelse. " +
  "Svar altid KUN med gyldig JSON i præcis det format, opgaven beder om: ingen tekst før eller efter og ingen kodeblok.";

const svar = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const env = (k) => (globalThis.Netlify ? Netlify.env.get(k) : process.env[k]) || "";
const hash = (s) => createHash("sha256").update(String(s)).digest();
const rigtigKode = (givet, forventet) => timingSafeEqual(hash(givet), hash(forventet));

// Find JSON i Claudes svar, også hvis det mod forventning står i en kodeblok.
export function laesJson(tekst) {
  const t = String(tekst || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  try { return JSON.parse(t); } catch {}
  const a = Math.min(...["{", "["].map((c) => t.indexOf(c)).filter((i) => i >= 0));
  const b = Math.max(t.lastIndexOf("}"), t.lastIndexOf("]"));
  if (Number.isFinite(a) && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch {} }
  return undefined;
}

export default async (req) => {
  const noegle = env("ANTHROPIC_API_KEY"), kode = env("AI_ADGANGSKODE");
  const klar = !!(noegle && kode);
  if (req.method === "GET") return svar({ klar });
  if (req.method !== "POST") return svar({ fejl: "metode" }, 405);
  if (!klar) return svar({ fejl: "ikke_sat_op" }, 503);
  if (!rigtigKode(req.headers.get("x-adgangskode") || "", kode)) return svar({ fejl: "adgang" }, 401);

  let body;
  try { body = await req.json(); } catch { return svar({ fejl: "ugyldig" }, 400); }
  const prompt = typeof body?.prompt === "string" ? body.prompt : "";
  if (!prompt.trim()) return svar({ fejl: "ugyldig" }, 400);
  if (prompt.length > MAX_PROMPT) return svar({ fejl: "for_lang" }, 413);
  const loft = LOFT[body.niveau === "complex" ? "complex" : "default"];

  // Netlify giver en funktion 60 sekunder; hold os under det.
  const client = new Anthropic({ apiKey: noegle, timeout: 55_000, maxRetries: 0 });
  try {
    const msg = await client.beta.messages.create({
      model: MODEL,
      max_tokens: loft.max_tokens,
      output_config: { effort: loft.effort },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      messages: [{ role: "user", content: prompt }],
    });
    if (msg.stop_reason === "refusal") return svar({ fejl: "refused" }, 502);
    const tekst = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    const data = laesJson(tekst);
    if (data === undefined) return svar({ fejl: msg.stop_reason === "max_tokens" ? "for_langt_svar" : "invalid_json" }, 502);
    return svar({ data });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return svar({ fejl: "rate_limited" }, 429);
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError)
      return svar({ fejl: "noegle" }, 502);
    if (e instanceof Anthropic.APIConnectionTimeoutError) return svar({ fejl: "timeout" }, 504);
    if (e instanceof Anthropic.APIError && e.status === 529) return svar({ fejl: "rate_limited" }, 503);
    if (e instanceof Anthropic.APIError && e.status === 400 && /credit|balance/i.test(e.message)) return svar({ fejl: "kredit" }, 502);
    console.error("Claude-kald fejlede:", e?.status, e?.message);
    return svar({ fejl: "fejl" }, 502);
  }
};

// Begræns forsøg pr. IP, så adgangskoden ikke kan gættes og nøglen ikke kan bruges op.
export const config = {
  rateLimit: { action: "rate_limit", aggregateBy: ["ip", "domain"], windowSize: 60, windowLimit: 15 },
};
