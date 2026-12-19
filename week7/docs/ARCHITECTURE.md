# Architecture and functional scope
Cloudflare Pages serves the final English frontend over HTTPS. Browser requests go to the existing production Supabase Auth service and protected erp-gateway-v2 Edge function. PostgreSQL is authoritative for inventory, memberships, thresholds, request outcomes and audit evidence.
The Gateway performs ES256 issuer, audience, claim and Auth-user checks, pins the project and allowed origin, and uses the restricted database login. Hosted automatic JWT verification is disabled for this function because the function implements those checks itself. It does not mean the function permits anonymous inventory access.
Site membership governs Viewer, Operator and Admin access. Organization Steward authority is a separate control. There is one site-scoped production Admin and no production Steward assignment.

## Inventory
Receiving supports supplier and expiration data. Consumption supports FIFO and FEFO. Waste uses explicit reasons and sources. Batches, LEGACY stock, expiration categories, holds, low-stock thresholds and alerts are preserved. Decimal quantities use exact PostgreSQL numeric values and BigInt frontend arithmetic.
Request IDs and canonical intent bind retries and recovery to one logical request. Durable registry state, worker generation and fencing prevent duplicate effects.

## Management extensions
EXT-01 provides ingredient details and lifecycle controls. EXT-02 provides supplier administration. EXT-03 provides separately authorized restaurant management. EXT-04 provides users and memberships. EXT-05 provides stock counts. EXT-06 provides audited reversals and replacement links. EXT-07 provides hold investigation and release.
Count and reversal operations preserve the ledger and evidence. There is no destructive ledger-delete substitute.

## Approved decisions PD-01 through PD-08
- PD-01 stores restaurant-shared thresholds in PostgreSQL.
- PD-02 restricts threshold changes to authorized site Admins.
- PD-03 compares ledger balance with the configured threshold using <= and displays held and eligible stock separately.
- PD-04 treats tomorrow through day seven as upcoming expiry and separates today, expired, unknown and later stock.
- PD-05 derives normal business dates on the server and preserves historical dates.
- PD-06 requires controlled invitations and explicit restaurant membership.
- PD-07 preserves restaurant-scoped name uniqueness and stable ingredient UUIDs.
- PD-08 uses the restaurant's IANA timezone for dates, analytics and expiry.
The accepted production restaurant uses America/Toronto. Subsequent management extensions were separately authorized. Earlier proposals in private phase reports are not current unapproved requirements.
