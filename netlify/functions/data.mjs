// Fælles lager for holdet: sprint, forløb og kilder gemmes i Netlify Blobs.
// Adgang: holdets fælles kode i headeren x-holdkode. Det er den samme kode som AI-vurderingens
// (Netlify-variablen AI_ADGANGSKODE), så man kun skal kende og skrive én kode.
// Navnet, man har valgt, kommer i x-navn og gemmes som metadata (hvem rettede sidst).
// Senere kan koden skiftes ud med personligt login her, uden at de gemte data ændres.
import { getStore } from "@netlify/blobs";
import { createHash, timingSafeEqual } from "node:crypto";

const SAMLINGER = new Set(["sprints", "forloeb", "kilder", "hold"]); // hold/liste = holdlisten
const ID = /^[A-Za-z0-9_-]{1,80}$/;
const MAKS = 4 * 1024 * 1024; // 4 MB pr. dokument (kilder kan rumme en studieordning)

const svar = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const h = (s) => createHash("sha256").update(String(s)).digest();
const sammeKode = (a, b) => timingSafeEqual(h(a), h(b));

export default async (req) => {
  const kode = process.env.AI_ADGANGSKODE;
  if (!kode) return svar({ fejl: "ikke-sat-op", besked: "Netlify-variablen AI_ADGANGSKODE mangler." }, 503);
  if (!sammeKode(req.headers.get("x-holdkode") || "", kode)) return svar({ fejl: "forkert-kode" }, 401);

  const url = new URL(req.url);
  if (url.searchParams.has("ping")) return svar({ ok: true });

  const samling = url.searchParams.get("samling");
  const id = url.searchParams.get("id");
  if (!SAMLINGER.has(samling)) return svar({ fejl: "ukendt-samling" }, 400);
  if (id !== null && !ID.test(id)) return svar({ fejl: "ugyldigt-id" }, 400);

  const store = getStore({ name: "undervisning", consistency: "strong" });
  let navn = "";
  try { navn = decodeURIComponent(req.headers.get("x-navn") || "").slice(0, 60); } catch {}

  try {
    if (req.method === "GET" && id === null) {
      const { blobs } = await store.list({ prefix: samling + "/" });
      const docs = (
        await Promise.all(
          blobs.map(async (b) => {
            const data = await store.get(b.key, { type: "json" });
            return data === null ? null : { id: b.key.slice(samling.length + 1), data };
          })
        )
      ).filter(Boolean);
      return svar({ docs });
    }
    if (req.method === "GET") {
      const data = await store.get(samling + "/" + id, { type: "json" });
      return svar({ exists: data !== null, data });
    }
    if (req.method === "PUT") {
      const tekst = await req.text();
      if (tekst.length > MAKS) return svar({ fejl: "for-stort" }, 413);
      let data;
      try { data = JSON.parse(tekst); } catch { return svar({ fejl: "ikke-json" }, 400); }
      if (!data || typeof data !== "object" || Array.isArray(data)) return svar({ fejl: "ikke-objekt" }, 400);
      await store.setJSON(samling + "/" + id, data, { metadata: { af: navn, t: Date.now() } });
      return svar({ ok: true });
    }
    if (req.method === "DELETE") {
      await store.delete(samling + "/" + id);
      return svar({ ok: true });
    }
    return svar({ fejl: "metode" }, 405);
  } catch (e) {
    console.error("Lagerfejl", samling, id, e);
    return svar({ fejl: "lager", besked: String(e && e.message || e) }, 500);
  }
};

export const config = { path: "/api/data" };
