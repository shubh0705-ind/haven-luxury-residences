import express from 'express'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import { constants as fsConstants } from 'node:fs'
import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { validateInquiry } from './validation.js'

const isVercelRuntime = process.env.VERCEL === '1'
const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '')
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
const resendApiKey = process.env.RESEND_API_KEY || ''
const enquiryToEmail = process.env.ENQUIRY_TO_EMAIL || ''
const enquiryFromEmail = process.env.ENQUIRY_FROM_EMAIL || ''
const privacyNoticeApproved = process.env.PRIVACY_NOTICE_APPROVED === 'true'

const hasPersistentDatabase = Boolean(supabaseUrl && supabaseServiceKey)
const hasEmailNotifications = Boolean(resendApiKey && enquiryToEmail && enquiryFromEmail)
const isProductionEnquiryReady = () => !isVercelRuntime || (
  hasPersistentDatabase && hasEmailNotifications && privacyNoticeApproved
)

const isInsideDirectory = (parent, candidate) => {
  const relative = path.relative(parent, candidate)
  return relative === '' || (relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative))
}

async function getPrivateDataDirectory(dataDirectory, distDirectory, serveStatic) {
  const absoluteDirectory = path.resolve(dataDirectory)
  if (serveStatic && isInsideDirectory(path.resolve(distDirectory), absoluteDirectory)) {
    throw new Error('DATA_DIR must be outside the public dist directory.')
  }
  await fs.mkdir(absoluteDirectory, { recursive: true, mode: 0o700 })
  const realDirectory = await fs.realpath(absoluteDirectory)

  if (serveStatic) {
    let realDistDirectory
    try {
      realDistDirectory = await fs.realpath(distDirectory)
    } catch {
      realDistDirectory = path.resolve(distDirectory)
    }
    if (isInsideDirectory(realDistDirectory, realDirectory)) {
      throw new Error('DATA_DIR must be outside the public dist directory.')
    }
  }

  await fs.chmod(realDirectory, 0o700)
  return realDirectory
}

function isSameOriginRequest(req) {
  if (req.get('sec-fetch-site') === 'cross-site') return false

  const origin = req.get('origin')
  if (!origin) return true

  try {
    const parsedOrigin = new URL(origin)
    const requestHost = req.get('host')
    return Boolean(
      requestHost &&
      (parsedOrigin.protocol === 'https:' || parsedOrigin.protocol === 'http:') &&
      !parsedOrigin.username &&
      !parsedOrigin.password &&
      parsedOrigin.host.toLowerCase() === requestHost.toLowerCase()
    )
  } catch {
    return false
  }
}

async function persistInquiry(record, dataDirectory, distDirectory, serveStatic) {
  if (hasPersistentDatabase) {
    const response = await fetch(supabaseUrl + '/rest/v1/haven_inquiries', {
      method: 'POST',
      headers: {
        apikey: supabaseServiceKey,
        Authorization: 'Bearer ' + supabaseServiceKey,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      },
      body: JSON.stringify(record)
    })
    if (!response.ok) {
      throw new Error('Persistent enquiry storage rejected the record.')
    }
    return 'supabase'
  }

  if (isVercelRuntime) {
    const error = new Error('Production enquiry storage is not configured.')
    error.statusCode = 503
    throw error
  }

  // Local/self-hosted development fallback. Vercel Functions must never use
  // their ephemeral filesystem as the only record of a customer enquiry.
  const privateDirectory = await getPrivateDataDirectory(dataDirectory, distDirectory, serveStatic)
  const recordPath = path.join(privateDirectory, 'inquiries.jsonl')
  const flags = fsConstants.O_APPEND | fsConstants.O_CREAT | fsConstants.O_WRONLY | (fsConstants.O_NOFOLLOW || 0)
  const handle = await fs.open(recordPath, flags, 0o600)
  try {
    await handle.chmod(0o600)
    await handle.writeFile(JSON.stringify(record) + '\n', 'utf8')
  } finally {
    await handle.close()
  }
  return 'local-file'
}

async function sendEnquiryNotification(record) {
  if (!hasEmailNotifications) return false

  const text = [
    'A new enquiry was submitted on the HAVEN website.',
    '',
    'Name: ' + record.name,
    'Email: ' + record.email,
    'Phone: ' + (record.phone || 'Not supplied'),
    'Interest: ' + record.interest,
    'Message: ' + (record.message || 'No message supplied'),
    '',
    'Reference: ' + record.id,
    'Received: ' + record.createdAt
  ].join('\n')

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + resendApiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: enquiryFromEmail,
        to: [enquiryToEmail],
        subject: 'New HAVEN private residence enquiry',
        text
      })
    })
    return response.ok
  } catch {
    return false
  }
}

export function createApp({ dataDirectory = process.env.DATA_DIR || path.resolve('data'), serveStatic = false } = {}) {
  const app = express()
  const distDirectory = path.resolve('dist')

  app.disable('x-powered-by')

  // Trust only an explicitly configured number of reverse-proxy hops.
  if (process.env.TRUST_PROXY_HOPS !== undefined) {
    const hops = Number(process.env.TRUST_PROXY_HOPS)
    if (!Number.isInteger(hops) || hops < 1 || hops > 5) {
      throw new Error('TRUST_PROXY_HOPS must be an integer from 1 to 5.')
    }
    app.set('trust proxy', hops)
  }

  app.use(helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        mediaSrc: ["'self'", 'blob:'],
        objectSrc: ["'none'"],
        scriptSrc: ["'self'"],
        scriptSrcAttr: ["'none'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com']
      }
    },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    frameguard: { action: 'deny' }
  }))

  app.use((_req, res, next) => {
    res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), microphone=(), payment=(), usb=()')
    return next()
  })

  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && !isSameOriginRequest(req)) {
      return res.status(403).json({ message: 'This request origin is not permitted.' })
    }
    return next()
  })

  app.use(express.json({ limit: '12kb', strict: true, inflate: false }))

  app.get('/api/health', (_req, res) => {
    if (isVercelRuntime) {
      const ready = isProductionEnquiryReady()
      return res.status(ready ? 200 : 503).json({
        status: ready ? 'ok' : 'not_ready',
        service: 'haven-api',
        readiness: {
          persistentStorage: hasPersistentDatabase,
          emailNotifications: hasEmailNotifications,
          privacyNoticeApproved
        }
      })
    }
    return res.status(200).json({ status: 'ok', service: 'haven-api' })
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
        return res.status(201).json({ message: 'Thank you. Your enquiry has been received.', notificationSent: false })
      }

      if (isVercelRuntime && !isProductionEnquiryReady()) {
        return res.status(503).json({ message: 'Enquiries are temporarily disabled until persistent storage, email notifications and the approved privacy notice are configured.' })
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

      const storage = await persistInquiry(record, dataDirectory, distDirectory, serveStatic)
      const notificationSent = await sendEnquiryNotification(record)
      if (!notificationSent) {
        console.error('HAVEN enquiry notification could not be confirmed. Reference: ' + record.id)
      }

      return res.status(201).json({
        message: 'Your enquiry has been recorded.',
        referenceId: record.id,
        notificationSent,
        storage
      })
    } catch (error) {
      return next(error)
    }
  })

  app.use('/api', (_req, res) => res.status(404).json({ message: 'API endpoint not found.' }))

  if (serveStatic) {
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
    if (error && error.type === 'encoding.unsupported') {
      return res.status(415).json({ message: 'Compressed request bodies are not supported.' })
    }
    if ((error instanceof SyntaxError && 'body' in error) || (error && error.type === 'entity.parse.failed')) {
      return res.status(400).json({ message: 'The request body must contain valid JSON.' })
    }
    if (error && error.statusCode === 503) {
      return res.status(503).json({ message: error.message })
    }
    console.error('HAVEN API request failed.')
    return res.status(500).json({ message: 'We could not save your enquiry. Please try again later.' })
  })

  return app
}
