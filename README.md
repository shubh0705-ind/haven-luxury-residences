# HAVEN — Luxury Private Residence

A responsive luxury real-estate concept website for a contemporary villa in Goa, built with React and Vite.

## Requirements
- Node.js 20 or 22
- npm

## Local development

```bash
npm install
npm run dev
```

The dev command starts the Vite frontend and the local enquiry API together. Vite proxies `/api` requests to the API on port 3001. Open the URL printed by Vite (normally `http://localhost:5173`).

## Automated checks and production build

```bash
npm test
npm run build
npm start
```

The production server serves the built frontend and API on port 3000 (or `PORT` if set).

## Enquiry API
- `GET /api/health` — health check
- `POST /api/inquiries` — validates and stores a private enquiry
- Server-side validation for name, email, phone, interest and message
- JSON request body size limit, rate limiting and hidden honeypot field
- Enquiries are appended to `DATA_DIR/inquiries.jsonl` (default: `./data/inquiries.jsonl`)

The API stores enquiries on the server; it does not send email or integrate with a CRM. For production, set `DATA_DIR` to a persistent private volume, restrict server/file access, configure backups and retention, and add the final client-approved privacy notice and contact workflow.

## Assets
- `public/images/` includes the generated villa exterior, living room, kitchen, bedroom and pool/garden WebP assets.
- `public/videos/` includes the slower 48 fps wide exterior orbit and the property film MP4.

## Experience
- Cinematic villa hero with pointer parallax
- Responsive navigation and mobile menu
- Exterior, living room, kitchen, master suite and pool/garden gallery
- Scene viewer with previous/next navigation
- Day/evening visual treatment
- Looping 360° orbit and full property-film video modals
- Private-viewing enquiry modal with server-side validation and persistence

## Accuracy and production checklist
- Villa visuals are AI-generated architectural concept artwork, not verified photographs of a built property.
- Verify property size, room counts, address, coordinates and all marketing statements before commercial publication.
- Provide a client-approved privacy notice and retention policy before collecting real customer data.
- This is an image/video-based architectural presentation, not a real-time navigable 3D model.
