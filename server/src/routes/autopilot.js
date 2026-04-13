import { Router } from 'express'
import { executeAutopilotAction, getAutopilotLogs } from '../services/autopilot.js'
import { resolveWorkspace } from '../utils/workspace.js'

const router = Router()

router.get('/logs', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const logs = await getAutopilotLogs(workspace.id)
  res.json({ logs })
})

router.post('/execute/:id', async (req, res) => {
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
    const result = await executeAutopilotAction(campaignId, workspace.id)
    res.json({
      message: 'Autopilot action executed',
      ...result,
    })
  } catch (error) {
    res.status(500).json({
      message: error?.message || 'Autopilot execution failed',
    })
  }
})

export default router
