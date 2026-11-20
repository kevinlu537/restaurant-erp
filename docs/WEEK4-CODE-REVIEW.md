# Week 4 Focused Code Review

Date: November 17, 2026. Decision: **READY WITH MINOR ISSUES**.

Counts: BLOCKER 0; MAJOR 0; MINOR 2; INFORMATIONAL 2. No application corrections were required or made. Phase 3 may begin as a separately authorized local usability step; this decision is not deployment or live acceptance approval.

## Working tree and scope

Branch main. At review start: modified week2.html, week2.css, week2.js; untracked docs/, tests/, week4-analytics.js and pre-existing supabase/.temp/. These are the existing Week 4 implementation and preserved temporary directory. No unrelated tracked changes were observed. Git commands used command-local safe.directory due to ownership; no Git configuration was modified.

Reviewed week2.html, week2.css, the complete Week 4 diff in week2.js, week4-analytics.js, all 14 original tests and assertions, docs/WEEK4-ANALYTICS-DATA-CONTRACT.md and docs/WEEK4-PHASE1-2-VALIDATION.md. Traced existing threshold/session/refresh helpers and narrowly relevant migrations 002/004/006/007 and inventory-write handler authorization/read transaction; this was not a full Week 3 audit. week2.html remains the entry point. Original Week 4 files: the three modified frontend files plus calculation module, tests and two documents.

Review changes only: tests/week4-analytics.test.cjs (four additional tests and harness storage support), docs/WEEK4-CODE-REVIEW.md (this report). Application source, earlier evidence documents, configuration, backend and migrations were not changed during review.

## Findings

### MINOR M1 — Parallel refresh can replace loading indicators with unavailable

Reference: week2.js:56, week2.js:62, week2.js:96, week2.js:130, week2.js:615.

Evidence: loadNow sets null history/alerts and Loading labels. loadExpirations then calls clearExpirations, which invokes renderAnalytics for every source, replacing pending stock/history Loading labels with Unavailable. Conversely stock completion renders null receipts as Unavailable while their request is still pending. After a receipt failure the card uses the same generic Unavailable label as an unloaded source; the detailed failure explanation remains in the existing expiration section. This follows directly from the shared renderer and independently timed reads; the original suite does not assert intermediate loading labels.

Impact: temporary UI state ambiguity, without an incorrect numeric total or data exposure. Correct final results still render when each source completes. Recommended Phase 3 correction: track source-specific loading/error status and render it centrally rather than setting transient labels outside the renderer. Left unchanged under the instruction to fix only localized BLOCKER/MAJOR defects.

### MINOR M2 — Analytics styles do not match markup

Reference: week2.css:29, week2.css:30; week2.html:45, week2.html:55.

Evidence: .analytics-value and #analytics-section meter exist in CSS, but the section has no analytics-section ID and KPI paragraphs have no analytics-value class. Numeric labels and native meters still exist; the grid and card styles do apply.

Impact: intended KPI emphasis and full-width meter styling are not applied. Recommended Phase 3 correction: bind the existing ID/class selectors to the intended elements and check desktop/mobile layout in a real browser. No visual acceptance was performed. Left unchanged as a minor presentation issue.

### INFORMATIONAL I1 — Demo presentation gating is not restaurant isolation

Reference: week2.js:341, week2.js:542; database/migrations/004_read_only_api.sql:79; week2.html:47; docs/WEEK4-ANALYTICS-DATA-CONTRACT.md:11.

Evidence: existing balance/history requests use publishable-key anonymous views and no restaurant predicate; canReadInventory gates UI through in-memory login, expiry and demo selection. Receipt reads additionally verify the JWT/operator/origin in the existing Edge handler and run a READ ONLY transaction. The UI and contract explicitly disclose this difference.

Impact: conditional demo analytics only, not evidence of tenant-private production analytics. Recommendation: retain these disclosures and require a separate architecture/security task before claiming real restaurant isolation. No change to security configuration is recommended within this review scope.

### INFORMATIONAL I2 — Source semantics and snapshot limits are accurately qualified

Reference: week4-analytics.js:9, week4-analytics.js:39; week2.js:68; docs/WEEK4-ANALYTICS-DATA-CONTRACT.md:15.

Evidence: history lacks ingredient UUID, so grouping uses exact name plus unit, backed by the existing unique normalized ingredient-name constraint. Receipt records include historical consumed receipts and unknown dates. Separate reads/pages do not share an atomic snapshot; stable counts cannot detect all same-count concurrent changes. UTC fallback and per-source timestamps are disclosed.

Impact: results cannot establish remaining stock per batch, monetary loss, rename-stable historical identity or an atomic cross-source snapshot. Recommendation: preserve these limitations and treat future requirements for such metrics as separate contract work. No migration or API change is needed for the current conditional metrics.

## Metric correctness assessment

- A: counts the validated complete active-only balance view. Existing validate rejects duplicate IDs; SQL WHERE i.is_active excludes inactive ingredients. This is source filtering, not a new client activation field.
- B: reuses renderStockAlerts and exact BigInt stockAlert comparisons, including zero and <= threshold. Stored override wins over UUID-bound demo defaults; null explicitly disables; invalid saved storage uses existing fallback plus notice. Missing thresholds are excluded with a Not Configured count. No cross-device consistency is claimed.
- C: counts only committed WASTE ledger rows by created_at converted to UTC dates, reference day minus 29 through today inclusive. Missing/invalid timestamp yields unavailable, not zero. No pending request or failed mutation enters the read population. Empty complete history legitimately gives zero; nonempty legacy history without waste_reason is unavailable.
- E and ingredient chart: group the same counted waste population, with count/denominator shares. Historical waste is not joined to active stock. No quantities across units are summed. Pure calculator handles missing reasons as Unspecified defensively; current server schema and existing frontend validator reject malformed waste rows, a documented distinction.
- D/F: count all complete eligible INCOMING receipt records, deduplicated by ID/sequence in the reader. Expired is before today; Soon is today through today+7 inclusive; Later is after that; null date is Unknown. Eight calendar date labels is the explicitly chosen inclusive horizon. The reader rejects invalid non-null dates; the pure calculator defensively classifies them Unknown. Receipt distribution totals reconcile to the receipt population. No remaining-batch or financial values are invented.
- All six metrics remain CONDITIONAL on complete reads and the documented demo boundary. No metric was reclassified as live-verified.

## Completeness and reporting boundaries

REST readView verifies contiguous Content-Range, exact stable total, page size <=500, max 100 pages/50,000, and generation/abort state. Whole datasets are validated before analytics assignment. Receipt reader verifies exact page lengths, stable total, unique IDs/sequences, increasing sequence and field validity across 500-row pages with the same 50,000 limit. Failed later pages do not publish partial totals. Duplicates invalidate whole reads. Timeouts/unauthorized failures yield unavailable states; no exception is converted to a zero metric.

Every render computes all date-dependent statistics using one reference Date. As different source requests finish, all displayed date-dependent populations are recalculated together; midnight may advance a later rendering consistently. Source timestamps distinguish different fetch times. There is no claim of atomic data refresh, nor background polling. Existing promises share equivalent in-flight requests. See M1 for intermediate UI status ambiguity.

## Authentication and safety

New analytics calculation code performs no network, localStorage or mutations. Rendering uses textContent and DOM nodes, not HTML interpolation of backend data. The analytics refresh invokes only existing read functions, including the explicitly read-only receipt action on the existing Edge route. No privileged credential or service-role value was added.

clearBusinessData increments readGeneration, clears analytics/history/receipts and aborts pending reads. clearSession clears token/context before this reset. Read completion tests generation plus current UI/session validity (and token for receipts), so an old response cannot repopulate a newly selected context. There is only one selectable demo restaurant; tests verify the shared context-reset primitive, not actual multi-restaurant membership. No analytics data is persisted. Existing UNKNOWN handling and write semantics are unchanged in the diff. Protected data visibility remains subject to the pre-existing session timer and gates, not a new authorization system.

## UI and original test evidence

All added static UI strings are English; existing Week 3 sections and management forms remain in week2.html. No synthetic fixtures are wired into production scripts. Cards and charts use the same populations, and chart text includes counts plus reason percentages (rounded independently to one decimal; displayed shares need not sum to exactly 100.0). Empty vs unavailable numeric semantics are distinct. See M1 for loading/error-state usability. Responsive CSS exists; actual layout and accessibility behavior are NOT TESTED in a browser.

Independently reran the original suite before modifying tests: **MOCK PASS 14/14**. Inspected assertions rather than relying on names. Important limits: the harness cuts off code before event registration and initialization; it is not full application startup/browser testing. The inactive test asserts the SQL predicate and an already-active view population rather than executing a database. Its inactive waste label is a fixture name, not a tested activation transition. The original low-stock tests directly exercise stockAlert, not persisted threshold precedence. Original duplicate checks cover the pure calculator, not full-load KPI invalidation. Original session tests reset context but do not reseed a subsequent session. These gaps motivated the additional tests below; no unsupported browser/live claim is made.

## Additional tests and exact commands

Added four focused tests, using existing Node built-ins without dependencies:

1. Stored threshold overrides demo default, explicit null disables, invalid persisted threshold falls back with notice; invokes the actual settings loader and renderer against mocked localStorage.
2. Duplicate balance IDs and history sequences invalidate full-load analytics rather than publishing totals.
3. UTC offset conversion across reporting boundaries and leap-year/month window arithmetic.
4. Logout followed by a newly seeded context: old delayed stock/history or receipt responses cannot overwrite the new metrics.

Commands executed during review:

- `node --test tests/week4-analytics.test.cjs` before additions: **MOCK PASS 14/14**.
- `node --test tests/week4-analytics.test.cjs` after additions: **MOCK PASS 18/18**, no failures, skipped or cancelled tests.
- `node --check week2.js`, `node --check week4-analytics.js`, `node --check tests/week4-analytics.test.cjs`: **MOCK PASS**, local syntax only.
- `git -c safe.directory=C:/Users/31246/Desktop/restaurant-erp diff --check`: **MOCK PASS**, whitespace only.
- `git -c safe.directory=C:/Users/31246/Desktop/restaurant-erp status --short`, `git -c safe.directory=C:/Users/31246/Desktop/restaurant-erp branch --show-current`, and `git -c safe.directory=C:/Users/31246/Desktop/restaurant-erp diff -- week2.js week2.css`: inspected working tree, main branch and changes.

LIVE PASS: none. BROWSER PASS: none. Live APIs, actual database behavior, complete Week 3 write workflows, production deployments, browser visual/mobile/accessibility acceptance and full event wiring: **NOT TESTED**. Existing SQL/Deno suites were not run during this focused local review. Earlier Week 3 reported acceptance remains separate historical evidence. The earlier validation document records the original 14-test run; this report records the expanded 18-test result.

## Final gate

**READY WITH MINOR ISSUES** for separately approved Phase 3 local usability work. No BLOCKER or MAJOR defect found in the reviewed implementation. Retain the conditional analytics boundaries, address M1/M2 during the next approved usability step, and require separate browser/live acceptance before production readiness claims.

No deployment, production mutation, migration, security configuration change, new write permission, dependency installation, commit or remote push occurred during review. supabase/.temp/ was preserved. Phase 3 implementation was not started.
