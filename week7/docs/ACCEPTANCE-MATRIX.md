# Acceptance matrix
| Area | Evidence level | Result and boundary |
| --- | --- | --- |
| Production migration | Independently executed production | Existing project migrated and all 21 historical ledger entries reconciled |
| Inventory integrity | Independent database comparison | All 11 ingredient balances, units, suppliers, sequence and historical identities preserved |
| Production Auth and access | Live Auth/Gateway and browser | Invite-only configuration, confirmed site Admin, protected reads and cross-site denial passed |
| RLS | Independent production inspection | All 19 protected tables retain forced RLS |
| Legacy retirement | Production permissions and REST probes | Old login disabled and both anonymous inventory views denied |
| HTTPS and public source | Public downloads and browser | Final corrected assets matched deployment hashes and security response headers |
| Desktop and mobile width | Isolated headless Chromium | All 13 site Admin screens checked at 1366 and 390 pixels |
| Simulated zero-count canary | Authorized production transaction | One committed logical count, one journal, zero inventory delta, authority cleared |
| General write enablement | Authorized release transaction | writable=true verified without an additional business mutation |
| W3 lifecycle cleanup | Authorized Gateway transaction and SQL | One deactivation, durable lifecycle audit, preserved four W3 movements and global 21-entry ledger |
| Detailed inventory concurrency and fault cases | Accepted local/staging qualifications | Retained as qualified evidence, not repeated or represented as broad production load testing |
| Email lifecycle flows | Earlier accepted staging checks | Retained with recorded invitation failures and recovery outcomes, not repeated in production |
| Physical handset testing | Not independently completed | Viewport checks do not establish physical-device acceptance |
| Final supervisor acceptance | Not independently established | Applicable approval was owner-attested, final delivery sign-off remains outstanding |
