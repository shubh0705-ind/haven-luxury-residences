# HAVEN — Luxury Private Residence

A responsive luxury real-estate concept website for a contemporary villa in Goa, built with React and Vite.

## Requirements

- Node.js 22.12 or newer (22.x recommended)
- npm

## Local development

```bash
npm ci
npm run dev
```

The development command starts the Vite frontend and the local enquiry API together. Both development servers bind to loopback addresses by default; Vite proxies `/api` requests to the API on port 3001. Open the local URL printed by Vite (normally `http://127.0.0.1:5173`). Do not expose the Vite development server to the public internet.

## Automated checks and production build

```bash
npm ci
npm audit --audit-level=high
npm test
npm run build
npm start
```

The production server serves the built frontend and API on port 3000 (or `PORT` if set). Production hosting must terminate HTTPS, redirect HTTP to HTTPS, and expose only the intended public web port. Do not publish the API development port.

## Enquiry API and data protection

- `GET /api/health` — health check
- `POST /api/inquiries` — validates and stores an enquiry
- Server-side validation and an allowlist for enquiry type
- 12 KB JSON body limit; compressed JSON request bodies are rejected
- Rate limiting and a honeypot field
- Same-origin checks for browser write requests
- Security headers, including a restrictive Content Security Policy
- Enquiries are appended to `DATA_DIR/inquiries.jsonl` (default: `./data/inquiries.jsonl`)

The API stores enquiries on the server; it does not send email or integrate with a CRM. Use a dedicated persistent private volume for `DATA_DIR`, outside the public `dist` directory. The application sets the directory to mode `0700` and the enquiry file to `0600` on supported POSIX hosts. Back up the data securely, restrict host/operator access, set a retention/deletion period, and display a client-approved privacy notice before collecting real customer information.

If the application is behind a reverse proxy, configure `TRUST_PROXY_HOPS` to the exact number of trusted proxy hops (1–5). Do not use unrestricted proxy trust. The proxy must preserve the original Host header, prevent direct public access to the application port, and replace forwarded headers so clients cannot supply trusted proxy values.

## Security and dependency maintenance

- Commit and install the reviewed `package-lock.json` with `npm ci`.
- CI runs `npm audit --audit-level=high`, tests and a production build.
- Dependabot checks npm packages and GitHub Actions weekly.
- The Vite development server is restricted to loopback.
- The API rejects compressed request bodies, validates same-origin browser writes, and applies a restrictive CSP.

Security controls reduce risk but do not replace deployment hardening, vulnerability monitoring, backups, access governance or periodic penetration testing.

## Assets and experience

- `public/images/` includes the generated villa exterior, living room, kitchen, bedroom and pool/garden WebP assets.
- `public/videos/` includes the exterior orbit and property film MP4.
- Cinematic villa hero, responsive navigation, gallery, scene viewer, day/evening treatment, looping orbit and enquiry modal.

## Accuracy and production checklist

- Villa visuals are AI-generated architectural concept artwork, not verified photographs of a built property.
- Verify property size, room counts, address, coordinates and all marketing statements before commercial publication.
- Agree the privacy notice, data controller, access, backups and retention with the client.
- This is an image/video-based architectural presentation, not a real-time navigable 3D model.
