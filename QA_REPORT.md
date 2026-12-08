# HAVEN QA and Security Hardening Report

**Audit date:** 2026-12-08  
**Repository:** `shubh0705-ind/haven-luxury-residences`  
**Branch:** `security-hardening`

## Security issues addressed

- Vite is pinned to patched release 6.4.6. Development and preview servers bind to loopback by default; never expose a Vite development server publicly.
- body-parser is pinned and overridden to 1.20.9. The enquiry API also disables compressed request-body inflation because this endpoint does not need compressed JSON.
- Helmet Content Security Policy is enabled with a restrictive same-origin policy and explicit allowances for the Google Fonts stylesheet/font hosts used by the page.
- API responses are marked `Cache-Control: no-store`.
- Browser write requests are checked against the request host and Fetch Metadata to reject cross-site browser writes.
- Enquiry types are allowlisted server-side.
- Enquiry data is stored in a directory with POSIX mode `0700` and a file with mode `0600`; symlink-following is disabled when opening the record file on platforms that support `O_NOFOLLOW`.
- The configured enquiry directory is rejected if it resolves inside the public `dist` directory.
- Reverse-proxy trust is disabled by default and can only be enabled with an explicit integer `TRUST_PROXY_HOPS` from 1 to 5.
- Development and production listen ports are validated.
- A committed npm lockfile is used by CI through `npm ci`.
- CI runs `npm audit --audit-level=high`, regression tests and a production build.
- Dependabot is configured for weekly npm and GitHub Actions dependency updates.

## Latest automated verification

[Security hardening workflow run #48110656099](https://github.com/shubh0705-ind/haven-luxury-residences/actions/runs/48110656099)

- Dependency installation from lockfile: PASS
- npm audit: **0 vulnerabilities reported**
- Automated tests: **14 passed, 0 failed**
- Production Vite build: PASS

## Security regression tests

The test suite checks:
- Content Security Policy, HSTS, frame protection, Permissions Policy, MIME-sniffing protection, referrer policy and no-store API responses
- rejection of cross-origin browser POST requests
- rejection of compressed JSON bodies without process termination
- enforcement of the 8-request/15-minute enquiry rate limit
- private enquiry directory/file permissions
- refusal to place enquiry records inside public `dist`
- invalid enquiry type rejection
- prior validation, honeypot, API persistence and media integrity behavior

## Remaining production controls that require the hosting owner

A green unit/integration suite and npm audit do not prove that a public deployment is completely secure. Verify these on the actual deployment:
1. HTTPS certificate is valid and HTTP redirects to HTTPS; HSTS is present on HTTPS responses.
2. Only the intended public HTTPS ingress is exposed; the Node app and API development ports are private behind the reverse proxy.
3. `DATA_DIR` is a dedicated persistent private volume outside `dist`; backups, access restrictions and retention/deletion are configured.
4. `TRUST_PROXY_HOPS` matches the real trusted proxy topology; do not enable unrestricted proxy trust.
5. Hosting secrets and environment variables are private and scoped; no real customer data is committed to Git.
6. The client approves the privacy notice, data controller, enquiry access process and retention period.
7. Run external scanning and browser checks against the live hostname, including CSP compatibility and exposed services.

## Accuracy note

The villa visuals are AI-generated architectural concept artwork, not verified photos of a completed property. The orbit and property film are image-based visualizations, not a true 3D reconstruction or navigable 360-degree capture.
