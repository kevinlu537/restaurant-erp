# Week 4 Submission — Gateway Company Restaurant ERP

**WEEK 4 COMPLETE — SUBMISSION MATERIALS READY FOR REVIEW**

Application status: **DEPLOYED — VERIFIED**, within the documented demo scope, including user-reported production browser acceptance. This does not establish supervisor approval or production-grade multi-tenant readiness.

## 1. Project Overview

Company: Gateway Company. Position: AI-Data Analyst Intern. Project: Restaurant ERP Inventory Management System. Reporting period: November 16–22, 2026; evidence consolidated November 20, 2026. Theme: **Inventory Analytics & Operational Usability**.

Week 4 extended the existing inventory application with read-only analytics and clearer dashboard behavior. It preserved the Week 3 inventory workflows and existing Supabase infrastructure. It did not introduce database migrations, new frameworks or a replacement application.

## 2. Executive Summary

Delivered four KPI cards, three visualizations, a shared analytics refresh and clearer loading/empty/error/unavailable states. The dashboard presents current ingredient and low-stock snapshots alongside waste activity and receipt expiration summaries, with reporting boundaries and limitations visible to the operator.

The frontend was published successfully through GitHub Pages. Offline validation reached MOCK PASS 30/30. Agent-executed production read checks and deployment/asset verification passed; protected receipt API evidence and final browser acceptance were supplied manually by the user. No measured financial or operational improvement is claimed.

## 3. Completed Features

- **Four cards:** Active Ingredients, Low Stock Items, Waste Transactions — Last 30 Days, and Receipts Expiring Soon — Next 7 Days.
- **Three visualizations:** Waste by Reason, Waste by Ingredient, and Expiration Status Distribution, with readable numeric labels; reasons also include count shares.
- **Shared refresh:** reuses existing read requests, avoids duplicate equivalent in-flight requests and displays source-specific last-successful timestamps.
- **State reliability:** distinguishes loading, successful empty data, failed requests and unsupported/unavailable metrics. Failed refreshes clear current totals instead of presenting stale values as current or substituting zero.
- **Concurrent/session behavior:** independent loading states prevent overlapping reads from overwriting each other's status. Existing generation/token guards and session/context clearing reject stale results; logout and expiry clear analytics.
- **Presentation:** aligned cards, chart spacing, English number formatting, responsive desktop/mobile styling, contextual UTC periods and explicit browser-threshold/receipt limitations.

Login-first, demo selection, current stock, inventory history, threshold settings and existing inventory operation interfaces were preserved. No real second-restaurant switching or tenant-isolation feature was added.

## 4. Data Sources and Metric Definitions

The [Analytics Data Contract](docs/WEEK4-ANALYTICS-DATA-CONTRACT.md) remains authoritative. All six metrics are **CONDITIONAL** on complete validated reads and the documented single-demo scope, even after successful acceptance.

| Metric | Source | Scope and calculation | Main limitation |
| --- | --- | --- | --- |
| Active Ingredients | erp_api.inventory_balances | Current snapshot; count unique validated active-view ingredient IDs; zero balances included, inactive excluded by source view | Demo scope; not a historical count or verified tenant membership count |
| Low Stock Items | Same balances plus existing threshold helper/settings | Current snapshot; active balance <= effective threshold in matching units using exact decimal comparison. Explicit local override, including null disabling, precedes UUID-bound demo defaults; unconfigured thresholds excluded and disclosed | Browser-local settings may differ by device; invalid storage follows existing fallback/notice behavior |
| Waste Transactions | erp_api.inventory_history | Count committed WASTE rows by created_at UTC date, reference day minus 29 through reference day inclusive; retain inactive ingredient history | Complete valid history required; no mixed-unit quantity or monetary aggregation |
| Receipts Expiring Soon | Existing protected list_receipt_expirations action | Count unique INCOMING receipt records with expiry today through today+7 inclusive, excluding earlier expired dates | Receipt records only; remaining batch quantities not verified |
| Waste by Reason | Same counted waste population | Group stored reasons, count and share; group totals equal Waste Transactions | Current schema/frontend validator expects valid reasons; pure calculator's Unspecified handling is defensive, not a claim malformed live records are accepted |
| Expiration Status Overview | Same complete receipt population | Expired before today; Expiring Soon today..+7; Later after +7; Unknown Date for null. Category totals equal eligible receipt count | Reader rejects malformed non-null dates; calculator defensively classifies invalid dates Unknown |

Waste by Ingredient groups that same waste population by exact ingredient name and unit; history lacks stable ingredient UUIDs. Existing unique-name rules support this demo grouping, but rename-stable historical identity is not guaranteed. No current-active-only join removes historical waste.

A common reference Date is used per rendering. Restaurant timezone is not configured, so UTC is the disclosed fallback. The inclusive expiration horizon covers today and the following seven dates. Reads require complete bounded pagination and reject duplicate/partial results; separate sources are not an atomic snapshot.

## 5. Architecture and Implementation

The existing HTML/CSS/vanilla JavaScript frontend uses week2.html as its production route; the historical filename does not indicate the reporting week. week4-analytics.js contains pure calculation functions; week2.js integrates them with existing read loaders and rendering; week2.css supplies scoped presentation changes. No chart framework or new dependency was added.

Existing backend: Supabase Authentication, PostgreSQL and Edge Functions. Balances/history use existing anonymously accessible demo views with the publishable key. Login gates their UI presentation but does not make those endpoints private. Receipt expiration reads use the existing Edge route's JWT/operator/origin checks and READ ONLY transaction. No service-role credential was added to the frontend and no protected analytics dataset is stored in localStorage; existing threshold settings remain browser-local.

Existing exact stock/threshold helpers are reused. The analytics refresh performs reads only; existing inventory mutations, immutable ledger semantics and UNKNOWN protections were not redesigned. Week 4 did not create or deploy new Supabase infrastructure.

## 6. Testing and Quality Assurance

| Evidence classification | Final result | Source and practical limit |
| --- | --- | --- |
| MOCK PASS | 30/30 offline tests; syntax/static/diff checks passed | Agent-executed Node synthetic/VM tests; calculations, boundaries, thresholds, completeness, errors, concurrency and session invalidation. Not live security or browser execution. |
| LIVE PASS | Inventory/history, waste reconciliation and CORS | Agent-executed read-only production checks. Observed post-publication populations: 9 balance rows and 21 history rows, each one complete page; these are test observations, not permanent dashboard values. |
| LIVE PASS | Protected receipt read | User-reported manual HTTP/response evidence: HTTP 200, ok=true, outcome=READ; total "11", 11 records/unique receipt IDs; required fields and YYYY-MM-DD/null dates. No independent Codex protected POST claimed. |
| LIVE PASS | Pages workflow, deployment and assets | Agent-executed metadata/HTTP checks tied to release SHA; all six runtime resources matched committed content after line-ending normalization. |
| BROWSER PASS | 10/10 final Week 4 checks | User-reported production acceptance supplied for Phase 6; list below. Codex did not independently run browser interaction. |
| NOT TESTED | Arbitrary live multi-page/error/empty populations, exhaustive auth denial cases, real tenant isolation, SQL/Deno suites and new inventory-write acceptance | A complete 11-record receipt response proves that observed page, not all future pagination behavior. Earlier synthetic multi-page checks remain MOCK PASS. |

User-reported browser checks: Active Ingredients; Low Stock Items; Waste Transactions; Receipts Expiring Soon; Waste by Reason; Waste by Ingredient; Expiration Status Distribution; Analytics Refresh; Desktop/Mobile Layout; Logout/Data Clearing. Each was reported BROWSER PASS, total 10/10. No raw browser trace was supplied or invented.

Test growth: Phase 1–2 14 tests; code review 18; Phase 3 23; Phase 4 30. Intermediate NOT TESTED/blocked records accurately describe their stage and remain preserved. Later supplied acceptance closes the demo-scope release evidence, not all security/data limitations.

References: [Phase 1–2 validation](docs/WEEK4-PHASE1-2-VALIDATION.md), [code review](docs/WEEK4-CODE-REVIEW.md), [Phase 3](docs/WEEK4-PHASE3-VALIDATION.md), [Phase 4](docs/WEEK4-PHASE4-REGRESSION-REPORT.md), [deployment report](docs/WEEK4-PHASE5B-DEPLOYMENT-REPORT.md), and [final evidence index](docs/WEEK4-FINAL-EVIDENCE-INDEX.md).

## 7. Deployment

- [GitHub repository](https://github.com/kevinlu537/restaurant-erp).
- [Production application](https://kevinlu537.github.io/restaurant-erp/week2.html).
- Release commit: d9ca6cceb7786ae85ba6876fc719d71a6bbf691d; parent/rollback baseline: 309f7fef01557b474fb19d99b964b62df8af664e.
- [Successful Pages run 44753159861](https://github.com/kevinlu537/restaurant-erp/actions/runs/44753159861); deployment id 7944032950, success November 20, 2026 14:25:14 UTC / 22:25:14 Asia/Shanghai.
- User-confirmed publishing source: main branch, root folder, HTTPS enabled. Only week2.html, week2.css, week2.js and week4-analytics.js were committed/pushed for publication.

No Supabase deployment, migration, production inventory write or security configuration change occurred during Week 4 frontend deployment. No rollback was needed. Final documentation remains local for review and is not part of the four-file publication commit.

## 8. Known Limitations

1. True multi-restaurant database isolation remains unverified; demo selection does not prove server membership/tenant enforcement.
2. Some inventory/history demo reads are anonymous; UI sign-in does not change their exposure.
3. Multiple API reads do not guarantee atomic snapshots; stable totals cannot detect every concurrent same-count change.
4. Low-stock thresholds primarily use browser localStorage and can differ across devices; defaults are demonstrations, not verified production policy.
5. Expiration analytics counts historical receipt records, including records whose quantities may already have been consumed. Remaining batch quantities/FIFO depletion are not verified.
6. Waste monetary loss cannot be calculated reliably without verified purchasing prices and costing data.
7. The delivery is a validated demo-scope ERP analytics implementation, not a fully validated production-grade multi-tenant platform.
8. UTC fallback, bounded read limits, historical name/unit grouping and untested live multi-page/denial edge cases remain documented constraints.

Acceptance did not resolve these limitations. Security/source inspection is not an independent audit of deployed RLS or all authorization behavior.

## 9. Operational Value

The dashboard gives operators a compact view of active inventory, configured low-stock signals, recent waste activity and upcoming receipt expiration dates. Reason/ingredient breakdowns support investigation of recorded waste, while receipt categories highlight dates that may need review. Explicit scopes and unavailable states help operators interpret the information within its limits.

These are visibility and decision-support benefits. No measured waste reduction, profit increase, financial saving or response-time improvement is claimed.

## 10. Next Steps

Proposed Week 5 priorities, subject to separate supervisor/user approval: confirm business and acceptance requirements; assess real restaurant authorization/isolation and public demo exposure; decide whether thresholds should be shared centrally; define receipt-to-remaining-batch and costing data requirements before forecasting or monetary metrics; extend targeted live pagination/security-edge evidence safely. These are recommendations, not implemented work or approved architecture changes.

## 11. Conclusion

Week 4 delivered and published the scoped inventory analytics dashboard and operational UI improvements. The final evidence combines MOCK PASS 30/30, production read/deployment checks and user-reported BROWSER PASS 10/10. The application is DEPLOYED — VERIFIED for the stated demo scope; submission materials are ready for review, with unresolved limitations disclosed. No professor email has been sent and no supervisor approval or submission receipt is claimed.
