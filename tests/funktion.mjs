// Test af Netlify-funktionen uden rigtig nøgle: node tests/funktion.mjs
// En lokal falsk Anthropic-server svarer, så vi kan se, hvad funktionen sender og returnerer.
import http from "node:http";
let sidst = null, svarTekst = '{"svar":"ok","forslag":[]}', status = 200;
const srv = http.createServer((q, r) => { let b = ""; q.on("data", (c) => (b += c)); q.on("end", () => {
  sidst = { url: q.url, headers: q.headers, body: JSON.parse(b) };
  r.writeHead(status, { "content-type": "application/json" });
  r.end(JSON.stringify(status === 200
    ? { id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-5", stop_reason: "end_turn", content: [{ type: "text", text: svarTekst }], usage: { input_tokens: 1, output_tokens: 1 } }
    : { type: "error", error: { type: "rate_limit_error", message: "slow down" } }));
}); });
await new Promise((ok) => srv.listen(0, ok));
process.env.ANTHROPIC_BASE_URL = "http://127.0.0.1:" + srv.address().port;
const { default: fn, laesJson } = await import("../netlify/functions/ai.mjs");
const post = (body, kode) => fn(new Request("http://x/.netlify/functions/ai", { method: "POST", headers: kode ? { "x-adgangskode": kode } : {}, body: JSON.stringify(body) }));
const j = async (res) => [res.status, await res.json()];
const ok = (navn, v) => { console.log((v ? "OK  " : "FEJL") + " " + navn); if (!v) process.exitCode = 1; };

delete process.env.ANTHROPIC_API_KEY; delete process.env.AI_ADGANGSKODE;
ok("ikke sat op: klar=false", (await j(await fn(new Request("http://x/")))).at(1).klar === false);
ok("ikke sat op: POST 503", (await j(await post({ prompt: "x" }, "a")))[0] === 503);
process.env.ANTHROPIC_API_KEY = "sk-test"; process.env.AI_ADGANGSKODE = "hemmelig";
ok("sat op: klar=true", (await j(await fn(new Request("http://x/")))).at(1).klar === true);
const [s1, b1] = await j(await post({ prompt: "x" }, "forkert"));
ok("forkert kode: 401", s1 === 401 && b1.fejl === "adgang" && sidst === null);
const [s2, b2] = await j(await post({ prompt: "Spørg", niveau: "default" }, "hemmelig"));
ok("svar videregives", s2 === 200 && b2.data.svar === "ok");
ok("nøglen sendes kun til Anthropic", /sk-test/.test(sidst.headers["authorization"] || sidst.headers["x-api-key"]) && !JSON.stringify(b2).includes("sk-test"));
ok("model, loft og fallback", sidst.body.model === "claude-opus-5-5" && sidst.body.max_tokens === 4000 && sidst.body.output_config.effort === "low" && sidst.body.fallbacks === "default" && /server-side-fallback-2026-07-01/.test(sidst.headers["anthropic-beta"]));
await post({ prompt: "Vurdér", niveau: "complex" }, "hemmelig");
ok("vurdering får større loft", sidst.body.max_tokens === 12000 && sidst.body.output_config.effort === "medium");
svarTekst = '```json\n[{"tekst":"Kan noget"}]\n```';
ok("JSON i kodeblok læses", (await j(await post({ prompt: "x" }, "hemmelig")))[1].data[0].tekst === "Kan noget");
svarTekst = "beklager, ingen json";
ok("ulæseligt svar: invalid_json", (await j(await post({ prompt: "x" }, "hemmelig")))[1].fejl === "invalid_json");
ok("for lang prompt afvises", (await j(await post({ prompt: "x".repeat(200001) }, "hemmelig")))[0] === 413);
status = 429;
ok("optaget: rate_limited", (await j(await post({ prompt: "x" }, "hemmelig")))[1].fejl === "rate_limited");
ok("laesJson med tekst omkring", laesJson('Her: {"a":1} tak').a === 1);
srv.close();
