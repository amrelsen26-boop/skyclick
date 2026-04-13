import { Router } from 'express'
import {
  getWhatsAppConfig,
  isWhatsAppConfigured,
  sendWhatsAppTextMessage,
} from '../config/whatsapp.js'
import { generateAIText, isOpenAIConfigured } from '../services/ai.js'

const router = Router()

function extractIncomingMessages(payload) {
  return (payload?.entry || []).flatMap((entry) =>
    (entry?.changes || []).flatMap((change) => change?.value?.messages || []),
  )
}

router.get('/webhook', (req, res) => {
  const config = getWhatsAppConfig()
  const mode = req.query['hub.mode']
  const token = req.query['hub.verify_token']
  const challenge = req.query['hub.challenge']

  if (mode === 'subscribe' && token === config.verifyToken) {
    return res.status(200).send(challenge)
  }

  return res.sendStatus(403)
})

router.post('/webhook', async (req, res) => {
  res.sendStatus(200)

  if (!isWhatsAppConfigured() || !isOpenAIConfigured()) {
    return
  }

  const messages = extractIncomingMessages(req.body)

  for (const message of messages) {
    if (message?.type !== 'text') {
      continue
    }

    const incomingText = message?.text?.body?.trim()
    const sender = message?.from

    if (!incomingText || !sender) {
      continue
    }

    try {
      const reply = await generateAIText({
        systemText:
          'You are SkyClick AI on WhatsApp. Reply briefly, helpfully, and in a conversational sales-support tone. Focus on helping prospects with marketing, ads, offers, booking calls, and next steps.',
        userText: incomingText,
      })

      await sendWhatsAppTextMessage({
        to: sender,
        body: reply.slice(0, 4096),
      })
    } catch (error) {
      console.error('WhatsApp auto-reply failed:', error.message)
    }
  }
})

router.get('/status', (_req, res) => {
  res.json({
    whatsappConfigured: isWhatsAppConfigured(),
    openaiConfigured: isOpenAIConfigured(),
    webhookPath: '/api/whatsapp/webhook',
  })
})

export default router
