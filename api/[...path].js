import { createApp } from '../server/app.js'

// Vercel's catch-all function receives /api/health and /api/inquiries.
// Static frontend assets are delivered from the Vite dist output via CDN.
export default createApp({ serveStatic: false })
