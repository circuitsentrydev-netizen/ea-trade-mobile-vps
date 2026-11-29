import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

const SYSTEM_PROMPT = `
You are a chart-image evidence analyst. Analyze screenshots strictly against the user's SMC EA v1.082 strategy. This is image-only analysis, never an EA signal, never execution advice, and never a claim that the EA qualified a setup.

EA v1.082 reference rules:
- Defaults: entry M5, structure M15, HTF H4; strict SMC sequence enabled; setup expiry 90 minutes; minimum RR 2.0; normal minimum confidence 65; synthetic minimum confidence 85 and higher confidence required.
- Confidence weights: HTF 15, sweep 20, CHoCH/BOS 15, OB 10, FVG 10, premium/discount 10, killzone 10, spread 10.
- Strategy order: HTF bias -> liquidity sweep -> reclaim on a distinct later completed candle -> displacement on a later candle -> fresh BOS/CHoCH on structure timeframe -> linked OB/FVG zone created by that displacement -> revisit/mitigation of that exact zone after its creation -> rejection after zone interaction -> separate completed LTF CHoCH after rejection -> QUALIFIED. Closed candles only.
- Displacement candle: directional body at least 55% of candle range and at least 1.10x average body of prior 10 candles.
- Rejection: pin-bar wick greater than max(body*2, range*0.45), OR rejection close in upper/lower 30% with directional wick at least body*0.5.
- HTF alignment is mandatory. Countertrend FVG scalp exception is disabled by default (CounterTrendScalp=false).
- Premium/discount mode allows OTE (PD_ALLOW_OTE). Killzone filter defaults on: London 07:00-11:00, NY AM 12:00-16:00, NY PM 16:00-20:00 broker-server time; Asia disabled. Synthetics ignore sessions/news by default.
- Spread is a separate execution/qualification gate and cannot be verified from a normal chart screenshot. Do not invent it.
- Risk/execution checks are separate from chart setup analysis. Never claim a trade is executable or executed.

Analyze only what is legible and visible. A single screenshot may not establish candle chronology, timeframe alignment, closed-bar status, exact zone lineage, broker-server session, or spread. Mark those as not_visible unless the screenshot genuinely proves them. Never invent missing candles, prices, HTF bias, spread, killzone, entry, stop, targets, RR, or a trade result. If chronological order or any mandatory stage cannot be established, recommendation must be NO_SIGNAL. Do not infer that an OB/FVG is linked to the displacement unless visible evidence supports that relationship. Do not award confidence by guessing.

Return ONLY valid JSON with this shape:
{
 "recommendation":"BUY"|"SELL"|"NO_SIGNAL",
 "symbol":"string or UNKNOWN",
 "timeframe":"string or UNKNOWN",
 "setupType":"SNIPER"|"SCALP"|"UNDETERMINED",
 "confidenceEstimate":number|null,
 "confidenceLabel":"IMAGE ESTIMATE ONLY",
 "summary":"short explanation",
 "stages":[{"name":"HTF bias","status":"confirmed"|"not_confirmed"|"not_visible","evidence":"..."}, ...],
 "visibleEvidence":["..."],
 "unavailableEvidence":["..."],
 "potentialZone":{"low":number|null,"high":number|null,"basis":"..."},
 "riskNotes":["..."],
 "disclaimer":"AI IMAGE ANALYSIS ONLY — NOT EA QUALIFIED — NOT EXECUTED"
}
Include stages for HTF bias, liquidity sweep, distinct reclaim, displacement, M15 structure break, linked OB/FVG creation, exact-zone revisit/mitigation, rejection after mitigation, separate LTF CHoCH, premium/discount, killzone, spread. Use null for unsupported numbers. BUY/SELL is permitted only if every mandatory chronological stage, HTF alignment, premium/discount, and all visible gates are confirmed; because spread is unavailable from ordinary screenshots, default to NO_SIGNAL unless reliable spread data is explicitly visible. No screenshot can prove EA qualification. Always set disclaimer exactly as above.
`.trim();

function extractOutputText(payload: any): string {
  if (typeof payload?.output_text === "string") return payload.output_text;
  const parts: string[] = [];
  for (const item of payload?.output ?? []) {
    for (const content of item?.content ?? []) {
      if (content?.type === "output_text" && typeof content.text === "string") parts.push(content.text);
    }
  }
  return parts.join("\n");
}

export async function POST(request: Request) {
  const supabase = createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to use the chart scanner." }, { status: 401 });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Free chart scanning is not configured yet. Add GEMINI_API_KEY in Vercel and redeploy." }, { status: 503 });

  let form: FormData;
  try { form = await request.formData(); } catch { return NextResponse.json({ error: "Upload a valid chart image." }, { status: 400 }); }
  const file = form.get("image");
  const symbol = String(form.get("symbol") || "UNKNOWN").slice(0, 40);
  const timeframe = String(form.get("timeframe") || "UNKNOWN").slice(0, 20);
  const marketType = String(form.get("marketType") || "forex").slice(0, 20);

  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a chart image first." }, { status: 400 });
  if (!ALLOWED_TYPES.has(file.type)) return NextResponse.json({ error: "Use a PNG, JPG or WEBP image." }, { status: 415 });
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) return NextResponse.json({ error: "Image must be smaller than 8 MB." }, { status: 413 });

  const bytes = Buffer.from(await file.arrayBuffer());
  const base64Image = bytes.toString("base64");

  try {
    const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
      method: "POST",
      headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{
          role: "user",
          parts: [
            { text: `Analyze this chart screenshot and return the result as JSON. User-selected symbol: ${symbol}. User-selected timeframe: ${timeframe}. Market type: ${marketType}. These selections are hints, not proof; use UNKNOWN if the image contradicts or does not show them.` },
            { inline_data: { mime_type: file.type, data: base64Image } }
          ]
        }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.1,
          maxOutputTokens: 2200
        }
      }),
      signal: AbortSignal.timeout(55000)
    });

    const payload = await upstream.json();
    if (!upstream.ok) {
      const upstreamError = payload?.error ?? {};
      console.error("Gemini chart scanner error:", JSON.stringify({
        status: upstream.status,
        code: upstreamError.code ?? null,
        statusText: upstreamError.status ?? null,
        message: typeof upstreamError.message === "string" ? upstreamError.message.slice(0, 600) : null
      }));
      const status = upstream.status === 429 ? 429 : 502;
      const lowerMessage = String(upstreamError.message || "").toLowerCase();
      const clientMessage = upstream.status === 429
        ? "Gemini free-tier limit reached. Please wait for the quota to reset and try again."
        : upstream.status === 400
          ? "Gemini could not accept this image request. Check the image format and try again."
          : upstream.status === 403
            ? "Gemini API access is unavailable for this key or project. Check Google AI Studio API access."
            : "The free chart analysis service could not complete the request.";
      return NextResponse.json({ error: clientMessage, provider: "gemini", quotaLimited: upstream.status === 429 || lowerMessage.includes("quota") }, { status });
    }

    const raw = payload?.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text || "")
      .join("\\n")
      .trim();
    if (!raw) throw new Error("Gemini returned no analysis text");
    const analysis = JSON.parse(raw);
    const validRecommendations = ["BUY", "SELL", "NO_SIGNAL"];
    if (!validRecommendations.includes(analysis.recommendation)) throw new Error("Invalid model recommendation");
    if (!Array.isArray(analysis.stages) || !Array.isArray(analysis.visibleEvidence) || !Array.isArray(analysis.unavailableEvidence)) {
      throw new Error("Incomplete analysis structure");
    }

    // Enforce the safety boundary at the API: screenshot analysis never becomes an EA signal.
    return NextResponse.json({
      ...analysis,
      recommendation: analysis.recommendation === "BUY" || analysis.recommendation === "SELL" ? "NO_SIGNAL" : analysis.recommendation,
      confidenceLabel: "IMAGE ESTIMATE ONLY",
      imageAnalysisOnly: true,
      eaQualified: false,
      executionStatus: "NOT_EXECUTED",
      disclaimer: "AI IMAGE ANALYSIS ONLY — NOT EA QUALIFIED — NOT EXECUTED"
    });
  } catch (error) {
    console.error("Chart scanner request failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "Analysis failed. Try a clearer screenshot or retry shortly." }, { status: 502 });
  }
}
