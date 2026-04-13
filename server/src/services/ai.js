import { getOpenAIClient } from '../config/openai.js'

export function isOpenAIConfigured() {
  return Boolean(process.env.OPENAI_API_KEY)
}

export async function generateAIText({ systemText, userText }) {
  const client = getOpenAIClient()

  if (!client) {
    throw new Error('OPENAI_API_KEY is not configured yet')
  }

  const response = await client.responses.create({
    model: process.env.OPENAI_MODEL || 'gpt-5',
    input: [
      {
        role: 'system',
        content: [
          {
            type: 'input_text',
            text: systemText,
          },
        ],
      },
      {
        role: 'user',
        content: [
          {
            type: 'input_text',
            text: userText,
          },
        ],
      },
    ],
  })

  return response.output_text || 'No response returned.'
}

function normalizeCampaignMetrics(campaign) {
  const spend = Number(campaign?.spend || 0)
  const clicks = Number(campaign?.clicks || 0)
  const impressions = Number(campaign?.impressions || 0)
  const leads = Number(campaign?.leads || 0)
  const revenue = Number(campaign?.revenue || 0)
  const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0
  const cpc = clicks > 0 ? spend / clicks : 0
  const cpl = leads > 0 ? spend / leads : 0
  const roi = spend > 0 ? ((revenue - spend) / spend) * 100 : 0

  return {
    spend,
    clicks,
    impressions,
    leads,
    revenue,
    ctr: Number(ctr.toFixed(2)),
    cpc: Number(cpc.toFixed(2)),
    cpl: Number(cpl.toFixed(2)),
    roi: Number(roi.toFixed(2)),
  }
}

function getHeuristicDecision(campaign) {
  const metrics = normalizeCampaignMetrics(campaign)
  const reasons = []
  let action = 'KEEP'
  let confidence = 0.68

  if (metrics.spend === 0 && metrics.revenue === 0) {
    action = 'KEEP'
    confidence = 0.58
    reasons.push('Campaign has not spent enough yet to justify a scale or pause decision.')
  } else if (metrics.roi >= 120 && metrics.leads >= 10 && metrics.ctr >= 1) {
    action = 'SCALE'
    confidence = 0.84
    reasons.push('ROI is strong and lead volume is healthy.')
    reasons.push('CTR shows the audience is engaging with the creative.')
  } else if (metrics.roi < 0 || (metrics.spend >= 300 && metrics.leads === 0)) {
    action = 'PAUSE'
    confidence = 0.86
    reasons.push('The campaign is losing money or failing to convert after meaningful spend.')
    if (metrics.ctr < 0.8) {
      reasons.push('Low CTR suggests weak creative-message fit.')
    }
  } else {
    action = 'KEEP'
    confidence = 0.72
    reasons.push('Performance is mixed, so the safer move is to keep learning while optimizing.')
    if (metrics.roi > 0) {
      reasons.push('The campaign is profitable, but not strong enough yet to scale aggressively.')
    }
  }

  const nextStep =
    action === 'SCALE'
      ? 'Increase budget gradually by 15-20% and monitor CPL for 48 hours.'
      : action === 'PAUSE'
        ? 'Pause the campaign and replace the weakest audience or creative before relaunching.'
        : 'Keep the campaign running and test one new audience or creative angle this week.'

  return {
    action,
    confidence,
    rationale: reasons.join(' '),
    nextStep,
    metrics,
    mode: 'rules',
  }
}

function tryParseJson(text) {
  try {
    return JSON.parse(text)
  } catch {
    const match = String(text).match(/\{[\s\S]*\}/)
    if (!match) return null
    try {
      return JSON.parse(match[0])
    } catch {
      return null
    }
  }
}

export async function getCampaignDecision(campaign) {
  if (!isOpenAIConfigured()) {
    return getHeuristicDecision(campaign)
  }

  const metrics = normalizeCampaignMetrics(campaign)

  try {
    const raw = await generateAIText({
      systemText:
        'You are SkyClick AI Decision Engine. Decide only one action for a campaign: SCALE, PAUSE, or KEEP. Return strict JSON with keys: action, confidence, rationale, nextStep. Confidence must be a number between 0 and 1. Keep rationale concise and practical.',
      userText: `Campaign: ${campaign.name}
Platform: ${campaign.platform || 'Unknown'}
Spend: ${metrics.spend}
Clicks: ${metrics.clicks}
Impressions: ${metrics.impressions}
Leads: ${metrics.leads}
Revenue: ${metrics.revenue}
CTR: ${metrics.ctr}
CPC: ${metrics.cpc}
CPL: ${metrics.cpl}
ROI: ${metrics.roi}`,
    })

    const parsed = tryParseJson(raw)

    if (!parsed || !['SCALE', 'PAUSE', 'KEEP'].includes(parsed.action)) {
      throw new Error('Model did not return a valid decision payload.')
    }

    return {
      action: parsed.action,
      confidence: Number(parsed.confidence || 0.7),
      rationale: parsed.rationale || 'No rationale returned.',
      nextStep: parsed.nextStep || 'No next step returned.',
      metrics,
      mode: 'ai',
    }
  } catch {
    return getHeuristicDecision(campaign)
  }
}
