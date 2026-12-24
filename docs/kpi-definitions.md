# Peak Ventures KPI Dashboard: KPI definitions

Sanitized reference for the dashboard's KPIs. The definition tables below are generated from the `DEF` object in the live `site/index.html` (the source of truth, v5 of 2026-11-13). All client figures (values, counts, client names) were removed. The same definitions appear on the dashboard's Definitions tab, and each tile's **i** button jumps to its row.

## Data sources

Each KPI is colour-tagged on the Definitions tab by source:

- **QuickBooks P&L** (green): someone drops the QuickBooks Online Profit and Loss export (.xlsx or .csv, comparing to the previous year) on the page. With the edit code it is saved through Peak's n8n settings workflow, so every screen, including the office TV, shows the same upload. Without the code it stays in that browser only.
- **Canopy (live)** (blue): Canopy Public API v4, pulled by Peak's own n8n. Page load uses a copy at most 15 minutes old; "Sync Canopy Live" pulls fresh (about 20 seconds); n8n also refreshes every 6 hours. Client tags are read by a separate workflow four times a day.
- **Settings, entered by Peak** (amber): budget, headcount, goals and monthly manual counts. Shared by every screen, saved with the edit code.
- **Time/WIP export (pending)** (grey): Unbilled WIP and team utilization need a Canopy Time & WIP (or Clockify) export, not built yet.

## Tabs

- **Overview**: total revenue, NOI margin, projected full-year revenue, YTD vs budget, active clients, open AR, average revenue per client, 90-day projected revenue; a watch list (goals hit or missed, past-due AR, unopened invoices, stale P&L, Settings not filled in); revenue by service line vs prior year.
- **Financials** (QuickBooks): revenue tiles (total, each service line, projected full year, YTD vs budget, revenue per team member), profitability tiles (NOI, NOI margin, net income, payroll %), and charts for service lines, income vs expenses vs NOI, expense composition as % of income, net income vs prior year.
- **Growth & Pipeline**: active clients (business and individual), engagement letters signed, client dashboards (Canopy "Dashboard" tag), 90-day projected revenue, networking meetings, profit cents; goal and client-mix charts.
- **Billing & AR** (Canopy): total billed, collected, open AR, average days to pay, average revenue per client, top-5 concentration, unpaid invoices not opened, past due; AR aging, billed vs collected by month, billed by service level per month, revenue by channel, top 5 clients, revenue per invoice and per client trend; tables for billed by invoice owner and invoice status.
- **Time & WIP**: billed hours by person and month, EBH billed hours and realization by client (from hidden time-entry lines on Canopy invoices); Unbilled WIP and utilization stay placeholders until the Time/WIP export exists.
- **Settings**: the shared form (edit code required).
- **Definitions**: every KPI below. Add `#tv` to the address for the office monitor: it rotates Overview, Financials, Growth and Billing every 30 seconds and reloads Canopy and Settings every 15 minutes.

## Every KPI

### Financials

| KPI | Tile id | What it tells you | Source | How it is calculated |
|---|---|---|---|---|
| Total revenue | `rev_total` | All income booked in the period of the uploaded QuickBooks Profit & Loss. | QuickBooks P&L | “Total for Income” line of the P&L. Change = vs the prior-year column of the same report. |
| Revenue by service line | `rev_line` | Income split by QuickBooks income account (Bookkeeping, Consulting, Tax, QBO subscription reimbursement). | QuickBooks P&L | Each income line, and its share of total revenue. Change = vs prior-year column. |
| Projected full-year revenue | `rev_fye` | Where the year lands if the current pace holds. | QuickBooks P&L | Revenue for the P&L period ÷ months in the period × 12. Growth track = this projection vs the same projection on prior-year figures. The Canopy 90-day pipeline is shown separately in Growth. |
| YTD vs budget (gap to goal) | `ytd_budget` | Revenue so far against the share of the annual budget that should be earned by now. | QuickBooks P&L, Settings (entered by Peak) | Budget to date = annual budget (Settings) × months in the P&L period ÷ 12. Gap = revenue - budget to date. Also shows % of the full-year budget already earned. |
| Net operating income (NOI) | `noi` | Profit from operations before other income and other expenses (guaranteed payments, interest). | QuickBooks P&L | “Net Operating Income” line of the P&L. |
| NOI margin | `noi_pct` | Share of revenue kept as operating profit. | QuickBooks P&L | NOI ÷ total revenue. Change shown in percentage points vs prior year. |
| Net income | `net_income` | Bottom line after other expenses such as partner guaranteed payments and interest. | QuickBooks P&L | “Net Income” line of the P&L. |
| Payroll % of revenue | `payroll_pct` | How much of revenue goes to people costs. | QuickBooks P&L | “Total for Payroll & benefits” ÷ total revenue. |
| Expenses as % of income | `exp_pct` | Each major expense category as a share of revenue. | QuickBooks P&L | Expense line ÷ total revenue. “Other” = total expenses minus the categories listed. |
| Revenue per team member | `rev_head` | Revenue generated per person. | QuickBooks P&L, Settings (entered by Peak) | Revenue for the P&L period ÷ headcount (Settings). Sub-line: projected full-year revenue ÷ headcount. |

### Growth

| KPI | Tile id | What it tells you | Source | How it is calculated |
|---|---|---|---|---|
| Active clients / prospects | `active_clients` | Size of the client book in Canopy. | Canopy (live) | Canopy client records of type Client (active) and type Prospect. Business vs individual uses Canopy’s business flag. |
| Engagement letters signed | `eng_letters` | Signed engagement letters vs the monthly goal. | Canopy (live), Settings (entered by Peak) | Canopy tasks with “Engagement” in the name that are eSign requests in Complete status. Canopy’s task list returns all-time completions, not just this month. Goal is set in Settings. |
| Client dashboards (tagged in Canopy) | `dashboards` | Clients who receive a KPI dashboard from Peak. | Canopy (live) | Active Canopy clients carrying the “Dashboard” tag. Canopy only returns tags on each client’s own record, so Peak’s n8n reads all client records four times a day. |
| Projected revenue · next 90 days | `pipeline` | Revenue the prospect list would add over 90 days if every prospect converted (an upper bound, useful for hiring timing). | Canopy (live) | Prospects × average revenue per client in the last full month × 3. |
| Networking / prospect meetings | `networking` | Business development meetings held vs goal. | Settings (entered by Peak) | Monthly count entered in Settings vs the monthly goal in Settings. Can move to a calendar feed later. |
| Profit cents | `profit_cents` | Peak’s own measure; the definition is entered by Peak in Settings. | Settings (entered by Peak) | Monthly figure entered in Settings vs the monthly goal in Settings. |

### Billing & AR

| KPI | Tile id | What it tells you | Source | How it is calculated |
|---|---|---|---|---|
| Total billed | `billed` | Everything invoiced through Canopy (Canopy billing started September 2026). | Canopy (live) | Sum of non-draft Canopy invoice totals. |
| Collected | `collected` | Cash received against Canopy invoices. | Canopy (live) | Sum of payments applied to non-draft invoices. % = collected ÷ billed. |
| Open AR | `open_ar` | Amount clients still owe. | Canopy (live) | Sum of open invoice balances. Status counts show how many invoices are sent (unpaid) vs paid. |
| AR aging | `ar_aging` | How late the money owed is. | Canopy (live) | Open balances grouped by days past the invoice due date: current, 1-30, 31-60, 61-90, 90+. Counted at the time of the last Canopy sync. |
| Average days to pay | `days_to_pay` | How quickly clients pay. | Canopy (live) | Average of (paid date - invoice date) across paid invoices. |
| Unpaid invoices not opened in Canopy | `unviewed` | Open invoices with no “viewed” timestamp in Canopy. | Canopy (live) | Count and balance of open invoices where Canopy has no viewed date. Invoices also sync to QuickBooks, so a client who opens or pays in QuickBooks will not show as viewed here. |
| Average revenue per client | `rev_client` | Average billed per client in a month vs the monthly target. | Canopy (live), Settings (entered by Peak) | Last full invoice month: total billed ÷ distinct clients billed that month. Target set in Settings (default $1,000). |
| Top 5 client concentration | `top5` | Dependence on the largest clients, by name. | Canopy (live) | Billed revenue of the 5 largest clients ÷ total billed, over every Canopy invoice so far. |
| Revenue by channel / service level | `svc_split` | Billing split by Canopy service item: BK: fixed investment (“Bookkeeping - Flat Rate”), other BK, Consulting, QBO reimbursement. | Canopy (live) | Sum of the visible invoice lines by Canopy service item, over every Canopy invoice so far (the date range is shown on each tile and chart). Hidden time-entry lines are left out, so the total equals Total billed. Tax is not a Canopy service item, so it appears only in the QuickBooks figures. |
| Last month billed / billed by month | `month_svc` | What a full month of billing looks like, by service level. | Canopy (live) | Visible invoice lines grouped by invoice month and service level. A projection of the current month by time (excluding Peak’s own record and flat-rate clients) needs the time logged this month, which comes with the Time/WIP export. |
| Revenue per invoice / per client, trended | `rpi_trend` | Whether average invoice and client value is rising. | Canopy (live) | Per invoice month: total billed ÷ invoices, and total billed ÷ distinct clients. |
| Billed by invoice owner | `by_owner` | Billing credited to each team member. | Canopy (live) | Sum of invoice totals by the Canopy invoice owner. Invoices with no owner show as “Firm / Unassigned”, so this is only as complete as owner assignment in Canopy. |

### Time & WIP

| KPI | Tile id | What it tells you | Source | How it is calculated |
|---|---|---|---|---|
| Billed hours | `billed_hours` | Hours of staff time that went onto invoices. | Canopy (live) | Canopy attaches the time entries behind each invoice as hidden lines. This sums their hours by the month the time was logged, per person. Time not yet invoiced is not included. |
| EBH billed hours | `ebh_time` | Partner EBH’s hours that went onto invoices. | Canopy (live) | Hidden time-entry lines on Canopy invoices where the person is partner EBH (matched by `partnerHoursMatch` in `site/config.js`), by month logged. |
| Realization: billed vs time value | `flat_margin` | Whether clients are billed for the time they take (flat-rate check, by client). | Canopy (live) | Billed amount ÷ (hours on the invoice × each person’s standard rate in Canopy), for invoices that carry time entries. Under 100% means billed below the time value. |
| Unbilled WIP | `wip` | Work done but not yet invoiced. | Time/WIP export (pending) | Pending: needs the Canopy Time/WIP export, because unbilled time is not on any invoice yet. |
| Team utilization | `utilization` | Billable time vs total time, excluding Peak Admin. | Time/WIP export (pending) | Pending: needs total hours including non-billable Peak Admin time, which is only in the Time/WIP export. |

## Settings fields

| Field | Meaning | Default |
|---|---|---|
| Annual revenue budget | Fiscal-year revenue target. Drives YTD vs budget. | not set |
| Fiscal year | Year the budget applies to. | 2026 |
| Team headcount | People producing billable work. Drives revenue per team member. | not set |
| Revenue per client target | Monthly benchmark for average revenue per client. | $1,000 |
| Engagement letters per month (goal) | Monthly goal. | 3 |
| Client dashboards per month (goal) | Monthly goal. | 2 |
| Networking / prospect meetings per month (goal) | Monthly goal. | not set |
| Profit cents per month (goal) | Monthly goal. | not set |
| Monthly actuals: networking meetings, profit cents | Entered by hand per month (YYYY-MM). Up to 36 months kept. | none |
| Profit cents definition | Peak's own wording (max 500 characters), shown on the Profit cents tile. | blank |

A blank field means "not set" and the matching tile stays a labelled placeholder. Saving needs the edit code; wrong codes are rejected. The code itself is never written in this repository.

## Notes and caveats

- Canopy billing started in September 2026, so Canopy figures (billed, collected, AR, service level, billed time) cover September 2026 onward. QuickBooks figures cover whatever period the uploaded P&L covers.
- Engagement letters are all-time completed eSign tasks (Canopy's task list does not filter by month), compared against a monthly goal.
- "Unpaid, not opened in Canopy" can overstate: invoices also sync to QuickBooks, and a client who opens or pays there will not show as viewed in Canopy.
- "Billed by invoice owner" is only as complete as owner assignment on Canopy invoices; unassigned invoices show as "Firm / Unassigned".
- Tax is not a Canopy service item, so tax revenue appears only in the QuickBooks figures.
- Since October 2026 Canopy invoices carry hidden time-entry lines. Service-line totals skip them (they had overstated Bookkeeping and Consulting); billed hours and realization are built from them.
- Average revenue per client and the 90-day pipeline use the last full invoice month, not a multi-month cumulative figure.
- The 90-day projected revenue is an upper bound (it assumes every prospect converts).
- "BK: fixed investment" reads $0 while bookkeeping clients are billed to the plain "Bookkeeping" item rather than "Bookkeeping - Flat Rate".

## Open with Peak

1. Annual revenue budget (unlocks YTD vs budget).
2. Team headcount and who counts (unlocks revenue per team member).
3. Networking meetings: monthly goal, what counts, and whose calendar (Peak is on Microsoft 365, so a calendar feed needs an Outlook sign-in in Peak's n8n and an agreed title keyword).
4. Profit cents: definition, monthly goal, who enters it.
5. Flat-rate bookkeeping: bill to the flat-rate item, or say which tag marks flat-rate clients.
6. Time/WIP: one sample export from Canopy Time & WIP (or Clockify), and which tracker is the source of truth.
7. Confirm the default monthly goals (engagement letters 3, dashboards 2, revenue per client $1,000).
8. Optional: assign owners on Canopy invoices for per-person billing.
9. Drop a current QuickBooks P&L so the QuickBooks side is up to date.
