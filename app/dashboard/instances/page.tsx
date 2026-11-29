import Link from "next/link";
import { redirect } from "next/navigation";
import { Bot, Plus, Server, ShieldCheck, Play, Square, WifiOff } from "lucide-react";
import { SectionPage } from "@/components/section-page";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getMt5WorkerStatus } from "@/lib/worker/status";
import { requestInstanceAction } from "./control-actions";

type Props = { searchParams?: { created?: string; queued?: string; error?: string; message?: string } };

export default async function InstancesPage({ searchParams }: Props) {
  const supabase = createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const [{ data: accounts, error }, worker] = await Promise.all([
    supabase.from("mt5_accounts")
      .select("id, label, login_id, broker_server, account_mode, symbol, timeframe, lot_size, status, is_personal_mentor_slot, created_at")
      .eq("owner_id", user.id).order("created_at", { ascending: false }),
    getMt5WorkerStatus()
  ]);

  return <SectionPage eyebrow="HOSTING" title="Robot instances" description="Manage your registered MT5 accounts. Start and stop controls are shown on every account; execution requires your Windows MT5 worker to be online.">
    {searchParams?.created && <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] p-3 text-sm text-emerald-200"><ShieldCheck size={17}/> MT5 account saved securely.</div>}
    {(searchParams?.error || searchParams?.message || searchParams?.queued) && <div role="status" className={`mb-5 rounded-xl border p-3 text-sm ${searchParams.error ? "border-rose-400/20 bg-rose-400/[0.06] text-rose-200" : "border-blue-400/20 bg-blue-400/[0.06] text-blue-200"}`}>{searchParams.error || searchParams.message || "Request accepted into the queue. It is not running until the Windows worker confirms it."}</div>}
    <div className={`mb-5 flex items-start gap-3 rounded-xl border p-4 ${worker.online ? "border-emerald-400/20 bg-emerald-400/[0.05]" : "border-amber-400/20 bg-amber-400/[0.05]"}`}>
      {worker.online ? <ShieldCheck className="mt-0.5 shrink-0 text-emerald-300" size={18}/> : <WifiOff className="mt-0.5 shrink-0 text-amber-300" size={18}/>}
      <div><p className={`text-sm font-semibold ${worker.online ? "text-emerald-200" : "text-amber-200"}`}>Windows MT5 worker: {worker.online ? "Online" : "Not connected"}</p><p className="mt-1 text-xs leading-5 text-slate-400">{worker.online ? "The worker has sent a recent authenticated heartbeat. Requests can be submitted." : "Your account controls remain visible, but Start and Stop are disabled until the Windows worker is installed, configured and sending heartbeats. No terminal is currently being controlled."}</p></div>
    </div>
    {error && <p role="alert" className="mb-5 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] p-3 text-sm text-rose-200">Unable to load your MT5 accounts. Please refresh.</p>}
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-base font-semibold text-white">Connected accounts</h2><p className="mt-1 text-xs text-slate-400">{accounts?.length ?? 0} account(s) registered</p></div><Link href="/dashboard/instances/new" className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-400"><Plus size={16}/> Add MT5 account</Link></div>
    {!accounts?.length ? <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-5 py-12 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-blue-400/10 text-blue-300"><Bot size={22}/></span><h3 className="mt-4 text-sm font-semibold text-white">No MT5 accounts yet</h3><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-400">Register a DEMO account first. Your credentials are encrypted on the server and never displayed in this list.</p><Link href="/dashboard/instances/new" className="mt-5 inline-flex rounded-lg bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white">Connect your first account</Link></div> :
      <div className="grid gap-3">{accounts.map((account) => {
        const transitional = ["QUEUED", "COMPILING"].includes(account.status);
        const running = account.status === "RUNNING";
        const canRequest = worker.online && !transitional && (running || account.status !== "RUNNING");
        return <article key={account.id} className="surface-card p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-blue-400/15 bg-blue-400/[0.08] text-blue-300"><Server size={18}/></span><div className="min-w-0"><h3 className="truncate text-sm font-semibold text-white">{account.label}</h3><p className="mt-1 text-xs text-slate-400">{account.broker_server} · Login {account.login_id}</p></div></div><span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold tracking-wide ${running ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300" : transitional ? "border-amber-400/20 bg-amber-400/[0.07] text-amber-300" : account.status === "FAILED" ? "border-rose-400/20 bg-rose-400/[0.07] text-rose-300" : "border-slate-400/20 bg-slate-400/5 text-slate-300"}`}>{account.status}</span></div>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-4 sm:grid-cols-4"><div><p className="text-[10px] text-slate-500">MODE</p><p className="mt-1 text-xs font-medium text-slate-200">{account.account_mode}</p></div><div><p className="text-[10px] text-slate-500">SYMBOL</p><p className="mt-1 text-xs font-medium text-slate-200">{account.symbol}</p></div><div><p className="text-[10px] text-slate-500">TIMEFRAME</p><p className="mt-1 text-xs font-medium text-slate-200">{account.timeframe}</p></div><div><p className="text-[10px] text-slate-500">LOT SIZE</p><p className="mt-1 text-xs font-medium text-slate-200">{account.lot_size}</p></div></div>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.06] pt-4">
            <form action={requestInstanceAction}><input type="hidden" name="accountId" value={account.id}/><input type="hidden" name="intent" value={running ? "STOP_INSTANCE" : "START_INSTANCE"}/><button type="submit" disabled={!canRequest} title={!worker.online ? "Windows MT5 worker is offline" : transitional ? "A request is already processing" : undefined} className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-4 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${running ? "bg-rose-500/15 text-rose-300 enabled:hover:bg-rose-500/25" : "bg-emerald-500/15 text-emerald-300 enabled:hover:bg-emerald-500/25"}`}>{running ? <><Square size={13}/> Stop bot</> : <><Play size={13}/> Start bot</>}</button></form>
            {!worker.online && <span className="inline-flex min-h-10 items-center rounded-lg border border-amber-400/15 px-3 text-xs text-amber-200">Worker offline</span>}
            {transitional && <span className="inline-flex min-h-10 items-center rounded-lg border border-amber-400/15 px-3 text-xs text-amber-200">Request processing</span>}
          </div>
          {account.is_personal_mentor_slot && <p className="mt-3 text-xs text-emerald-300">Mentor personal hosting slot</p>}
        </article>;
      })}</div>}
  </SectionPage>;
}
