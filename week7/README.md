# Week 7 final delivery
The production application is https://gateway-restaurant-erp.pages.dev/. The repository is https://github.com/kevinlu537/restaurant-erp. Production uses restaurant-erp-dev / fzmnjhjxzscyzposwfmz.
This delivery preserves the Week 1 through Week 6 tracked tree and adds the final integrated Week 7 source and sanitized documentation.

## Layout
- web contains the final corrected frontend and an intentionally disabled configuration template.
- backend contains the deployed Gateway source and configuration templates.
- database contains two exact schema source sections included in the accepted production migration.
- deployment contains the source-versus-production binding explanation and actual deployment member hashes.
- docs contains operating instructions, evidence scope and known limitations.

## Reproduction boundaries
The frontend uses plain browser JavaScript modules, HTML and CSS with no bundler. Serve web as the site root only after supplying an authorized publishable configuration. The exact production origin and root pathname guards are intentional. An arbitrary localhost origin or a GitHub Pages subpath will not pass those guards.
The Gateway uses Deno with pinned npm imports in its source and resolves credentials from approved hosted environment settings. Never put privileged values into web.
The two SQL source files are immutable reference sections, not an installer. They assume the reviewed PostgreSQL roles, Auth environment and versioned prerequisites. Production data mappings, cutover controller, approvals and recovery inputs are private. Do not apply these files to an existing production project.
No dependency installation, schema execution or cloud operation runs as part of this delivery preparation. See docs/DEPLOYMENT.md.

## Applying this delivery candidate
The candidate is a patch of 32 ADD/MODIFY files for approved baseline 201c8aaa4c3acefba8eabdcb18131c0b5b4a0f68. The other 48 tracked files remain unchanged in that repository and are not repackaged here. Private review metadata records their hashes.
