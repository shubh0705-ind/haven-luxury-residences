import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { createApp } from './app.js'

async function withServer(run) {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), 'haven-test-'))
  const server = createApp({ dataDirectory }).listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  const address = server.address()
  try {
    await run('http://127.0.0.1:' + address.port, dataDirectory)
  } finally {
    await new Promise(resolve => server.close(resolve))
    await rm(dataDirectory, { recursive: true, force: true })
  }
}

test('health endpoint reports the API as ready', async () => {
  await withServer(async base => {
    const response = await fetch(base + '/api/health')
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { status: 'ok', service: 'haven-api' })
  })
})

test('valid enquiry is persisted with private filesystem permissions', async () => {
  await withServer(async (base, dataDirectory) => {
    const response = await fetch(base + '/api/inquiries', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Visitor',
        email: 'visitor@example.com',
        phone: '+91 98765 43210',
        interest: 'Private viewing',
        message: 'I would like to arrange a viewing.'
      })
    })
    const payload = await response.json()
    assert.equal(response.status, 201)
    assert.ok(payload.referenceId)
    const stored = await readFile(path.join(dataDirectory, 'inquiries.jsonl'), 'utf8')
    const record = JSON.parse(stored.trim())
    assert.equal(record.id, payload.referenceId)
    assert.equal(record.email, 'visitor@example.com')

    const directoryInfo = await stat(dataDirectory)
    const fileInfo = await stat(path.join(dataDirectory, 'inquiries.jsonl'))
    assert.equal(directoryInfo.mode & 0o777, 0o700)
    assert.equal(fileInfo.mode & 0o777, 0o600)
  })
})

test('invalid enquiry returns 400 and is not persisted', async () => {
  await withServer(async (base, dataDirectory) => {
    const response = await fetch(base + '/api/inquiries', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: '', email: 'bad-email' })
    })
    const payload = await response.json()
    assert.equal(response.status, 400)
    assert.ok(payload.errors.name)
    assert.ok(payload.errors.email)
    await assert.rejects(readFile(path.join(dataDirectory, 'inquiries.jsonl'), 'utf8'))
  })
})
