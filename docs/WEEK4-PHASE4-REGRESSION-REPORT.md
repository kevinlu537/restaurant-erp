# Week 4 Phase 4 Regression Report

Date: November 20, 2026. Recommendation: **READY FOR PHASE 5 PLANNING**.

Findings: BLOCKER 0, MAJOR 0, MINOR 0, INFORMATIONAL 3. No application corrections were required. This recommendation permits discussion of deployment prerequisites only; it does not authorize deployment or acceptance testing.

## A. Scope and environment

Repository: C:/Users/31246/Desktop/restaurant-erp. Entry point remains week2.html; English-only interface preserved. Initial status contained the existing Week 4 modified week2.html/week2.css/week2.js and untracked docs/, tests/, week4-analytics.js and supabase/.temp/. No unrelated modifications were overwritten.

Reviewed actual frontend diff and current analytics module, rendering, source loaders, session clearing, threshold helpers, write/event-handler suffix; both HTML/CSS fixes; all 23 starting tests; four earlier Week 4 documents; relevant handler.ts, handler_test.ts, deno.json, config.toml and migrations 002/004/006/007. No unrelated historical audit was repeated.

Phase 4 changed only tests/week4-analytics.test.cjs (seven appended tests) and this new docs/WEEK4-PHASE4-REGRESSION-REPORT.md. All pre-existing test scenarios remain. Application source and earlier reports remain unchanged. A before/after SHA-256 comparison of 39 existing tracked/source/document/temp files found zero changes; it included both existing .temp files, backend/config and analytics module. The test file was intentionally outside this unchanged-file set.

Evidence terminology: MOCK PASS means local synthetic tests or explicitly identified source/static checks; LIVE PASS and BROWSER PASS require actual respective execution. Neither was performed.

## B. Analytics correctness and integrity

All six metrics remain CONDITIONAL on complete data and the single-demo source boundary.

| Area | Evidence and result |
| --- | --- |
| Active ingredients | MOCK PASS: valid active-view rows count, empty snapshot is zero, duplicate IDs invalidate totals. Inactive exclusion verified in SQL source WHERE i.is_active (004:71); actual database filtering is NOT TESTED. |
| Low stock | MOCK PASS: exact BigInt comparison at zero, equality and below threshold; browser-local override beats defaults, explicit null disables, invalid settings fall back with notice. No cross-device consistency claim. |
| Waste | MOCK PASS: only WASTE rows, created_at converted to UTC dates, inclusive today-minus-29 through today; offset/leap/month boundaries covered. Missing reasons are defensive Unspecified in calculator; actual existing validator rejects malformed WASTE reasons per documented schema. |
| Reconciliation and identity | MOCK PASS: reason and ingredient counts reconcile to the same waste population. Group by exact name plus unit because history lacks stable IDs. Historical waste is not filtered through active stock. Inactive history is checked by source predicate and synthetic fixture, not a real deactivation transition. No incompatible quantity sums or financial values. |
| Expiration | MOCK PASS: yesterday/today/+7/+8, unknown and invalid dates, category-total reconciliation. Complete receipt reader rejects invalid non-null dates/missing fields; calculator defensively uses Unknown Date. Includes historical receipt records, never confirmed remaining batches. |
| Completeness | MOCK PASS: multiple pages, 501 receipts, cross-page duplicate stock IDs/history sequences/receipt IDs, empty premature pages, bad content types, missing fields/ranges, changed totals, partial failures and network exceptions all fail closed. Exact counts/contiguous offsets plus duplicate validation prevent tested partial/duplicate totals from being published. |

Stock/history REST reads enforce exact Content-Range and stable totals, bounded page sizes and read limits before validation/publication. Receipt reads enforce stable totals, exact page sizes, strict increasing unique sequences and unique IDs. Zero is displayed only for successful populations; failures show Error or unavailable, not numeric zero. Same-count concurrent database changes cannot always be detected: completeness checks are not a transaction snapshot.

The pure calculator has no storage/network access. Analytics refresh invokes GET balance/history reads and POST action list_receipt_expirations only; the shared Edge route name inventory-write does not make this action a stock mutation. Source review confirms its READ ONLY transaction (handler.ts:134). Database files and ledger semantics were not edited, and no database was contacted. This does not claim verification of production ledger contents.

## C. Frontend reliability

MOCK PASS: source-specific Loading remains through both completion orders; repeat refresh calls share current promises; success/empty/error/unavailable remain distinct. Failed refresh clears numeric data and keeps an explicitly historical last-success timestamp. Explicit refresh recovers from network errors. Late old requests completing after newer successful context reads cannot change values or timestamps.

MOCK PASS: logout/context reset during both loaders; session expiry while stock/history loads; protected receipt 401 clears session, hides dashboard, invalidates all analytics. clearBusinessData increments readGeneration, aborts controllers and clears cached values/timestamps; receipt completion additionally compares token. No polling, auto-write retry or new context authorization was introduced.

There is only one demo restaurant. Tests invoke the existing clear/reset primitive and reseed synthetic contexts; real restaurant switching/membership is NOT TESTED. Every render uses one common Date for both calculation calls, preserving documented UTC boundaries. Source timestamps are assigned after successful complete read validation, retained as last successful history during failures and cleared on session reset; they are not a cross-source snapshot guarantee.

## D. Week 3 targeted regression

| Operation/boundary | Evidence level |
| --- | --- |
| Add Ingredient; Receive; Consume; Waste; Deactivate; Reactivate | MOCK PASS static comparison: unchanged validatedWrite, request payload construction, transaction routing and auth/write handler suffix against HEAD. Existing backend handler and migrations match HEAD. No stock mutation executed. Browser/write acceptance NOT TESTED. |
| UNKNOWN and duplicate write prevention | MOCK PASS source comparison: original unknownWrite/writeBusy/authorizationDenied gates and no-auto-retry behavior unchanged. Real ambiguous write outcomes NOT TESTED. |
| History; Low Stock Alerts; customization | MOCK PASS synthetic existing filter/read/threshold helpers and complete source-validation paths, plus unchanged helper suffix comparison; browser filter and save/reset event interactions NOT TESTED. |
| Expiration recording and display | MOCK PASS source comparison of optional expires_on payload/routing and synthetic complete receipt loader. Real receipt writes NOT TESTED. |
| Login; Logout; demo selection | MOCK PASS static original handler comparison and synthetic session reset/expiry/401 tests. Full sign-in/selection event flow NOT TESTED. |
| Balance and immutable ledger | Existing SQL/view and backend files unchanged; balance arithmetic and INCOMING/CONSUMPTION/WASTE meanings preserved. Database execution and live RLS/ledger contents NOT TESTED. |

The comparison test verifies all code from function updateIngredientOptions() through the frontend end against HEAD, removing only the authorized Phase 2 analytics-refresh binding. This is strong source-regression evidence, not browser execution. Existing SQL and Deno test files were inspected for applicable tests; Deno is not installed (Get-Command returned no command). SQL suites need a database. Neither suite was executed or replaced with an unapproved dependency. No package lint command/dependency manifest is present for this plain frontend.

## E. Security boundary assessment

- Inventory/history: anonymous demo views; frontend readView (week2.js:555) sends publishable key and erp_api profile, not an operator bearer token. SQL 004:79 grants anon SELECT. Login-first UI is not server-side confidentiality.
- Receipts: frontend bearer token to existing protected action; handler verifies approved origin, Auth /user response and exact operator allowlist (handler.ts:42–47), checks restricted database caller and projects approved response fields. config.toml:3 has verify_jwt=true. No write-enable setting was changed; read is separate from write gating.
- RLS: migration 002:115–139 declares FORCE/ENABLE RLS and role policies. Owner-rights demo views and broad internal read policies are not tenant predicates. Static source cannot prove deployed grants, JWT or RLS behavior. Deployed security is NOT TESTED.
- Restaurant separation: frontend demo selection exists; no restaurant predicate or membership mapping is applied to analytics APIs; database-enforced tenant isolation is UNVERIFIED. No localStorage restaurant value is newly trusted. No simulated multi-tenancy added.
- Sensitive data: targeted local frontend scan found zero service-role JWT, sb_secret, service_role assignment or database URI patterns; no credential contents printed. Manual data-flow review found only approved inventory/history/receipt fields, no actor or privileged key added. This scan is bounded evidence, not an exhaustive secret audit.
- Protected analytics remains in memory; only existing thresholds are saved to localStorage (week2.js:269). DOM rendering uses textContent/DOM nodes. Cross-session stale data rejection is MOCK PASS.

## F. Findings

### INFORMATIONAL I1 — Public demo reads and unverified isolation remain

References: week2.js:354, week2.js:555; database/migrations/004_read_only_api.sql:79; handler.ts:47,134.
Evidence: public balance/history reads differ from protected receipt reads; selection alone creates no server membership check. Impact: analytics remains a conditional demonstration, not tenant-private analytics. Recommendation: retain UI/document disclosures; require separately approved security design and live verification before claiming isolation. No restricted correction attempted.

### INFORMATIONAL I2 — Source/snapshot limitations remain

References: week4-analytics.js:9,39,43; week2.js:79,179,640; data contract metric table.
Evidence: separate paginated reads, ingredient name/unit grouping and historical receipt counts. Impact: no guaranteed atomic snapshot, rename-stable history identity, remaining-batch state, cross-device thresholds or verified monetary costing. Recommendation: preserve current qualifications; use separate requirements/API work for unsupported metrics, not invented values.

### INFORMATIONAL I3 — Offline acceptance boundary

Reference: tests/week4-analytics.test.cjs:9; docs/WEEK4-PHASE3-VALIDATION.md, Remaining limits.
Evidence: VM harness uses synthetic fetch/DOM and truncates event registration; SQL/Deno suites not run. Impact: actual UI layout/events, real stock operations and deployed Auth/RLS behavior remain NOT TESTED. Recommendation: plan separate browser/live acceptance with explicit authorization; do not treat this regression result as production approval.

No new BLOCKER, MAJOR or MINOR defect was found in the reviewed scope. The two previously reported MINOR defects are resolved in actual Phase 3 markup/state implementation and covered by tests. No application correction was necessary.

## G. Commands and results

| Command | Exit / result |
| --- | --- |
| node --test tests/week4-analytics.test.cjs (baseline) | 0; MOCK PASS 23/23 |
| node --test tests/week4-analytics.test.cjs (expanded) | 0; MOCK PASS 30/30: existing 23, added 7; failed 0, skipped 0, cancelled 0 |
| node --check week2.js | 0; MOCK PASS, syntax only |
| node --check week4-analytics.js | 0; MOCK PASS, syntax only |
| node --check tests/week4-analytics.test.cjs | 0; MOCK PASS, syntax only |
| git -c safe.directory=C:/Users/31246/Desktop/restaurant-erp diff --check | 0; MOCK PASS; LF/CRLF notices only |
| git -c safe.directory=C:/Users/31246/Desktop/restaurant-erp status --short | 0; initial/final status inspected |
| git -c safe.directory=C:/Users/31246/Desktop/restaurant-erp diff --stat | 0; existing tracked Week 4 frontend changes only |
| git -c safe.directory=C:/Users/31246/Desktop/restaurant-erp diff -- week2.html week2.css | 0; Phase 3 hooks/English UI/scoped layout inspected |
| git -c safe.directory=C:/Users/31246/Desktop/restaurant-erp diff --name-only | 0; tracked changes limited to existing three frontend files |
| Get-Command deno -ErrorAction SilentlyContinue | No executable returned; Deno suite NOT TESTED |

Additional local inline Node fs/crypto checks: before/after hashes for 39 existing files match; zero frontend credential-pattern findings. The appended source comparison test invokes `git -c safe.directory=C:/Users/31246/Desktop/restaurant-erp show HEAD:<file>` for original frontend/backend/migration comparisons. No live networking occurs in these tests. No test failures occurred in Phase 4.

Added cases: cross-page stock/history duplicates; malformed empty/content-type/missing-field pages; receipt cross-page duplicates/premature empty/invalid or absent expiry; network-error recovery and read-action-only requests; old-after-new context completion; receipt 401 session clearing; original Week 3/backend/config source comparison.

LIVE PASS: none. BROWSER PASS: none. Browser/mobile/accessibility, actual operator verification, tenant isolation, database/SQL tests, Deno backend suite, live API and production data integrity acceptance: NOT TESTED. Synthetic inactive labels/SQL predicates are not evidence of a real deactivation workflow. UI labels and controls are inspected statically; no browser automation was used.

## H. Retained limitations

All conditional metric definitions remain intact: UTC fallback rather than verified restaurant timezone, inclusive +7 horizon, browser-local thresholds, public demo endpoints, unverified tenant isolation, non-atomic source reads, name/unit historical grouping, receipt-only expiration counts and absent costing/remaining-batch data. Bounded pagination can reject large/changing datasets; it does not silently substitute an incomplete total. Earlier acceptance reports remain historical evidence only.

## I. Final recommendation

**READY FOR PHASE 5 PLANNING**. Plan remaining acceptance/security prerequisites before requesting any deployment; this is not deployment authorization. No feature, UI redesign or calculation definition was changed in Phase 4.

No deployment, commit, push, migration, production read acceptance, production write, new endpoint/dependency, JWT/RLS/operator/security configuration change occurred. supabase/.temp/ and Git history were preserved. Phase 5, browser acceptance and submission preparation were not started.
