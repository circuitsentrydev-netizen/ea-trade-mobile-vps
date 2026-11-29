import Link from "next/link";
import { signUpAction } from "@/app/auth-actions";
import { Command, ShieldCheck, UserRound, UsersRound } from "lucide-react";

export default function RegisterPage({ searchParams }: { searchParams: { error?: string } }) {
  return <main className="auth-wrap">
    <section className="auth-card">
      <Link href="/" className="auth-brand"><span className="brand-mark"><Command size={21}/></span><span><strong>EA Trade</strong><small>MOBILE VPS PLATFORM</small></span></Link>
      <p className="eyebrow mt-9">JOIN THE WORKSPACE</p><h1 className="mt-2 text-2xl font-semibold tracking-tight">Create your account</h1><p className="mt-2 text-sm leading-6 text-slate-400">Create an account with your email and password and start using EA Trade immediately. Mentor publishing tools remain locked until your application is approved.</p>
      {searchParams.error && <p role="alert" className="auth-alert">{decodeURIComponent(searchParams.error.replace(/\+/g, " "))}</p>}
      <form action={signUpAction} className="mt-7 space-y-4">
        <label className="auth-label">Full name<input className="auth-input" name="displayName" autoComplete="name" placeholder="Your full name" required/></label>
        <label className="auth-label">Email address<input className="auth-input" name="email" type="email" autoComplete="email" placeholder="you@example.com" required/></label>
        <label className="auth-label">I want to join as<select className="auth-input" name="accountType" defaultValue="CLIENT"><option value="CLIENT">Client / Trader</option><option value="MENTOR_ADMIN">Mentor — apply for approval</option></select></label>
        <label className="auth-label">Password<input className="auth-input" name="password" type="password" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" required/></label>
        <button className="auth-submit" type="submit">Create account</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-400">Already registered? <Link href="/login" className="font-semibold text-blue-300 hover:text-blue-200">Sign in</Link></p>
      <div className="auth-security"><ShieldCheck size={15}/> Email and password accounts · Instant access · Mentor approval required</div>
      <div className="mt-5 grid grid-cols-2 gap-2"><div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3"><UserRound size={16} className="text-blue-300"/><p className="mt-2 text-xs font-semibold text-slate-200">Client</p><p className="mt-1 text-[10px] leading-4 text-slate-500">Manage your MT5 instances and follow signals.</p></div><div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3"><UsersRound size={16} className="text-blue-300"/><p className="mt-2 text-xs font-semibold text-slate-200">Mentor</p><p className="mt-1 text-[10px] leading-4 text-slate-500">Apply to publish signals and manage clients.</p></div></div>
    </section>
  </main>;
}
