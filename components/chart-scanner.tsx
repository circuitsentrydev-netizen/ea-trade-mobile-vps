"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowUpRight, CheckCircle2, ImagePlus, Loader2, ScanSearch, ShieldCheck, X } from "lucide-react";

type Stage = { name: string; status: "confirmed" | "not_confirmed" | "not_visible"; evidence: string };
type Analysis = {
  recommendation: "BUY" | "SELL" | "NO_SIGNAL";
  symbol: string;
  timeframe: string;
  setupType: string;
  confidenceEstimate: number | null;
  confidenceLabel: string;
  summary: string;
  stages: Stage[];
  visibleEvidence: string[];
  unavailableEvidence: string[];
  potentialZone?: { low: number | null; high: number | null; basis: string };
  riskNotes: string[];
  disclaimer: string;
  imageAnalysisOnly: true;
  eaQualified: false;
  executionStatus: "NOT_EXECUTED";
};

export function ChartScanner() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [symbol, setSymbol] = useState("AUTO DETECT");
  const [timeframe, setTimeframe] = useState("AUTO DETECT");
  const [marketType, setMarketType] = useState("forex");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function chooseFile(next: File | null) {
    setAnalysis(null); setError("");
    if (preview) URL.revokeObjectURL(preview);
    if (!next) { setFile(null); setPreview(""); return; }
    setFile(next); setPreview(URL.createObjectURL(next));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) { setError("Choose a chart screenshot first."); return; }
    setLoading(true); setError(""); setAnalysis(null);
    const body = new FormData();
    body.set("image", file);
    body.set("symbol", symbol === "AUTO DETECT" ? "UNKNOWN" : symbol);
    body.set("timeframe", timeframe === "AUTO DETECT" ? "UNKNOWN" : timeframe);
    body.set("marketType", marketType);
    try {
      const response = await fetch("/api/chart-scanner", { method: "POST", body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Analysis failed.");
      setAnalysis(data as Analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not analyze this image.");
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
        <div><h2 className="font-semibold text-white">Analyze a trading chart</h2><p className="mt-1 text-xs leading-5 text-slate-400">PNG, JPG or WEBP · up to 8 MB · one screenshot per analysis</p></div>
      </div>
      <label className="flex min-h-48 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-white/20 bg-white/[0.02] p-4 text-center transition hover:border-cyan-300/40">
        {preview ? <div className="relative w-full"><img src={preview} alt="Selected chart preview" className="mx-auto max-h-80 w-full rounded-xl object-contain"/><span className="mt-3 inline-flex items-center gap-2 text-xs text-slate-300"><ImagePlus size={14}/> Change screenshot</span></div> :
          <><ImagePlus size={28} className="text-cyan-200"/><span className="mt-3 text-sm font-medium text-white">Choose chart screenshot</span><span className="mt-1 text-xs text-slate-400">Tap to select from Photos or Files</span></>}
        <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => chooseFile(e.target.files?.[0] ?? null)}/>
      </label>
      {file && <div className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.04] px-3 py-2 text-xs text-slate-300"><span className="min-w-0 truncate">{file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB</span><button type="button" onClick={() => chooseFile(null)} aria-label="Remove image" className="rounded-lg p-1 text-slate-400 hover:text-white"><X size={16}/></button></div>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="text-xs text-slate-400">Market type<select value={marketType} onChange={(e) => setMarketType(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm text-white"><option value="forex">Forex / Gold</option><option value="index">Stock index</option><option value="synthetic">Synthetic index</option><option value="crypto">Crypto</option></select></label>
        <label className="text-xs text-slate-400">Symbol<select value={symbol} onChange={(e) => setSymbol(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm text-white">{["AUTO DETECT","XAUUSD","EURUSD","GBPUSD","USDJPY","USA30","US100","1HZ100V","1HZ75V","R_100","R_75","OTHER"].map(v => <option key={v}>{v}</option>)}</select></label>
        <label className="text-xs text-slate-400">Chart timeframe<select value={timeframe} onChange={(e) => setTimeframe(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm text-white">{["AUTO DETECT","M1","M5","M15","M30","H1","H4","D1","MULTI-TIMEFRAME"].map(v => <option key={v}>{v}</option>)}</select></label>
      </div>
      <button type="submit" disabled={!file || loading} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-50">{loading ? <><Loader2 size={17} className="animate-spin"/> Analyzing chart…</> : <><ScanSearch size={17}/> Analyze screenshot</>}</button>
      {error && <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] p-3 text-sm text-rose-200"><AlertCircle size={17} className="mt-0.5 shrink-0"/>{error}</p>}
    </form>

    {analysis && <section aria-live="polite" className="space-y-4">
      <div className="surface-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[10px] font-bold tracking-[0.18em] text-cyan-200">AI IMAGE ANALYSIS</span><span className="inline-flex items-center gap-1 rounded-full border border-amber-300/20 bg-amber-300/[0.06] px-2 py-1 text-[10px] text-amber-200"><ShieldCheck size={12}/> Not EA qualified</span></div>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-2xl font-bold text-white">{analysis.recommendation === "NO_SIGNAL" ? "NO SIGNAL" : analysis.recommendation}</p><p className="mt-1 text-xs text-slate-400">{analysis.symbol} · {analysis.timeframe} · {analysis.setupType}</p></div><div className="text-right"><p className="text-xl font-semibold text-white">{analysis.confidenceEstimate == null ? "—" : `${analysis.confidenceEstimate}%`}</p><p className="text-[10px] text-slate-500">Image estimate only</p></div></div>
        <p className="mt-4 text-sm leading-6 text-slate-300">{analysis.summary}</p>
        <p className="mt-4 rounded-lg border border-amber-300/20 bg-amber-300/[0.05] p-3 text-xs leading-5 text-amber-100">{analysis.disclaimer}</p>
      </div>
      <div className="surface-card p-4"><h3 className="font-semibold text-white">v1.082 sequence checks</h3><div className="mt-3 space-y-2">{analysis.stages.map((stage, index) => <div key={stage.name + index} className={`rounded-xl border p-3 ${statusStyle(stage.status)}`}><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-medium">{stage.name}</span><span className="text-[10px] font-semibold uppercase tracking-wide">{stage.status.replace("_"," ")}</span></div><p className="mt-1 text-xs leading-5 opacity-80">{stage.evidence}</p></div>)}</div></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="surface-card p-4"><h3 className="text-sm font-semibold text-white">Visible evidence</h3>{analysis.visibleEvidence.length ? <ul className="mt-3 space-y-2 text-xs leading-5 text-slate-300">{analysis.visibleEvidence.map((v,i)=><li key={i} className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-300"/>{v}</li>)}</ul> : <p className="mt-2 text-xs text-slate-400">No clear evidence identified.</p>}</div>
        <div className="surface-card p-4"><h3 className="text-sm font-semibold text-white">Unavailable / risk checks</h3>{[...analysis.unavailableEvidence,...analysis.riskNotes].length ? <ul className="mt-3 space-y-2 text-xs leading-5 text-slate-300">{[...analysis.unavailableEvidence,...analysis.riskNotes].map((v,i)=><li key={i} className="flex gap-2"><AlertCircle size={14} className="mt-0.5 shrink-0 text-amber-300"/>{v}</li>)}</ul> : <p className="mt-2 text-xs text-slate-400">No additional notes.</p>}</div>
      </div>
      <p className="px-1 text-xs leading-5 text-slate-500">This result is not written to the EA telemetry journal or published signal feed. Review the <Link href="/dashboard/telemetry" className="inline-flex items-center gap-1 text-cyan-200 underline">EA journal <ArrowUpRight size={12}/></Link> for events actually emitted by your connected EA.</p>
    </section>}
  </div>;
}
