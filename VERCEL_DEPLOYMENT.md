# HAVEN — Vercel deployment configuration

The Vite frontend builds to `dist/`. Vercel serves the static frontend from its CDN and deploys the Node/Express catch-all function at `api/[...path].js`, which handles `/api/health` and `/api/inquiries`. The self-hosted `server/index.js` process is for non-Vercel hosting.

## 1. Persistent enquiry storage — required

Vercel Function filesystems are not durable lead storage. Create a Supabase project and run:

`supabase/migrations/001_create_haven_inquiries.sql`

Add these **server-only** Vercel environment variables to Preview and Production:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

The service-role key bypasses Row Level Security and must never appear in a `VITE_*` value or browser bundle. Restrict project access and rotate the key if exposed.

## 2. Email notifications — required for the current production workflow

Verify a sender domain with Resend and add:

- `RESEND_API_KEY`
- `ENQUIRY_TO_EMAIL` — the property owner's approved lead recipient
- `ENQUIRY_FROM_EMAIL` — an address on the verified sender domain, e.g. `HAVEN <enquiries@your-domain>`

The API first stores the enquiry in Supabase, then calls Resend. A stored enquiry returns success even if the email notification fails; the API response marks `notificationSent=false` and the reference ID remains available for log/database follow-up.

## 3. Client-approved public website values

Set the following Vercel build-time variables only after receiving them from the client:

- `VITE_SITE_NAME`, `VITE_PROPERTY_AREA`, `VITE_PROPERTY_ADDRESS`
- `VITE_PROPERTY_MAP_URL` — approved HTTPS map destination only
- `VITE_PROPERTY_BEDROOMS`, `VITE_PROPERTY_POOL`, `VITE_PROPERTY_BUILT_UP_AREA`, `VITE_PROPERTY_LEVELS` — verified facts only
- `VITE_BRAND_LOGO_URL` — same-origin public asset path, for example `/images/client-logo.svg`
- `VITE_CONTACT_EMAIL`, `VITE_CONTACT_PHONE`, `VITE_WHATSAPP_NUMBER`, `VITE_INSTAGRAM_URL`
- `VITE_PRIVACY_CONTROLLER`, `VITE_PRIVACY_CONTACT_EMAIL`, `VITE_PRIVACY_POLICY_URL`, `VITE_DATA_RETENTION_PERIOD`
- `VITE_PRIVACY_NOTICE_APPROVED=true` only after the complete privacy notice has been approved for publication

Also set these **server-only** variables, matching the approved public policy details:
- `PRIVACY_NOTICE_APPROVED=true`
- `PRIVACY_POLICY_URL` — the complete approved HTTPS privacy notice URL
- `PRIVACY_CONTROLLER` — the correct legal/operating entity
- `PRIVACY_CONTACT_EMAIL` — monitored privacy contact email
- `DATA_RETENTION_PERIOD` — the operator-approved retention rule

The API requires all of these privacy fields, Supabase and Resend to be configured before reporting readiness. The frontend calls `/api/health` and keeps the submit action disabled while the service is not ready. The API independently checks readiness and fails closed.

**Important:** `VITE_*` values are public build-time values. Never put secrets, API keys, passwords or service-role credentials in them. Changing these values requires a new Vercel deployment. The privacy summary in the UI is not a complete privacy policy.

## 4. Deploy and verify

1. Import `shubh0705-ind/haven-luxury-residences` into Vercel.
2. Keep Root Directory at the repository root.
3. Use npm and Node.js 22.x or newer.
4. Confirm Build Command `npm run build` and Output Directory `dist` (also defined in `vercel.json`).
5. Configure Supabase and Resend server-only values for Preview; configure approved public `VITE_*` facts/contact/privacy values before building the Preview.
6. Deploy a Preview and check `/api/health` returns HTTP 200 with all readiness fields true.
7. Submit a test enquiry. Verify the database row uses the correct `created_at` column and confirm the Resend email arrives at the approved recipient.
8. Test desktop/mobile navigation, gallery controls, 3D interactions, reduced-motion behavior, form validation, failure states and responsive layout in real browsers.
9. Review the preview URL's HTTPS, security headers, browser console, network errors and serverless function logs.
10. Obtain written client sign-off before promoting the deployment to Production.

## 5. Operational controls

- Add a shared Vercel Firewall/WAF rate limit to `POST /api/inquiries`. The Express in-memory limiter is per function instance and is not a globally shared quota.
- Keep Supabase and Resend secrets server-side, use least privilege and rotate exposed credentials.
- Configure database backups, access governance and an approved retention/deletion process.
- Confirm HTTPS, HTTP-to-HTTPS redirect, HSTS, CSP and cache headers against the deployed domain.
- Run external vulnerability scans and a manual security review before handling real customer data.

## 6. Scope and accuracy

The interactive 3D section is a procedural architectural study built with Three.js, not a survey-accurate or architect-approved reconstruction. Replace it with the owner/architect-approved GLB/CAD asset or obtain written approval of the conceptual design. Do not publish dimensions or imply that it represents the exact completed residence without verification.

All supplied image/video assets are AI-generated concepts, not verified property photographs. Replace them with licensed real imagery or retain a clear disclosure and obtain the client's approval.
