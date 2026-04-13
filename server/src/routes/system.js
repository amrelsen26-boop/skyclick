import { Router } from 'express'

const router = Router()

function configured(value, { allowEmpty = false, rejectIncludes = [] } = {}) {
  const normalized = String(value || '').trim()

  if (!allowEmpty && !normalized) {
    return false
  }

  return !rejectIncludes.some((item) => normalized.includes(item))
}

router.get('/readiness', (_req, res) => {
  const required = {
    databaseUrl: configured(process.env.DATABASE_URL),
    jwtSecret: configured(process.env.JWT_SECRET, {
      rejectIncludes: ['change-me', 'replace-with'],
    }),
    clientUrl: configured(process.env.CLIENT_URL),
    publicBaseUrl: configured(process.env.PUBLIC_BASE_URL),
    nodeEnvProduction: process.env.NODE_ENV === 'production',
  }

  const integrations = {
    openai: configured(process.env.OPENAI_API_KEY),
    stripe: configured(process.env.STRIPE_SECRET_KEY),
    whatsapp: configured(process.env.WHATSAPP_ACCESS_TOKEN),
    twilio: configured(process.env.TWILIO_ACCOUNT_SID),
    metaAds: configured(process.env.META_ADS_ACCESS_TOKEN),
    tikTokAds: configured(process.env.TIKTOK_ADS_ACCESS_TOKEN),
  }

  res.json({
    readyForCoreLaunch: Object.values(required).every(Boolean),
    required,
    integrations,
  })
})

export default router
