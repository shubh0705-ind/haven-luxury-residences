import { createApp } from './app.js'

const port = Number(process.env.API_PORT || 3001)
const host = process.env.API_HOST || '127.0.0.1'

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('API_PORT must be a valid TCP port.')
}

const app = createApp()
app.listen(port, host, () => console.log('HAVEN API listening on ' + host + ':' + port))
