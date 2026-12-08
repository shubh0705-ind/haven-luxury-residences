# HAVEN QA and Security Hardening Report

**Audit date:** 2026-12-08  
**Repository:** `shubh0705-ind/haven-luxury-residences`  
**Hardening branch:** `security-hardening`

## Security issues addressed in this hardening change

- Vite is pinned to patched release 6.4.6 and both Vite development/preview servers bind to loopback by default. Do not expose a development server publicly.
- body-parser is pinned and overridden to 1.20.9; the enquiry API also disables compressed request-body inflation because this endpoint does not need compressed JSON.
- Helmet Content Security Policy is enabled with a restrictive same-origin policy and explicit allowances for the Google Fonts stylesheet/font hosts used by the page.
- API responses are marked `Cache-Control: no-store`.
- Browser write requests are checked for same-origin `Origin` and Fetch Metadata values.
- Enquiry types are allowlisted server-side.
- Enquiry data is stored in a directory with POSIX mode `0700` and a file with mode `0600`; symlink-following is disabled when opening the record file on platforms that support `O_NOFOLLOW`.
- The configured enquiry directory is rejected if it resolves inside the public `dist` directory.
- Reverse-proxy trust is disabled by default and can only be enabled with an explicit integer `TRUST_PROXY_HOPS` from 1 to 5.
- Development and production listen ports are validated.
- The CI workflow installs from a lockfile, runs npm audit at high severity, runs regression tests, and builds production assets.
- Dependabot is configured for weekly npm and GitHub Actions dependency updates.

## Regression tests added

The test suite now checks:
- CSP, frame, MIME-sniffing, referrer and cache headers
- rejection of cross-origin browser POST requests
- rejection of compressed JSON bodies without process termination
- private enquiry directory/file permissions
- invalid enquiry types
- prior validation, honeypot, API persistence and media integrity behavior

## Security verification boundaries

A green unit/integration suite and npm audit do not prove that a public deployment is completely secure. Live verification is still required for TLS certificates, HTTP-to-HTTPS redirects, HSTS observed over HTTPS, reverse-proxy rules, firewall exposure, hosting environment variables, persistent-volume permissions, backups, retention, access to enquiry records, cross-browser CSP compatibility and external penetration testing.

Production launch requirements:
1. Use HTTPS at the public edge and redirect HTTP to HTTPS.
2. Store `DATA_DIR` on a dedicated persistent private volume outside `dist`.
3. Keep the Node application port private behind the reverse proxy; expose only the intended HTTPS ingress.
4. Configure `TRUST_PROXY_HOPS` only to match the actual trusted proxy topology.
5. Set a client-approved privacy notice and data retention/deletion process.
6. Perform live external security scans and browser checks against the deployed domain.

## Functional test baseline before hardening

The previous main-branch CI run completed eight automated tests and a production build successfully. The hardening branch adds explicit security regression coverage; the result of its new CI/audit run must be checked before merging.

## Accuracy note

The villa visuals are AI-generated architectural concept artwork, not verified photos of a completed property. The orbit and property film are image-based visualizations, not a true 3D reconstruction or navigable 360-degree capture.
