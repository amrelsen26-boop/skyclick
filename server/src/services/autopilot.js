import { prisma } from '../config/db.js'
import { withMetrics } from '../utils/campaigns.js'
import { getCampaignDecision } from './ai.js'

function getBaseBudget(campaign) {
  if (campaign.dailyBudget !== null && campaign.dailyBudget !== undefined) {
    return Number(campaign.dailyBudget)
  }

  if (Number(campaign.spend || 0) > 0) {
    return Number(campaign.spend)
  }

  return 100
}

export async function executeAutopilotAction(campaignId, workspaceId) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
  })

  if (!campaign || campaign.workspaceId !== workspaceId) {
    throw new Error('Campaign not found')
  }

  const decision = await getCampaignDecision(withMetrics(campaign))
  const previousStatus = campaign.status || 'ACTIVE'
  const previousBudget = getBaseBudget(campaign)

  let newStatus = previousStatus
  let newBudget = previousBudget

  if (decision.action === 'PAUSE') {
    newStatus = 'PAUSED'
  } else if (decision.action === 'SCALE') {
    newStatus = previousStatus === 'PAUSED' ? 'ACTIVE' : previousStatus
    newBudget = Number((previousBudget * 1.2).toFixed(2))
  }

  const updatedCampaign = await prisma.campaign.update({
    where: { id: campaignId },
    data: {
      status: newStatus,
      dailyBudget: newBudget,
    },
  })

  const log = await prisma.autopilotActionLog.create({
    data: {
      campaignId,
      action: decision.action,
      reason: decision.rationale,
      confidence: decision.confidence,
      previousStatus,
      newStatus,
      previousBudget,
      newBudget,
      executedAt: new Date(),
    },
  })

  return {
    campaign: withMetrics(updatedCampaign),
    decision,
    log,
  }
}

export async function getAutopilotLogs(workspaceId) {
  return prisma.autopilotActionLog.findMany({
    where: {
      campaign: {
        workspaceId,
      },
    },
    include: {
      campaign: true,
    },
    orderBy: [{ executedAt: 'desc' }],
    take: 20,
  })
}
