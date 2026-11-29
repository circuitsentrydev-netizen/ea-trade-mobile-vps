import "server-only";
import { createClient } from "@supabase/supabase-js";

export type WorkerStatus = { online: boolean; lastSeenAt: string | null };

export async function getMt5WorkerStatus(): Promise<WorkerStatus> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return { online: false, lastSeenAt: null };

  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin
    .from("mt5_worker_heartbeats")
    .select("last_seen_at,status")
    .eq("worker_id", "primary")
    .maybeSingle();

  if (error || !data || data.status !== "ONLINE") return { online: false, lastSeenAt: data?.last_seen_at ?? null };
  const lastSeen = new Date(data.last_seen_at).getTime();
  const online = Number.isFinite(lastSeen) && Date.now() - lastSeen <= 90_000;
  return { online, lastSeenAt: data.last_seen_at };
}
