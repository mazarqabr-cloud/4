# DEPLOYMENT

> Hosting, free tiers, and upgrade paths. Free-first, with real quotas tracked.

---

## 1. Deployment model
- Frontend (Next.js) on a static/edge host.
- Backend (NestJS) on a container host or VPS.
- Managed PostgreSQL, Redis, object storage, LiveKit.

## 2. Free-tier candidates (verify quotas at implementation time)

| Component | Free option | Typical free limits (approx.) | Upgrade path |
|----------|-------------|-------------------------------|--------------|
| Frontend | Vercel / Cloudflare Pages | generous static/edge; serverless limits | Paid plan / self-host |
| Backend | Render / Railway / Fly | limited hours/bandwidth; sleeps | Paid plan / VPS |
| PostgreSQL | Supabase / Neon | e.g. 500MB, limited connections | Paid tier / managed |
| Redis | Upstash / Redis Cloud | limited requests/data size | Paid tier |
| LiveKit | Self-host on VPS (open source) or LiveKit Cloud free | free tier minutes; self-host = your bandwidth | Dedicated TURN |
| Object storage | Cloudflare R2 (free egress) / Backblaze B2 (10GB free) | storage + egress caps | Paid storage |
| AI | Provider free tiers | request/token caps | Paid API keys |

> **Note:** Free-tier numbers change frequently. They must be re-verified at implementation time and recorded here.

## 3. Cost drivers (must be monitored)
- Video bandwidth (especially TURN relay traffic).
- LiveKit minutes and TURN servers.
- Storage growth (evidence).
- Database size/connections.
- AI API usage (moderation).
- Authentication provider usage (Google OAuth is free).

## 4. Environment strategy
- `development` / `staging` / `production` environments.
- Secrets via environment variables / secret manager; never in code.
- CI/CD: build on cloud (mobile-only dev constraint — no heavy local compilation).

## 5. Scaling path
- Start: single backend instance + managed services.
- Grow: scale backend horizontally behind a load balancer; scale Redis; add LiveKit nodes/TURN; add DB replicas; CDN for static/translations.
- See ARCHITECTURE.md §8.

## 6. Monitoring & reliability
- Health checks, structured logs, error tracking.
- Rate limiting and abuse prevention in production.
- Cost alerts on cloud dashboards.
