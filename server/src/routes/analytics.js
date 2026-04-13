import { Router } from 'express'
import { prisma } from '../config/db.js'
import { resolveWorkspace } from '../utils/workspace.js'

const router = Router()

function parseJson(value, fallback = {}) {
  if (!value) return fallback

  if (typeof value === 'object') {
    return value
  }

  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

router.get('/summary', async (req, res) => {
  try {
    const workspace = await resolveWorkspace(req)

    const [totals] = await prisma.$queryRawUnsafe(
      `
        SELECT
          COUNT(*)::int AS "totalEvents",
          COUNT(DISTINCT "eventName")::int AS "uniqueEvents"
        FROM "AnalyticsEvent"
        WHERE "workspaceId" = $1
      `,
      workspace.id,
    )

    const eventTypes = await prisma.$queryRawUnsafe(
      `
        SELECT
          "eventType",
          COUNT(*)::int AS total
        FROM "AnalyticsEvent"
        WHERE "workspaceId" = $1
        GROUP BY "eventType"
        ORDER BY total DESC, "eventType" ASC
      `,
      workspace.id,
    )

    const topEvents = await prisma.$queryRawUnsafe(
      `
        SELECT
          "eventName",
          COUNT(*)::int AS total
        FROM "AnalyticsEvent"
        WHERE "workspaceId" = $1
        GROUP BY "eventName"
        ORDER BY total DESC, "eventName" ASC
        LIMIT 6
      `,
      workspace.id,
    )

    const recentEvents = await prisma.$queryRawUnsafe(
      `
        SELECT *
        FROM "AnalyticsEvent"
        WHERE "workspaceId" = $1
        ORDER BY "createdAt" DESC
        LIMIT 12
      `,
      workspace.id,
    )

    res.json({
      workspace,
      totals: totals || { totalEvents: 0, uniqueEvents: 0 },
      eventTypes,
      topEvents,
      recentEvents: recentEvents.map((event) => ({
        ...event,
        metadata: parseJson(event.metadata, {}),
      })),
    })
  } catch (error) {
    res.status(400).json({
      message: error?.message || 'Could not load analytics summary',
    })
  }
})

router.get('/events', async (req, res) => {
  try {
    const workspace = await resolveWorkspace(req)
    const events = await prisma.$queryRawUnsafe(
      `
        SELECT *
        FROM "AnalyticsEvent"
        WHERE "workspaceId" = $1
        ORDER BY "createdAt" DESC
        LIMIT 50
      `,
      workspace.id,
    )

    res.json({
      events: events.map((event) => ({
        ...event,
        metadata: parseJson(event.metadata, {}),
      })),
    })
  } catch (error) {
    res.status(400).json({
      message: error?.message || 'Could not load analytics events',
    })
  }
})

router.post('/track', async (req, res) => {
  try {
    const workspace = await resolveWorkspace(req)
    const { eventType, eventName, actor = 'system', path = null, metadata = {} } = req.body ?? {}

    if (!String(eventType || '').trim() || !String(eventName || '').trim()) {
      return res.status(400).json({
        message: 'eventType and eventName are required',
      })
    }

    const [event] = await prisma.$queryRawUnsafe(
      `
        INSERT INTO "AnalyticsEvent" (
          "workspaceId",
          "eventType",
          "eventName",
          actor,
          path,
          metadata,
          "createdAt"
        )
        VALUES ($1, $2, $3, $4, $5, $6::jsonb, NOW())
        RETURNING *
      `,
      workspace.id,
      String(eventType).trim(),
      String(eventName).trim(),
      String(actor || 'system').trim(),
      path ? String(path).trim() : null,
      JSON.stringify(metadata || {}),
    )

    res.status(201).json({
      event: {
        ...event,
        metadata: parseJson(event.metadata, {}),
      },
    })
  } catch (error) {
    res.status(400).json({
      message: error?.message || 'Could not track analytics event',
    })
  }
})

export default router
