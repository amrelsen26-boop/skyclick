import Stripe from 'stripe'

let stripeClient = null

const planCatalog = {
  STARTER: {
    key: 'STARTER',
    name: 'Starter',
    amount: 2900,
    currency: 'usd',
    priceEnvKey: 'STRIPE_PRICE_STARTER',
  },
  PRO: {
    key: 'PRO',
    name: 'Pro',
    amount: 7900,
    currency: 'usd',
    priceEnvKey: 'STRIPE_PRICE_PRO',
  },
  AGENCY: {
    key: 'AGENCY',
    name: 'Agency',
    amount: 14900,
    currency: 'usd',
    priceEnvKey: 'STRIPE_PRICE_AGENCY',
  },
}

export function getBillingPlans() {
  return Object.values(planCatalog).map((plan) => ({
    ...plan,
    priceId: process.env[plan.priceEnvKey] || '',
  }))
}

export function getStripeClient() {
  if (!process.env.STRIPE_SECRET_KEY) {
    return null
  }

  if (!stripeClient) {
    stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY)
  }

  return stripeClient
}

export function isStripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY)
}

export function getPlanConfig(planKey) {
  return planCatalog[planKey] || planCatalog.STARTER
}
