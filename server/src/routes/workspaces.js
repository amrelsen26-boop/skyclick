import { Router } from 'express'
import { prisma } from '../config/db.js'
import { getOrCreateDefaultWorkspace } from '../utils/workspace.js'

const router = Router()

router.get('/', async (_req, res) => {
  await getOrCreateDefaultWorkspace()

  const workspaces = await prisma.$queryRawUnsafe(`
    SELECT *
    FROM "Workspace"
    ORDER BY id ASC
  `)

  res.json({ workspaces })
})

router.post('/', async (req, res) => {
  const { name } = req.body

  if (!name || !String(name).trim()) {
    return res.status(400).json({
      message: 'Workspace name is required',
    })
  }

  try {
    const [workspace] = await prisma.$queryRawUnsafe(
      `
        INSERT INTO "Workspace" (
          name,
          "brandPrimaryColor",
          "brandAccentColor",
          "billingMode",
          "currentPlan",
          "createdAt"
        )
        VALUES ($1, '#123b38', '#f97316', 'mock', 'STARTER', NOW())
        RETURNING *
      `,
      String(name).trim(),
    )

    return res.status(201).json({ workspace })
  } catch (error) {
    return res.status(400).json({
      message: error?.message || 'Could not create workspace',
    })
  }
})

router.patch('/:id/branding', async (req, res) => {
  const workspaceId = Number(req.params.id)

  if (Number.isNaN(workspaceId)) {
    return res.status(400).json({
      message: 'Workspace id must be a number',
    })
  }

  const normalizeOptional = (value) => {
    const normalized = String(value ?? '').trim()
    return normalized || null
  }

  const normalizeColor = (value, fallback) => {
    const normalized = String(value ?? '').trim()
    return /^#([0-9a-fA-F]{6})$/.test(normalized) ? normalized : fallback
  }

  try {
    const [workspace] = await prisma.$queryRawUnsafe(
      `
        UPDATE "Workspace"
        SET
          "logoUrl" = $2,
          "brandPrimaryColor" = $3,
          "brandAccentColor" = $4,
          "customDomain" = $5
        WHERE id = $1
        RETURNING *
      `,
      workspaceId,
      normalizeOptional(req.body?.logoUrl),
      normalizeColor(req.body?.brandPrimaryColor, '#123b38'),
      normalizeColor(req.body?.brandAccentColor, '#f97316'),
      normalizeOptional(req.body?.customDomain),
    )

    if (!workspace) {
      return res.status(404).json({
        message: 'Workspace not found',
      })
    }

    return res.json({ workspace })
  } catch (error) {
    return res.status(400).json({
      message: error?.message || 'Could not update workspace branding',
    })
  }
})

export default router
