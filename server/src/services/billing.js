import { prisma } from '../config/db.js'
import {
  getBillingPlans,
  getPlanConfig,
  getStripeClient,
  isStripeConfigured,
} from '../config/stripe.js'

async function getWorkspaceOrThrow(workspaceId) {
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
  })

  if (!workspace) {
    throw new Error('Workspace not found')
  }

  return workspace
}

function getBillingMode() {
  return isStripeConfigured() ? 'live' : 'mock'
}

export async function getBillingStatus(workspaceId) {
  const workspace = await getWorkspaceOrThrow(workspaceId)

  return {
    workspace,
    plans: getBillingPlans(),
    configured: isStripeConfigured(),
    mode: getBillingMode(),
  }
}

export async function createCheckoutSession({ workspaceId, planKey }) {
  const workspace = await getWorkspaceOrThrow(workspaceId)
  const plan = getPlanConfig(planKey)

  if (!isStripeConfigured()) {
    const updatedWorkspace = await prisma.workspace.update({
      where: { id: workspace.id },
      data: {
        currentPlan: plan.key,
        subscriptionStatus: 'active',
        billingMode: 'mock',
        billingCycleAnchor: new Date(),
      },
    })

    return {
      mode: 'mock',
      url: `${process.env.CLIENT_URL || 'http://127.0.0.1:5173'}?billing=mock-checkout&plan=${plan.key.toLowerCase()}`,
      workspace: updatedWorkspace,
    }
  }

  const stripe = getStripeClient()
  const priceId = process.env[plan.priceEnvKey]

  if (!priceId) {
    throw new Error(`Missing Stripe price id for ${plan.key}`)
  }

  const customerId = workspace.stripeCustomerId
    ? workspace.stripeCustomerId
    : (
        await stripe.customers.create({
          name: workspace.name,
          email: workspace.billingEmail || undefined,
          metadata: {
            workspaceId: String(workspace.id),
          },
        })
      ).id

  await prisma.workspace.update({
    where: { id: workspace.id },
    data: {
      stripeCustomerId: customerId,
      billingMode: 'live',
    },
  })

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    success_url:
      process.env.STRIPE_SUCCESS_URL ||
      `${process.env.CLIENT_URL || 'http://127.0.0.1:5173'}?billing=success`,
    cancel_url:
      process.env.STRIPE_CANCEL_URL ||
      `${process.env.CLIENT_URL || 'http://127.0.0.1:5173'}?billing=cancel`,
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    metadata: {
      workspaceId: String(workspace.id),
      plan: plan.key,
    },
  })

  return {
    mode: 'live',
    url: session.url,
    sessionId: session.id,
  }
}

export async function createPortalSession(workspaceId) {
  const workspace = await getWorkspaceOrThrow(workspaceId)

  if (!isStripeConfigured()) {
    return {
      mode: 'mock',
      url: `${process.env.CLIENT_URL || 'http://127.0.0.1:5173'}?billing=mock-portal`,
    }
  }

  if (!workspace.stripeCustomerId) {
    throw new Error('Workspace does not have a Stripe customer yet')
  }

  const stripe = getStripeClient()
  const session = await stripe.billingPortal.sessions.create({
    customer: workspace.stripeCustomerId,
    return_url:
      process.env.STRIPE_PORTAL_RETURN_URL ||
      `${process.env.CLIENT_URL || 'http://127.0.0.1:5173'}?billing=portal`,
  })

  return {
    mode: 'live',
    url: session.url,
  }
}

export async function applyMockPlan({ workspaceId, planKey }) {
  const plan = getPlanConfig(planKey)

  return prisma.workspace.update({
    where: { id: workspaceId },
    data: {
      currentPlan: plan.key,
      subscriptionStatus: 'active',
      billingMode: 'mock',
      billingCycleAnchor: new Date(),
    },
  })
}

export async function processStripeEvent(event) {
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object
    const workspaceId = Number(session.metadata?.workspaceId || 0)
    const plan = session.metadata?.plan || 'STARTER'

    if (workspaceId) {
      await prisma.workspace.update({
        where: { id: workspaceId },
        data: {
          stripeCustomerId: session.customer || null,
          stripeSubscriptionId: session.subscription || null,
          currentPlan: plan,
          subscriptionStatus: 'active',
          billingMode: 'live',
          billingCycleAnchor: new Date(),
        },
      })
    }
  }

  if (event.type === 'customer.subscription.updated') {
    const subscription = event.data.object
    const customerId = subscription.customer

    await prisma.workspace.updateMany({
      where: { stripeCustomerId: customerId },
      data: {
        stripeSubscriptionId: subscription.id,
        subscriptionStatus: subscription.status,
        billingMode: 'live',
      },
    })
  }

  if (event.type === 'customer.subscription.deleted') {
    const subscription = event.data.object
    const customerId = subscription.customer

    await prisma.workspace.updateMany({
      where: { stripeCustomerId: customerId },
      data: {
        subscriptionStatus: 'canceled',
        stripeSubscriptionId: subscription.id,
        billingMode: 'live',
      },
    })
  }
}
