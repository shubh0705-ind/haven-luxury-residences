import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, stat } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { gzipSync } from 'node:zlib'
import { createApp } from './app.js'

async function withServer(run) {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), 'haven-security-'))
  const server = createApp({ dataDirectory }).listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  const address = server.address()
  try {
    await run('http://127.0.0.1:' + address.port)
  } finally {
    await new Promise(resolve => server.close(resolve))
    await rm(dataDirectory, { recursive: true, force: true })
  }
}

test('API responses include restrictive browser security headers', async () => {
  await withServer(async base => {
    const response = await fetch(base + '/api/health')
    const csp = response.headers.get('content-security-policy') || ''
    assert.match(csp, /script-src 'self'/)
    assert.match(csp, /frame-ancestors 'none'/)
    assert.match(csp, /object-src 'none'/)
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(response.headers.get('x-frame-options'), 'DENY')
    assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin')
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.equal(response.headers.get('x-powered-by'), null)
    assert.match(response.headers.get('strict-transport-security') || '', /max-age=/)
    assert.equal(response.headers.get('permissions-policy'), 'camera=(), geolocation=(), microphone=(), payment=(), usb=()')
  })
})

test('API rejects cross-site browser writes', async () => {
  await withServer(async base => {
    const response = await fetch(base + '/api/inquiries', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'https://attacker.example'
      },
      body: JSON.stringify({ name: 'Test Visitor', email: 'visitor@example.com' })
    })
    assert.equal(response.status, 403)
  })
})

test('API rejects compressed JSON without crashing the process', async () => {
  await withServer(async base => {
    const url = new URL(base + '/api/inquiries')
    const payload = gzipSync(Buffer.from(JSON.stringify({
      name: 'Test Visitor',
      email: 'visitor@example.com'
    })))
    const status = await new Promise((resolve, reject) => {
      const request = http.request({
        hostname: url.hostname,
        port: Number(url.port),
        path: url.pathname,
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'content-encoding': 'gzip',
          'content-length': payload.length
        }
      }, response => {
        response.resume()
        response.on('end', () => resolve(response.statusCode))
      })
      request.on('error', reject)
      request.end(payload)
    })
    assert.equal(status, 415)
    const health = await fetch(base + '/api/health')
    assert.equal(health.status, 200)
  })
})

test('refuses to store enquiry records inside the public dist directory', async () => {
  const unsafeDirectory = path.join(process.cwd(), 'dist', 'haven-private-test-' + randomUUID())
  const server = createApp({ dataDirectory: unsafeDirectory, serveStatic: true }).listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  const address = server.address()
  try {
    const response = await fetch('http://127.0.0.1:' + address.port + '/api/inquiries', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Test Visitor', email: 'visitor@example.com' })
    })
    assert.equal(response.status, 500)
    await assert.rejects(stat(unsafeDirectory))
  } finally {
    await new Promise(resolve => server.close(resolve))
    await rm(unsafeDirectory, { recursive: true, force: true })
  }
})

test('rate-limits bursts of enquiry submissions', async () => {
  await withServer(async base => {
    const statuses = []
    for (let index = 0; index < 9; index += 1) {
      const response = await fetch(base + '/api/inquiries', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: 'Rate Limit Visitor',
          email: 'visitor@example.com',
          message: 'Testing request throttling.'
        })
      })
      statuses.push(response.status)
    }
    assert.deepEqual(statuses.slice(0, 8), Array(8).fill(201))
    assert.equal(statuses[8], 429)
  })
})
