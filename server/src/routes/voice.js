import { Router } from 'express'
import twilio from 'twilio'
import { generateAIText, isOpenAIConfigured } from '../services/ai.js'
import { generateSpeechAudio } from '../services/voice.js'
import {
  getTwilioClient,
  getTwilioConfig,
  isTwilioConfigured,
} from '../config/twilio.js'

const router = Router()

router.get('/status', (_req, res) => {
  const config = getTwilioConfig()

  res.json({
    twilioConfigured: isTwilioConfigured(),
    openaiConfigured: isOpenAIConfigured(),
    ttsModel: process.env.OPENAI_TTS_MODEL || 'gpt-4o-mini-tts',
    ttsVoice: process.env.OPENAI_TTS_VOICE || 'cedar',
    publicBaseUrlConfigured: Boolean(config.publicBaseUrl),
    callEndpoint: '/api/voice/call',
    twimlEndpoint: '/api/voice/twiml/outbound',
  })
})

router.post('/call', async (req, res) => {
  const { to, leadName, businessName, offer } = req.body

  if (!to || !String(to).trim()) {
    return res.status(400).json({
      message: 'Destination phone number is required',
    })
  }

  if (!isTwilioConfigured()) {
    return res.status(503).json({
      message: 'Twilio voice configuration is missing',
    })
  }

  if (!isOpenAIConfigured()) {
    return res.status(503).json({
      message: 'OPENAI_API_KEY is not configured yet',
    })
  }

  try {
    const script = await generateAIText({
      systemText:
        'You are SkyClick AI calling a lead. Write a short outbound phone script that sounds natural, warm, and professional. The script should greet the lead, mention the business, present the offer, and ask for a next step in under 80 words.',
      userText: `Lead name: ${leadName || 'there'}
Business name: ${businessName || 'SkyClick Agency'}
Offer: ${offer || 'a free strategy call'}
Goal: book interest and ask for next step`,
    })

    const audio = await generateSpeechAudio({
      input: script,
      instructions:
        'Speak clearly, warmly, and professionally like a confident sales advisor on a phone call.',
    })

    const config = getTwilioConfig()
    const client = getTwilioClient()
    const audioUrl = `${config.publicBaseUrl}${audio.publicPath}`
    const twimlUrl = `${config.publicBaseUrl}/api/voice/twiml/outbound?audioUrl=${encodeURIComponent(audioUrl)}`

    const call = await client.calls.create({
      from: config.phoneNumber,
      to: String(to).trim(),
      url: twimlUrl,
      method: 'GET',
      statusCallback: `${config.publicBaseUrl}/api/voice/status-callback`,
      statusCallbackMethod: 'POST',
    })

    return res.status(201).json({
      message: 'Voice AI call started',
      callSid: call.sid,
      twimlUrl,
      audioUrl,
      script,
    })
  } catch (error) {
    return res.status(500).json({
      message: error?.message || 'Voice AI call failed',
    })
  }
})

router.get('/twiml/outbound', (req, res) => {
  const voiceResponse = new twilio.twiml.VoiceResponse()
  const audioUrl = req.query.audioUrl

  if (audioUrl) {
    voiceResponse.play(String(audioUrl))
    voiceResponse.pause({ length: 1 })
  } else {
    voiceResponse.say({ voice: 'woman' }, 'Hello from SkyClick AI.')
  }

  voiceResponse.say(
    { voice: 'woman' },
    'Thank you for your time. We will follow up with you shortly.',
  )
  voiceResponse.hangup()

  res.type('text/xml')
  return res.send(voiceResponse.toString())
})

router.post('/status-callback', (req, res) => {
  console.log('Twilio status callback:', req.body)
  return res.sendStatus(200)
})

export default router
