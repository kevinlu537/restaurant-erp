# Week 4 Phase 5A.2 Live Compatibility and Publication Preparation

Date: November 20, 2026. Recommendation: **READY WITH CONDITIONS**.

No demonstrated critical incompatibility was found. Four local frontend files are prepared, but protected receipt compatibility and functional browser/rollback acceptance remain unverified. Final publication approval should await those material conditions, or an explicitly reviewed change in release scope. No backend deployment is currently shown necessary; absence of protected-read evidence is not evidence that it needs deploying.

## 1. Publishing configuration and Git state

User-reported manually verified settings: Deploy from a branch, main, / (root); Pages build and deployment; HTTPS enabled. Accepted as manual user evidence, not an independently executed authenticated GitHub API check or independently inspected screenshot. The Phase 5A.1 report now has a dated addendum; earlier evidence is preserved.

LIVE PASS (read-only GitHub metadata): current main remains 309f7fef01557b474fb19d99b964b62df8af664e; latest returned github-pages deployment remains 7766545705, ref main, same SHA. Earlier successful run/status evidence remains recorded in Phase 5A/5A.1; this task did not requery the run status. No configuration was changed.

Local main/HEAD matches that SHA. Existing tracked changes remain week2.html/week2.css/week2.js, with new week4-analytics.js and prior untracked tests/docs. No staging or unrelated changes were introduced. Only documentation changed in this task: the Phase 5A.1 addendum and this new report.

## 2. Actual production requests and safe results

Existing legitimate public publishable key was read from local week2-config.js in memory. No JWT/operator credentials were available in the task context; no credential extraction/login attempt occurred. Keys, headers, records and raw responses were not logged. Network-restricted sandbox attempts failed before successful HTTP verification; the same read-only checks were then run with authorized network escalation. These are safe read retries, not ambiguous inventory retries.

| Endpoint / method | Authentication class | Actual result |
| --- | --- | --- |
| /rest/v1/inventory_balances GET | Existing public publishable key, erp_api profile, no operator bearer token | LIVE PASS: HTTP 200 JSON; complete 9 rows in one page, exact Content-Range accepted. All expected fields present. |
| /rest/v1/inventory_history GET | Same public demo access | LIVE PASS: HTTP 200 JSON; complete 21 rows in one page, exact Content-Range accepted; required waste_reason/created_at fields present. |
| Both REST endpoints OPTIONS | No credentials; browser-origin/header preflight only | LIVE PASS: HTTP 200; Allow-Origin *, requested apikey/accept-profile/prefer headers allowed. Broad advertised methods do not imply RLS/write permission and no write was attempted. |
| /functions/v1/inventory-write OPTIONS | No JWT; preflight only | LIVE PASS: HTTP 204; Allow-Origin https://kevinlu537.github.io; methods POST, OPTIONS; headers authorization, apikey, content-type allowed. Does not establish authenticated read compatibility. |
| /functions/v1/inventory-write POST action list_receipt_expirations | Requires authorized operator JWT, approved origin, exact allowlist | NOT TESTED: no operator session available. No POST to this route was sent. |
| Five deployed frontend URLs GET | Public Pages static access | LIVE PASS: HTTP 200 for week2.html, styles.css, week2.css, week2-config.js, week2.js; expected HTML/CSS/JavaScript MIME types; content matches rollback commit after CRLF normalization. |

Supabase origin: https://fzmnjhjxzscyzposwfmz.supabase.co. REST requests used the exact Phase 5A.1 queries: select=ingredient_id,ingredient_name,category,unit_code,current_balance/order=ingredient_id.asc/limit=500/offset=0 for balances; select=*/order=ledger_sequence.asc/limit=500/offset=0 for history. Headers: approved public key, Accept-Profile erp_api, Accept application/json, Prefer count=exact, Origin https://kevinlu537.github.io. Query strings were encoded using URLSearchParams. No guessed endpoint was used.

## 3. Schema, calculations and completeness

The local lossless decodeExactJson and existing validate functions were evaluated in a temporary in-memory VM against the live responses. No production rows were saved. LIVE PASS: combined inventory/history frontend schema validation, positive unique ledger sequences, unique balance IDs and expected transaction/reason semantics. Public interface fields observed:

- Balances: ingredient_id, ingredient_name, category, unit_code, current_balance.
- History: ledger_sequence, ingredient_name, transaction_type, quantity, unit_code, transaction_date, created_at, waste_reason.

LIVE PASS: actual history is accepted by week4-analytics.js with a single UTC reference date; Waste by Reason counts and Waste by Ingredient counts each reconcile to the same counted WASTE population. No quantities across units or monetary loss were calculated. Counts were processed in memory; ingredient names/details were suppressed.

| UI output | Current evidence |
| --- | --- |
| Active Ingredients | LIVE PASS for complete source/schema and uniqueness; actual browser card count/active business state NOT TESTED. No live table-policy inspection was attempted. |
| Low Stock Items | LIVE PASS source availability; MOCK PASS existing exact comparison/precedence. Actual user's browser-local overrides and rendered low-stock count NOT TESTED. |
| Waste Transactions | LIVE PASS complete history plus existing timestamp/window calculator compatibility. Browser display NOT TESTED. |
| Waste by Reason / Waste by Ingredient | LIVE PASS same-population reconciliation with existing calculator; browser bars/labels NOT TESTED. |
| Receipts Expiring Soon / Expiration Status | NOT TESTED live: operator-protected POST not executed. Existing synthetic calculation/page validation remains MOCK PASS only. |

Each REST source used a single 20-second overall timeout, <=100 pages/50,000 rows and <=500 rows/page, stable exact totals, contiguous ranges and duplicate validation. Here both totals completed on page one; live second-page/cross-page behavior is NOT TESTED, with MOCK PASS from existing multi-page fixtures. Partial/error/empty live states were not manufactured. Naturally observed responses were successful and nonempty; error/empty semantics remain MOCK PASS, not LIVE PASS. Snapshots are separate reads, not an atomic database transaction.

## 4. Protected POST read authorization boundary

Local handler inspection establishes list_receipt_expirations as the approved read action: exact field validation, Auth verification/operator allowlist, restricted caller check, SELECT of the private reader inside BEGIN ... READ ONLY, projected receipt fields, no mutation SQL and no UNKNOWN retry. Local receipt function reads INCOMING records only. This makes the specified action eligible for the user's controlled read-only scope; no inventory action is authorized by that classification.

However, this source inspection does not prove deployed implementation/permissions. With no legitimate operator JWT available, the task followed the explicit fallback: anonymous demo tests only, protected read NOT TESTED. The live OPTIONS handler returns before authentication; its success cannot prove the deployed 007 reader or read transaction works. No service-role key, missing-auth probe or bypass was used.

Remaining verification: obtain the existing approved operator session through an authorized secure session flow (never paste a token into reports), then execute only the exact read POST with offset 0 and subsequent 500-step pages if required, as specified in Phase 5A.1. Confirm ok=true/outcome=READ, total string, all receipt row fields, duplicate/date/unit checks and expiration reconciliation. Existing read-only scope covers this action after legitimate authorization is available; no new approval for ordinary reads is needed. Any credential/session acquisition or backend/security change outside existing access remains separately scoped. Do not ask for or use a privileged key.

## 5. CORS and assets

LIVE PASS: REST GET responses include permitted origin and expose Content-Range; preflights accept actual requested headers. Edge preflight permits exact project-site origin and auth/content headers. This supports browser integration but is not BROWSER PASS: real browser session/token/origin handling remains NOT TESTED.

Current HTML references styles.css, week2.css, week2-config.js, week4-analytics.js and week2.js relatively, so /restaurant-erp/ resolves them at the project root. Four-file change allowlist remains week2.html, week2.css, week2.js, week4-analytics.js; existing styles.css/config must remain. No extra generated assets or build needed. The deployed older HTML does not reference week4-analytics.js, so absence of this not-yet-published new asset is not a present production incompatibility. It must be included in the future four-file release.

The existing five deployed assets match the prior committed baseline after line-ending normalization and have correct MIME types. Public config matches the baseline, avoiding a detected stale/outdated project URL discrepancy. Fixed filenames still leave a cross-revision browser/CDN cache risk; only actual served current assets were checked, not mixed cached future versions. No localhost/absolute Windows reference or new frontend privileged credential was introduced. No browser automation was used.

## 6. Local corrections and offline validation

No frontend defect requiring a local correction was found; no application source changed. Original Week 3 request/UNKNOWN semantics remain unchanged.

Executed commands:

- node --test tests/week4-analytics.test.cjs: exit 0, MOCK PASS 30/30, zero failures/skips/cancellations.
- node --check week2.js; node --check week4-analytics.js; node --check tests/week4-analytics.test.cjs: exit 0, MOCK PASS syntax.
- git -c safe.directory=C:/Users/31246/Desktop/restaurant-erp diff --check: exit 0, MOCK PASS whitespace; LF/CRLF notices only.
- Inline Node local credential-pattern check: MOCK PASS for sb_secret/database URI patterns; values suppressed. Bounded scan is not an exhaustive secret audit.
- Inline Node fetch/VM scripts: actual LIVE PASS items above; all methods limited to GET or OPTIONS. Production row values not printed/persisted. No protected POST or stock operation was executed.
- Git status/revision/remote inspected. Runtime and .temp file hashes compared against previously recorded local baseline to confirm preservation.

## 7. Updated risk assessment

No new BLOCKER. Original counts retained: MAJOR 2 (partially resolved), MINOR 1, INFORMATIONAL 2.

| Original risk | Current status |
| --- | --- |
| R1 MAJOR publication source and functional rollback baseline | Publishing-source subcondition RESOLVED BY USER MANUAL CONFIRMATION; current main/deployment and served baseline assets LIVE PASS. Functional browser baseline remains NOT TESTED; original composite risk not fully resolved or downgraded. |
| R2 MAJOR production API compatibility | Anonymous balances/history schema, completeness, calculator compatibility and CORS LIVE PASS. Protected receipt data/read authorization NOT TESTED. Composite risk still conditional; no backend incompatibility has been demonstrated. |
| R3 MINOR cache mixing | Correct currently served baseline assets/MIME verified. Future cross-revision cache/browser behavior remains unverified; risk retained. |
| R4 INFORMATIONAL conditional demo boundaries | Public/protected distinction confirmed in observed responses/preflight and local source; real tenant isolation still UNVERIFIED, not probed. UTC, browser thresholds, non-atomic reads, name/unit grouping, receipt-only and absent costing limitations retained. |
| R5 INFORMATIONAL dirty workspace / enabled operations | Narrow release allowlist remains necessary; tests/docs/.temp must not be accidentally staged. No write-control/config change or production mutation occurred. |

No Supabase deployment, migration, RLS/JWT/operator change is indicated by successful anonymous compatibility results. If future receipt test demonstrates an unavailable function or schema, document that specific failure and request only the exact backend correction; do not redeploy speculatively.

## 8. Rollback readiness

Candidate revision remains 309f7fef01557b474fb19d99b964b62df8af664e. Prior successful deployment evidence plus this task's LIVE PASS five-asset content comparison establish static publication/restoration coherence. Anonymous reads are healthy, but full functionally known-good browser/session/receipt behavior is NOT TESTED. No rollback executed.

For an approved isolated four-file release commit, record its SHA and parent. In a clean publishing checkout, inspect intervening changes, then after rollback authorization use git revert --no-edit <exact-release-SHA>, inspect resulting four-file diff and push normally. On conflicts stop; no force/reset/cleanup. Reverting the new module addition together with the HTML reference restores the old frontend. This changes no production inventory ledger or database content; backend faults require separate investigation. Preserve current records, never replay writes to test recovery.

## 9. Exact proposed publication procedure — NOT EXECUTED

Use the Phase 5A clean-checkout procedure, now with user-confirmed main/root. Resolve protected-read and functional baseline conditions first. Refresh remote main metadata and compare to approved baseline. Use a new, nonexistent release directory; do not copy the entire dirty workspace. Future shell commands, only after explicit commit/push/deployment authorization:

```powershell
$sourcePath = 'C:\Users\31246\Desktop\restaurant-erp'
$releasePath = 'C:\Users\31246\Desktop\restaurant-erp-week4-release'
# STOP if releasePath exists; do not overwrite/clean it.
git clone --branch main https://github.com/kevinlu537/restaurant-erp.git $releasePath
Set-Location -LiteralPath $releasePath
git status --short
git rev-parse HEAD
# STOP if baseline differs; review intervening changes first.
foreach ($file in @('week2.html','week2.css','week2.js','week4-analytics.js')) {
  Copy-Item -LiteralPath (Join-Path $sourcePath $file) -Destination (Join-Path $releasePath $file)
}
node --check week2.js
node --check week4-analytics.js
git diff --check
git add -- week2.html week2.css week2.js week4-analytics.js
git diff --cached --name-only
git diff --cached --check
git diff --cached
# Final approval must cover exactly these files/content and rollback evidence.
git commit -m "Add Week 4 inventory analytics dashboard"
git rev-parse HEAD
# Recheck remote tip; stop on divergence, never force.
git push origin main
```

Copy equality, staged allowlist and committed-byte asset hashes must be recorded. Original workspace runs the 30 offline tests; do not add tests/docs/backend/config to the runtime release commit. The main push is expected to trigger the GitHub-generated Pages build and deployment, not a Supabase deployment. A successful push/run is only publication evidence. Verify intended SHA and all served assets before read-only browser acceptance. These commands were prepared, not executed.

Post-publication browser plan (separate explicit scope): approved login/demo selection, four cards/three charts against authorized complete populations and browser threshold context; source-specific loading/refresh; logout/session clearing; desktop/mobile/keyboard labels; existing stock/history/alert/expiration/operation screens without submitting forms. No threshold save or inventory write to manufacture test data. Record BROWSER PASS only for real executed interactions. Stop for any backend or permission issue; never automatically repair security.

## 10. Final gate

READY WITH CONDITIONS. Local four-file implementation and anonymous backend compatibility are prepared; protected receipt read and functional browser baseline still prevent unconditional deployment approval. No Pages setting change is outstanding based on the accepted manual evidence; post-deployment cache/browser acceptance remains required. The task stops before publication.

No commit, push, Pages/Edge deployment, migration, production write, security/configuration change, dependency installation or application source edit occurred. No production token was used or exposed. supabase/.temp/ was preserved. Documentation changes only: Phase 5A.1 addendum and this Phase 5A.2 report.
