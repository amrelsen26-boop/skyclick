import express, { Router } from 'express'
import { getStripeClient, isStripeConfigured } from '../config/stripe.js'
import {
  applyMockPlan,
  createCheckoutSession,
  createPortalSession,
  getBillingStatus,
  processStripeEvent,
} from '../services/billing.js'
import { resolveWorkspace } from '../utils/workspace.js'

export const billingWebhookRouter = Router()
export const billingRouter = Router()

billingWebhookRouter.post(
  '/webhook',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    try {
      let event

      if (isStripeConfigured() && process.env.STRIPE_WEBHOOK_SECRET) {
        const stripe = getStripeClient()
        const signature = req.headers['stripe-signature']
        event = stripe.webhooks.constructEvent(
          req.body,
          signature,
          process.env.STRIPE_WEBHOOK_SECRET,
        )
      } else {
        event =
          typeof req.body === 'string' || Buffer.isBuffer(req.body)
            ? JSON.parse(req.body.toString())
            : req.body
      }

      await processStripeEvent(event)

      res.json({ received: true })
    } catch (error) {
      res.status(400).json({
        message: error?.message || 'Billing webhook failed',
      })
    }
  },
)

billingRouter.get('/status', async (req, res) => {
  try {
    const workspace = await resolveWorkspace(req)
    const status = await getBillingStatus(workspace.id)
    res.json(status)
  } catch (error) {
    res.status(400).json({ message: error.message })
  }
})

billingRouter.post('/checkout', async (req, res) => {
  try {
    const workspace = await resolveWorkspace(req)
    const plan = String(req.body.plan || 'STARTER').trim().toUpperCase()
    const result = await createCheckoutSession({
      workspaceId: workspace.id,
      planKey: plan,
    })

    res.json({
      message: 'Checkout session created',
      ...result,
    })
  } catch (error) {
    res.status(400).json({ message: error?.message || 'Checkout failed' })
  }
})

billingRouter.post('/portal', async (req, res) => {
  try {
    const workspace = await resolveWorkspace(req)
    const result = await createPortalSession(workspace.id)
    res.json({
      message: 'Portal session created',
      ...result,
    })
  } catch (error) {
    res.status(400).json({ message: error?.message || 'Portal failed' })
  }
})

billingRouter.post('/mock/activate', async (req, res) => {
  try {
    const workspace = await resolveWorkspace(req)
    const plan = String(req.body.plan || 'STARTER').trim().toUpperCase()
    const updatedWorkspace = await applyMockPlan({
      workspaceId: workspace.id,
      planKey: plan,
    })

    res.json({
      message: 'Mock subscription activated',
      workspace: updatedWorkspace,
    })
  } catch (error) {
    res.status(400).json({ message: error?.message || 'Mock activation failed' })
  }
})
