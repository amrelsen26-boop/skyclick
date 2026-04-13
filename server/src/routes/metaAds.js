import { Router } from 'express'
import { getMetaAdsStatus, syncMetaAdsCampaigns } from '../services/metaAds.js'
import { resolveWorkspace } from '../utils/workspace.js'

const router = Router()

router.get('/status', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const status = await getMetaAdsStatus(workspace.id)
  res.json(status)
})

router.post('/sync', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  try {
    const result = await syncMetaAdsCampaigns(workspace.id)
    res.json({
      message: 'Meta Ads sync completed',
      ...result,
    })
  } catch (error) {
    res.status(500).json({
      message: error?.message || 'Meta Ads sync failed',
    })
  }
})

export default router
