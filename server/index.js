import { createApp } from './app.js'
const port = Number(process.env.PORT || 3000)
const host = process.env.HOST || '0.0.0.0'
const app = createApp({ serveStatic: true })
app.listen(port, host, () => console.log('HAVEN website listening on http://' + host + ':' + port))
