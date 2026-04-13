import { Router } from 'express'
import { prisma } from '../config/db.js'
import { resolveWorkspace } from '../utils/workspace.js'

const router = Router()
const validStages = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'WON', 'LOST']

function normalizeLead(lead) {
  return {
    ...lead,
    dealValue: lead.dealValue === null ? null : Number(lead.dealValue),
  }
}

router.get('/', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const search = String(req.query.search || '').trim()
  const stage = String(req.query.stage || '').trim().toUpperCase()

  const filters = []

  if (search) {
    filters.push({
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { source: { contains: search, mode: 'insensitive' } },
      ],
    })
  }

  if (stage && validStages.includes(stage)) {
    filters.push({ stage })
  }

  const leads = await prisma.lead.findMany({
    where: {
      workspaceId: workspace.id,
      ...(filters.length ? { AND: filters } : {}),
    },
    orderBy: [{ createdAt: 'desc' }],
  })

  res.json({
    leads: leads.map(normalizeLead),
  })
})

router.post('/', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const { name, phone, email, source, dealValue, notes, stage } = req.body

  if (!name) {
    return res.status(400).json({
      message: 'Lead name is required',
    })
  }

  const requestedStage = stage ? String(stage).trim().toUpperCase() : 'NEW'

  if (!validStages.includes(requestedStage)) {
    return res.status(400).json({
      message: `Stage must be one of: ${validStages.join(', ')}`,
    })
  }

  const lead = await prisma.lead.create({
    data: {
      workspaceId: workspace.id,
      name: String(name).trim(),
      phone: phone ? String(phone).trim() : null,
      email: email ? String(email).trim().toLowerCase() : null,
      source: source ? String(source).trim() : null,
      dealValue:
        dealValue === '' || dealValue === undefined || dealValue === null
          ? null
          : Number(dealValue),
      notes: notes ? String(notes).trim() : null,
      stage: requestedStage,
      followUpDueAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  })

  return res.status(201).json({
    lead: normalizeLead(lead),
  })
})

router.put('/:id', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const leadId = Number(req.params.id)

  if (Number.isNaN(leadId)) {
    return res.status(400).json({
      message: 'Lead id must be a number',
    })
  }

  const { name, phone, email, source, dealValue, notes, stage, status } = req.body

  const requestedStage = stage ?? status

  if (
    requestedStage &&
    !validStages.includes(String(requestedStage).trim().toUpperCase())
  ) {
    return res.status(400).json({
      message: `Stage must be one of: ${validStages.join(', ')}`,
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
        ...(name !== undefined ? { name: String(name).trim() } : {}),
        ...(phone !== undefined ? { phone: phone ? String(phone).trim() : null } : {}),
        ...(email !== undefined
          ? { email: email ? String(email).trim().toLowerCase() : null }
          : {}),
        ...(source !== undefined ? { source: source ? String(source).trim() : null } : {}),
        ...(notes !== undefined ? { notes: notes ? String(notes).trim() : null } : {}),
        ...(dealValue !== undefined
          ? {
              dealValue:
                dealValue === '' || dealValue === null ? null : Number(dealValue),
            }
          : {}),
        ...(requestedStage !== undefined
          ? { stage: String(requestedStage).trim().toUpperCase() }
          : {}),
        ...(req.body.markResponded ? { lastResponseAt: new Date(), followUpDueAt: null } : {}),
      },
    })

    return res.json({
      lead: normalizeLead(lead),
    })
  } catch {
    return res.status(404).json({
      message: 'Lead not found',
    })
  }
})

router.patch('/:id/stage', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const leadId = Number(req.params.id)
  const requestedStage = String(req.body.stage || '')
    .trim()
    .toUpperCase()

  if (Number.isNaN(leadId)) {
    return res.status(400).json({
      message: 'Lead id must be a number',
    })
  }

  if (!validStages.includes(requestedStage)) {
    return res.status(400).json({
      message: `Stage must be one of: ${validStages.join(', ')}`,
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
      data: { stage: requestedStage },
    })

    return res.json({
      lead: normalizeLead(lead),
    })
  } catch {
    return res.status(404).json({
      message: 'Lead not found',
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

  const leadId = Number(req.params.id)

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

    await prisma.lead.delete({ where: { id: existingLead.id } })

    return res.status(204).send()
  } catch {
    return res.status(404).json({
      message: 'Lead not found',
    })
  }
})

export default router
