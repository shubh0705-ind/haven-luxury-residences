import express from 'express'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import { constants as fsConstants } from 'node:fs'
import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { validateInquiry } from './validation.js'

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

export function createApp({ dataDirectory = process.env.DATA_DIR || path.resolve('data'), serveStatic = false } = {}) {
  const app = express()
  const distDirectory = path.resolve('dist')

  app.disable('x-powered-by')

  // Trust only an explicitly configured number of reverse-proxy hops.
  // Never enable unrestricted proxy trust because clients could spoof IP headers.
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

  // The site and API are same-origin. Reject cross-site browser writes and
  // keep API responses, including errors, out of shared and browser caches.
  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && !isSameOriginRequest(req)) {
      return res.status(403).json({ message: 'This request origin is not permitted.' })
    }
    return next()
  })

  // Enquiry submissions do not require compressed JSON request bodies.
  app.use(express.json({ limit: '12kb', strict: true, inflate: false }))

  app.get('/api/health', (_req, res) => {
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

      return res.status(201).json({ message: 'Your enquiry has been received.', referenceId: record.id })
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
    // Do not log request bodies, enquiry details, or filesystem paths.
    console.error('HAVEN API request failed.')
    return res.status(500).json({ message: 'We could not save your enquiry. Please try again later.' })
  })

  return app
}
