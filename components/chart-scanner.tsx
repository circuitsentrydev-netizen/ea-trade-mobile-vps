"use client";

// Multi-timeframe SMC evidence upload and audit UI.

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowUpRight, CheckCircle2, ImagePlus, Loader2, ScanSearch, ShieldCheck, X } from "lucide-react";

type Stage = { name: string; status: "confirmed" | "not_confirmed" | "not_visible"; evidence: string };
type Slot = "h4" | "m15" | "m5" | "m15Detail" | "spread";
type Analysis = {
  recommendation: "NO_SIGNAL";
  symbol: string;
  setupType: string;
  confidenceEstimate: number;
  confidenceLabel: string;
  confidenceLevel: string;
  confidenceBreakdown: { confirmed: number; notConfirmed: number; notVisible: number; totalChecks: number };
  summary: string;
  stages: Stage[];
  visibleEvidence: string[];
  unavailableEvidence: string[];
  potentialZone?: { low: number | null; high: number | null; basis: string };
  riskNotes: string[];
  imagesAnalysed: string[];
  disclaimer: string;
};

const slots: { key: Slot; title: string; detail: string; required: boolean }[] = [
  { key: "h4", title: "H4 — Higher timeframe", detail: "Bias, premium/discount and major liquidity", required: true },
  { key: "m15", title: "M15 — Setup formation", detail: "Sweep, reclaim, displacement, BOS/CHoCH and linked OB/FVG", required: true },
  { key: "m5", title: "M5 — Entry confirmation", detail: "Exact-zone revisit, mitigation, rejection and separate LTF CHoCH", required: true },
  { key: "m15Detail", title: "M15 — Zoomed detail", detail: "Optional close-up when the sequence is difficult to read", required: false },
  { key: "spread", title: "Spread / broker time", detail: "Optional evidence if spread and server time are visible", required: false },
];

export function ChartScanner() {
  const [files, setFiles] = useState<Partial<Record<Slot, File>>>({});
  const [previews, setPreviews] = useState<Partial<Record<Slot, string>>>({});
  const [symbol, setSymbol] = useState("AUTO DETECT");
  const [marketType, setMarketType] = useState("forex");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => () => { Object.values(previews).forEach(url => url && URL.revokeObjectURL(url)); }, [previews]);

  function chooseFile(slot: Slot, next: File | null) {
    setAnalysis(null); setError("");
    const old = previews[slot];
    if (old) URL.revokeObjectURL(old);
    if (!next) {
      setFiles(current => { const copy = { ...current }; delete copy[slot]; return copy; });
      setPreviews(current => { const copy = { ...current }; delete copy[slot]; return copy; });
      return;
    }
    setFiles(current => ({ ...current, [slot]: next }));
    setPreviews(current => ({ ...current, [slot]: URL.createObjectURL(next) }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!files.h4 || !files.m15 || !files.m5) { setError("Add all three required screenshots: H4, M15 and M5."); return; }
    const total = Object.values(files).reduce((sum, file) => sum + (file?.size || 0), 0);
    if (total > 18 * 1024 * 1024) { setError("Keep the complete upload under 18 MB. Compress the screenshots and retry."); return; }
    setLoading(true); setError(""); setAnalysis(null);
    const body = new FormData();
    (Object.keys(files) as Slot[]).forEach(key => { if (files[key]) body.set(key, files[key] as File); });
    body.set("symbol", symbol === "AUTO DETECT" ? "UNKNOWN" : symbol);
    body.set("marketType", marketType);
    try {
      const response = await fetch("/api/chart-scanner", { method: "POST", body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Analysis failed.");
      setAnalysis(data as Analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not analyze this evidence package.");
    } finally { setLoading(false); }
  }

  const statusStyle = (status: Stage["status"]) => status === "confirmed"
    ? "border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-200"
    : status === "not_confirmed" ? "border-rose-400/20 bg-rose-400/[0.06] text-rose-200"
    : "border-amber-400/20 bg-amber-400/[0.06] text-amber-200";

  return <div className="space-y-5">
    <form onSubmit={submit} className="surface-card space-y-5 p-4 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-cyan-400/10 text-cyan-200"><ScanSearch size={21}/></span>
        <div><h2 className="font-semibold text-white">SMC Sequence Scanner V2</h2><p className="mt-1 text-xs leading-5 text-slate-400">Upload one complete setup. Three required timeframes are analysed together in one AI request.</p></div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="text-xs text-slate-400">Market type<select value={marketType} onChange={e => setMarketType(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm text-white"><option value="forex">Forex / Gold</option><option value="index">Stock index</option><option value="synthetic">Synthetic index</option><option value="crypto">Crypto</option></select></label>
        <label className="text-xs text-slate-400">Symbol<select value={symbol} onChange={e => setSymbol(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm text-white">{["AUTO DETECT","XAUUSD","EURUSD","GBPUSD","USDJPY","USA30","US100","1HZ100V","1HZ75V","R_100","R_75","OTHER"].map(v => <option key={v}>{v}</option>)}</select></label>
      </div>
      <div className="space-y-3">
        {slots.map(slot => <div key={slot.key} className="rounded-2xl border border-white/10 bg-white/[0.02] p-3">
          <div className="flex items-start justify-between gap-2"><div><p className="text-sm font-semibold text-white">{slot.title} {slot.required ? <span className="text-rose-300">*</span> : <span className="text-slate-500">(optional)</span>}</p><p className="mt-1 text-xs leading-5 text-slate-400">{slot.detail}</p></div>{files[slot.key] && <button type="button" onClick={() => chooseFile(slot.key, null)} aria-label={`Remove ${slot.title}`} className="rounded-lg p-1 text-slate-400 hover:text-white"><X size={16}/></button>}</div>
          <label className="mt-3 flex min-h-24 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-dashed border-white/20 bg-slate-950/50 p-3 text-center">
            {previews[slot.key] ? <div className="w-full"><img src={previews[slot.key]} alt={slot.title + " preview"} className="mx-auto max-h-56 w-full rounded-lg object-contain"/><p className="mt-2 truncate text-xs text-slate-300">{files[slot.key]?.name} · {(files[slot.key]!.size / 1024 / 1024).toFixed(2)} MB</p></div> :
              <span className="flex items-center gap-2 text-xs text-slate-300"><ImagePlus size={17} className="text-cyan-200"/> Tap to choose from Photos or Files</span>}
            <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={e => chooseFile(slot.key, e.target.files?.[0] ?? null)}/>
          </label>
        </div>)}
      </div>
      <p className="text-[11px] leading-5 text-slate-500">PNG / JPG / WEBP · max 5 MB each · max 18 MB total · keep the same symbol and setup in every screenshot. Compress images if needed.</p>
      <button type="submit" disabled={!files.h4 || !files.m15 || !files.m5 || loading} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-50">{loading ? <><Loader2 size={17} className="animate-spin"/> Auditing complete sequence…</> : <><ScanSearch size={17}/> Analyse complete v1.082 sequence</>}</button>
      {error && <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] p-3 text-sm text-rose-200"><AlertCircle size={17} className="mt-0.5 shrink-0"/>{error}</p>}
    </form>

    {analysis && <section aria-live="polite" className="space-y-4">
      <div className="surface-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[10px] font-bold tracking-[0.18em] text-cyan-200">MULTI-TIMEFRAME AI AUDIT</span><span className="inline-flex items-center gap-1 rounded-full border border-amber-300/20 bg-amber-300/[0.06] px-2 py-1 text-[10px] text-amber-200"><ShieldCheck size={12}/> Not EA qualified</span></div>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-2xl font-bold text-white">NO SIGNAL</p><p className="mt-1 text-xs text-slate-400">{analysis.symbol} · {analysis.setupType}</p></div><div className="text-right"><p className="text-3xl font-bold text-white">{analysis.confidenceEstimate}%</p><p className="text-[10px] text-cyan-200">Evidence confidence</p></div></div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-cyan-300" style={{ width: `${analysis.confidenceEstimate}%` }}/></div>
        <p className="mt-2 text-xs font-semibold text-cyan-100">{analysis.confidenceLevel}</p>
        <p className="mt-1 text-[11px] leading-5 text-slate-400">This score is the percentage of the 12 checklist items visibly confirmed. It is not a probability of profit, win rate or trade quality.</p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs"><div className="rounded-lg bg-emerald-400/[0.07] p-2"><b className="text-emerald-200">{analysis.confidenceBreakdown.confirmed}</b><p className="text-slate-400">Confirmed</p></div><div className="rounded-lg bg-rose-400/[0.07] p-2"><b className="text-rose-200">{analysis.confidenceBreakdown.notConfirmed}</b><p className="text-slate-400">Failed</p></div><div className="rounded-lg bg-amber-400/[0.07] p-2"><b className="text-amber-200">{analysis.confidenceBreakdown.notVisible}</b><p className="text-slate-400">Not visible</p></div></div>
        <p className="mt-4 text-sm leading-6 text-slate-300">{analysis.summary}</p>
        <p className="mt-4 rounded-lg border border-amber-300/20 bg-amber-300/[0.05] p-3 text-xs leading-5 text-amber-100">{analysis.disclaimer}</p>
      </div>
      <div className="surface-card p-4"><h3 className="font-semibold text-white">v1.082 sequence checks</h3><div className="mt-3 space-y-2">{analysis.stages.map((stage, index) => <div key={stage.name + index} className={`rounded-xl border p-3 ${statusStyle(stage.status)}`}><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-medium">{stage.name}</span><span className="text-[10px] font-semibold uppercase tracking-wide">{stage.status.replace("_"," ")}</span></div><p className="mt-1 text-xs leading-5 opacity-80">{stage.evidence}</p></div>)}</div></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="surface-card p-4"><h3 className="text-sm font-semibold text-white">Visible evidence</h3>{analysis.visibleEvidence?.length ? <ul className="mt-3 space-y-2 text-xs leading-5 text-slate-300">{analysis.visibleEvidence.map((v,i)=><li key={i} className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-300"/>{v}</li>)}</ul> : <p className="mt-2 text-xs text-slate-400">No clear evidence identified.</p>}</div>
        <div className="surface-card p-4"><h3 className="text-sm font-semibold text-white">Unavailable / risk checks</h3>{[...(analysis.unavailableEvidence || []),...(analysis.riskNotes || [])].length ? <ul className="mt-3 space-y-2 text-xs leading-5 text-slate-300">{[...(analysis.unavailableEvidence || []),...(analysis.riskNotes || [])].map((v,i)=><li key={i} className="flex gap-2"><AlertCircle size={14} className="mt-0.5 shrink-0 text-amber-300"/>{v}</li>)}</ul> : <p className="mt-2 text-xs text-slate-400">No additional notes.</p>}</div>
      </div>
      <p className="px-1 text-xs leading-5 text-slate-500">Images analysed: {analysis.imagesAnalysed.join(", ")}. This result is not written to the EA telemetry journal or published signal feed. Review the <Link href="/dashboard/telemetry" className="inline-flex items-center gap-1 text-cyan-200 underline">EA journal <ArrowUpRight size={12}/></Link> for events actually emitted by your connected EA.</p>
    </section>}
  </div>;
}
