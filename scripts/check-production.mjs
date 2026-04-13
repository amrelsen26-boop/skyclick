import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config({ path: path.resolve(__dirname, '../.env') })

const checks = [
  ['DATABASE_URL', Boolean(process.env.DATABASE_URL)],
  ['JWT_SECRET', Boolean(process.env.JWT_SECRET) && !String(process.env.JWT_SECRET).includes('change-me')],
  ['CLIENT_URL', Boolean(process.env.CLIENT_URL)],
  ['PUBLIC_BASE_URL', Boolean(process.env.PUBLIC_BASE_URL)],
  ['NODE_ENV', process.env.NODE_ENV === 'production'],
]

const optionalIntegrations = [
  ['OPENAI_API_KEY', Boolean(process.env.OPENAI_API_KEY)],
  ['STRIPE_SECRET_KEY', Boolean(process.env.STRIPE_SECRET_KEY)],
  ['WHATSAPP_ACCESS_TOKEN', Boolean(process.env.WHATSAPP_ACCESS_TOKEN)],
  ['TWILIO_ACCOUNT_SID', Boolean(process.env.TWILIO_ACCOUNT_SID)],
  ['META_ADS_ACCESS_TOKEN', Boolean(process.env.META_ADS_ACCESS_TOKEN)],
  ['TIKTOK_ADS_ACCESS_TOKEN', Boolean(process.env.TIKTOK_ADS_ACCESS_TOKEN)],
]

let failed = false

console.log('Required checks:')
for (const [name, ok] of checks) {
  console.log(`- ${name}: ${ok ? 'OK' : 'MISSING'}`)
  if (!ok) failed = true
}

console.log('\nOptional live integrations:')
for (const [name, ok] of optionalIntegrations) {
  console.log(`- ${name}: ${ok ? 'READY' : 'NOT CONFIGURED'}`)
}

if (failed) {
  process.exitCode = 1
}
