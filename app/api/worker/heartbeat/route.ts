import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(request: NextRequest): boolean {
  const expected = process.env.MT5_WORKER_TOKEN;
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "") ?? "";
  if (!expected || !supplied) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(supplied);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return NextResponse.json({ error: "Worker status storage is not configured" }, { status: 503 });

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const version = request.headers.get("x-worker-version")?.slice(0, 40) ?? null;
  const { error } = await admin.from("mt5_worker_heartbeats").upsert({
    worker_id: "primary",
    last_seen_at: new Date().toISOString(),
    version,
    status: "ONLINE"
  }, { onConflict: "worker_id" });
  if (error) return NextResponse.json({ error: "Could not record worker heartbeat" }, { status: 500 });
  return NextResponse.json({ ok: true, receivedAt: new Date().toISOString() });
}
