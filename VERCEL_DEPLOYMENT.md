# HAVEN — Vercel deployment configuration

The Vite frontend builds to `dist/`. Vercel serves the static output from its CDN and routes `/api/*` to the Express Node function in `api/index.js`. The local `server/index.js` process is for self-hosted deployments; Vercel should use the serverless function entrypoint.

## 1. Configure persistent enquiry storage

Vercel Function filesystem writes are not a durable lead database. Create a Supabase project and run:

`supabase/migrations/001_create_haven_inquiries.sql`

Then add these **server-only** Vercel environment variables for Preview and Production:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Never expose the service-role key in a `VITE_*` variable or in browser code.

## 2. Configure email notifications

Verify a sender domain with Resend and add:

- `RESEND_API_KEY`
- `ENQUIRY_TO_EMAIL` — the client's lead recipient
- `ENQUIRY_FROM_EMAIL` — a sender address on the verified domain

The API stores the enquiry first and then sends an email notification. If email delivery fails after storage succeeds, the API returns that the enquiry was stored but the notification could not be sent; check Supabase and Resend logs.

## 3. Complete public site configuration

Set the following Vercel environment variables before building:

- `VITE_PROPERTY_AREA` and, when verified, `VITE_PROPERTY_ADDRESS`
- `VITE_PROPERTY_MAP_URL` — an approved map URL only
- `VITE_PROPERTY_BEDROOMS`, `VITE_PROPERTY_POOL`, `VITE_PROPERTY_BUILT_UP_AREA`, `VITE_PROPERTY_LEVELS` — verified facts only
- `VITE_CONTACT_EMAIL`, `VITE_CONTACT_PHONE`, `VITE_WHATSAPP_NUMBER`
- `VITE_INSTAGRAM_URL`, `VITE_BRAND_LOGO_URL`, when supplied
- `VITE_PRIVACY_CONTROLLER`, `VITE_PRIVACY_CONTACT_EMAIL`, `VITE_DATA_RETENTION_PERIOD`
- `VITE_PRIVACY_NOTICE_APPROVED=true` only after the client approves the notice

Also set server-only `PRIVACY_NOTICE_APPROVED=true` after that same approval. Production API writes fail closed until Supabase, Resend and privacy approval are configured.

**Important:** `VITE_*` values are public build-time values. Never put passwords, API keys or service-role credentials in them. Changing them requires a new Vercel deployment.

## 4. Deploy

1. Import `shubh0705-ind/haven-luxury-residences` into Vercel.
2. Keep the Root Directory at the repository root.
3. Use the package manager npm and Node.js 22.x or newer.
4. Confirm the build command is `npm run build` and output directory is `dist` (also defined in `vercel.json`).
5. Configure the environment variables above for Preview first.
6. Deploy a Preview, test `/api/health`, submit a test enquiry, verify the Supabase row and notification email, and test the site on mobile and desktop.
7. Only after client sign-off and a clean Preview test, promote to Production.

## 5. Operational controls

- Apply Vercel Firewall/rate-limit controls to `POST /api/inquiries`; Express's in-memory rate-limit store is per function instance and is not a shared global quota across Vercel instances.
- Keep the Supabase service-role key and Resend key server-side; rotate them if exposed.
- Set database backups, access governance and a retention/deletion process.
- Verify HTTPS, redirects, HSTS, CSP, deployed environment variables, serverless function logs and email delivery in the actual deployment.

## 6. Scope boundaries

HAVEN's interactive 3D section is a procedural architectural concept model. It is not a survey-accurate reconstruction of a property. Replace or calibrate it against the client-approved CAD/GLB model before presenting dimensions or claiming it depicts the exact built residence.
