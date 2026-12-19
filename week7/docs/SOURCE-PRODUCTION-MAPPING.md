# Source to production mapping
| Public source | Accepted origin | Treatment |
| --- | --- | --- |
| web | Final active-display frontend | Exact source bytes, except configuration is the unbound template |
| backend/supabase/functions/erp-gateway-v2/index.js | retry19 sealed Gateway | Immutable byte copy |
| backend/supabase/config.toml | retry19 sealed config | Immutable nonsecret configuration template |
| backend/gateway-config.template.json | retry19 sealed template | Immutable template, names required settings without privileged values |
| database/20-structure.sql | Reviewed migration source | Exact text section in the executed sealed import |
| database/25-extensions.sql | Reviewed migration source | Exact text section in the executed sealed import |

The complete sealed operational source remains private. Its seal SHA-256 is d194d2b46b381a38123a6f5d780ae66cfae9d044742036287e5307f6473c5d7c.
The final frontend is distinct from the older sealed frontend snapshot. Copying the complete historical release tree into the public source would duplicate obsolete UI and disclose unnecessary operational detail.
The two schema references are byte-preserved and their complete text occurs in the accepted import. They exclude protected tenant mappings, snapshot comparisons, cutover orchestration and private approval records. They are not an executable standalone installation.

The proposed root .gitattributes disables line-ending conversion only for itself, the three approved root updates and week7 files. This preserves the manifest bytes with the current core.autocrlf=true setting. Other historical paths retain their existing Git behavior.
