# Deployment and repository boundaries
The final production frontend was uploaded through Direct Upload to the existing Cloudflare Pages Free project gateway-restaurant-erp. The accepted active-inventory deployment is 393297cd-5184-47ca-a2e9-820fe5bce51f. The preceding corrective deployment remains available for controlled rollback.
The production Gateway is erp-gateway-v2 version 1. Its source is backend/supabase/functions/erp-gateway-v2/index.js. The existing production project is fzmnjhjxzscyzposwfmz. No new project or paid resource is needed.
The root of web is the proposed frontend upload root. erp-config.json is intentionally unbound and disabled. Bind it through the approved deployment process and verify the resulting member hashes. Publishing this repository is not itself an approval to redeploy Supabase or Cloudflare.
The database source preserves the accepted schema logic. Private mappings, controller approvals, source snapshot and recovery verification are prerequisites for any future migration. Do not rerun the historical production migration.

## GitHub
The approved starting commit is 201c8aaa4c3acefba8eabdcb18131c0b5b4a0f68. The owner selected release/week7-final as the proposed branch. No branch was created during candidate preparation.
GitHub has an active dynamic Pages build/deployment workflow associated with main. Prior public workflow and deployment metadata show main publishing the historical GitHub Pages site. Exact Pages settings and private webhooks were not available through the unauthenticated API.
Cloudflare was deployed by Direct Upload. This does not prove there are no private external integrations. Publishing a separate branch cannot guarantee that no external deployment occurs. Review the authorized destination and trigger consequences before any future push.
No workflow, deploy hook, automatic migration or hosting configuration change is introduced by this candidate.
