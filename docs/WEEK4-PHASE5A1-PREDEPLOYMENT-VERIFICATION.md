# Week 4 Phase 5A.1 Predeployment Verification

Date: November 20, 2026. Decision: **READY FOR PRODUCTION READ-ONLY VERIFICATION**.

This is readiness for a separately authorized verification task only, not authorization to execute it or deploy. Original severities retained: BLOCKER 0, MAJOR 2, MINOR 1, INFORMATIONAL 2. Material publication, functional baseline and production compatibility conditions remain unresolved.

## 1. Evidence boundaries and repository state

Repository C:/Users/31246/Desktop/restaurant-erp. Read the Phase 5A report and inspected current frontend read loaders, runtime references, local Edge read contract and committed rollback assets. Starting tree retains modified week2.html/week2.css/week2.js plus untracked docs/, tests/, week4-analytics.js and supabase/.temp/. No staging, commits or source edits occurred. This report is the only new file in Phase 5A.1.

Verified from local source: expected static assets, rollback commit contents, exact read contracts, request gating and pagination validation. Verified from read-only GitHub metadata: current main SHA, latest returned github-pages deployment/status and latest generated workflow run. Requires authorized production API testing: deployed fields, authorization behavior, complete populations and reconciliation. Requires browser acceptance: actual UI functionality, functional rollback health, cache behavior, session/logout rendering and responsive layout. These categories are not interchangeable.

No usable gh executable was found. No authenticated GitHub CLI/API context was established; no credential helper, environment token or production credential was extracted. The available public GitHub API could verify metadata but not Pages settings. A sandbox request was blocked by the local proxy; the authorized read-only outside-sandbox retry succeeded for the metadata below. No Supabase request or live website fetch occurred.

## 2. Publishing source and revision

| Item | Current evidence |
| --- | --- |
| Current remote main | GitHub GET /repos/kevinlu537/restaurant-erp/git/ref/heads/main returned commit 309f7fef01557b474fb19d99b964b62df8af664e. This resolves the previously failed remote-tip query at the time of this check. |
| Latest returned Pages deployment | GET /repos/kevinlu537/restaurant-erp/deployments?environment=github-pages&per_page=1 returned id 7766545705, ref main, same SHA. |
| Deployment outcome | GET /repos/kevinlu537/restaurant-erp/deployments/7766545705/statuses returned latest state success at November 13, 2026 13:34:54 UTC (21:34:54 Asia/Shanghai), linking run 43434791242. |
| Source-to-run relationship | GET /repos/kevinlu537/restaurant-erp/actions/workflows/400702940/runs?per_page=1 returned run 43434791242, same head_sha, head_branch main, event dynamic, completed/success. [Run evidence](https://github.com/kevinlu537/restaurant-erp/actions/runs/43434791242). |
| Pages mode/branch/folder | **UNVERIFIED**: GET /repos/kevinlu537/restaurant-erp/pages again returned HTTP 404 under available public access. No authenticated setting response. The generated dynamic workflow supports, but does not prove, branch publishing from main/root. |
| Artifact/source directory | **UNVERIFIED**: successful run/deployment metadata identifies the source commit, not the uploaded artifact contents or configured source folder. No artifact was downloaded. |

Local repository contains no custom workflow or frontend build step. The four Week 4 files are at repository root, with relative runtime references, and need no compilation. If authenticated settings confirm main/root branch publication, they are correctly located. If the source is /docs or a custom Actions artifact, current root placement cannot be assumed published; revise the plan before release. Do not move files or change settings in this task.

Shortest manual verification: an authorized repository owner opens [Settings → Pages](https://github.com/kevinlu537/restaurant-erp/settings/pages), records Build and deployment → Source. If Deploy from a branch, record branch and folder exactly. If GitHub Actions, record the actual workflow, artifact upload path and successful deployment run. Provide those non-secret settings as evidence; no settings need changing. With an already authenticated gh installation, the equivalent future read-only check is `gh api repos/kevinlu537/restaurant-erp/pages --jq '{build_type,source,status}'`; installation/login is not performed here. For Actions mode, review the workflow and upload artifact path before assuming the Phase 5A branch-based commands apply.

## 3. Rollback candidate and release scope

Candidate **successfully published** revision: 309f7fef01557b474fb19d99b964b62df8af664e, supported by current main metadata, successful deployment 7766545705 and run 43434791242. Locally present commit was inspected using git show, without checkout or restoration.

Candidate week2.html references styles.css, week2.css, week2-config.js and week2.js. Each exists in this exact Git commit. There is no week4-analytics.js reference; the old application therefore does not require that module. A coherent frontend rollback must restore prior HTML/CSS/JS together, not retain the new HTML with an absent calculator.

**Functionally verified last-known-good revision: UNVERIFIED.** Successful deployment and complete static files do not prove the ERP worked. Historical user-reported Week 3 acceptance is not automatically tied to this SHA. The condition requires dated acceptance evidence explicitly associated with this revision, or separately authorized live read-only/browser verification. No live site was accessed here. Do not label this candidate functionally known-good until that evidence exists; do not execute rollback.

Exact Week 4 release change allowlist remains:

- week2.html
- week2.css
- week2.js
- week4-analytics.js

Current complete page assets are styles.css, week2.css, week2-config.js, week4-analytics.js, week2.js. Preserve styles.css/config unchanged and retain Week 1/3 assets. No new build/generated assets are required locally. Whether the publishing mechanism includes these root files remains conditional on verified settings. No backend deployment is indicated by local changes; missing deployed contracts would require a separate decision/approval, never an automatic migration or Edge deployment.

## 4. Minimal production compatibility plan — NOT EXECUTED

Production project origin from existing public config: https://fzmnjhjxzscyzposwfmz.supabase.co. The following is a request specification for future explicit authorization, not executable work performed now. Use only the approved demo dataset/account, record a single UTC reference date, suppress keys/tokens/raw sensitive records and do not probe other users or restaurants. Use existing approved authentication procedures to obtain an in-memory operator token in that future task; no production credentials/tokens were used here.

### Request 1: current stock for Active Ingredients and Low Stock Items

GET https://fzmnjhjxzscyzposwfmz.supabase.co/rest/v1/inventory_balances?select=ingredient_id%2Cingredient_name%2Ccategory%2Cunit_code%2Ccurrent_balance&order=ingredient_id.asc&limit=500&offset=0

Headers: apikey: <existing approved public publishable key>; Accept-Profile: erp_api; Accept: application/json; Prefer: count=exact. Existing frontend deliberately supplies no bearer token for this demo view. Do not call it operator-protected.

Expected evidence: HTTP 200/206, JSON array, exact Content-Range (or */0 with empty array), unique IDs, valid name/category/unit/decimal balance fields, active-only view contract. Count all complete unique rows; use existing saved browser-local thresholds/default precedence for <= comparisons, not an assumed database threshold. API data alone cannot establish which thresholds are active in a user's browser.

### Request 2: ledger for Waste Transactions, Waste by Reason and Waste by Ingredient

GET https://fzmnjhjxzscyzposwfmz.supabase.co/rest/v1/inventory_history?select=*&order=ledger_sequence.asc&limit=500&offset=0

Same demo headers as Request 1. Fields required: unique positive ledger_sequence, ingredient_name, transaction_type, quantity, unit_code, transaction_date, created_at, waste_reason. Expected types include numeric tokens decoded losslessly by the existing parser, valid decimal/date/time values and known transaction types. Only committed WASTE rows in reference UTC day minus 29 through reference day are counted; include history of inactive ingredients. Existing validator requires spoiled/damaged/other for WASTE; missing reason support is not proof of a zero-waste production population. Pure calculator Unspecified handling remains defensive.

Evidence: full pagination, valid response shape and only approved exposed fields; waste reason and name/unit group totals equal the same overall count. Do not aggregate quantities across units or invent monetary loss. Review extra field names without persisting unauthorized field values. A malformed/incompatible history response must be recorded as incompatible/unavailable, never a successful zero.

### Request 3: receipts for Receipts Expiring Soon and Expiration Status Distribution

POST https://fzmnjhjxzscyzposwfmz.supabase.co/functions/v1/inventory-write

Body: {"action":"list_receipt_expirations","offset":0}

Headers: apikey: <approved public publishable key>; Authorization: Bearer <approved operator JWT>; Content-Type: application/json; Origin: https://kevinlu537.github.io (must match the deployed approved origin). Existing handler checks Auth /user and exact allowlist, then restricted database identity and READ ONLY transaction. The route is shared with writes, but only this explicitly specified read action is permitted. Do not substitute receive_stock, consume_stock, record_waste, add_ingredient, deactivate_ingredient or reactivate_ingredient. No write-enable switch is needed for this read.

Expected evidence: HTTP 200/application-json; {ok:true,outcome:"READ",result:{total:"<integer>",rows:[...]}}. Each row: receipt_id, ingredient_id, ingredient_name, original_quantity, unit_code, transaction_date, expires_on (null or valid date not earlier than receipt date), ledger_sequence. Validate UUIDs, positive quantities with compatible units and increasing unique sequence/receipt IDs. All INCOMING receipt records are eligible, including inactive ingredient history. Classify dates before today as Expired, today..+7 inclusive as Expiring Soon, later as Later and null as Unknown Date. Category total equals complete receipt population; Soon card equals Soon category. These are receipt records, not remaining stock.

### Pagination, context and errors for all requests

Requests 1/2: repeat the same GET with offset equal to rows collected, normally 500,1000,..., until exact total is reached; no filtering out history solely because ingredient is inactive. Verify stable totals/contiguous ranges, <=500 rows/page and <=100 pages/50,000 rows with the current 20-second frontend read limit. Requests beyond the first are needed only if the returned total requires them; do not claim pagination verified when only one page exists.

Request 3: repeat only the specified read POST with offset 500,1000,..., up to 49500 if required. Page length must equal min(500,total-collected), total stable; reject duplicates and invalid fields. Respect the existing cap. Complete-read failure invalidates the total. No automatic retry of ambiguous inventory actions; none are in scope.

Restaurant scope: shared single-demo population, no restaurant key/filter or membership-enforced tenant separation exists in the inspected source. The operator allowlist is not a restaurant membership proof. No unauthorized isolation probe is proposed.

Record response status/content type, field names/types, page counts/ranges, redacted validation results, UTC cutoff and reconciled aggregate counts. Abort on 401/403, malformed data, timeout, limit or incomplete pages; do not change permissions or fabricate zero. Confirm deployed configuration errors from observed authorized requests only. Deliberate denial/expired-token tests are optional and need explicit scope; ordinary success reads do not prove all auth failures. The minimal plan does not invoke Auth endpoints separately; any future login requirement must be covered by the approved authentication scope.

### Evidence division for the seven UI outputs

| UI output | Local source verified | Still required |
| --- | --- | --- |
| Active Ingredients | active-only source and unique-row count | Request 1 schema/completeness, then browser display |
| Low Stock Items | exact <= and browser-local override precedence | Request 1 plus browser's actual saved/default settings |
| Waste Transactions | WASTE and UTC inclusive 30-day population | Request 2 complete records/timestamps and count |
| Receipts Expiring Soon | today..+7 receipt count, no remaining-batch claim | Request 3 complete records/date semantics and count |
| Waste by Reason | shared population/count/share reconciliation | Request 2 actual reasons and group reconciliation |
| Waste by Ingredient | exact name/unit grouping; no UUID continuity claim | Request 2 population and matching displayed groups |
| Expiration Status Distribution | receipt category definitions and reconciliation | Request 3 category totals and matching displayed chart |

All production requests and browser interactions above are NOT TESTED. No LIVE PASS or BROWSER PASS is claimed. Prior MOCK PASS 30/30 remains the Phase 5A baseline; it was not rerun in this documentation-only task.

## 5. Original findings preserved and current assessment

The following original severity, descriptions, evidence, impact and controls are copied verbatim from Phase 5A. They remain historical evidence; the reassessment immediately below records what has changed without rewriting the original finding.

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

### Current reassessment (original severities retained)

| Original finding | Current status / resolved? | New evidence and remaining requirement |
| --- | --- | --- |
| MAJOR R1 | PARTIALLY VERIFIED; NOT RESOLVED | Current remote main SHA now verified, successful deployment/run linkage reconfirmed, rollback static dependency set present at candidate SHA. Pages mode/source folder/artifact contents and functionally accepted baseline remain UNVERIFIED. Needs owner's read-only settings evidence and revision-linked acceptance. |
| MAJOR R2 | PLAN COMPLETE; NOT RESOLVED | Local exact read contracts and seven-output mapping documented. No production requests allowed in this task. Requires explicit production read-only authorization/account/origin and recorded results. Backend changes require separate approval if incompatibility is found. |
| MINOR R3 | OPEN; NOT RESOLVED | Fixed asset names unchanged. GitHub metadata does not test browser/CDN cache mixing. Needs approved served-asset comparison and normal/fresh browser acceptance; any code change is separately scoped. |
| INFORMATIONAL R4 | RETAINED; NOT RESOLVED AS A GUARANTEE | Public/protected distinction and conditional limitations remain. Read-only verification can confirm observed contracts, but cannot establish true tenant isolation or create costing/batch data. No unauthorized probes or architecture work proposed. |
| INFORMATIONAL R5 | RETAINED; RELEASE CONTROL STILL REQUIRED | Dirty Week 4 tree and enabled local write controls persist. Narrow four-file commit/diff review and clean release checkout remain future prerequisites; current inspection does not eliminate accidental mutation risk. |

R1's metadata/static subconditions can be checked read-only and are now partly satisfied. Its Pages setting subcondition still needs authorized settings access/manual evidence. Functional health and R2 can only be resolved through separate authorized API/browser evidence. R3 needs later browser/cache evidence. R4/R5 remain disclosed constraints and execution controls; they are not silently downgraded.

## 6. Next authorization and recommendation

**READY FOR PRODUCTION READ-ONLY VERIFICATION**. Deployment readiness remains conditional. Do not select or infer deployment approval.

Next scope to approve separately: exact Requests 1–3 with necessary pagination, approved operator authentication context/origin, permitted aggregate evidence, plus optional explicitly scoped browser read-only baseline acceptance. Request the Pages settings evidence described in section 2; no secret/token needs to be pasted into a report. Baseline browser health, live schema/permission compatibility and publication source must be resolved before final approval of a concrete four-file release and rollback baseline. No deployment, migration or security repair is included in that authorization.

Rollback plan from Phase 5A remains a proposal, not executed; success metadata alone does not turn it into a functionally validated recovery plan. No Phase 5B, rollback or publication was started.

Only this document was created. No production Supabase API requests, production credentials/tokens, live inventory operations, production writes, live site/browser acceptance, deployment, commit, push, migration, security/config/source change, dependency installation or destructive Git command occurred. supabase/.temp/ was preserved.

## Phase 5A.2 update — user-confirmed Pages settings (November 20, 2026)

The user's Phase 5A.2 instruction reports manual confirmation of GitHub Pages: Deploy from a branch, main, / (root), Pages build and deployment workflow, HTTPS enabled. This is USER-REPORTED MANUAL EVIDENCE, accepted for planning; Codex did not independently inspect the settings UI or receive a successful authenticated Pages settings API response. The earlier UNVERIFIED statements record the evidence available during Phase 5A.1 and are retained historically; they are superseded for the publishing configuration subcondition by this user confirmation. No screenshot was independently inspected by Codex.

A subsequent Phase 5A.2 read-only GitHub check confirms main and the latest deployment still reference 309f7fef01557b474fb19d99b964b62df8af664e / deployment 7766545705. Functional browser health remains NOT TESTED. See WEEK4-PHASE5A2-LIVE-COMPATIBILITY.md for new production anonymous-read and asset/CORS evidence. No production API result from 5A.2 is retroactively attributed to 5A.1.
