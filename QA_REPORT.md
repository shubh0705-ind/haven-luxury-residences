# HAVEN QA Report

**Test date:** 2026-12-08  
**Repository:** `shubh0705-ind/haven-luxury-residences`  
**Branch:** `main`  
**Current QA status:** Automated checks pass on the current `main` branch. Manual cross-browser/device testing remains.

## Fixed from the first audit

### Media assets restored
All locally referenced media assets are now tracked in the repository:
- `public/images/villa-exterior.webp`
- `public/images/living-room.webp`
- `public/images/kitchen.webp`
- `public/images/bedroom.webp`
- `public/images/pool-garden.webp`
- `public/videos/haven-360-orbit-wide.mp4`
- `public/videos/haven-property-film.mp4`

### Enquiry form now submits to a backend
The previous client-only success state has been replaced by a real `POST /api/inquiries` request. The API:
- validates and normalizes names and email addresses server-side
- limits field lengths and JSON payload size
- rate-limits enquiry submissions
- includes a hidden honeypot field for simple bot filtering
- writes accepted submissions to `DATA_DIR/inquiries.jsonl`
- returns an enquiry reference ID only after the record is saved

The API does not send email or connect to a CRM. Production hosting must provide a persistent private data volume through `DATA_DIR`, access controls, backups and a client-approved privacy/retention policy.

### Accessibility updates
- Clickable photo frames now use semantic buttons rather than a clickable `div`
- gallery images have descriptive alternative text
- gallery and enquiry dialogs expose dialog semantics
- Escape closes active dialogs
- keyboard focus indicators are visible
- form errors use an alert region and successful submission uses a live status region

## Automated test results — PASS

Latest GitHub Actions run: [Run #48107034050](https://github.com/shubh0705-ind/haven-luxury-residences/actions/runs/48107034050)

- Dependency installation: PASS
- Automated tests: **8 passed, 0 failed**
- Production build: PASS (Vite production bundle generated)
- Media integrity: PASS (all 5 WebP images and both MP4 files exist and pass file-signature checks)

The GitHub Actions workflow now runs:
1. `npm install --no-audit --no-fund`
2. `npm test` — validation and API integration tests
3. `npm run build` — Vite production build

The tests cover:
- valid enquiry normalization
- invalid name/email rejection
- maximum field lengths
- honeypot detection
- API health endpoint
- accepted enquiry persistence
- invalid enquiry rejection without persistence
- all 7 required media files exist and have valid WebP/MP4 file signatures

## Remaining manual release checks

Automated build/API tests do not substitute for browser-based E2E testing. Before client launch:
- run desktop and mobile browser checks on Chrome and Safari
- verify the images and MP4s load and play on target devices
- test keyboard-only gallery and dialog operation
- configure a persistent `DATA_DIR` on the production host
- agree how the client receives and manages stored enquiries
- verify all property facts and concept-art disclosures

## Important accuracy note

The villa visuals are AI-generated architectural concept artwork, not verified photos of a completed property. The orbit and property film are image-based visualizations, not a true 3D reconstruction or navigable 360-degree capture.
