import { prisma } from '../config/db.js'
import { generateAIText, isOpenAIConfigured } from './ai.js'

const FOLLOW_UP_WINDOW_HOURS = 24
const closedStages = new Set(['WON', 'LOST'])

function addHours(date, hours) {
  return new Date(date.getTime() + hours * 60 * 60 * 1000)
}

function getReferenceDate(lead) {
  return lead.lastContactedAt || lead.createdAt
}

export function isLeadDueForFollowUp(lead, now = new Date()) {
  if (closedStages.has(lead.stage)) {
    return false
  }

  const referenceDate = getReferenceDate(lead)
  const dueAt = lead.followUpDueAt || addHours(new Date(referenceDate), FOLLOW_UP_WINDOW_HOURS)

  if (lead.lastResponseAt && new Date(lead.lastResponseAt) >= new Date(referenceDate)) {
    return false
  }

  return dueAt <= now
}

export async function listDueFollowUps(workspaceId) {
  const leads = await prisma.lead.findMany({
    where: workspaceId ? { workspaceId } : undefined,
    include: {
      followUps: {
        orderBy: { sentAt: 'desc' },
        take: 3,
      },
    },
    orderBy: { updatedAt: 'desc' },
  })

  const now = new Date()
  return leads.filter((lead) => isLeadDueForFollowUp(lead, now))
}

export async function buildFollowUpMessage(lead) {
  if (!isOpenAIConfigured()) {
    return `Hi ${lead.name}, just following up to see if you are still interested in moving forward. Let me know if you'd like to schedule the next step.`
  }

  return generateAIText({
    systemText:
      'You are SkyClick AI generating concise follow-up messages for sales leads. Write one short, friendly, professional follow-up message that asks for a reply and next step.',
    userText: `Lead name: ${lead.name}
Lead stage: ${lead.stage}
Source: ${lead.source || 'Unknown'}
Notes: ${lead.notes || 'No notes'}
Write a short follow-up message.`,
  })
}

export async function runFollowUpEngine(workspaceId) {
  const dueLeads = await listDueFollowUps(workspaceId)
  const processed = []

  for (const lead of dueLeads) {
    const message = await buildFollowUpMessage(lead)
    const now = new Date()

    await prisma.followUpLog.create({
      data: {
        leadId: lead.id,
        channel: 'SYSTEM',
        message,
        sentAt: now,
      },
    })

    const updatedLead = await prisma.lead.update({
      where: { id: lead.id },
      data: {
        lastContactedAt: now,
        lastFollowUpSentAt: now,
        followUpDueAt: addHours(now, FOLLOW_UP_WINDOW_HOURS),
      },
      include: {
        followUps: {
          orderBy: { sentAt: 'desc' },
          take: 3,
        },
      },
    })

    processed.push({
      lead: updatedLead,
      message,
    })
  }

  return {
    processed,
    total: processed.length,
  }
}
