import { Router } from 'express'
import { prisma } from '../config/db.js'
import { parseNumber, withMetrics } from '../utils/campaigns.js'
import { resolveWorkspace } from '../utils/workspace.js'

const router = Router()

router.get('/', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const campaigns = await prisma.campaign.findMany({
    where: { workspaceId: workspace.id },
    orderBy: [{ createdAt: 'desc' }],
  })

  res.json({
    campaigns: campaigns.map(withMetrics),
  })
})

router.post('/', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const { name, platform, dailyBudget, spend, clicks, impressions, leads, revenue, status } = req.body

  if (!name) {
    return res.status(400).json({
      message: 'Campaign name is required',
    })
  }

  const campaign = await prisma.campaign.create({
    data: {
      workspaceId: workspace.id,
      name: String(name).trim(),
      platform: platform ? String(platform).trim() : null,
      dailyBudget:
        dailyBudget === undefined || dailyBudget === null || dailyBudget === ''
          ? null
          : parseNumber(dailyBudget),
      spend: parseNumber(spend),
      clicks: Math.max(0, Math.trunc(parseNumber(clicks))),
      impressions: Math.max(0, Math.trunc(parseNumber(impressions))),
      leads: Math.max(0, Math.trunc(parseNumber(leads))),
      revenue: parseNumber(revenue),
      status: status ? String(status).trim() : null,
    },
  })

  return res.status(201).json({
    campaign: withMetrics(campaign),
  })
})

router.put('/:id', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const campaignId = Number(req.params.id)

  if (Number.isNaN(campaignId)) {
    return res.status(400).json({
      message: 'Campaign id must be a number',
    })
  }

  const { name, platform, dailyBudget, spend, clicks, impressions, leads, revenue, status } = req.body

  try {
    const existingCampaign = await prisma.campaign.findFirst({
      where: { id: campaignId, workspaceId: workspace.id },
    })

    if (!existingCampaign) {
      throw new Error('Campaign not found')
    }

    const campaign = await prisma.campaign.update({
      where: { id: existingCampaign.id },
      data: {
        ...(name !== undefined ? { name: String(name).trim() } : {}),
        ...(platform !== undefined
          ? { platform: platform ? String(platform).trim() : null }
          : {}),
        ...(dailyBudget !== undefined
          ? {
              dailyBudget:
                dailyBudget === null || dailyBudget === ''
                  ? null
                  : parseNumber(dailyBudget),
            }
          : {}),
        ...(spend !== undefined ? { spend: parseNumber(spend) } : {}),
        ...(clicks !== undefined
          ? { clicks: Math.max(0, Math.trunc(parseNumber(clicks))) }
          : {}),
        ...(impressions !== undefined
          ? { impressions: Math.max(0, Math.trunc(parseNumber(impressions))) }
          : {}),
        ...(leads !== undefined
          ? { leads: Math.max(0, Math.trunc(parseNumber(leads))) }
          : {}),
        ...(revenue !== undefined ? { revenue: parseNumber(revenue) } : {}),
        ...(status !== undefined ? { status: status ? String(status).trim() : null } : {}),
      },
    })

    return res.json({
      campaign: withMetrics(campaign),
    })
  } catch {
    return res.status(404).json({
      message: 'Campaign not found',
    })
  }
})

router.delete('/:id', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const campaignId = Number(req.params.id)

  if (Number.isNaN(campaignId)) {
    return res.status(400).json({
      message: 'Campaign id must be a number',
    })
  }

  try {
    const existingCampaign = await prisma.campaign.findFirst({
      where: { id: campaignId, workspaceId: workspace.id },
    })

    if (!existingCampaign) {
      throw new Error('Campaign not found')
    }

    await prisma.campaign.delete({ where: { id: existingCampaign.id } })

    return res.status(204).send()
  } catch {
    return res.status(404).json({
      message: 'Campaign not found',
    })
  }
})

export default router
