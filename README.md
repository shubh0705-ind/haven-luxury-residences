# HAVEN — Luxury Private Residence

A responsive luxury villa concept website for Goa, built with React, Vite, Three.js and Express.

## Requirements

- Node.js 22.12 or newer
- npm

## Local development

```bash
npm ci
npm run dev
```

The development command starts the Vite frontend and the local enquiry API together. Both servers bind to loopback addresses by default; Vite proxies `/api` requests to the API on port 3001. Open the local URL printed by Vite (normally `http://127.0.0.1:5173`). Do not expose the development servers to the public internet.

Copy `.env.example` to `.env` to configure client-supplied website facts and contact details. `VITE_*` values are embedded in the public frontend bundle; never put secrets in those variables.

## Automated checks and production build

```bash
npm ci
npm audit --audit-level=high
npm test
npm run build
npm start
```

The self-hosted production server serves the built frontend and API on port 3000 (or `PORT` if set). See [VERCEL_DEPLOYMENT.md](./VERCEL_DEPLOYMENT.md) for the Vercel serverless configuration.

## Website experience

- Responsive single-page presentation with an asset-aware preloader, editorial hero, architecture showcase, interiors, outdoor living, pinned desktop gallery, location, contact and privacy summary.
- GSAP + ScrollTrigger reveals, image parallax, reading progress and horizontal gallery storytelling, with reduced-motion support.
- Smooth exterior camera presets in the interactive Three.js model; orbit, zoom, pan, reset, auto-rotation and animated day/evening lighting remain available.
- Day/evening visual treatment, mobile navigation and gallery scene viewer.
- An interactive Three.js architectural concept model with orbit, zoom, pan, reset, auto-rotation and lighting controls.
- Optional property film video.
- Configurable client logo, verified specifications, location/map link, email, phone, WhatsApp and Instagram contacts.

The 3D scene is a procedural concept model. It is not a measured or architect-approved model of an existing building. Replace or calibrate it against the owner's approved CAD/GLB source before representing it as the exact property.

All current architectural imagery and video are AI-generated concept artwork, not verified photographs or proof of a completed property. The gallery labels this explicitly. Obtain client approval or replace these assets with genuine, licensed property photography before commercial publication.

## Enquiry API and data protection

- `GET /api/health` reports production enquiry readiness.
- `POST /api/inquiries` validates and stores a private viewing enquiry.
- Server-side field validation and enquiry-type allowlist.
- 12 KB JSON body limit; compressed JSON is rejected.
- In-memory rate limiting and a honeypot field.
- Same-origin checks for browser write requests.
- Helmet security headers and restrictive Content Security Policy.
- Self-hosted local fallback writes to `DATA_DIR/inquiries.jsonl` with directory mode `0700` and file mode `0600` on supported POSIX systems.
- Vercel production submissions require Supabase persistent storage, Resend email notification settings and a complete server-side privacy approval configuration (approved HTTPS policy URL, data controller, privacy contact and retention rule). Vercel Functions do not use ephemeral local files as the lead database.

Run the SQL migration at `supabase/migrations/001_create_haven_inquiries.sql` in the project's Supabase instance. Configure all server-side credentials as Vercel environment variables; do not expose the Supabase service-role key or Resend API key in the browser. Exact steps and required values are in [VERCEL_DEPLOYMENT.md](./VERCEL_DEPLOYMENT.md).

The privacy section is only a summary. The property owner/operator must provide and approve a complete privacy notice, data controller/contact details, purpose/legal basis, data subject rights, retention and deletion process, and enquiry access arrangements. Production submissions remain disabled until the API readiness check confirms the configured server-side storage, notification and approval flags. This code does not establish legal compliance or replace legal review.

The Express in-memory rate limit is process/instance-local. Configure a shared edge/WAF rate limit for `POST /api/inquiries` on Vercel before production traffic.

## Security and verification

- CI runs `npm ci`, `npm audit --audit-level=high`, Node tests and the production build.
- Dependabot checks npm and GitHub Actions dependencies weekly.
- Vite dev/preview servers bind to loopback.
- Security controls reduce risk but do not replace deployed-domain testing, backups, access governance, monitoring or periodic penetration testing.

See [PHASE1_REMEDIATION.md](./PHASE1_REMEDIATION.md) for the current remediation evidence and release blockers.

## Phase 1 client approval items

The following cannot be fabricated or fully closed by code changes:
- Client-approved Figma/mockup and recorded design sign-off.
- Verified property address, coordinates, room counts, pool, area, levels, pricing and availability.
- Genuine approved property imagery or explicit approval of the AI-generated concept visuals.
- The official logo, sales phone/email/WhatsApp/Instagram and approved map link.
- Client's selected lead recipient, verified sender domain, Supabase project and privacy-policy approval.
- Final confirmation whether CRM, admin enquiry management, listing CRUD or other pages are in the agreed scope.
- Owner/architect approval of the procedural 3D model or supply of the correct GLB/CAD asset.
