# Source template and deployed configuration
The public source web/erp-x1/erp-config.json intentionally has enabled=false and key=null.
Its SHA-256 is 959c7cd935b276d443d7f221ade2d19f4cef0ccfbf8dc670f15f7c1bab8410e7.
The accepted deployed file has enabled=true and the existing public publishable configuration.
Its SHA-256 is 7b79533a2e8848c16fa76fbe2f7b0ca9da99270e1f1a66e239ee363e660df678.
Only enabled and key differ. Project reference, release and production origin agree. The source manifest and deployment manifest are deliberately separate.
No access token, service-role credential, database password, signing key or recovery material belongs in the frontend. Public project references and public origins are identifiers, not privileged secrets.
The historical tracked week2-config.js is preserved unchanged for historical source integrity. It is not the final Week 7 configuration template.
