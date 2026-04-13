import path from 'node:path'
import { fileURLToPath } from 'node:url'
import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import { appEnv, getStartupWarnings } from './config/env.js'
import { prisma } from './config/db.js'
import {
  createRateLimiter,
  errorHandler,
  notFoundHandler,
  requestLogger,
  securityHeaders,
} from './middleware/security.js'
import aiRoutes from './routes/ai.js'
import analyticsRoutes from './routes/analytics.js'
import autopilotRoutes from './routes/autopilot.js'
import authRoutes from './routes/auth.js'
import { billingRouter, billingWebhookRouter } from './routes/billing.js'
import campaignsRoutes from './routes/campaigns.js'
import followUpsRoutes from './routes/followups.js'
import funnelsRoutes from './routes/funnels.js'
import googleAdsRoutes from './routes/googleAds.js'
import leadsRoutes from './routes/leads.js'
import marketplaceRoutes from './routes/marketplace.js'
import metaAdsRoutes from './routes/metaAds.js'
import protectedRoutes from './routes/protected.js'
import tiktokAdsRoutes from './routes/tiktokAds.js'
import systemRoutes from './routes/system.js'
import voiceRoutes from './routes/voice.js'
import whatsappRoutes from './routes/whatsapp.js'
import workspacesRoutes from './routes/workspaces.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const clientDistPath = path.resolve(__dirname, '../../client/dist')

dotenv.config({ path: path.resolve(__dirname, '../../../.env') })

const app = express()
const port = appEnv.port
const clientUrl = appEnv.clientUrl

if (appEnv.trustProxy) {
  app.set('trust proxy', 1)
}

app.use(requestLogger)
app.use(securityHeaders)
app.use(
  createRateLimiter({
    windowMs: appEnv.rateLimitWindowMs,
    maxRequests: appEnv.rateLimitMax,
    keyPrefix: 'global',
  }),
)
app.use(cors({ origin: clientUrl }))
app.use('/api/billing', billingWebhookRouter)
app.use(express.json({ limit: appEnv.requestBodyLimit }))
app.use(express.urlencoded({ extended: true, limit: appEnv.requestBodyLimit }))
app.use('/audio', express.static(path.resolve(__dirname, '../public/audio')))
app.use(
  '/api/auth',
  createRateLimiter({
    windowMs: appEnv.rateLimitWindowMs,
    maxRequests: appEnv.authRateLimitMax,
    keyPrefix: 'auth',
  }),
)

app.use('/api/ai', aiRoutes)
app.use('/api/analytics', analyticsRoutes)
app.use('/api/autopilot', autopilotRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/billing', billingRouter)
app.use('/api/campaigns', campaignsRoutes)
app.use('/api/followups', followUpsRoutes)
app.use('/api/funnels', funnelsRoutes)
app.use('/api/google-ads', googleAdsRoutes)
app.use('/api/leads', leadsRoutes)
app.use('/api/marketplace', marketplaceRoutes)
app.use('/api/meta-ads', metaAdsRoutes)
app.use('/api/protected', protectedRoutes)
app.use('/api/system', systemRoutes)
app.use('/api/tiktok-ads', tiktokAdsRoutes)
app.use('/api/voice', voiceRoutes)
app.use('/api/whatsapp', whatsappRoutes)
app.use('/api/workspaces', workspacesRoutes)

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`

    res.json({
      status: 'ok',
      database: 'connected',
      service: 'skyclick-server',
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    res.status(500).json({
      status: 'error',
      database: 'disconnected',
      message: error.message,
    })
  }
})

app.use(express.static(clientDistPath))

app.get('/{*path}', (req, res, next) => {
  if (req.path.startsWith('/api/')) {
    return next()
  }

  return res.sendFile(path.join(clientDistPath, 'index.html'))
})

app.use('/api/{*path}', notFoundHandler)
app.use(errorHandler)

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`)

  getStartupWarnings().forEach((warning) => {
    console.warn(`[startup-warning] ${warning}`)
  })
})
