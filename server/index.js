import { createApp } from './app.js'

const port = Number(process.env.PORT || 3000)
const host = process.env.HOST || '0.0.0.0'

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid TCP port.')
}

const app = createApp({ serveStatic: true })
app.listen(port, host, () => console.log('HAVEN website listening on ' + host + ':' + port))
