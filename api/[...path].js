import { createApp } from '../server/app.js'

// The index function handles /api. This catch-all function also routes
// nested endpoints such as /api/health and /api/inquiries to Express.
export default createApp({ serveStatic: false })
