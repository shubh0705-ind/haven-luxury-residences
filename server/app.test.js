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


async function withConfiguredVercelServer(run, env, fetchImpl) {
  const server = createApp({ runtime: true, env, fetchImpl }).listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  const address = server.address()
  try {
    await run('http://127.0.0.1:' + address.port)
  } finally {
    await new Promise(resolve => server.close(resolve))
  }
}

const productionEnv = {
  SUPABASE_URL: 'https://haven-test.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key',
  RESEND_API_KEY: 'test-resend-key',
  ENQUIRY_TO_EMAIL: 'owner@example.com',
  ENQUIRY_FROM_EMAIL: 'HAVEN <enquiries@example.com>',
  PRIVACY_NOTICE_APPROVED: 'true',
  PRIVACY_POLICY_URL: 'https://example.com/privacy',
  PRIVACY_CONTROLLER: 'Example Property Operator',
  PRIVACY_CONTACT_EMAIL: 'privacy@example.com',
  DATA_RETENTION_PERIOD: '12 months after last contact'
}

test('Vercel production readiness fails closed when storage, email or approved privacy details are missing', async () => {
  await withConfiguredVercelServer(async base => {
    const health = await fetch(base + '/api/health')
    assert.equal(health.status, 503)
    const payload = await health.json()
    assert.equal(payload.status, 'not_ready')
    assert.equal(payload.readiness.persistentStorage, false)
    assert.equal(payload.readiness.emailNotifications, false)

    const submission = await fetch(base + '/api/inquiries', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Visitor',
        email: 'visitor@example.com',
        interest: 'Private viewing'
      })
    })
    assert.equal(submission.status, 503)
  }, { VERCEL: '1', PRIVACY_NOTICE_APPROVED: 'false' }, async () => {
    throw new Error('External services must not be called before readiness checks pass.')
  })
})

test('Vercel stores the correctly mapped Supabase record and sends a Resend notification', async () => {
  const calls = []
  const fakeFetch = async (url, options) => {
    calls.push({ url, options })
    return new Response(null, { status: 201 })
  }

  await withConfiguredVercelServer(async base => {
    const health = await fetch(base + '/api/health')
    assert.equal(health.status, 200)
    const readiness = await health.json()
    assert.deepEqual(readiness.readiness, {
      persistentStorage: true,
      emailNotifications: true,
      privacyNoticeApproved: true
    })

    const response = await fetch(base + '/api/inquiries', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Visitor',
        email: 'visitor@example.com',
        phone: '+91 98765 43210',
        interest: 'Private viewing',
        message: 'Please arrange a private viewing.'
      })
    })
    const payload = await response.json()
    assert.equal(response.status, 201)
    assert.equal(payload.storage, 'supabase')
    assert.equal(payload.notificationSent, true)
    assert.equal(calls.length, 2)

    const databaseCall = calls.find(call => call.url.endsWith('/rest/v1/haven_inquiries'))
    const emailCall = calls.find(call => call.url === 'https://api.resend.com/emails')
    assert.ok(databaseCall)
    assert.ok(emailCall)

    const row = JSON.parse(databaseCall.options.body)
    assert.equal(row.id, payload.referenceId)
    assert.ok(row.created_at)
    assert.equal(row.createdAt, undefined)
    assert.equal(row.email, 'visitor@example.com')
    assert.equal(databaseCall.options.headers.apikey, 'test-service-role-key')

    const email = JSON.parse(emailCall.options.body)
    assert.deepEqual(email.to, ['owner@example.com'])
    assert.match(email.text, /visitor@example.com/)
    assert.match(email.text, new RegExp(payload.referenceId))
  }, productionEnv, fakeFetch)
})

test('Vercel returns a storage error rather than claiming a failed database write succeeded', async () => {
  const fakeFetch = async () => new Response(null, { status: 500 })
  await withConfiguredVercelServer(async base => {
    const response = await fetch(base + '/api/inquiries', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Visitor',
        email: 'visitor@example.com',
        interest: 'Property details'
      })
    })
    assert.equal(response.status, 502)
    assert.match((await response.json()).message, /secure database/)
  }, productionEnv, fakeFetch)
})


test('Vercel readiness rejects an approval flag without a complete privacy policy configuration', async () => {
  const incompleteEnv = {
    ...productionEnv,
    PRIVACY_POLICY_URL: '',
    PRIVACY_CONTACT_EMAIL: ''
  }
  await withConfiguredVercelServer(async base => {
    const response = await fetch(base + '/api/health')
    assert.equal(response.status, 503)
    const payload = await response.json()
    assert.equal(payload.readiness.persistentStorage, true)
    assert.equal(payload.readiness.emailNotifications, true)
    assert.equal(payload.readiness.privacyNoticeApproved, false)
  }, incompleteEnv, async () => {
    throw new Error('External services must not be called for an incomplete privacy configuration.')
  })
})


test('Vercel readiness rejects unsafe database URLs and invalid notification addresses', async () => {
  const invalidEnv = {
    ...productionEnv,
    SUPABASE_URL: 'http://haven-test.supabase.co',
    ENQUIRY_TO_EMAIL: 'not-an-email'
  }
  await withConfiguredVercelServer(async base => {
    const response = await fetch(base + '/api/health')
    assert.equal(response.status, 503)
    const payload = await response.json()
    assert.equal(payload.readiness.persistentStorage, false)
    assert.equal(payload.readiness.emailNotifications, false)
    assert.equal(payload.readiness.privacyNoticeApproved, true)
  }, invalidEnv, async () => {
    throw new Error('External services must not be called with invalid production settings.')
  })
})
