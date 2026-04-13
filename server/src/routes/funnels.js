import { Router } from 'express'
import { prisma } from '../config/db.js'
import { resolveWorkspace } from '../utils/workspace.js'

const router = Router()

function parseJsonConfig(value) {
  if (!value) return {}
  if (typeof value === 'object') return value
  try {
    return JSON.parse(value)
  } catch {
    return {}
  }
}

router.get('/', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const funnels = await prisma.$queryRawUnsafe(
    `
      SELECT * FROM "Funnel"
      WHERE "workspaceId" = $1
      ORDER BY "createdAt" DESC
    `,
    workspace.id,
  )

  const steps = funnels.length
    ? await prisma.$queryRawUnsafe(
        `
          SELECT fs.*
          FROM "FunnelStep" fs
          JOIN "Funnel" f ON f.id = fs."funnelId"
          WHERE f."workspaceId" = $1
          ORDER BY fs.position ASC
        `,
        workspace.id,
      )
    : []

  const stepMap = new Map()
  for (const step of steps) {
    const current = stepMap.get(step.funnelId) || []
    current.push({
      ...step,
      config: parseJsonConfig(step.config),
    })
    stepMap.set(step.funnelId, current)
  }

  res.json({
    funnels: funnels.map((funnel) => ({
      ...funnel,
      steps: stepMap.get(funnel.id) || [],
    })),
  })
})

router.post('/', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const { name, description } = req.body

  if (!name || !String(name).trim()) {
    return res.status(400).json({ message: 'Funnel name is required' })
  }

  const [funnel] = await prisma.$queryRawUnsafe(
    `
      INSERT INTO "Funnel" ("workspaceId", name, description, status, "createdAt", "updatedAt")
      VALUES ($1, $2, $3, 'DRAFT', NOW(), NOW())
      RETURNING *
    `,
    workspace.id,
    String(name).trim(),
    description ? String(description).trim() : null,
  )

  res.status(201).json({
    funnel: {
      ...funnel,
      steps: [],
    },
  })
})

router.put('/:id', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const funnelId = Number(req.params.id)
  const { name, description, status, steps = [] } = req.body

  if (Number.isNaN(funnelId)) {
    return res.status(400).json({ message: 'Funnel id must be a number' })
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const [existing] = await tx.$queryRawUnsafe(
        `
          SELECT * FROM "Funnel"
          WHERE id = $1 AND "workspaceId" = $2
          LIMIT 1
        `,
        funnelId,
        workspace.id,
      )

      if (!existing) {
        throw new Error('Funnel not found')
      }

      const [updatedFunnel] = await tx.$queryRawUnsafe(
        `
          UPDATE "Funnel"
          SET name = $2,
              description = $3,
              status = $4,
              "updatedAt" = NOW()
          WHERE id = $1
          RETURNING *
        `,
        funnelId,
        String(name || existing.name).trim(),
        description !== undefined ? (description ? String(description).trim() : null) : existing.description,
        status ? String(status).trim().toUpperCase() : existing.status,
      )

      await tx.$executeRawUnsafe(
        `
          DELETE FROM "FunnelStep"
          WHERE "funnelId" = $1
        `,
        funnelId,
      )

      for (const [index, step] of steps.entries()) {
        await tx.$executeRawUnsafe(
          `
            INSERT INTO "FunnelStep"
              ("funnelId", type, title, description, position, config, "createdAt", "updatedAt")
            VALUES
              ($1, $2, $3, $4, $5, $6::jsonb, NOW(), NOW())
          `,
          funnelId,
          String(step.type || 'ACTION').trim().toUpperCase(),
          String(step.title || `${step.type} Step`).trim(),
          step.description ? String(step.description).trim() : null,
          index,
          JSON.stringify(step.config || {}),
        )
      }

      const savedSteps = await tx.$queryRawUnsafe(
        `
          SELECT * FROM "FunnelStep"
          WHERE "funnelId" = $1
          ORDER BY position ASC
        `,
        funnelId,
      )

      return {
        ...updatedFunnel,
        steps: savedSteps.map((step) => ({
          ...step,
          config: parseJsonConfig(step.config),
        })),
      }
    })

    res.json({ funnel: result })
  } catch (error) {
    res.status(400).json({ message: error?.message || 'Could not save funnel' })
  }
})

router.delete('/:id', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const funnelId = Number(req.params.id)

  if (Number.isNaN(funnelId)) {
    return res.status(400).json({ message: 'Funnel id must be a number' })
  }

  await prisma.$executeRawUnsafe(
    `
      DELETE FROM "Funnel"
      WHERE id = $1 AND "workspaceId" = $2
    `,
    funnelId,
    workspace.id,
  )

  res.status(204).send()
})

export default router
