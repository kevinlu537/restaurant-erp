# Week 4 Phase 5B Deployment Report

Date: November 20, 2026. Current final status: **DEPLOYED — VERIFIED** (updated in Phase 6 using user-reported final browser acceptance). Original publication status: DEPLOYED — PENDING BROWSER ACCEPTANCE.

Production: https://kevinlu537.github.io/restaurant-erp/week2.html

Release commit: **d9ca6cceb7786ae85ba6876fc719d71a6bbf691d**.
Rollback baseline / release parent: **309f7fef01557b474fb19d99b964b62df8af664e**.

## 1. Authorization and preflight

The prior attempt stopped before staging because the protected receipt HTTP contract had not been supplied. The user's explicit resume instruction supplied that evidence and directed publication if no remaining blocker was found. That prior blocked status is superseded by this completed release, not erased as an unreported deployment attempt.

Local branch main, configured origin https://github.com/kevinlu537/restaurant-erp.git. Before staging, local HEAD and freshly queried origin/main both matched the rollback baseline. No remote advancement required reconciliation. Staging area was initially empty. Existing tests/docs and supabase/.temp/ were untracked and excluded throughout.

Pages main/root branch publishing is user-manually-confirmed evidence, not an independently executed settings UI/API check. Prior successful deployment and served baseline asset comparisons remain recorded in Phase 5A.2. Rollback baseline commit is locally available. User reports the prior production browser smoke test BROWSER PASS 7/7: login, demo selection, current stock, history, low stock, expiration and logout. This is user-reported baseline acceptance, not agent browser execution or acceptance of the new Week 4 dashboard.

MOCK PASS local preflight: exact approved files exist, referenced assets are present/relative, no new external build dependency, no privileged-key/database URI pattern introduced in the new scripts, node syntax checks and git diff --check. The staged diff was inspected in full: exactly four files, 197 insertions and 3 deletions. No unrelated source, configuration, migration, docs, test or temp file was staged.

## 2. Protected receipt preflight — supplied production evidence

**LIVE PASS — user-reported**, accepted under the explicit resume instruction:

- HTTP 200 OK, ok=true, outcome=READ.
- result.total="11", result.rows.length=11, 11 unique receipt IDs.
- Required receipt fields present; expiration dates YYYY-MM-DD or null.
- Original quantities and ledger sequences numeric strings.
- Receipt expiration categories reconcile with the existing production UI.

No JWT, operator credentials, headers or full record identifiers were copied to this report. Codex did not independently issue the protected POST or obtain a session. This evidence is distinct from earlier agent-executed anonymous API/CORS checks.

MOCK PASS/source compatibility inspection: the frontend accepts the READ envelope and integer-string total, uses exact numeric-string parsing/BigInt sequence checks, permits null expiration, and validates unique IDs/sequence order/units/dates. With total 11 and rows 11, the documented single page is complete. Null dates become Unknown Date, not Expired; receipt statistics do not imply remaining stock. No source correction was necessary. Higher-page live behavior and live error/empty states were not newly demonstrated by this 11-record response; existing synthetic coverage remains applicable.

The original R1/R2 release gates are considered satisfied for this authorized publication by the combined prior agent metadata/asset/public-API evidence and new user-reported protected-read/browser evidence. This does not retroactively turn user results into independently executed Codex LIVE/BROWSER PASS or prove every authorization failure branch.

## 3. Commit and normal push

Approved and committed files only:

1. week2.html
2. week2.css
3. week2.js
4. week4-analytics.js

Commit message: feat: add Week 4 inventory analytics dashboard.

Executed read-only preflight commands (command-local safe.directory used): git status --short, branch --show-current, rev-parse HEAD, remote -v, diff --cached --name-only, ls-remote origin refs/heads/main, diff --check; node --check week2.js and node --check week4-analytics.js; inline Node static asset/credential-pattern checks. All release checks passed. The unchanged 30-test suite was not repeated: previous MOCK PASS 30/30 remains the applicable evidence; no source change/new concern required a rerun.

Executed mutations, explicitly authorized:

- git add -- week2.html week2.css week2.js week4-analytics.js
- git diff --cached --name-only; git diff --cached --check; git diff --cached --stat; git diff --cached (all inspected before commit)
- git commit -m "feat: add Week 4 inventory analytics dashboard"
- git push origin main (first attempt failed due connection reset)
- git ls-remote origin refs/heads/main (confirmed baseline remained remote after failure)
- git -c http.version=HTTP/1.1 push origin main (normal retry, succeeded: 309f7fe..d9ca6cc main -> main)

The first attempt produced curl 56 / unexpected disconnect and ambiguous generic output. It was not treated as success. Remote was checked before the normal same-commit retry. HTTP/1.1 was a command-local transport option, not a repository/security configuration edit. No force push, history rewrite, extra commit or inventory retry occurred.

## 4. Pages deployment evidence

**LIVE PASS — agent-executed GitHub read-only metadata**:

- [Pages workflow run 44753159861](https://github.com/kevinlu537/restaurant-erp/actions/runs/44753159861): head_sha d9ca6cceb7786ae85ba6876fc719d71a6bbf691d, status completed, conclusion success.
- github-pages deployment id 7944032950: ref main, same SHA.
- Deployment status success at November 20, 2026 14:25:14 UTC (22:25:14 Asia/Shanghai).

These were obtained from the existing generated workflow 400702940 runs endpoint, deployments list and the returned deployment status endpoint. Publication is verified against the exact release SHA, not inferred from push success alone. No workflow configuration or Supabase deployment was changed.

## 5. Published assets

**LIVE PASS — agent-executed HTTP checks** against project-site URLs with a revision query and cache=no-store:

| Asset | HTTP / MIME | Content compared to committed revision |
| --- | --- | --- |
| week2.html | 200; text/html | MATCH; includes src="week4-analytics.js" |
| week2.css | 200; text/css | MATCH |
| week2.js | 200; application/javascript | MATCH |
| week4-analytics.js | 200; application/javascript | MATCH |
| styles.css (unchanged dependency) | 200; text/css | MATCH |
| week2-config.js (unchanged dependency) | 200; application/javascript | MATCH |

Fetched content was compared with git show <release-SHA>:<file> after CRLF normalization. No key/config contents were printed. Relative references and correct MIME types passed; no missing asset observed. These checks do not execute browser JavaScript or prove cached old clients have refreshed.

## 6. Post-deployment API verification

**LIVE PASS — agent-executed read-only checks**, using the existing public publishable key in memory, no operator JWT:

- GET /rest/v1/inventory_balances with explicit fields/order, 500-row limit, exact-count header: HTTP 200, 9 rows, one page, complete contiguous total.
- GET /rest/v1/inventory_history with select=*, sequence ordering, same bounded pagination: HTTP 200, 21 rows, one page, complete contiguous total.
- Existing lossless decoder/frontend validator accepted both actual responses.
- Existing Week 4 calculator accepted actual history; Waste by Reason and Waste by Ingredient totals each reconciled to the same counted waste population.

No row values, identities, key or authorization data were logged. No quantity across incompatible units or monetary values computed. Endpoints remain anonymous demo reads, not operator-protected tenant reads. Snapshots are separate API reads, not an atomic database snapshot.

Protected receipt read: predeployment LIVE PASS is USER-REPORTED as described above; no new postdeployment protected call was made by the agent. Production row values and user session were not available to the agent, so no fabricated independent receipt verification is claimed. Live multi-page/error/empty/auth-failure scenarios remain NOT TESTED beyond prior synthetic coverage and the observed successful page.

## 7. Browser acceptance and remaining manual checks (historical publication-time record)

**New Week 4 production browser acceptance: NOT TESTED.** No supported real authorized browser session was available to the agent and no mouse/keyboard automation was used. HTTP asset success and prior Week 3 BROWSER PASS 7/7 do not establish new dashboard acceptance.

Minimal manual acceptance, no inventory mutations:

1. Open production week2.html, refresh to obtain the new assets; use normal operator login and demo selection.
2. Confirm the four cards and three charts render. Check UTC reporting periods, browser-local threshold notice and receipt-only limitations; confirm no chart implies remaining expired stock or monetary loss.
3. Refresh analytics; confirm independent Loading states resolve, counts/groups reconcile and error/unavailable are never represented by a fabricated zero. Test only naturally present conditions; do not mutate stock to create test cases.
4. Check existing current stock/history/alerts/expiration screens still render without submitting Add/Receive/Consume/Waste/Deactivate/Reactivate or saving/resetting thresholds.
5. Check desktop/mobile readability, numeric labels and logout clears/hides dashboard data. Report actual Week 4 results without credentials/record details.

Use BROWSER PASS only for actual observations and identify user-reported vs agent-executed evidence. If a confirmed critical frontend regression is introduced by this release, identify its SHA and use the specifically authorized inverse-commit rollback path; do not change Supabase or force push. Uncertain failures require diagnosis before disruptive recovery.

## 8. Remaining risks, baseline and rollback

No known release-blocking compatibility defect remained after the accepted preflight evidence. R1/R2 original composite MAJOR gates were resolved for publication with evidence-source limitations explicitly retained; no claim that all deployed security behavior or browser execution was independently proved. Required Week 4 browser acceptance remains outstanding.

Retain R3 MINOR cache-mixing risk with fixed filenames, mitigated by coherent four-file publication and committed-content checks; manual normal-session validation remains required. R4/R5 INFORMATIONAL limitations persist: anonymous demo reads, unverified real tenant isolation, UTC fallback, browser-local thresholds, non-atomic snapshots, name/unit grouping, historical receipt-only expiration, no costing, and avoiding writes during read-only acceptance.

Rollback baseline: 309f7fef01557b474fb19d99b964b62df8af664e, user-reported baseline browser 7/7 plus prior successful deployment/agent asset evidence. If necessary to recover a confirmed critical regression introduced here, the isolated release can be reversed through git revert of d9ca6cceb7786ae85ba6876fc719d71a6bbf691d and a normal push after inspecting current tip/conflicts. No ledger/database restoration/replay. **No rollback was required or performed.**

## 9. Final state and boundaries (historical publication-time record)

**DEPLOYED — PENDING BROWSER ACCEPTANCE**.

One frontend deployment commit created and pushed; Pages success verified, six runtime resources match the new commit and anonymous read/calculation checks passed. No application corrections were needed during the resume. Documentation remains local/untracked; tests/docs/backend/temp files are not in the release commit. Existing untracked files were preserved.

No Supabase Edge deployment, migration, production inventory write, RLS/JWT/operator/authentication/secret change, new dependency, force push or destructive Git operation occurred. supabase/.temp/ was preserved. No Phase 6, submission or professor email work was started.


## 10. Final acceptance update — Phase 6, November 20, 2026

Current application status: **DEPLOYED — VERIFIED** within the documented demo scope. This update is based on the user's Phase 6 report of production **BROWSER PASS 10/10**, not an independently executed Codex browser test. It supersedes the pending-browser final outcome while preserving sections 7 and 9 as accurate publication-time records. No prior NOT TESTED entry is retroactively reclassified as having been executed at its earlier stage.

| Final browser check | Result / evidence source |
| --- | --- |
| Active Ingredients Count | BROWSER PASS — user-reported |
| Low Stock Items Count | BROWSER PASS — user-reported |
| Waste Transactions Summary | BROWSER PASS — user-reported |
| Receipts Expiring Soon | BROWSER PASS — user-reported |
| Waste by Reason | BROWSER PASS — user-reported |
| Waste by Ingredient | BROWSER PASS — user-reported |
| Expiration Status Distribution | BROWSER PASS — user-reported |
| Analytics Refresh | BROWSER PASS — user-reported |
| Desktop / Mobile Layout | BROWSER PASS — user-reported |
| Logout & Data Clearing | BROWSER PASS — user-reported |

The protected receipt LIVE PASS remains user-reported manual HTTP/response evidence: HTTP 200, ok=true, outcome=READ, total "11" and 11 records, unique receipt IDs, required fields and YYYY-MM-DD/null dates. It demonstrates that complete single response, not arbitrary live multi-page behavior. No credentials/record identifiers are included here. Agent-executed inventory/history/waste/deployment/asset checks and MOCK PASS 30/30 retain their original provenance. No new production request or test rerun occurred in Phase 6.

Final submission/evidence: [Week 4 Submission](../WEEK4-SUBMISSION.md), [Evidence Index](WEEK4-FINAL-EVIDENCE-INDEX.md) and [Professor/Supervisor Email Draft](WEEK4-PROFESSOR-EMAIL.md). These are prepared for user review, not sent or claimed supervisor-approved. The deployed revision remains d9ca6cceb7786ae85ba6876fc719d71a6bbf691d with Pages run 44753159861.

Unverified real tenant isolation, anonymous demo reads, non-atomic snapshots, browser-local thresholds, receipt-only expiration and absent costing remain unresolved. Demo acceptance is not production-grade multi-tenant validation. No Phase 6 application/backend/security change, commit, push or email send occurred; supabase/.temp/ was preserved.
