# Gateway Restaurant ERP
The final Week 7 production frontend is [Gateway Restaurant ERP](https://gateway-restaurant-erp.pages.dev/). The backend is the existing Supabase project restaurant-erp-dev, reference fzmnjhjxzscyzposwfmz.
See [Week 7 delivery](week7/README.md) for source, architecture, operations, accepted results and limitations.
Production migration, controlled simulated-count acceptance, general write enablement and the authorized test-ingredient lifecycle cleanup were independently verified. This does not establish broad capacity or final supervisor acceptance.
The final corrected frontend is under week7/web. The original root prototype and historical week2.html application are preserved. Legacy anonymous inventory reads and the old production writer have been retired, so the historical hosted frontend is not the current operational entry point.
The following original README is retained as a historical Week 4 record. Its deployment status, access paths and claims describe that earlier release.
---
# Gateway Company Restaurant ERP — Inventory Management & Analytics

**Week 4 Complete — Deployed & Verified (Demo Scope)**

Reporting period: **November 16–22, 2026**. Theme: Inventory Analytics & Operational Usability.

This internship project for Gateway Company supports restaurant inventory operations, analytics and operational usability. The current delivery adds a read-only analytics dashboard to the existing inventory system. It is validated for its documented demo scope; commercial production readiness, supervisor approval and production-grade multi-tenant security are not established.

## Live Demo and Repository

- [Production application](https://kevinlu537.github.io/restaurant-erp/week2.html)
- [GitHub repository](https://github.com/kevinlu537/restaurant-erp)

`week2.html` is the historical application entry point and now includes the Week 4 functionality. The root `index.html` remains a separate Week 1 browser-storage prototype.

## Inventory Operations

The existing application includes:

- Authentication and login-first workflow, followed by Gateway Demo Restaurant selection.
- Inventory dashboard and Current Stock.
- Add Ingredient, Receive and Consume.
- Inventory History with ingredient filtering.
- Ingredient Deactivation and Reactivation.
- Low Stock Alerts and configurable thresholds.
- Waste Tracking with recorded reasons.
- Receipt Expiration Tracking.

These workflows are implemented; this does not mean every browser write interaction has completed formal acceptance. Week 4 acceptance focused on analytics and read-only verification. Current public frontend configuration enables inventory write controls; actual writes still require existing server authorization. Earlier disabled-write statements belong to the historical Week 2 delivery and must not be treated as current configuration instructions. Do not use production inventory mutations to test the demo without separate authorization.

## Week 4 Analytics

### KPI Cards

| Card | Reporting scope and calculation |
| --- | --- |
| Active Ingredients Count | Current snapshot of unique active ingredients from the complete balance view |
| Low Stock Items Count | Current active stock at or below its effective threshold; exact decimal comparison in matching units; missing thresholds excluded and disclosed |
| Waste Transactions Summary | Confirmed WASTE transaction count over the last 30 UTC calendar days, including today |
| Receipts Expiring Soon | Receipt records with known expiration dates today through seven days ahead, inclusive; excludes earlier expired dates |

Threshold precedence preserves explicit browser-local settings, including disabling a threshold, followed by existing demo defaults. UTC is the reporting fallback because the restaurant timezone is not configured. The expiration window includes today and the following seven dates.

### Visualizations and Reliability

- **Waste by Reason:** transaction counts and shares for the same 30-day waste population.
- **Waste by Ingredient:** transaction counts grouped by exact ingredient name and unit, including inactive ingredient history. Quantities across incompatible units are not summed.
- **Expiration Status Distribution:** all accessible receipt records grouped as Expired, Expiring Soon, Later or Unknown Date. Missing dates are not treated as expired.
- Shared analytics refresh, source-specific last-successful timestamps and independent concurrent loading states.
- Distinct Loading, Empty, Error and Unavailable states; failed requests do not become zero-valued totals or stale current data.
- Stale-response protection, logout/session-related data clearing and responsive desktop/mobile layout with readable numeric labels.

All six documented metrics remain **CONDITIONAL** on complete validated reads and the single-demo data contracts. Charts describe transactions and receipts, not verified remaining batches or monetary loss. See the [Analytics Data Contract](docs/WEEK4-ANALYTICS-DATA-CONTRACT.md) for exact eligibility, pagination, units and boundary rules.

## Architecture and Access Boundaries

**Frontend:** HTML, CSS and vanilla JavaScript served by GitHub Pages. No frontend framework, chart library, package installation or build step is required. `week4-analytics.js` contains pure calculations; `week2.js` integrates existing reads, state management and rendering; `week2.css` supplies analytics styling.

**Backend:** existing Supabase Authentication, PostgreSQL and Edge Functions. Week 4 reused existing contracts and did not deploy new Supabase infrastructure.

**Existing security mechanisms:** Authentication, JWT verification, PostgreSQL Row-Level Security and operator authorization. Inventory writes use the existing Edge Function with server-side Auth/operator checks and restricted database access; UNKNOWN outcomes require read-only reconciliation and operator review before resubmission, never automatic retry. These mechanisms do not establish independently verified tenant isolation.

Balances and history use existing anonymously readable `erp_api` demo views with public publishable configuration. Login gates presentation, not confidentiality of those endpoints. Receipt expiration reads use the existing JWT/operator/origin-protected `list_receipt_expirations` action and a READ ONLY database transaction. No analytics dataset is persisted in localStorage; existing threshold settings are browser-local.

Keep credentials, session tokens and privileged keys out of frontend code and source delivery. `week2-config.js` contains public configuration only. Frontend flags and CORS do not replace server authorization. See [frontend operations](WEEK2-FRONTEND.md) and [database setup/security](database/README.md) for existing technical guidance; older rollout states in those records are historical, not permission to change the deployed environment.

## Validation and Deployment

| Evidence | Result and scope |
| --- | --- |
| MOCK PASS | Offline regression **30/30**, plus syntax/static/diff checks; synthetic evidence does not prove deployed authorization or browser behavior |
| LIVE PASS | Agent-executed production inventory/history reads, waste reconciliation, CORS, Pages metadata and committed-asset comparisons within the verified scope |
| LIVE PASS | Protected receipt read based on user-supplied manual HTTP/response evidence: HTTP 200, READ envelope and one complete response of 11 unique receipt records with required fields/dates; not an independently executed Codex protected request |
| BROWSER PASS | **User-reported 10/10** final Week 4 production checks covering the four cards, three charts, refresh, desktop/mobile layout and logout/data clearing |
| NOT TESTED | Arbitrary live multi-page/error/empty cases, exhaustive authorization failures, real tenant isolation and new production inventory-write acceptance; SQL/Deno suites were not executed in Week 4 validation |

The 11-record receipt response verifies that observed complete page, not arbitrary multi-page production behavior. Earlier NOT TESTED and blocked records remain historical; later acceptance is documented with its source rather than retroactively rewriting earlier tests.

GitHub Pages publication succeeded from the user-confirmed `main / root` source:

- Deployed commit: `d9ca6cceb7786ae85ba6876fc719d71a6bbf691d`.
- [Successful Pages workflow run 44753159861](https://github.com/kevinlu537/restaurant-erp/actions/runs/44753159861).
- Frontend-only change: `week2.html`, `week2.css`, `week2.js`, `week4-analytics.js`.

No Supabase deployment, database migration, production inventory write or security configuration change occurred during the Week 4 frontend release. Final documentation remains local for review unless separately committed; it was not included in the four-file deployment commit.

## Known Limitations

- True multi-restaurant database isolation remains unverified; demo restaurant selection does not prove membership or tenant enforcement.
- Some demo inventory/history read endpoints allow anonymous access.
- Analytics snapshots are not guaranteed to be atomic across API requests or pages.
- Low-stock thresholds are primarily browser-local and may differ by device.
- Expiration metrics count receipt records, including historical receipts, not verified remaining stock batches or FIFO depletion.
- Monetary waste loss is unavailable without reliable purchase-price and costing data.
- UTC fallback, bounded read limits and ingredient name/unit grouping constrain interpretation; stable historical ingredient IDs are absent from the history interface.
- This is a validated demo-scope ERP analytics implementation, not an established production-grade multi-tenant ERP.

No measured waste reduction, profit increase or financial saving is claimed. Acceptance does not resolve these limitations.

## Documentation

- [Week 4 Final Submission](WEEK4-SUBMISSION.md)
- [Week 4 Analytics Data Contract](docs/WEEK4-ANALYTICS-DATA-CONTRACT.md)
- [Week 4 Final Evidence Index](docs/WEEK4-FINAL-EVIDENCE-INDEX.md)
- [Week 4 Deployment Report](docs/WEEK4-PHASE5B-DEPLOYMENT-REPORT.md)
- [Original requirements and prototype evidence](REQUIREMENTS.md)
- [Frontend operations and historical acceptance](WEEK2-FRONTEND.md)
- [Database setup, migrations and security guidance](database/README.md)
- [Project working rules](AGENTS.md)

## Development History

### Week 1 — Independent Inventory Prototype

The [Week 1 demonstration](https://kevinlu537.github.io/restaurant-erp/) uses `index.html`, `styles.css` and `app.js`, with independent `restaurantInventory.v1` browser data. It began with Beef in kg, zero stock and no transactions; supported receipt/consumption, exact integer-hundredth validation, history, responsive labels and localStorage persistence. User-reported browser acceptance is recorded in [REQUIREMENTS.md](REQUIREMENTS.md); the reported test balance was not seeded production data.

For the original local prototype, keep those three files together and open `index.html` in a modern browser with JavaScript/localStorage enabled. Local-file storage behavior varies. Invalid/unavailable saved data is preserved and transactions are disabled rather than silently overwritten. Clearing storage can remove prototype data; cross-tab writes are not guaranteed safe. Week 1's no-backend, single-ingredient and no-authentication limitations apply only to that prototype, not the current Week 4 application.

### Week 2 — Supabase Inventory MVP

Week 2 introduced Supabase reads, operator authentication and controlled inventory forms at the historical `week2.html` route. Its November 8, 2026 delivery record described disabled public write flags, a bounded write demonstration and earlier mock/live checks. Those configuration states and record counts are historical; they are not the current write-state policy, current inventory values or Week 4 acceptance totals. The prior statement that dashboards were deferred is superseded by the Week 4 delivery.

[WEEK2-FRONTEND.md](WEEK2-FRONTEND.md) preserves reproduction, dependency/runtime, restricted credentials, CORS/Auth, earlier acceptance and deployment guidance. [database/README.md](database/README.md) preserves schema/security and separately approved development-target setup guidance. Do not rerun migrations or seed against the populated project, infer authorization from older commands or deploy backend infrastructure merely to reproduce the frontend. Use a static HTTP server for current local frontend review; localhost is not assumed an approved operator origin.

### Week 3 — Operational Inventory Extensions

[WEEK3-SUBMISSION.md](WEEK3-SUBMISSION.md) records reactivation, configurable thresholds, waste and receipt expiration tracking, as well as its then-local status and migration drafts. Those pending-deployment labels describe that document's stage. Later reported production compatibility, successful frontend publication and final Week 4 acceptance are consolidated in the current [evidence index](docs/WEEK4-FINAL-EVIDENCE-INDEX.md). Do not read old draft labels as a current instruction to apply migrations or as proof of deployed database configuration.

Earlier technical test counts and test-harness availability are not interchangeable with the current 30-test analytics suite. Historical write demonstrations do not establish formal acceptance of every current browser mutation. AI invoice extraction and forecasting remain longer-term directions; they were not delivered as part of Week 4.

## Week 5 Outlook

Proposed priorities, subject to separate approval:

- Validate business priorities and acceptance requirements with the supervisor.
- Review tenant isolation and data-access boundaries, including anonymous demo exposure.
- Evaluate persistent/shared threshold configuration.
- Evaluate receipt batch tracking and inventory costing requirements before related analytics.

These are recommendations, not implemented features or an authorization to begin development.
