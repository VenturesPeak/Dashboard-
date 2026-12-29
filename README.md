# Peak Ventures KPI Dashboard

A one-page KPI dashboard for **Peak Ventures** (an accounting firm), built by Ampra. It runs on laptops and on a wall monitor in Peak's office.

## 1. What it does

Peak's partners asked for "the numbers that run the business" (client count, prospects, conversion, pipeline, hours, topline vs last year and vs budget, revenue per employee) to update by themselves on a dedicated office screen, instead of being compiled by hand. The dashboard combines Peak's QuickBooks Profit and Loss (dropped on the page as an Excel export) with live practice data from Canopy (clients, invoices, AR, billed time, client tags) pulled by Peak's own n8n, plus goals and budget that Peak enters in a Settings tab. Every tile has a definition one click away.

### Screenshots

Rendered locally from this repository with **fictional** data only: `site/seed.json` for the QuickBooks side and the example backend responses in `docs/examples/` for the Canopy side and Settings (served by a local static server; see "Preview locally with fictional data" below). Client names are well-known fictional company names; people are "Partner A", "Staff C" and so on.

| Overview | Financials (QuickBooks) | Growth & Pipeline |
|---|---|---|
| ![Overview tab](docs/screenshots/overview.png) | ![Financials tab](docs/screenshots/financials.png) | ![Growth tab](docs/screenshots/growth.png) |

| Billing & AR | Time & WIP | Settings |
|---|---|---|
| ![Billing and AR tab](docs/screenshots/billing.png) | ![Time and WIP tab](docs/screenshots/time.png) | ![Settings tab](docs/screenshots/settings.png) |

| Definitions (top) | Office TV mode (`#tv`, 1920 x 1080) | No backend configured (committed `config.js`) |
|---|---|---|
| ![Definitions tab](docs/screenshots/definitions.png) | ![TV mode](docs/screenshots/tv.png) | ![Overview with placeholder endpoints](docs/screenshots/no-backend.png) |

## 2. What is live today

The live site address, the n8n host, the Vercel project and deployment IDs, the workflow and credential IDs and the live webhook paths are deliberately not in this repository. Keep them in Peak's password manager.

| Item | Value |
|---|---|
| Site | Static site: `index.html`, `config.js`, `seed.json`, two images. The office TV opens the same address with `#tv`. |
| Hosting owner | Currently an Ampra-side Vercel account, to be moved to a Peak-owned one. Deployed with the Vercel file API (no Git integration). Latest production deploy: v5, 2026-11-13. |
| n8n | **Peak's own** n8n instance (Hostinger). All three workflows active. |
| Workflow "Canopy KPI Dashboard Sync" | GET webhook = the page's `dataUrl` (`?fresh=1` bypasses the cache), plus a schedule every 6 hours. Timezone America/Edmonton. Template: `backend/canopy-kpi-dashboard-sync.workflow.json`. |
| Workflow "Dashboard Settings" | GET webhook = `settingsUrl`; POST webhook = `settingsSaveUrl` (form fields `edit_code`, `settings`). Stores settings and the shared P&L. Template: `backend/dashboard-settings.workflow.json`. |
| Workflow "Canopy Client Tags" | GET webhook (`?refresh=1` forces a re-read), cron `30 1,7,13,19 * * *` (America/Los_Angeles). Template: `backend/canopy-client-tags.workflow.json`. |
| Canopy credential | n8n Header Auth credential (header `x-canopy-api-key`) on Peak's n8n. Canopy Public API v4, base `https://api.dev.canopytax.com/public/v4` (that is Canopy's real public host). |
| Users | Peak partners and staff in the browser; the office monitor on `#tv`. No login. |

## 3. How it works

```mermaid
flowchart LR
  QBO[QuickBooks P&L<br/>Excel export] -->|dropped on the page,<br/>parsed in the browser| PAGE[index.html + config.js<br/>static site]
  PAGE -->|POST edit_code + pnl<br/>settingsSaveUrl| SET[n8n: Dashboard Settings<br/>workflow static data]
  SET -->|GET settings + shared P&L<br/>settingsUrl| PAGE
  CANOPY[Canopy Public API v4] --> SYNC[n8n: Canopy KPI Sync<br/>15-min cache]
  CANOPY --> TAGS[n8n: Client Tags<br/>4x a day, 600 ms throttle]
  TAGS -->|GET client tags| SYNC
  SYNC -->|GET dataUrl| PAGE
  SEED[seed.json] -.->|fallback when no P&L saved| PAGE
```

- **QuickBooks side.** The browser parses the QuickBooks Profit and Loss export with SheetJS (`parseWorkbook` in `index.html`): it handles "Total for Income" or "Total Income", a prior-year column, month columns (uses Total), `$` and `(1,234.56)` negatives. A PDF gets instructions to export to Excel instead. With the edit code, the parsed P&L is saved in the Settings workflow (`pnl` in its static data) so every screen shows the same upload; without it, it stays in that browser's localStorage. `seed.json` is only the first-load fallback.
- **Canopy side.** The Sync workflow pages clients, reads custom fields, service items, invoices (search, then `GET /invoices/{id}` one at a time every 300 ms for line items), engagement and dashboard tasks, and users, then calls the Client Tags workflow and computes everything in one Code node (`Compute Canopy KPIs`). Results are cached for 15 minutes in workflow static data; only **complete** pulls are cached.
- **Hidden time lines.** Since October 2026 Canopy invoices carry hidden time-entry lines (`hidden: true`, employee name and rate, `time_entry_date`). Service-line totals skip them; billed hours by person and month, and realization by client, are built from them.
- **Client tags.** Canopy returns tags only on `GET /clients/{id}` (about 140 calls per read), so a separate workflow reads them four times a day and serves them from static data. Tags in use: Dashboard, Gold, Silver, Bronze.
- **Settings.** Budget, fiscal year, headcount, monthly goals, monthly manual counts and Peak's "profit cents" definition, validated and stored in the Settings workflow's static data. Writes need the edit code.
- **Definitions.** Every KPI is defined in the `DEF` object in `index.html` and rendered on the Definitions tab. Full list: `docs/kpi-definitions.md`.
- **Endpoint configuration.** `site/config.js` (loaded before the app script) sets `window.KPI_CONFIG` with `dataUrl`, `settingsUrl`, `settingsSaveUrl` and `partnerHoursMatch`. The committed copy holds `<PLACEHOLDERS>`; any value that is empty or still contains `<`/`>` counts as "not configured", and the page then runs on `seed.json` plus this browser's saved data: Canopy tiles stay labelled placeholders, Settings cannot be saved, and the status line says which value is missing (see the "No backend configured" screenshot). Any backend that honours the contracts below works; the n8n templates in `backend/` are the reference implementation.

Where data is stored: QuickBooks figures in the Settings workflow static data (and each browser's localStorage); Canopy results in the Sync workflow static data (cache) and Client Tags workflow static data; nothing in a database.

### Backend endpoint contracts

All three endpoints the page calls must answer cross-origin requests from the site (the templates send `Access-Control-Allow-Origin: *`). Full fictional examples: `docs/examples/`.

**`dataUrl`: GET, practice KPIs (Canopy side)**

- Query: `t=<milliseconds>` (cache buster, ignore it); `fresh=1` (optional, from the "Sync Canopy Live" button) = bypass the backend cache and pull live. A fresh pull takes about 20 seconds; the page waits up to 120 seconds. Without `fresh=1` the template serves a copy at most 15 minutes old.
- Response: JSON `{ status, source, generated_at, cache, cache_age_s?, canopy_kpis }`. The page needs `canopy_kpis`; anything else counts as a failed sync, and the page falls back to the last good copy saved in that browser. `cache` is `"hit"`, `"refreshed"`, `"kept_last_complete"` (Canopy rate-limited this pull, so the last complete one is served) or `"partial"` (incomplete, nothing complete cached yet); the page warns on the last two.
- Shape (abbreviated: arrays shortened or emptied and a few fields left out; fictional; full file `docs/examples/kpi-data.example.json`):

```json
{
  "status": "ok",
  "source": "canopy_public_api_v4",
  "generated_at": "2026-11-24T15:00:00.000Z",
  "cache": "refreshed",
  "canopy_kpis": {
    "clients": { "total_records": 40, "active_clients": 33, "prospects": 7, "active_business": 23, "active_individual": 10 },
    "growth": {
      "engagement_letters": { "esign_completed": 5, "esign_with_client": 2, "esign_total": 7, "all_engagement_tasks": 8, "goal_monthly": 3, "goal_ytd": 36 },
      "dashboards_presented": { "tagged_clients": ["Northwind Traders", "Tailspin Toys"], "tagged_count": 2, "tags_read_at": "2026-11-24T13:30:12.000Z",
                                "completed_client_dashboards": 1, "active_client_dashboard_tasks": 2, "total_dashboard_tasks": 3, "goal_monthly": 2, "goal_ytd": 24 }
    },
    "invoicing": {
      "non_draft_invoice_count": 58, "draft_invoice_count": 1, "unique_billed_clients": 26,
      "total_billed": 42395, "total_paid": 33850, "open_ar_balance": 8545,
      "avg_rev_per_invoice": 730.95, "avg_rev_per_billed_client": 753.48, "avg_rev_per_client_month": "2026-10",
      "monthly_trend": [{ "month": "2026-10", "invoice_count": 23, "unique_clients": 23, "total_billed": 17330, "total_paid": 14685, "open_balance": 2645, "rev_per_invoice": 753.48, "rev_per_client": 753.48 }],
      "top_5_clients_concentration": { "top_5_total": 12440, "top_5_pct_of_billed": 29.3,
                                       "clients": [{ "rank": 1, "client_id": "100104", "label": "Wingtip Cafe", "name": "Wingtip Cafe", "total_billed": 3315, "invoice_count": 3, "pct_of_canopy_billed": 7.8 }] },
      "by_service_line": [{ "name": "Bookkeeping", "total": 28500, "pct": 67.2 }],
      "billing_period": { "from": "2026-09-02", "to": "2026-11-19" },
      "by_service_month": [{ "month": "2026-10", "total": 17330, "by_service": [{ "name": "Bookkeeping", "total": 11350 }] }],
      "billed_time": {
        "by_month": [{ "month": "2026-10", "total_hours": 137.93, "time_value": 21924.2, "by_person": [{ "name": "Partner A", "hours": 32.21 }] }],
        "by_client": [{ "client_id": "100121", "name": "City Power and Light", "billed": 350, "time_value": 1242, "hours": 8.72, "invoices": 1, "realization_pct": 28.2 }],
        "clients_with_time": 23, "billed_with_time": 23120, "time_value": 30975.65, "realization_pct": 74.6
      },
      "current_month": { "month": "2026-11", "billed_to_date": 7620, "run_rate_month": "2026-10", "run_rate_total": 17330, "run_rate_by_service": [] },
      "ar_aging": { "current": 2295, "d1_30": 2670, "d31_60": 3580, "d61_90": 0, "d90_plus": 0 },
      "ar_aging_count": { "current": 4, "d1_30": 3, "d31_60": 5, "d61_90": 0, "d90_plus": 0 },
      "avg_days_to_pay": 11.9, "paid_invoice_count": 46,
      "status_counts": { "paid": 46, "sent": 12 },
      "unpaid_never_viewed": { "count": 1, "amount": 890 },
      "service_line_coverage": { "invoices_read_ok": 58, "invoices_expected": 58, "complete": true },
      "by_owner": { "Partner A": 18980, "Partner B": 14000, "Firm / Unassigned": 9415 }
    },
    "client_tiers": { "Gold": ["Adventure Works", "Contoso Dental"], "Silver": [], "Bronze": [] },
    "pipeline_90d": { "prospect_count": 7, "avg_monthly_rev_per_client": 753.48, "projected_90d_revenue_if_converted": 15823.08 },
    "service_items": [{ "id": 11, "name": "Bookkeeping", "rate_type": "flat", "amount": "450.00" }],
    "custom_fields_count": 3,
    "users_resolved": 2
  }
}
```

  Service names the page treats specially: `Bookkeeping - Flat Rate` (shown as "BK: fixed investment") and `QBO Subscription Reimbursement` (shown as "QBO reimb."). The "EBH billed hours" tile picks the person in `billed_time.by_month[].by_person[]` whose name matches `partnerHoursMatch` from `config.js`.

**`settingsUrl`: GET, shared settings and shared P&L**

- Query: `t=<milliseconds>` (cache buster).
- Response: `{ ok: true, settings, pnl }` (`docs/examples/settings.example.json`). `settings` = `{ fiscal_year, annual_revenue_budget, headcount, goals: { engagement_letters_per_month, dashboards_per_month, rev_per_client_target, networking_meetings_per_month, profit_cents_per_month }, monthly: { "YYYY-MM": { networking_meetings, profit_cents } }, profit_cents_definition, updated_at }`; a `null` value means "not set". `pnl` is `null` or the shared QuickBooks P&L: `{ period, basis, generated, file_name, lines: [{ label, cur, py }], uploaded_at }`, the same shape as `site/seed.json` plus `file_name` and `uploaded_at`. The page uses the shared `pnl` unless that browser holds a newer upload.

**`settingsSaveUrl`: POST, save settings or share a P&L**

- Body: `multipart/form-data` with `edit_code` (the template compares it upper-cased) and `settings` (a JSON string). `settings` may hold any of the fields above (numbers must be 0 or more, or `null`; `monthly` keys `YYYY-MM`, last 36 months kept; `profit_cents_definition` up to 500 characters), or `{ "pnl": { period, basis, generated, file_name, lines } }` to share a P&L (up to 600 lines, must contain a `Total for Income` line).
- Response: `{ ok: true, settings, pnl }`, or `{ ok: false, message }` (for example `"That edit code was not recognised."`). Examples: `docs/examples/settings-save.example.json`.

**Client tags: GET, backend-internal** (called only by the Sync workflow's "Get Client Tags" node, never by the page)

- Query: `refresh=1` forces a re-read from Canopy (a couple of minutes); otherwise stored tags are served unless they are older than 30 hours.
- Response: `{ ok, updated_at, last_read: { at, read_ok, expected }, clients_by_tag: { "<Tag>": [{ id, name, type }] }, client_count }` (`docs/examples/client-tags.example.json`).

## 4. Repo layout

```
site/index.html                The whole dashboard (HTML, CSS, JS)
site/config.js                 Endpoint configuration (window.KPI_CONFIG), committed with placeholders
site/seed.json                 FICTIONAL P&L in the live shape (first-load fallback only)
site/peak-logo.png             Peak logo
site/favicon.png               Favicon
backend/*.workflow.json        The three n8n workflows as sanitized, import-ready templates (no IDs, hosts, static data or edit code)
docs/kpi-definitions.md        Every KPI: meaning, source, formula; settings fields; caveats
docs/examples/*.json           FICTIONAL example responses for every backend endpoint (generated by running the real Compute node on invented Canopy data)
docs/screenshots/*.png         Screenshots rendered locally from fictional data
scripts/build.mjs              Build step for GitHub deploys: copies site/ to dist/ and writes config.js from the KPI_* env vars
vercel.json                    Vercel build settings (runs scripts/build.mjs, publishes dist/)
scripts/deploy.mjs             Deploys site/ to Vercel through the file API (reads env vars; can inject the endpoints into config.js)
.env.example                   Env vars for the deploy script (empty)
```

## 5. Setup and deploy from scratch

**n8n (on the instance that will serve the data):**

1. Create a Header Auth credential: name `x-canopy-api-key`, value = Peak's Canopy API key (Canopy Public API v4 needs Peak's upgraded Canopy plan).
2. Import the three files in `backend/` (n8n: Workflows > Import from File). Import the Client Tags workflow first. In the Sync and Client Tags workflows, open every Canopy HTTP node (8 in Sync, 2 in Client Tags) and select that credential: the templates reference `REPLACE_WITH_CREDENTIAL_ID` / "Canopy API v4", which matches nothing until you pick yours.
3. Choose a path for each of the four webhook nodes and replace the placeholders: `<KPI_DATA_WEBHOOK_PATH>` (Sync > Dashboard KPI Webhook), `<KPI_SETTINGS_WEBHOOK_PATH>` and `<KPI_SETTINGS_SAVE_WEBHOOK_PATH>` (Settings), `<CLIENT_TAGS_WEBHOOK_PATH>` (Client Tags > Tags Webhook). Use long, hard-to-guess paths: the GET endpoints have no other protection (see Handover notes).
4. In **Canopy KPI Dashboard Sync > Get Client Tags**, set the URL `<N8N_BASE_URL>/webhook/<CLIENT_TAGS_WEBHOOK_PATH>` to the instance's base URL and the tags path from step 3. Update the Setup Instructions sticky note the same way if you like.
5. In **Dashboard Settings > Validate And Save**, replace `<EDIT_CODE>` with a new edit code (uppercase; the node upper-cases what people type). Do not activate before this.
6. In **Canopy KPI Dashboard Sync > Lookup Canopy Users**, replace `<PEAK_PARTNER_EBH_EMAIL>` and `<PEAK_PRIMARY_CONTACT_EMAIL>` with the two Canopy user emails.
7. In **Canopy KPI Dashboard Sync > Compute Canopy KPIs**, replace `<FIRM_OWN_CANOPY_CLIENT_ID>` with the numeric ID of Peak's own client record in Canopy (it is excluded from the client-dashboard task counts). Left as is, nothing is excluded and the code still runs.
8. Activate all three. Static data only persists on production (active) runs, so test through the production webhook URLs.
9. Check: `GET <N8N_BASE_URL>/webhook/<CLIENT_TAGS_WEBHOOK_PATH>?refresh=1` (takes a couple of minutes), then `GET <KPI_DATA_URL>?fresh=1` returns `status: "ok"` and `service_line_coverage.complete: true`.

**Site:**

**Deploy from GitHub (recommended).** Import this repository in Vercel (Add New > Project) and leave the build settings alone: `vercel.json` sets them. Add the environment variables `KPI_DATA_URL`, `KPI_SETTINGS_URL`, `KPI_SETTINGS_SAVE_URL` and `KPI_PARTNER_HOURS_MATCH` for Production and Preview, then deploy. From then on every push to `main` updates the live site. `scripts/build.mjs` writes the endpoints into the deployed `config.js` and stops the build if one is missing. After changing a variable, redeploy for it to take effect.

**Deploy by hand (alternative, needs a Vercel token):**

1. Endpoints: either edit `site/config.js` in your local working copy (do not commit the filled-in copy), or leave it and pass the endpoints to the deploy script as env vars (`KPI_DATA_URL`, `KPI_SETTINGS_URL`, `KPI_SETTINGS_SAVE_URL`, optionally `KPI_PARTNER_HOURS_MATCH`); the script then uploads a generated `config.js`. With n8n the URLs are `<N8N_BASE_URL>/webhook/<path>` for the paths chosen above.
2. Deploy:

```bash
node scripts/deploy.mjs --dry-run                                              # lists files, no network
VERCEL_TOKEN=... VERCEL_TEAM=... VERCEL_PROJECT=... node scripts/deploy.mjs         # preview
VERCEL_TOKEN=... VERCEL_TEAM=... VERCEL_PROJECT=... node scripts/deploy.mjs --prod  # production
```

   A production deploy refuses to ship placeholder endpoints (override with `--allow-placeholders`). Alternatively, with the Vercel CLI linked to the project: `vercel deploy site --prod` (fill `config.js` first). The CLI runs the same build as GitHub deploys only when you run it from the repo root; `vercel deploy site` skips it.

**Before a production deploy from this repo:** `site/seed.json` here is fictional. The live screens normally show the shared P&L saved in the Settings workflow, but a browser with no saved P&L would briefly show the fictional seed. Either confirm a shared P&L is saved (GET settings returns `pnl`), or keep the seed from the current production deployment.

Then open the site, drop a QuickBooks P&L, save it with the edit code, enter Settings, and press "Sync Canopy Live".

**Preview locally with fictional data** (no backend needed; this is how the screenshots were made):

```bash
mkdir -p ../kpi-demo && cp -r site/. ../kpi-demo/ && cp -r docs/examples ../kpi-demo/examples
cat > ../kpi-demo/config.js <<'EOF'
window.KPI_CONFIG = {
  dataUrl: "examples/kpi-data.example.json",
  settingsUrl: "examples/settings.example.json",
  settingsSaveUrl: "",
  partnerHoursMatch: "Partner A",
};
EOF
npx serve ../kpi-demo        # or: python -m http.server --directory ../kpi-demo 8080
```

Serving `site/` itself (`npx serve site`) shows the "no backend" state: the fictional `seed.json` with placeholder Canopy tiles.

## 6. Configuration and secrets

| Name | What it is | Where the real value lives |
|---|---|---|
| Canopy API key | Header `x-canopy-api-key` for Canopy Public API v4 | n8n credential store on Peak's n8n instance, and Peak's password manager. Never in the repo. |
| `<EDIT_CODE>` | Code required to save Settings or the shared P&L (node "Validate And Save" in the Settings template) | The live workflow on Peak's n8n; Peak's partners hold it. Typed into the page, remembered in that browser's localStorage. |
| `<PEAK_PARTNER_EBH_EMAIL>`, `<PEAK_PRIMARY_CONTACT_EMAIL>` | Canopy user emails in the "Lookup Canopy Users" query | Peak's Canopy user list; the live workflow |
| `<FIRM_OWN_CANOPY_CLIENT_ID>` | Peak's own client record in Canopy, excluded from client-dashboard task counts (Compute node) | Canopy (open Peak's own client record); the live workflow. Configuration, not a secret |
| `<KPI_DATA_WEBHOOK_PATH>`, `<KPI_SETTINGS_WEBHOOK_PATH>`, `<KPI_SETTINGS_SAVE_WEBHOOK_PATH>`, `<CLIENT_TAGS_WEBHOOK_PATH>` | Webhook paths of the four n8n webhook nodes | Chosen when importing; the live paths are in the live workflows on Peak's n8n. Treat them as semi-secret (anyone with the full URL can read the GET responses) |
| `<N8N_BASE_URL>` | Base URL of the n8n instance (Get Client Tags node, sticky note) | The n8n instance; Peak's password manager |
| `dataUrl`, `settingsUrl`, `settingsSaveUrl` (`site/config.js`) = `<KPI_DATA_URL>`, `<KPI_SETTINGS_URL>`, `<KPI_SETTINGS_SAVE_URL>` | The three endpoints the page calls | `<N8N_BASE_URL>/webhook/<path>`; `KPI_*` environment variables in Vercel (or for `scripts/deploy.mjs`) |
| `partnerHoursMatch` (`site/config.js`), `KPI_PARTNER_HOURS_MATCH` | Pattern that picks the partner's hours for the "EBH billed hours" tile (case-insensitive, matched against Canopy person names) | The partner's surname as it appears in Canopy; Peak's password manager. Empty = the tile shows 0 h and a hint |
| `VERCEL_TOKEN` | Deploy token for `scripts/deploy.mjs` | The owner of whichever Vercel account hosts the site |
| `VERCEL_TEAM` | Vercel team ID of the hosting team | Vercel dashboard of the hosting team (Team Settings); Peak's password manager |
| `VERCEL_PROJECT` | Vercel project name (required) | Vercel dashboard of the hosting account |

## 7. Operating it

Common changes:

- **Change a KPI's wording or formula text:** the `DEF` object in `site/index.html`, then redeploy. Keep `docs/kpi-definitions.md` in step.
- **Change a calculation:** the `Compute Canopy KPIs` Code node (Canopy side) or the render functions in `index.html` (QuickBooks side). After changing the Code node, regenerate or hand-edit `docs/examples/kpi-data.example.json` so the contract example stays true.
- **Goals, budget, headcount:** the Settings tab (edit code). No deploy needed.
- **New QuickBooks P&L:** drop it on the page and save it for everyone with the edit code.
- **Tag a client for the Dashboard count:** add the "Dashboard" tag on the client in Canopy; it shows after the next tag read (or `?refresh=1`).
- **Move the backend:** import the templates on the new instance (section 5), then change only `site/config.js` (or the `KPI_*` env vars) and redeploy.

Known gotchas (from the build history):

- **Browser cache.** The Canopy fetch must use `cache: 'no-store'` and a `?t=` timestamp, or the Sync button is served from the browser cache and never reaches n8n.
- **Rate limits.** Canopy allows about 1 request per 200 ms. Two overlapping fresh runs once exhausted retries on part of the invoice detail calls, and `continueRegularOutput` passed the failures through, so a wrong partial result was cached. That is why only complete pulls are cached and a partial pull serves the last complete one (`cache: "kept_last_complete"`). About 3 fresh syncs plus a tag read within roughly 10 minutes makes Canopy throttle; the page then says so.
- **`executeOnce`.** `Get Invoice Detail` must NOT have `executeOnce` (copying an HTTP node once carried `executeOnce: true` and it fetched only one invoice). The list and lookup nodes do have it.
- **Static data is the database.** Settings, the shared P&L, the Canopy cache and the client tags live in workflow static data. Re-importing or recreating a workflow starts it empty: re-enter Settings and re-save the P&L.
- **Service totals vs hidden lines.** After any change, run two simultaneous `?fresh=1` calls and check that the sum of `by_service_line` equals `total_billed` and `service_line_coverage.complete` is true.
- **"BK: fixed investment" reads $0** because Peak bills bookkeeping to the plain "Bookkeeping" item, not "Bookkeeping - Flat Rate".
- **Tax** is not a Canopy service item; it appears only in the QuickBooks figures.
- **Workflow names** on the live n8n use a long dash ("Peak Ventures" + dash + name); the templates use a colon instead. Search the live instance by ID if a name search fails.
- **Endpoints with a query string.** The page appends its own parameters with `&` when the configured URL already has a `?`, so a backend that needs a fixed query key still works.

How to verify it works:

1. `GET <KPI_DATA_URL>?fresh=1` returns `status: "ok"`, `cache: "refreshed"` and complete coverage.
2. `GET <KPI_SETTINGS_URL>` returns `ok: true` with `settings` (and `pnl` once a P&L is saved).
3. Open the site: the header shows the QuickBooks period and the Canopy timestamp; "Sync Canopy Live" ends with "(live)". On the TV (`#tv`), tabs rotate every 30 seconds.

## 8. Handover notes

- **Hardening:** put the site behind a login (Vercel password protection or an access gate) and give every backend webhook a long random path plus a shared key check before go-live.
- **Time & WIP:** Unbilled WIP and team utilization still need a sample Canopy Time & WIP (or Clockify) export from Peak. Billed hours and realization already work from invoices.
- **Waiting on Peak:** annual budget, headcount, networking meetings (goal, definition, and which calendar: Peak is on Microsoft 365, so an Outlook sign-in in Peak's n8n and a title keyword), profit cents (definition and goal), which tag marks flat-rate clients, confirmation of default goals, a current P&L.
- **Hosting:** the live site still runs on an Ampra-side Vercel Hobby account. Move it to a Peak-owned account (Hobby is non-commercial under Vercel's terms).

## 9. Provenance

Snapshot of the live build taken 2026-11-24, delivered by Ampra. `seed.json`, the example responses and the screenshots use fictional numbers and names. The workflows in `backend/` are import-ready templates: IDs, hosts, webhook paths, the edit code, staff emails and the live endpoints are placeholders. No secrets are included.
