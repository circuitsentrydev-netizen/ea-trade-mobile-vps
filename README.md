# EA Trade Mobile VPS

A mobile-first Progressive Web App for managing MetaTrader 5 Expert Advisor hosting, mentor-issued access keys, VPS job orchestration, and SMC telemetry.

## Stack
- Next.js 14 App Router + TypeScript
- Tailwind CSS
- Supabase Auth, PostgreSQL and private Storage
- Vercel deployment
- Windows MT5 execution worker integration scaffolded; terminal execution remains disabled until a worker host is installed and verified

## Run in Codespaces
```bash
npm install
cp .env.example .env.local
npm run dev
```

Configure the Supabase project URL and publishable key in `.env.local` before using authentication. Configure `SUPABASE_SERVICE_ROLE_KEY` and `MT5_ENCRYPTION_KEY` as server-only secrets for privileged server actions. Never prefix either secret with `NEXT_PUBLIC_`, commit them, or paste them into chat.

## Database migrations
The five timestamped SQL files in `supabase/migrations/` correspond to the five migrations already recorded in the linked Supabase project. Do not manually re-run these SQL files in the SQL editor.

To inspect migration status from a linked Codespace, use:
```bash
npx supabase migration list --linked
```

This is a read-only status check. Do not run `supabase db push` unless a new, reviewed migration is intentionally ready to deploy.

## Windows MT5 worker readiness

The dashboard now shows Start/Stop controls on each account card. They are deliberately disabled unless an authenticated Windows worker has sent a heartbeat within the last 90 seconds. The app does not mark a queued request as RUNNING.

The heartbeat endpoint is `POST /api/worker/heartbeat` and requires `Authorization: Bearer <MT5_WORKER_TOKEN>`. Configure `MT5_WORKER_TOKEN` as a server-only Vercel secret and on the Windows worker. The heartbeat table is private to the service role. A heartbeat alone is not an execution acknowledgement; the production worker must also claim jobs, safely launch/stop terminal instances, report job results, and emit telemetry before real hosting is enabled.

**Important:** This repository change does not install a Windows host or make MT5 terminals run by itself. Until the Windows worker is deployed and verified end-to-end, the UI correctly reports "Worker not connected" and blocks control requests.

## Safety and execution
Mock mode is a workflow simulator only. It must never connect to a broker, submit orders, or execute real trades. Real MT5 execution requires a separately deployed Windows worker, authenticated queue polling, secure credential handling, terminal lifecycle management, and operational safeguards.

Free hosting tiers have quotas and limits; ongoing zero-cost hosting is not guaranteed.
