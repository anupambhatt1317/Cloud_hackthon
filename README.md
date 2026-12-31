# CloudWise — ABES Cloud Hackathon 2026

## 1. Project overview

- **Project:** CloudWise
- **Roll number:** `YOUR_ROLL_NO`
- **Problem:** 2
- **Summary:** Compare cloud cost, scaling, and deployment choices from a 24-hour workload profile.

## 2. System parameters

Rates, capacities, workload templates, and scaling assumptions are centralized in [`config/abesCloudConfig.ts`](./config/abesCloudConfig.ts). The calculator uses a 70% target utilization, one minimum instance, a one-hour scale-up delay, a 720-hour month, and a 40% reserved-instance discount. Storage and data transfer charges are shown separately in each monthly estimate.

## 3. Technical architecture

```text
Browser (Next.js UI + Recharts)
        | POST /api/estimate       | /api/scenarios
        v                          v
Pure calculator + recommender    MongoDB / Mongoose
        |
        v
ABES rate card + workload profile
```

- **Presentation:** Next.js App Router pages, Tailwind CSS, Lucide icons, and Recharts.
- **API:** Validated estimate endpoint, health endpoint, and scenario CRUD reads/writes.
- **Domain:** Pure TypeScript cost/scaling calculator and explainable recommendation rules.
- **Persistence:** Mongoose scenarios with a serverless-safe cached connection.
- **IaaS:** Virtual machines provide OS control and configurable capacity.
- **PaaS:** Managed app instances provide a platform without VM-level administration.
- **SaaS:** Per-user subscription with unlimited capacity under this challenge rate card.

## 4. Proof of zero cost

The demo can run locally without paid infrastructure. The intended hosted demo uses the Vercel Hobby plan and MongoDB Atlas M0 free tier; no paid database tier is required for basic scenario persistence. Free-tier eligibility and provider terms can change, so confirm current limits before deployment.

## 5. Scaling to 800 users

The estimate endpoint is stateless and can scale with Next.js serverless deployments. For a database-backed demo, MongoDB connection limits and Atlas M0 throughput are likely to constrain scenario reads/writes before the pure estimate calculation does. The cached Mongoose connection avoids opening a fresh connection for every warm serverless invocation. Load-test the deployed setup and review provider quotas before treating 800 concurrent users as a production capacity guarantee.

## 6. Setup and API

Requirements: Node.js and npm.

```bash
npm install
Copy-Item .env.example .env.local
npm run dev
```

Set `MONGODB_URI`, `ROLL_NO`, and `COMMIT_SHA` in `.env.local`. Database-backed scenario routes return a clear service-unavailable response when `MONGODB_URI` is unset; estimation and health checks still work.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` or `/api/health` | Health and submission metadata |
| POST | `/api/estimate` | Validate a 24-hour workload and calculate plans |
| GET | `/api/scenarios` | List saved scenarios |
| POST | `/api/scenarios` | Save an input and estimate |
| GET | `/api/scenarios/[id]` | Load one scenario |

## 7. Important links

- **Live demo:** `[Add deployment URL]`
- **Source repository:** `[Add repository URL]`
- **Submission/demo video:** `[Add video URL]`

## 8. Declaration

This submission is individual work. AI tools were used to assist with implementation, debugging, and documentation; generated work was reviewed and validated by the author.
