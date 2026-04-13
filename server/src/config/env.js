function asBoolean(value, fallback = false) {
  if (value === undefined) return fallback

  return ['1', 'true', 'yes', 'on'].includes(String(value).trim().toLowerCase())
}

function asNumber(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

const nodeEnv = process.env.NODE_ENV || 'development'
const isProduction = nodeEnv === 'production'

export const appEnv = {
  nodeEnv,
  isProduction,
  port: asNumber(process.env.PORT, 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  trustProxy: asBoolean(process.env.TRUST_PROXY, isProduction),
  requestBodyLimit: process.env.REQUEST_BODY_LIMIT || '1mb',
  rateLimitWindowMs: asNumber(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  rateLimitMax: asNumber(process.env.RATE_LIMIT_MAX, 300),
  authRateLimitMax: asNumber(process.env.AUTH_RATE_LIMIT_MAX, 20),
  jwtSecretConfigured:
    Boolean(process.env.JWT_SECRET) &&
    !String(process.env.JWT_SECRET).includes('change-me') &&
    !String(process.env.JWT_SECRET).includes('replace-with'),
}

export function getStartupWarnings() {
  const warnings = []

  if (!appEnv.jwtSecretConfigured) {
    warnings.push('JWT_SECRET is using a development placeholder value.')
  }

  if (!appEnv.clientUrl) {
    warnings.push('CLIENT_URL is empty; CORS may reject browser requests.')
  }

  if (!appEnv.isProduction) {
    warnings.push('NODE_ENV is not production.')
  }

  return warnings
}
