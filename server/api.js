import { createApp } from './app.js'
const port = Number(process.env.API_PORT || 3001)
const host = process.env.API_HOST || '127.0.0.1'
const app = createApp()
app.listen(port, host, () => console.log('HAVEN API listening on http://' + host + ':' + port))
