import express from 'express'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { validateInquiry } from './validation.js'

export function createApp({ dataDirectory = process.env.DATA_DIR || path.resolve('data'), serveStatic = false } = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.use(helmet({ contentSecurityPolicy: false }))
  app.use(express.json({ limit: '12kb', strict: true }))

  app.get('/api/health', (_req, res) => {
    res.set('Cache-Control', 'no-store')
    res.status(200).json({ status: 'ok', service: 'haven-api' })
  })

  app.post('/api/inquiries', rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 8,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => res.status(429).json({ message: 'Too many enquiries from this connection. Please try again later.' })
  }), async (req, res, next) => {
    try {
      const result = validateInquiry(req.body)
      if (!result.valid) {
        return res.status(400).json({
          message: 'Please check the information and try again.',
          errors: result.errors
        })
      }
      if (result.isSpam) {
        return res.status(201).json({ message: 'Thank you. Your enquiry has been received.' })
      }

      const record = {
        id: randomUUID(),
        createdAt: new Date().toISOString(),
        name: result.value.name,
        email: result.value.email,
        phone: result.value.phone,
        interest: result.value.interest,
        message: result.value.message
      }
      await fs.mkdir(dataDirectory, { recursive: true })
      await fs.appendFile(
        path.join(dataDirectory, 'inquiries.jsonl'),
        JSON.stringify(record) + '\n',
        { encoding: 'utf8', mode: 0o600 }
      )
      res.set('Cache-Control', 'no-store')
      return res.status(201).json({ message: 'Your enquiry has been received.', referenceId: record.id })
    } catch (error) {
      return next(error)
    }
  })

  app.use('/api', (_req, res) => res.status(404).json({ message: 'API endpoint not found.' }))

  if (serveStatic) {
    const distDirectory = path.resolve('dist')
    app.use(express.static(distDirectory, {
      index: false,
      maxAge: '1h',
      setHeaders(res, filePath) {
        if (filePath.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache')
      }
    }))
    app.get('*', (_req, res, next) => {
      res.sendFile(path.join(distDirectory, 'index.html'), error => error && next(error))
    })
  }

  app.use((error, _req, res, _next) => {
    if (error && error.type === 'entity.too.large') {
      return res.status(413).json({ message: 'The submitted information is too large.' })
    }
    if (error instanceof SyntaxError && 'body' in error) {
      return res.status(400).json({ message: 'The request body must contain valid JSON.' })
    }
    console.error('HAVEN API error:', error && error.message ? error.message : error)
    return res.status(500).json({ message: 'We could not save your enquiry. Please try again later.' })
  })

  return app
}
