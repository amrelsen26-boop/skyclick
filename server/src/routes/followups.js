import { Router } from 'express'
import { prisma } from '../config/db.js'
import { listDueFollowUps, runFollowUpEngine } from '../services/followups.js'
import { resolveWorkspace } from '../utils/workspace.js'

const router = Router()

router.get('/due', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const leads = await listDueFollowUps(workspace.id)

  res.json({
    leads,
    total: leads.length,
  })
})

router.post('/run', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const result = await runFollowUpEngine(workspace.id)

  res.json({
    message: 'Follow-up engine executed',
    total: result.total,
    processed: result.processed,
  })
})

router.post('/mark-response/:leadId', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const leadId = Number(req.params.leadId)

  if (Number.isNaN(leadId)) {
    return res.status(400).json({
      message: 'Lead id must be a number',
    })
  }

  try {
    const existingLead = await prisma.lead.findFirst({
      where: { id: leadId, workspaceId: workspace.id },
    })

    if (!existingLead) {
      throw new Error('Lead not found')
    }

    const lead = await prisma.lead.update({
      where: { id: existingLead.id },
      data: {
        lastResponseAt: new Date(),
        followUpDueAt: null,
      },
      include: {
        followUps: {
          orderBy: { sentAt: 'desc' },
          take: 3,
        },
      },
    })

    return res.json({ lead })
  } catch {
    return res.status(404).json({
      message: 'Lead not found',
    })
  }
})

export default router
