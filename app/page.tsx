import Link from "next/link";
import { Activity, ArrowRight, Bot, CheckCircle2, Command, Globe2, LockKeyhole, Radio, ShieldCheck, Zap } from "lucide-react";

const features = [
  { icon: Bot, title: "One place for every EA", copy: "Organise your MT5 accounts, robot builds and hosting requests from a single workspace." },
  { icon: Activity, title: "Know what is happening", copy: "Follow execution status, worker jobs and your trading-system journal without confusing sample data for live activity." },
  { icon: Radio, title: "Mentor signal workspace", copy: "Mentors can apply for access to publish signals; clients can follow approved mentor feeds." },
  { icon: LockKeyhole, title: "Account-first security", copy: "Role-based access and encrypted credential storage are designed into the platform." }
];

export default function HomePage() {
  return <main className="min-h-screen overflow-hidden bg-[#080d16] text-slate-100">
    <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
      <Link href="/" className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl border border-blue-300/20 bg-blue-400/10 text-blue-200"><Command size={21}/></span>
        <span><strong className="block text-sm tracking-wide text-white">EA TRADE</strong><span className="mt-0.5 block text-[9px] font-semibold tracking-[.22em] text-slate-500">MOBILE VPS PLATFORM</span></span>
      </Link>
      <nav className="flex items-center gap-2 sm:gap-3">
        <span className="hidden items-center gap-1.5 rounded-full border border-white/10 px-3 py-2 text-[11px] text-slate-400 sm:inline-flex"><Globe2 size={13}/> South Africa · ZAR</span>
        <Link href="/login" className="rounded-lg px-3 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/5">Sign in</Link>
        <Link href="/register" className="rounded-lg bg-blue-500 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-950/40 transition hover:bg-blue-400">Create account <ArrowRight className="ml-1 inline" size={13}/></Link>
      </nav>
    </header>

    <section className="relative mx-auto grid min-h-[640px] w-full max-w-7xl items-center gap-14 px-5 pb-20 pt-16 sm:px-8 lg:grid-cols-[1.08fr_.92fr] lg:px-10 lg:pb-28 lg:pt-20">
      <div className="pointer-events-none absolute -left-40 top-0 h-[520px] w-[520px] rounded-full bg-blue-600/10 blur-[120px]"/>
      <div className="relative">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-300/15 bg-blue-300/[0.06] px-3 py-2 text-[10px] font-bold tracking-[.16em] text-blue-200"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400"/> BUILT FOR TRADERS AND MENTORS</div>
        <h1 className="mt-7 max-w-3xl text-[2.8rem] font-semibold leading-[1.06] tracking-[-.055em] text-white sm:text-6xl lg:text-[4.4rem]">Your trading systems.<br/><span className="bg-gradient-to-r from-blue-300 via-sky-200 to-slate-100 bg-clip-text text-transparent">One control centre.</span></h1>
        <p className="mt-7 max-w-xl text-sm leading-7 text-slate-400 sm:text-base sm:leading-8">A focused workspace for Expert Advisor hosting, MT5 account management and mentor-led trading signals. Designed for clear status, safer access and mobile-first control.</p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Link href="/register" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-500 px-6 text-sm font-semibold text-white shadow-xl shadow-blue-950/40 transition hover:-translate-y-0.5 hover:bg-blue-400">Get started <ArrowRight size={16}/></Link>
          <Link href="/login" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.025] px-6 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.06]">I already have an account</Link>
        </div>
        <div className="mt-9 flex flex-wrap gap-x-5 gap-y-3 text-[11px] text-slate-500"><span className="inline-flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-400"/> Client registration</span><span className="inline-flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-400"/> Mentor applications</span><span className="inline-flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-400"/> ZAR-ready locale</span></div>
      </div>

      <div className="relative mx-auto w-full max-w-[520px]">
        <div className="absolute -inset-8 rounded-[36px] bg-blue-500/10 blur-3xl"/>
        <div className="relative overflow-hidden rounded-[25px] border border-white/10 bg-[#101a2a] shadow-2xl shadow-black/50">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4"><div className="flex items-center gap-2.5"><span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-400/10 text-blue-200"><Command size={16}/></span><div><strong className="block text-xs text-white">Workspace preview</strong><span className="text-[9px] text-slate-500">PRODUCT OVERVIEW</span></div></div><span className="rounded-full border border-emerald-400/15 bg-emerald-400/[0.06] px-2.5 py-1 text-[9px] font-semibold text-emerald-300">MOCK MODE</span></div>
          <div className="p-5 sm:p-6">
            <div className="flex items-start justify-between"><div><p className="text-[10px] font-semibold tracking-[.16em] text-slate-500">CONTROL CENTRE</p><h2 className="mt-2 text-xl font-semibold text-white">A clearer view of your EAs.</h2></div><span className="rounded-xl border border-blue-300/15 bg-blue-400/[0.07] p-2.5 text-blue-200"><Zap size={18}/></span></div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4"><p className="text-[10px] text-slate-500">Robot instances</p><p className="mt-2 text-2xl font-semibold text-white">Your EAs</p><p className="mt-1 text-[10px] text-slate-500">Account-linked status</p></div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4"><p className="text-[10px] text-slate-500">Signal workspace</p><p className="mt-2 text-2xl font-semibold text-white">Mentors</p><p className="mt-1 text-[10px] text-slate-500">Approved signal feeds</p></div>
            </div>
            <div className="mt-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-4"><div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-200">Platform components</span><span className="text-[9px] text-slate-500">PREVIEW</span></div>{[{name:"Account management",icon:ShieldCheck},{name:"Execution telemetry",icon:Activity},{name:"Mentor signal feed",icon:Radio}].map(({name,icon:Icon})=><div key={name} className="mt-4 flex items-center gap-3"><span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-400/[0.08] text-blue-200"><Icon size={15}/></span><span className="flex-1 text-[11px] text-slate-300">{name}</span><CheckCircle2 size={14} className="text-emerald-400"/></div>)}</div>
            <p className="mt-4 text-center text-[9px] leading-5 text-slate-500">Illustrative product preview — no live account balances or trades are shown.</p>
          </div>
        </div>
      </div>
    </section>

    <section className="border-y border-white/[0.06] bg-white/[0.015]">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10"><div className="max-w-xl"><p className="text-[10px] font-bold tracking-[.2em] text-blue-300">THE WORKSPACE</p><h2 className="mt-3 text-3xl font-semibold tracking-tight text-white">Everything organised. Nothing pretending to be live.</h2><p className="mt-3 text-sm leading-7 text-slate-400">Start with a client account or apply for mentor access. Sample mode is clearly labelled until a real execution worker is connected.</p></div>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{features.map(({icon:Icon,title,copy})=><article key={title} className="rounded-2xl border border-white/[0.07] bg-[#0d1522] p-5"><span className="grid h-10 w-10 place-items-center rounded-xl border border-blue-300/15 bg-blue-400/[0.07] text-blue-200"><Icon size={19}/></span><h3 className="mt-5 text-sm font-semibold text-white">{title}</h3><p className="mt-2 text-xs leading-6 text-slate-400">{copy}</p></article>)}</div>
      </div>
    </section>
    <footer className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-8 text-[10px] text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10"><span>© {new Date().getFullYear()} EA Trade Mobile VPS</span><span>South Africa · ZAR display preference · Mock mode until worker activation</span><div className="flex gap-4"><Link href="/login" className="hover:text-white">Sign in</Link><Link href="/register" className="hover:text-white">Create account</Link></div></footer>
  </main>;
}
