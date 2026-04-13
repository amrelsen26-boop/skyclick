import { prisma } from '../config/db.js'

export async function getOrCreateDefaultWorkspace() {
  const existing = await prisma.workspace.findFirst({
    orderBy: { id: 'asc' },
  })

  if (existing) {
    return existing
  }

  return prisma.workspace.create({
    data: {
      name: 'SkyClick Default Workspace',
    },
  })
}

export async function resolveWorkspace(req) {
  const rawWorkspaceId =
    req.headers['x-workspace-id'] || req.query.workspaceId || req.body?.workspaceId

  if (rawWorkspaceId) {
    const workspaceId = Number(rawWorkspaceId)

    if (Number.isNaN(workspaceId)) {
      throw new Error('Workspace id must be a number')
    }

    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
    })

    if (!workspace) {
      throw new Error('Workspace not found')
    }

    return workspace
  }

  return getOrCreateDefaultWorkspace()
}
