import { createApp } from '../server/app.js'

// Vercel's documented Vite + Express layout uses api/index.js. The Vite
// preset serves dist as CDN assets while this Express app handles API routes.
export default createApp({ serveStatic: false })
