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
You are an evidence auditor for the user's SMC EA v1.082. You receive a labelled evidence package containing H4, M15 and M5 chart screenshots, plus optional M15 detail and spread/server-time evidence. Treat the labels as claimed timeframes, not proof; inspect visible chart labels and report contradictions.

Audit the sequence in strict chronological order using CLOSED candles only:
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

HTF alignment is mandatory; countertrend exception disabled. Do not infer chronology, candle close, price, zone lineage, server time, spread, entry, SL, TP or RR. Static images may not prove these; use not_visible. A stage is confirmed only when the images clearly support it; use not_confirmed when visible evidence contradicts/fails the rule. Mention which image supports each stage. Never mix different symbols/setups. If images conflict or symbol/timeframe mismatch, explain and mark affected checks not_visible/not_confirmed. Do not invent a setup.

Return ONLY JSON:
{
 "recommendation":"NO_SIGNAL",
 "symbol":"string or UNKNOWN",
 "setupType":"SNIPER"|"SCALP"|"UNDETERMINED",
 "summary":"...",
 "stages":[{"name":"one exact stage name from the 12-item checklist","status":"confirmed"|"not_confirmed"|"not_visible","evidence":"include source image label and visible reason"}],
 "visibleEvidence":["..."],
 "unavailableEvidence":["..."],
 "potentialZone":{"low":number|null,"high":number|null,"basis":"..."},
 "riskNotes":["..."]
}
Return all 12 stage names exactly once. Recommendation must always be NO_SIGNAL: screenshot analysis is not EA qualification or trading advice. The server calculates the evidence-confidence score from confirmed checklist stages; do not generate a confidence score yourself.
`.trim();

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
        generationConfig: { responseMimeType: "application/json", temperature: 0.1, maxOutputTokens: 3200 }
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
