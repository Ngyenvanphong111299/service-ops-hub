# Service Ops Hub (demo)

**Fictional field-service operations hub for Harborline Plumbing** — scheduling with conflict checks, tax-correct invoicing (integer cents), PDF invoices, mock Stripe payments, inventory, customer portal, and RBAC. All data is invented; this is a public portfolio demo, not production software.

## Why this exists

Recent freelance demand clusters around custom **job scheduling**, **invoicing**, **inventory**, **role-based back offices**, and **payment workflows** (see research types such as [plumbing invoicing & scheduling](https://www.upwork.com/jobs/~022129000845613953623), [events inventory & finance](https://www.upwork.com/jobs/~022129328652288506610), and [Next.js + Postgres + Stripe SaaS](https://www.upwork.com/jobs/~022128825975408821440)). This repo demonstrates those deliverables end-to-end with tested money math and no paid third-party accounts.

## Stack

- **Next.js 15** (App Router), **TypeScript**, **Tailwind CSS**
- **Prisma** — SQLite for local dev and CI; same schema works with **Postgres** (Supabase) when you switch `provider` in `prisma/schema.prisma`
- **iron-session** credential auth with roles: `owner`, `office`, `technician`, `customer`
- **@react-pdf/renderer** for invoice PDFs
- **recharts** for dashboard charts
- **Vitest** (unit + integration), **Playwright** (smoke E2E)
- **GitHub Actions** — lint, typecheck, tests, build

## Calculation rules

| Rule | Value |
| --- | --- |
| Money storage | Integer **cents** (USD) |
| Tax | **8.25%** once on **(subtotal − discount)** |
| Rounding | **Half-up** to nearest cent on the taxable amount (not per line) |
| Schedule buffer | **30 minutes** after a job ends |
| Working hours | Mon–Fri **08:00–17:00**, timezone **`America/Chicago`** |

### Fixture invoices (seed + tests)

| Invoice | Subtotal | Tax | Total | Payments | Balance |
| --- | ---: | ---: | ---: | --- | ---: |
| INV-100 | $222.50 | $18.36 | **$240.86** | PAY-100 $240.86 (2026-11-20) | $0 |
| INV-101 | $265.00 | $21.86 | **$286.86** | PAY-101 $100.00 (2026-12-04) | **$186.86** |

Dashboard at `DEMO_NOW=2026-12-06T12:00:00-06:00`: December collected **$100.00**, November collected **$240.86**, AR **$186.86**, December completed jobs **1**, low stock **FLOAT-VALVE** (4 on hand, threshold 5).

## Demo accounts

Password for every account: `demo1234`

| Email | Role |
| --- | --- |
| `owner@harborline.demo` | Owner |
| `office@harborline.demo` | Office |
| `alex@harborline.demo` | Technician |
| `jordan.lee@example.demo` | Customer (Jordan) |
| `sam.patel@example.demo` | Customer (Sam — open INV-101) |

Use the in-app **demo switcher** (still runs real auth + RBAC checks).

## Quickstart

```bash
npm i
cp .env.example .env
npm run db:push
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Architecture

```mermaid
flowchart TB
  subgraph ui [Next.js UI]
    Dash[Dashboard]
    Cal[Job calendar]
    Portal[Customer portal]
  end
  subgraph api [Route handlers]
    JobsAPI[/api/jobs]
    PayAPI[/api/invoices/:id/pay]
    PdfAPI[/api/invoices/:id/pdf]
  end
  subgraph pure [Pure modules - unit tested]
    Money[lib/money]
    Sched[lib/scheduling]
    Inv[lib/inventory]
    Met[lib/dashboard]
    RBAC[lib/auth/rbac]
  end
  DB[(Prisma SQLite / Postgres)]
  ui --> api
  api --> pure
  api --> DB
  pure -.-> DB
```

## Tests and CI

```bash
npm test                 # unit tests (Vitest)
npm run test:integration # API integration tests (server required)
npm run test:e2e         # Playwright smoke tests (server required)
```

**Last run on this branch (2026-12-06):**

| Suite | Result |
| --- | --- |
| Unit (`npm test`) | **26 passed** |
| Integration (`npm run test:integration`) | **3 passed** |
| E2E smoke (`npx playwright test tests/e2e/smoke.spec.ts`) | **2 passed** |

Coverage highlights: INV-100/101 cents, partial payments, overpayment rejection, buffer/overlap scheduling, inventory overrides, RBAC denials, dashboard fixture metrics.

## Authorization model

- **Owner / office**: finance dashboard, customers, issue invoices, record payments, inventory overrides, audit log.
- **Technician**: assigned jobs, status updates only.
- **Customer**: own jobs/invoices, PDF download, mock pay — no staff routes.

Enforced in `lib/auth/rbac.ts` and route handlers (Supabase RLS can mirror the same rules in production).

## Optional integrations (not required)

| Env | Purpose |
| --- | --- |
| `LLM_PROVIDER=mock` (default) | Suggest invoice line SKUs from a tech note; prices always from price list |
| `STRIPE_SECRET_KEY` | Hook for test-mode adapter (mock used in CI) |
| `RESEND_API_KEY` | Email outbox (in-app mock otherwise) |
| `MINIMAX_API_KEY` | Optional LLM provider |

CI and README quickstart use **no API keys**.

## Deploy (free tier)

1. **Vercel Hobby** — import repo, set `DATABASE_URL` to Supabase Postgres, `SESSION_SECRET` (32+ chars), optional `DEMO_NOW` for frozen dashboard demo.
2. **Supabase free** — create project, set Prisma datasource to `postgresql`, run `prisma db push` and `npm run db:seed` from a secure shell.
3. Keep SQLite in GitHub Actions for zero-config CI.

## Screenshots

![Login](docs/screenshots/01-login.png)

![Dashboard](docs/screenshots/02-dashboard.png)

![Jobs](docs/screenshots/03-jobs.png)

![Invoices](docs/screenshots/04-invoices.png)

## Out of scope / next

Live Stripe Checkout, real SMS/WhatsApp, GPS, QuickBooks, multi-tenant SaaS billing, GoHighLevel/n8n integrations.

## License

MIT — see [LICENSE](LICENSE).