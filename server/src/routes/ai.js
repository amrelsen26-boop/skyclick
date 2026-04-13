import { Router } from 'express'
import { generateAIText, getCampaignDecision, isOpenAIConfigured } from '../services/ai.js'

const router = Router()

router.post('/chat', async (req, res) => {
  const { message } = req.body

  if (!message || !String(message).trim()) {
    return res.status(400).json({
      message: 'Chat message is required',
    })
  }

  if (!isOpenAIConfigured()) {
    return res.status(503).json({
      message: 'OPENAI_API_KEY is not configured yet',
    })
  }

  try {
    const reply = await generateAIText({
      systemText:
        'You are SkyClick AI, a concise marketing assistant inside an agency dashboard. Help with ads, leads, funnels, offers, copy, and campaign optimization.',
      userText: String(message).trim(),
    })

    return res.json({
      reply,
      model: process.env.OPENAI_MODEL || 'gpt-5',
    })
  } catch (error) {
    return res.status(500).json({
      message: error?.message || 'OpenAI request failed',
    })
  }
})

router.post('/analyze-campaign', async (req, res) => {
  const { campaign } = req.body

  if (!campaign || !campaign.name) {
    return res.status(400).json({
      message: 'Campaign data is required',
    })
  }

  if (!isOpenAIConfigured()) {
    return res.status(503).json({
      message: 'OPENAI_API_KEY is not configured yet',
    })
  }

  const metrics = campaign.metrics || {}

  try {
    const insight = await generateAIText({
      systemText:
        'You are SkyClick AI, a performance marketing analyst. Review the campaign metrics and return short practical optimization recommendations. Keep the answer concise, actionable, and focused on improving ROI, CTR, and lead quality.',
      userText: `Campaign: ${campaign.name}
Platform: ${campaign.platform || 'Unknown'}
Spend: ${campaign.spend}
Clicks: ${campaign.clicks}
Impressions: ${campaign.impressions}
Leads: ${campaign.leads}
Revenue: ${campaign.revenue}
CTR: ${metrics.ctr ?? 0}
CPC: ${metrics.cpc ?? 0}
CPL: ${metrics.cpl ?? 0}
ROI: ${metrics.roi ?? 0}

Give me:
1. A short performance diagnosis
2. 3 optimization recommendations
3. One immediate next action`,
    })

    return res.json({
      insight,
      model: process.env.OPENAI_MODEL || 'gpt-5',
    })
  } catch (error) {
    return res.status(500).json({
      message: error?.message || 'OpenAI request failed',
    })
  }
})

router.post('/generate-ads', async (req, res) => {
  const { product, audience, offer, platform, tone } = req.body

  if (!product || !String(product).trim()) {
    return res.status(400).json({
      message: 'Product or service is required',
    })
  }

  if (!isOpenAIConfigured()) {
    return res.status(503).json({
      message: 'OPENAI_API_KEY is not configured yet',
    })
  }

  try {
    const result = await generateAIText({
      systemText:
        'You are SkyClick AI, a high-performance ad copywriter. Generate concise ad headlines and descriptions for paid media campaigns. Be direct, conversion-focused, and practical.',
      userText: `Create ad copy for:
Product or service: ${String(product).trim()}
Target audience: ${audience ? String(audience).trim() : 'General audience'}
Offer: ${offer ? String(offer).trim() : 'No special offer provided'}
Platform: ${platform ? String(platform).trim() : 'Meta Ads'}
Tone: ${tone ? String(tone).trim() : 'Persuasive and clear'}

Return:
1. 5 headlines
2. 3 descriptions
Use short, ad-ready formatting.`,
    })

    return res.json({
      result,
      model: process.env.OPENAI_MODEL || 'gpt-5',
    })
  } catch (error) {
    return res.status(500).json({
      message: error?.message || 'OpenAI request failed',
    })
  }
})

router.post('/decision-engine', async (req, res) => {
  const { campaign } = req.body

  if (!campaign || !campaign.name) {
    return res.status(400).json({
      message: 'Campaign data is required',
    })
  }

  try {
    const decision = await getCampaignDecision(campaign)

    return res.json({
      decision,
      model: isOpenAIConfigured() ? process.env.OPENAI_MODEL || 'gpt-5' : 'rules-engine',
    })
  } catch (error) {
    return res.status(500).json({
      message: error?.message || 'Decision engine failed',
    })
  }
})

export default router
