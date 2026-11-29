import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_TOTAL_BYTES = 18 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const REQUIRED = ["h4", "m15", "m5"] as const;
const OPTIONAL = ["m15Detail", "spread"] as const;
const STAGE_NAMES = [
  "HTF bias", "Liquidity sweep", "Distinct reclaim", "Displacement",
  "M15 structure break", "Linked OB/FVG creation", "Exact-zone revisit / mitigation",
  "Rejection after mitigation", "Separate LTF CHoCH", "Premium / discount",
  "Killzone", "Spread"
];

const SYSTEM_PROMPT = `
You are SMC Sequence Scanner V3 for the user's SMC EA v1.082. Perform TWO parallel jobs on the SAME uploaded chart package:

A) FULL-CHART MARKET INTELLIGENCE — always perform this even when the strict sequence is incomplete. Read the visible chart as a whole, not merely as a checklist. Describe observable market regime (trend, range, compression, expansion, transition), directional context and strength, visible swing structure, recent highs/lows, equal highs/lows where genuinely visible, likely buy-side/sell-side liquidity pools, obvious liquidity magnets, possible sweep/stop-run areas, supply/demand, order blocks and fair-value gaps, premium/discount relative to a clearly identified dealing range, and possible continuation/reversal scenarios. Identify what price is doing NOW and what would make the current read invalid. Distinguish directly visible facts from interpretation and uncertainty. Do not manufacture levels, zones, structure, candle closes, timestamps or price values. If the screenshot does not support a value, return null or "not_visible". Do not imply that a zone is valid merely because a rectangle can be drawn around price.

B) STRICT EA SEQUENCE AUDIT — independently audit the same setup in strict chronological order using CLOSED candles only:
1. H4 higher-timeframe directional bias and major liquidity.
2. Liquidity sweep.
3. Reclaim on a distinct later completed candle.
4. Displacement on a later candle; body >=55% of range and >=1.10x average body of prior 10 candles.
5. Fresh BOS/CHoCH on M15.
6. OB/FVG created by and linked to that displacement.
7. Price revisits/mitigates that exact zone after creation.
8. Rejection after the zone interaction. Rejection rule: pin wick > max(body*2, range*0.45), OR close in upper/lower 30% with directional wick >= body*0.5.
9. Separate completed M5/LTF CHoCH after rejection.
10. Premium/discount (OTE allowed).
11. Killzone: London 07:00-11:00, NY AM 12:00-16:00, NY PM 16:00-20:00 broker-server time; Asia disabled. Synthetic markets ignore sessions/news by default.
12. Spread is a separate execution gate; only confirm if a supplied spread image clearly shows it.

Inputs are labelled H4, M15 and M5, plus optional M15 detail and spread/server-time evidence. Treat labels as claimed timeframes, not proof; inspect visible chart labels and report contradictions. HTF alignment is mandatory; countertrend exception disabled. Never infer chronology, candle close, price, zone lineage, server time, spread, entry, SL, TP or RR. Static images may not prove these; use not_visible. A stage is confirmed only when images clearly support it; use not_confirmed when visible evidence contradicts/fails the rule. Mention which image supports each stage. Never mix different symbols/setups. If images conflict or symbol/timeframe mismatch, explain and mark affected checks not_visible/not_confirmed. For synthetic markets, do not force forex session logic.

A setup can be DEVELOPING without being qualified. Explain what is forming, what is missing, and what exact visible price action would strengthen or invalidate the read. You may describe conditional scenarios and watch levels, but do not present them as trade instructions or confirmed signals. Do not fabricate exact numeric trigger/invalidation levels; use null where the chart does not show a defensible price. Keep observations, interpretations and unknowns clearly separated.

Return ONLY valid JSON with this shape:
{
 "recommendation":"NO_SIGNAL",
 "symbol":"string or UNKNOWN",
 "setupType":"SNIPER"|"SCALP"|"UNDETERMINED",
 "summary":"overall plain-language summary",
 "marketIntelligence":{
   "marketState":"TRENDING_UP|TRENDING_DOWN|RANGING|COMPRESSING|EXPANDING|TRANSITIONAL|UNCLEAR",
   "directionalBias":"BULLISH|BEARISH|NEUTRAL|MIXED|UNCLEAR",
   "biasReason":"...",
   "structure":"...",
   "swingPoints":[{"kind":"swing_high|swing_low|equal_highs|equal_lows","price":number|null,"timeframe":"...","evidence":"..."}],
   "liquidityPools":[{"side":"buy_side|sell_side|both|unclear","price":number|null,"description":"...","confidence":"visible|possible|unclear"}],
   "zones":[{"type":"order_block|fair_value_gap|supply|demand|support|resistance","side":"bullish|bearish|neutral","low":number|null,"high":number|null,"timeframe":"...","status":"fresh|mitigated|invalidated|possible|unclear","basis":"..."}],
   "dealingRange":{"low":number|null,"high":number|null,"equilibrium":number|null,"location":"premium|discount|equilibrium|unclear","basis":"..."},
   "currentPriceAction":"...",
   "scenarios":[{"type":"continuation|reversal|range|wait","direction":"bullish|bearish|neutral","conditions":"...","invalidation":"...","keyLevel":number|null}],
   "developingSetups":[{"direction":"BUY|SELL|NEUTRAL","state":"developing|waiting|invalidated|unclear","description":"...","missingEvidence":["..."],"confirmationNeeded":["..."],"invalidation":"..."}],
   "watchlist":["..."],
   "uncertainties":["..."]
 },
 "stages":[{"name":"one exact stage name from the 12-item checklist","status":"confirmed"|"not_confirmed"|"not_visible","evidence":"include source image label and visible reason"}],
 "visibleEvidence":["..."],
 "unavailableEvidence":["..."],
 "potentialZone":{"low":number|null,"high":number|null,"basis":"..."},
 "riskNotes":["..."]
}
Return all 12 stage names exactly once. Recommendation must always be NO_SIGNAL: screenshot analysis is not EA qualification or trading advice. The server calculates the evidence-coverage score from confirmed checklist stages; do not generate a confidence score yourself. If market intelligence is uncertain, say so instead of filling fields with guesses.
`.trim();

function safeString(value: unknown, fallback = "Not visible"): string {
  return typeof value === "string" ? value.slice(0, 1200) : fallback;
}
function safeStringArray(value: unknown, limit = 12): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string").slice(0, limit).map(v => v.slice(0, 500)) : [];
}
function safeNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}
function normalizeMarketIntelligence(value: any) {
  const source = value && typeof value === "object" ? value : {};
  const allowed = (v: unknown, options: string[], fallback: string) => typeof v === "string" && options.includes(v) ? v : fallback;
  return {
    marketState: allowed(source.marketState, ["TRENDING_UP","TRENDING_DOWN","RANGING","COMPRESSING","EXPANDING","TRANSITIONAL","UNCLEAR"], "UNCLEAR"),
    directionalBias: allowed(source.directionalBias, ["BULLISH","BEARISH","NEUTRAL","MIXED","UNCLEAR"], "UNCLEAR"),
    biasReason: safeString(source.biasReason),
    structure: safeString(source.structure),
    swingPoints: Array.isArray(source.swingPoints) ? source.swingPoints.slice(0, 16).map((v: any) => ({ kind: allowed(v?.kind, ["swing_high","swing_low","equal_highs","equal_lows"], "swing_high"), price: safeNumber(v?.price), timeframe: safeString(v?.timeframe), evidence: safeString(v?.evidence) })) : [],
    liquidityPools: Array.isArray(source.liquidityPools) ? source.liquidityPools.slice(0, 16).map((v: any) => ({ side: allowed(v?.side, ["buy_side","sell_side","both","unclear"], "unclear"), price: safeNumber(v?.price), description: safeString(v?.description), confidence: allowed(v?.confidence, ["visible","possible","unclear"], "unclear") })) : [],
    zones: Array.isArray(source.zones) ? source.zones.slice(0, 16).map((v: any) => ({ type: allowed(v?.type, ["order_block","fair_value_gap","supply","demand","support","resistance"], "support"), side: allowed(v?.side, ["bullish","bearish","neutral"], "neutral"), low: safeNumber(v?.low), high: safeNumber(v?.high), timeframe: safeString(v?.timeframe), status: allowed(v?.status, ["fresh","mitigated","invalidated","possible","unclear"], "unclear"), basis: safeString(v?.basis) })) : [],
    dealingRange: { low: safeNumber(source.dealingRange?.low), high: safeNumber(source.dealingRange?.high), equilibrium: safeNumber(source.dealingRange?.equilibrium), location: allowed(source.dealingRange?.location, ["premium","discount","equilibrium","unclear"], "unclear"), basis: safeString(source.dealingRange?.basis) },
    currentPriceAction: safeString(source.currentPriceAction),
    scenarios: Array.isArray(source.scenarios) ? source.scenarios.slice(0, 8).map((v: any) => ({ type: allowed(v?.type, ["continuation","reversal","range","wait"], "wait"), direction: allowed(v?.direction, ["bullish","bearish","neutral"], "neutral"), conditions: safeString(v?.conditions), invalidation: safeString(v?.invalidation), keyLevel: safeNumber(v?.keyLevel) })) : [],
    developingSetups: Array.isArray(source.developingSetups) ? source.developingSetups.slice(0, 8).map((v: any) => ({ direction: allowed(v?.direction, ["BUY","SELL","NEUTRAL"], "NEUTRAL"), state: allowed(v?.state, ["developing","waiting","invalidated","unclear"], "unclear"), description: safeString(v?.description), missingEvidence: safeStringArray(v?.missingEvidence), confirmationNeeded: safeStringArray(v?.confirmationNeeded), invalidation: safeString(v?.invalidation) })) : [],
    watchlist: safeStringArray(source.watchlist, 16),
    uncertainties: safeStringArray(source.uncertainties, 16)
  };
}
;

export async function POST(request: Request) {
  const supabase = createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to use the chart scanner." }, { status: 401 });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Chart scanning is not configured. Add GEMINI_API_KEY in Vercel." }, { status: 503 });

  let form: FormData;
  try { form = await request.formData(); } catch { return NextResponse.json({ error: "Upload a valid evidence package." }, { status: 400 }); }

  const symbol = String(form.get("symbol") || "UNKNOWN").slice(0, 40);
  const marketType = String(form.get("marketType") || "forex").slice(0, 20);
  const files: { label: string; file: File }[] = [];
  for (const key of REQUIRED) {
    const file = form.get(key);
    if (!(file instanceof File) || file.size <= 0) return NextResponse.json({ error: `The ${key.toUpperCase()} screenshot is required.` }, { status: 400 });
    files.push({ label: key.toUpperCase(), file });
  }
  for (const key of OPTIONAL) {
    const file = form.get(key);
    if (file instanceof File && file.size > 0) files.push({ label: key === "m15Detail" ? "M15 DETAIL" : "SPREAD / SERVER TIME", file });
  }
  let totalBytes = 0;
  for (const { label, file } of files) {
    if (!ALLOWED_TYPES.has(file.type)) return NextResponse.json({ error: `${label}: use PNG, JPG or WEBP.` }, { status: 415 });
    if (file.size > MAX_IMAGE_BYTES) return NextResponse.json({ error: `${label}: each image must be 5 MB or smaller.` }, { status: 413 });
    totalBytes += file.size;
  }
  if (totalBytes > MAX_TOTAL_BYTES) return NextResponse.json({ error: "The complete upload must be 18 MB or smaller. Compress the screenshots and retry." }, { status: 413 });

  try {
    // Gemini Part uses a oneof for text vs inline_data: never combine both in one part.
    const imageParts = (await Promise.all(files.map(async ({ label, file }) => [
      { text: `Evidence image: ${label}. User-selected symbol: ${symbol}. Market type: ${marketType}.` },
      { inline_data: { mime_type: file.type, data: Buffer.from(await file.arrayBuffer()).toString("base64") } }
    ]))).flat();
    const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
      method: "POST",
      headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [
          { text: `Audit this ONE setup as a single evidence package. Required images: H4, M15, M5. Optional images may add detail but do not replace required timeframes. Selected symbol: ${symbol}; market type: ${marketType}. Check symbol consistency, timeframe labels, and chronological linkage across all images.` },
          ...imageParts
        ] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.1, maxOutputTokens: 5200 }
      }),
      signal: AbortSignal.timeout(55000)
    });
    const payload = await upstream.json();
    if (!upstream.ok) {
      const upstreamError = payload?.error ?? {};
      console.error("Gemini sequence scanner error:", JSON.stringify({ status: upstream.status, message: String(upstreamError.message || "").slice(0, 500) }));
      if (upstream.status === 429) return NextResponse.json({ error: "Gemini quota/rate limit reached. Wait for the limit to reset and try again.", quotaLimited: true }, { status: 429 });
      return NextResponse.json({ error: upstream.status === 403 ? "Gemini API access is unavailable for this key or project. Check Google AI Studio." : "The sequence analysis service could not complete the request." }, { status: 502 });
    }
    const raw = payload?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("\n").trim();
    if (!raw) throw new Error("Gemini returned no analysis");
    const analysis = JSON.parse(raw);
    if (!Array.isArray(analysis.stages) || !Array.isArray(analysis.visibleEvidence) || !Array.isArray(analysis.unavailableEvidence)) throw new Error("Incomplete analysis");
    const byName = new Map(analysis.stages.map((stage: any) => [stage?.name, stage]));
    const stages = STAGE_NAMES.map(name => {
      const stage: any = byName.get(name);
      const status = ["confirmed", "not_confirmed", "not_visible"].includes(stage?.status) ? stage.status : "not_visible";
      return { name, status, evidence: typeof stage?.evidence === "string" ? stage.evidence.slice(0, 700) : "No verifiable evidence was returned." };
    });
    const confirmed = stages.filter(s => s.status === "confirmed").length;
    const failed = stages.filter(s => s.status === "not_confirmed").length;
    const notVisible = stages.filter(s => s.status === "not_visible").length;
    const confidenceEstimate = Math.round((confirmed / STAGE_NAMES.length) * 100);
    const confidenceLevel = confidenceEstimate >= 80 ? "HIGH EVIDENCE COVERAGE" : confidenceEstimate >= 50 ? "MODERATE EVIDENCE COVERAGE" : "LOW EVIDENCE COVERAGE";

    return NextResponse.json({
      ...analysis,
      recommendation: "NO_SIGNAL",
      symbol: typeof analysis.symbol === "string" ? analysis.symbol : symbol,
      marketIntelligence: normalizeMarketIntelligence(analysis.marketIntelligence),
      stages,
      confidenceEstimate,
      confidenceLabel: "EVIDENCE COVERAGE ONLY — NOT WIN PROBABILITY",
      confidenceLevel,
      confidenceBreakdown: { confirmed, notConfirmed: failed, notVisible, totalChecks: STAGE_NAMES.length },
      imagesAnalysed: files.map(f => f.label),
      imageAnalysisOnly: true,
      eaQualified: false,
      executionStatus: "NOT_EXECUTED",
      disclaimer: "AI IMAGE ANALYSIS ONLY — NOT EA QUALIFIED — NOT EXECUTED"
    });
  } catch (error) {
    console.error("Sequence scanner failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "Sequence analysis failed. Use clear screenshots with visible timeframe and candle data, then retry." }, { status: 502 });
  }
}
