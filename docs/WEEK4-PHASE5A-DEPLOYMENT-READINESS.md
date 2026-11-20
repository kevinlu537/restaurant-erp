# Week 4 Phase 5A Deployment Readiness and Rollback Plan

Date: November 20, 2026. Decision: **READY WITH CONDITIONS**.

Planning only. No Phase 5B execution is authorized by this report. Findings: BLOCKER 0; MAJOR 2; MINOR 1; INFORMATIONAL 2. Outstanding conditions must be resolved before publication approval is requested against a concrete revision.

## 1. Repository evidence

Repository C:/Users/31246/Desktop/restaurant-erp; branch main; HEAD 309f7fef01557b474fb19d99b964b62df8af664e. origin fetch/push URL https://github.com/kevinlu537/restaurant-erp.git. Staging area is empty. Existing unstaged tracked changes: week2.html, week2.css, week2.js. Relevant untracked files: week4-analytics.js, tests/week4-analytics.test.cjs, five prior Week 4 documents under docs/. supabase/.temp/ is separately untracked and must never be staged or modified. This report is the only Phase 5A file created.

No local .github directory, package/build manifest or custom deployment script was found. This is a static frontend with relative assets, no compilation. index.html remains Week 1; week2.html is the preserved ERP route. The site's root URL is not evidence that week2.html redirects or is the configured home page.

## 2. Publishing evidence and unresolved settings

Authorized read-only GitHub REST requests returned:

- Actions workflow id 400702940, name pages-build-deployment, path dynamic/pages/pages-build-deployment, active. It is a GitHub-generated workflow, not a checked-in local YAML file.
- Latest returned github-pages deployment id 7766545705: ref main, SHA 309f7fef01557b474fb19d99b964b62df8af664e, created November 13, 2026 13:34:40 UTC; success status at 13:34:54 UTC.
- Latest returned workflow run 43434791242: head_branch main, same SHA, event dynamic, completed/success. [Recorded run](https://github.com/kevinlu537/restaurant-erp/actions/runs/43434791242).
- GET /repos/kevinlu537/restaurant-erp/pages returned HTTP 404 without authenticated Pages-settings access. Actual build_type and source folder therefore remain UNVERIFIED. A dynamic run on main supports a branch publishing hypothesis, but does not prove the current Pages setting or directory.
- git ls-remote origin HEAD refs/heads/main failed: initial DNS/network restriction, then connection reset on the authorized outside-sandbox retry. Current remote main tip is UNVERIFIED; local HEAD is not assumed current remote HEAD.

Initial sandbox requests were network-blocked. Read-only escalation allowed metadata retrieval; no POST/PATCH/PUT/DELETE or deployment trigger was used. CLI gh is unavailable. Repository workflow enumeration returned only the generated Pages workflow; no additional active custom workflow was identified by that query. Recheck at execution time because configuration may change.

## 3. Exact frontend scope

**Release change allowlist (four files only):**

1. week2.html
2. week2.css
3. week2.js
4. week4-analytics.js (new; must not be omitted)

Complete week2.html runtime dependencies: styles.css, week2.css, week2-config.js, week4-analytics.js, week2.js. All are present, referenced by relative paths and load in order (config, calculations, application, deferred). No module imports, external chart assets, localhost URLs or absolute Windows paths are used in these HTML production references. New calculator contains no fixture injection; synthetic data is confined to tests.

Preserve existing styles.css and week2-config.js unchanged; preserve index.html, app.js and all other Week 1/3 files. Current config has liveEnabled=true and writeEnabled=true. The key is a public publishable key, not a privileged database key. Do not print credentials or alter config to make readiness appear successful. Frontend publication changes the UI used by existing users and still exposes already-enabled write controls; Phase 5B must avoid submitting them.

Tests/docs are required review evidence but are not runtime dependencies. Do not stage them implicitly in the four-file deployment commit. Separate future archival of evidence requires its own approved file list. Do not stage AGENTS.md, supabase/.temp/, database/, supabase/ or other unrelated files.

## 4. Frontend/backend contracts

| Source | Contract required by current frontend | Limits and live prerequisite |
| --- | --- | --- |
| GET /rest/v1/inventory_balances | apikey, Accept-Profile erp_api, exact Content-Range; ingredient_id, ingredient_name, category, unit_code, current_balance; active-only view | Ordered ingredient_id, pages <=500; <=100 pages/50,000 total; stable count and duplicate validation. Existing anonymous demo read, not operator-protected. Confirm deployed view fields/grants/count headers. |
| GET /rest/v1/inventory_history | same public demo access; ledger_sequence, ingredient_name, transaction_type, quantity, unit_code, transaction_date, created_at, waste_reason via existing select=* | Ordered ledger_sequence; exact pagination; known WASTE reasons. Missing reason support may render metrics unavailable. Confirm 006-compatible actual response; review unexpected exposed fields, do not save sensitive records. |
| POST /functions/v1/inventory-write with action list_receipt_expirations and offset | existing JWT/origin/operator verification; response ok=true, outcome=READ, result.total numeric string and result.rows with receipt_id, ingredient_id, ingredient_name, original_quantity, unit_code, transaction_date, expires_on, ledger_sequence | 500-row pages and 50,000 cap; validates unique IDs/increasing sequences/date/unit/quantity; failure produces Error, not zero. Existing handler READ ONLY transaction, independent of writes-enabled gate. Confirm deployed 007 function/handler compatibility using authorized reads only. |
| Auth | existing sign-in/session/logout contract; token held in memory; expiry and generation invalidation | No new session model; real login, allowlist/origin and timeout behavior remain NOT TESTED in Week 4. |

Local contracts match the new UI. Week 4 introduces no new endpoint, SQL field or migration; backend source/config matches the existing tracked baseline. **No backend deployment is indicated by local Week 4 changes.** Actual production compatibility remains unverified: older local documents still label 005–007 as drafts while the user reports deployment. Do not choose between them by assumption. If a required deployed field/function is absent, stop frontend release approval; any backend deployment or migration is a separate specifically authorized task, never an automatic fallback here.

## 5. Findings and risk controls

### MAJOR R1 — Publication source and functional rollback baseline not fully verified

Evidence: Pages settings GET 404; no checked-in workflow; deployment/run metadata above verifies successful publication SHA but no browser functionality. Current remote main query failed. References: week2.html:10 (new required module), repository metadata evidence in section 2.

Impact: pushing main cannot yet be assumed to publish the correct directory/assets. A recorded successful build is not a known-good ERP functional baseline. Condition: obtain current authenticated Pages build_type/source (branch and folder or exact artifact producer), current remote SHA, successful deployment id/SHA and existing functional acceptance evidence. Record all before any publish. If the settings are not main/root branch publishing as expected, revise this plan around the verified workflow/artifact without deploying.

### MAJOR R2 — Production API compatibility lacks controlled evidence

Evidence: local APIs in week2.js:143–184,555–593 and private reader in migration 007; Week 4 live acceptance NOT TESTED. Impact: published frontend can display errors/unavailable despite a successful Pages build, especially receipt and WASTE contracts. Condition: separately authorize and run minimal read-only compatibility checks before release, including complete pagination and operator read access; do not infer success from no new migration. No backend fix is authorized by this plan.

### MINOR R3 — Unversioned asset cache can temporarily mix frontend revisions

Evidence: week2.html:7–11 references fixed filenames; no asset build/hash pipeline. Impact: cached HTML may load an older week2.js or a newer script may expect absent IDs. Local tests do not model CDN/browser caches. Control: publish the four files together; compare live asset hashes with approved commit and use cache-bypassed reloads during acceptance. Verify a normal fresh browser session too. If cache failures persist, rollback or request a separate asset-versioning change; no application modification was made here.

### INFORMATIONAL R4 — Conditional demo analytics and access boundaries

Evidence: data contract; SQL 004:79 public reads; handler.ts:47,134 protected receipt read. Retain anonymous demo disclosure, unverified tenant isolation, non-atomic snapshots, browser-local thresholds, UTC fallback, name/unit grouping, receipt-only expiration and missing costing. No claim of secure tenant analytics or remaining batch quantities is permitted. Page publication does not change deployed RLS.

### INFORMATIONAL R5 — Dirty workspace and enabled production operations require a narrow release

Evidence: initial status and week2-config.js flags; existing operator forms in week2.html. Impact: broad staging/copying could publish local drafts or .temp/, and acceptance can accidentally mutate stock. Control: use a clean separate checkout and four-file allowlist; inspect staged diff; never use git add . or copy the whole repository. Preserve write business logic and avoid all inventory submissions in acceptance.

## 6. Pre-deployment gate

Resolve R1/R2, record read-only approval, and obtain a concrete four-file release diff for final approval. Required state: clean dedicated checkout at the verified remote publishing tip, exact backend compatibility evidence, approved published baseline, no unrelated staged files, no remote divergence left unexplained. No setting/security change or migration is bundled.

Local checks rerun in Phase 5A:

- node --test tests/week4-analytics.test.cjs: exit 0, **MOCK PASS 30/30**, zero failures/skips.
- node --check week2.js and node --check week4-analytics.js: exit 0, **MOCK PASS**, syntax only.
- git -c safe.directory=C:/Users/31246/Desktop/restaurant-erp diff --check: exit 0, **MOCK PASS**, LF/CRLF notices only.
- Inline Node asset existence/relative-path check: **MOCK PASS**, all five dependencies valid. Runtime asset/config and .temp/ hashes recorded for no-change verification.

Before publication rerun these tests in the original review workspace; verify approved content hashes equal files copied to the release checkout. Inspect `git diff --cached --name-only`, `git diff --cached --check` and `git diff --cached` in the release checkout. Assert exact four-file allowlist, no deleted prior Week 3 files and no config/backend changes. Record the verified Pages source and reviewed baseline in release evidence outside the production runtime change set.

## 7. Proposed deployment commands — DO NOT EXECUTE until authorized

The following procedure applies only after confirming current Pages publication is main at repository root. If Actions uploads a custom artifact, or another branch/folder is configured, stop and replace these commands with the reviewed exact artifact path/trigger procedure. Do not change Pages settings as part of the frontend release.

Use a new, previously nonexistent checkout outside the original dirty repository. The future path below requires normal filesystem authorization at execution time. No clone or staging was performed in Phase 5A.

```powershell
$sourcePath = 'C:\Users\31246\Desktop\restaurant-erp'
$releasePath = 'C:\Users\31246\Desktop\restaurant-erp-week4-release'
# STOP if releasePath already exists; do not overwrite or delete it.
git clone --branch main https://github.com/kevinlu537/restaurant-erp.git $releasePath
Set-Location -LiteralPath $releasePath
git status --short
git rev-parse HEAD
# Compare this SHA with the freshly verified remote/deployment baseline.
$runtimeFiles = @('week2.html','week2.css','week2.js','week4-analytics.js')
foreach ($file in $runtimeFiles) {
  Copy-Item -LiteralPath (Join-Path $sourcePath $file) -Destination (Join-Path $releasePath $file)
}
node --check week2.js
node --check week4-analytics.js
git diff --check
git add -- week2.html week2.css week2.js week4-analytics.js
git diff --cached --name-only
git diff --cached --check
git diff --cached
# STOP for final approval of this exact diff, hash manifest, publication source,
# rollback baseline and read-only Phase 5B acceptance scope.
git commit -m "Add Week 4 inventory analytics dashboard"
$releaseCommit = git rev-parse HEAD
git show --stat $releaseCommit
# Recheck remote main before push; on divergence stop and review, never force.
git push origin main
```

Record releaseCommit, its parent, baseline deployment id/SHA, asset hashes, approving user instruction and release time. Commit/push and resulting automatic Pages publication require explicit user authorization; the above text is not that authorization. No workflow dispatch is assumed necessary for branch publishing. If Pages does not trigger, diagnose read-only; do not invent or manually trigger an unreviewed deployment path.

Verify the resulting Pages deployment/run reports success for releaseCommit, not just main. Fetch the week2.html URL and all five assets with a cache-bypass request, compare content to approved revision/hashes and ensure HTTP success/content types. GitHub line-ending normalization may affect byte hashes: compare against the actual committed bytes, not raw working-tree CRLF bytes. Check no missing module/404. A successful push/build/asset retrieval is publication evidence only; ERP functionality requires the separately authorized acceptance below. Existing site root success is not sufficient for the /restaurant-erp/week2.html route.

## 8. Rollback plan — DO NOT EXECUTE now

Recorded last successful publication: 309f7fef01557b474fb19d99b964b62df8af664e, deployment 7766545705/run 43434791242. This is a publication baseline, **not independently verified known-good ERP functionality**. Resolve that prerequisite using existing acceptance records or separately authorized pre-release read-only checks. Record the actual accepted baseline if it differs; do not assume local HEAD is an accepted production release.

For the proposed single four-file release commit, use a clean checkout of verified publishing main, inspect intervening changes and obtain rollback approval. Restore through an inverse commit, preserving history:

```powershell
# $releaseCommit must be the exact previously recorded approved release SHA.
# Confirm clean tree and inspect current tip/intervening changes before proceeding.
git status --short
git log -5 --oneline
git show --stat $releaseCommit
git revert --no-edit $releaseCommit
# On conflict STOP; do not auto-resolve or remove unrelated later changes.
git show --stat HEAD
git diff HEAD~1 HEAD -- week2.html week2.css week2.js week4-analytics.js
node --check week2.js
git push origin main
```

If releaseCommit added the calculator, reverting removes that module along with its HTML reference and restores the prior UI files coherently. A later unrelated commit must not be rolled back wholesale. If the four-file release is not isolated, prepare an explicitly reviewed file-restoration patch from the accepted baseline instead of blindly reverting; obtain fresh approval before committing/publishing it. Do not use reset, force push or cleanup commands.

Verify rollback deployment SHA/status and served prior asset content; perform approved read-only smoke checks against the accepted baseline. Reverting frontend files does not undo receipts, waste, inventory ledger entries, thresholds or server configuration. Do not restore a database snapshot or replay mutations. If the cause is a deployed backend mismatch, frontend rollback may only restore prior usability; record symptoms and stop for a separately authorized backend investigation. Never apply 006/007 or weaken Auth/RLS/operator checks as an automatic recovery action. Warn existing operators through an explicitly approved communication channel if operational coordination is needed; no messages are sent by this plan.

## 9. Phase 5B acceptance checklist — separately authorize

### A. Browser read-only acceptance

- Open preserved week2.html with the approved operator; verify login-first, demo selection and dashboard. Use credentials interactively without logging secrets.
- Check four KPI cards and three charts against the corresponding authorized complete API populations; record UTC reference date/windows and browser-local threshold context.
- Verify current snapshot labels, <= threshold behavior through existing data, 30-day waste, today..+7 receipts, count/share reconciliation and explicit receipt-only limitations.
- Refresh once; observe source-specific Loading/success. Check true empty data only if naturally present. Use local/synthetic fixtures for unsafe-to-reproduce failure conditions; mark non-reproducible production states NOT TESTED.
- Check logout clears/hides analytics and responsive desktop/mobile layouts, keyboard labels and chart counts. Record actual BROWSER PASS items individually.
- Do not save thresholds, submit forms, disable writes or mutate records to manufacture test conditions. No browser acceptance has occurred in 5A.

### B. Live read-only API acceptance

- With approved scope/origin/operator, validate balance/history GET response fields/content type/Content-Range, complete pagination/unique records and limits. These are public demo endpoints; do not describe them as protected.
- Validate the exact receipt read action, token requirements, READ envelope, total string, offsets and all expected row fields. Count receipt states and waste reason/ingredient groups using one UTC cutoff; no quantity sums across units.
- Assess expected denied/expired session behavior using only the approved account and scope, without probing other restaurants/users or exposing credentials/data. Do not infer tenant isolation from an allowlist check.
- Record failures as failures/unavailable, never successful zero. A returned response alone is not a reconciled business metric. Avoid storing raw production datasets unnecessarily.

### C. Week 3 smoke checks

Inspect current stock, history/filter, alert/threshold controls, expiration list and existing Add/Receive/Consume/Waste/Deactivate/Reactivate screens. Check controls remain reachable without submitting them. Do not trigger inventory writes or UNKNOWN retries. Write acceptance requires a separate explicit plan and authorization; it is excluded here.

### D. Evidence

MOCK PASS: local 30/30 and static/synthetic checks only. LIVE PASS: only executed authorized live read items. BROWSER PASS: only actual interactions. NOT TESTED: all unexecuted items. Publication success is not browser/API/business acceptance. Preserve earlier Week 3 reported acceptance as separate evidence; no claim of supervisor approval.

## 10. Approvals and final recommendation

**READY WITH CONDITIONS** for further readiness work, not immediate publication. Required next approvals are: controlled read-only production compatibility/baseline validation and access to current authenticated Pages settings; then final approval of the exact staged four-file diff/release revision, publishing source, rollback baseline and Phase 5B read-only acceptance scope. If backend or security changes are discovered necessary, request a separate scoped task. No Phase 5B action is implied by this report.

No commit, push, Pages/Edge deployment, migration, production write, security/environment/configuration change or application source modification occurred. supabase/.temp/ was preserved. Phase 5A stops at this report.
