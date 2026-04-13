import crypto from 'node:crypto'

const rateLimitBuckets = new Map()

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for']

  if (forwarded) {
    return String(forwarded).split(',')[0].trim()
  }

  return req.ip || req.socket?.remoteAddress || 'unknown'
}

function pruneExpiredEntries(now) {
  for (const [key, value] of rateLimitBuckets.entries()) {
    if (value.resetAt <= now) {
      rateLimitBuckets.delete(key)
    }
  }
}

export function requestLogger(req, _res, next) {
  req.requestId = crypto.randomUUID()
  next()
}

export function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')

  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  }

  next()
}

export function createRateLimiter({ windowMs, maxRequests, keyPrefix }) {
  return (req, res, next) => {
    const now = Date.now()
    pruneExpiredEntries(now)

    const key = `${keyPrefix}:${getClientIp(req)}`
    const existing = rateLimitBuckets.get(key)

    if (!existing || existing.resetAt <= now) {
      rateLimitBuckets.set(key, {
        count: 1,
        resetAt: now + windowMs,
      })

      return next()
    }

    if (existing.count >= maxRequests) {
      res.setHeader('Retry-After', Math.ceil((existing.resetAt - now) / 1000))
      return res.status(429).json({
        message: 'Too many requests. Please try again later.',
      })
    }

    existing.count += 1
    rateLimitBuckets.set(key, existing)
    return next()
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  })
}

export function errorHandler(error, req, res, _next) {
  console.error(`[${req.requestId || 'no-request-id'}]`, error)

  const statusCode = error?.statusCode || 500

  res.status(statusCode).json({
    message:
      statusCode >= 500
        ? 'Internal server error'
        : error?.message || 'Request failed',
    requestId: req.requestId || null,
  })
}
