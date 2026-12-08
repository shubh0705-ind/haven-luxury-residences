import { createApp } from '../server/app.js'

// Vercel routes /api/* requests to this Node function. Static frontend assets
// are served from the Vite dist output through Vercel's CDN.
const app = createApp({ serveStatic: false })

export default app
