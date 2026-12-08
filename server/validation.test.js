import test from 'node:test'
import assert from 'node:assert/strict'
import { validateInquiry } from './validation.js'

test('accepts a valid enquiry and normalizes the email address', () => {
  const result = validateInquiry({
    name: 'Shubham Dubey',
    email: '  SHUBHAM@example.com ',
    phone: '+91 98765 43210',
    interest: 'Private viewing',
    message: 'Please share details.'
  })
  assert.equal(result.valid, true)
  assert.equal(result.value.email, 'shubham@example.com')
  assert.deepEqual(result.errors, {})
})

test('rejects missing names and invalid email addresses', () => {
  const result = validateInquiry({ name: ' ', email: 'not-an-email' })
  assert.equal(result.valid, false)
  assert.ok(result.errors.name)
  assert.ok(result.errors.email)
})

test('rejects fields beyond the configured limits', () => {
  const result = validateInquiry({
    name: 'A'.repeat(101),
    email: 'a@example.com',
    phone: '1'.repeat(31),
    message: 'x'.repeat(2001)
  })
  assert.equal(result.valid, false)
  assert.ok(result.errors.name)
  assert.ok(result.errors.phone)
  assert.ok(result.errors.message)
})

test('rejects enquiry types that are not in the published options', () => {
  const result = validateInquiry({
    name: 'Test Visitor',
    email: 'visitor@example.com',
    interest: 'Administrative override'
  })
  assert.equal(result.valid, false)
  assert.ok(result.errors.interest)
})

test('detects the hidden spam honeypot', () => {
  const result = validateInquiry({
    name: 'Automated visitor',
    email: 'bot@example.com',
    website: 'https://spam.example'
  })
  assert.equal(result.valid, true)
  assert.equal(result.isSpam, true)
})
