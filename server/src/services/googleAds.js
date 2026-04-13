import { prisma } from '../config/db.js'
import { getGoogleAdsConfig, isGoogleAdsConfigured } from '../config/googleAds.js'

async function getAccessToken() {
  const config = getGoogleAdsConfig()

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: config.refreshToken,
      grant_type: 'refresh_token',
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error_description || 'Failed to get Google Ads access token')
  }

  return data.access_token
}

function mapGoogleAdsStatus(status) {
  if (!status) return 'UNKNOWN'
  return String(status).toUpperCase()
}

async function upsertCampaigns(campaigns, syncMeta) {
  const synced = []

  for (const campaign of campaigns) {
    const record = await prisma.campaign.upsert({
      where: {
        workspaceId_sourcePlatform_externalId: {
          workspaceId: syncMeta.workspaceId,
          sourcePlatform: 'GOOGLE_ADS',
          externalId: campaign.externalId,
        },
      },
      update: {
        workspaceId: syncMeta.workspaceId,
        name: campaign.name,
        platform: 'Google Ads',
        spend: campaign.spend,
        clicks: campaign.clicks,
        impressions: campaign.impressions,
        leads: campaign.leads,
        revenue: campaign.revenue,
        accountId: syncMeta.customerId,
        currencyCode: campaign.currencyCode || 'USD',
        status: campaign.status,
        sourcePlatform: 'GOOGLE_ADS',
        lastSyncedAt: new Date(),
        syncError: null,
      },
      create: {
        workspaceId: syncMeta.workspaceId,
        name: campaign.name,
        platform: 'Google Ads',
        spend: campaign.spend,
        clicks: campaign.clicks,
        impressions: campaign.impressions,
        leads: campaign.leads,
        revenue: campaign.revenue,
        externalId: campaign.externalId,
        accountId: syncMeta.customerId,
        currencyCode: campaign.currencyCode || 'USD',
        status: campaign.status,
        sourcePlatform: 'GOOGLE_ADS',
        lastSyncedAt: new Date(),
      },
    })

    synced.push(record)
  }

  return synced
}

async function updateConnection(data) {
  const existing = await prisma.googleAdsConnection.findFirst({
    where: { workspaceId: data.workspaceId, customerId: data.customerId },
  })

  if (existing) {
    return prisma.googleAdsConnection.update({
      where: { id: existing.id },
      data,
    })
  }

  return prisma.googleAdsConnection.create({
    data,
  })
}

export async function getGoogleAdsStatus(workspaceId) {
  const config = getGoogleAdsConfig()
  const connection = config.customerId
    ? await prisma.googleAdsConnection.findFirst({
        where: { workspaceId, customerId: config.customerId },
      })
    : null

  return {
    configured: isGoogleAdsConfigured(),
    customerId: config.customerId || '',
    loginCustomerId: config.loginCustomerId || '',
    connection,
  }
}

export async function syncGoogleAdsCampaigns(workspaceId) {
  const config = getGoogleAdsConfig()

  if (!isGoogleAdsConfigured()) {
    const sandboxCampaigns = [
      {
        externalId: 'demo-google-1',
        name: 'Google Search Demo',
        spend: 850,
        clicks: 210,
        impressions: 9400,
        leads: 18,
        revenue: 2900,
        status: 'ENABLED',
        currencyCode: 'USD',
      },
      {
        externalId: 'demo-google-2',
        name: 'YouTube Retargeting Demo',
        spend: 430,
        clicks: 120,
        impressions: 17000,
        leads: 9,
        revenue: 1100,
        status: 'PAUSED',
        currencyCode: 'USD',
      },
    ]

    await updateConnection({
      workspaceId,
      customerId: 'SANDBOX',
      status: 'SANDBOX',
      email: null,
      managerAccountId: null,
      lastSyncedAt: new Date(),
      lastError: 'Google Ads credentials not configured. Sandbox data synced instead.',
    })

    const campaigns = await upsertCampaigns(sandboxCampaigns, {
      workspaceId,
      customerId: 'SANDBOX',
    })

    return {
      mode: 'sandbox',
      imported: campaigns.length,
      campaigns,
    }
  }

  const accessToken = await getAccessToken()
  const query = `
    SELECT
      campaign.id,
      campaign.name,
      campaign.status,
      customer.currency_code,
      metrics.impressions,
      metrics.clicks,
      metrics.cost_micros,
      metrics.conversions,
      metrics.conversions_value
    FROM campaign
    WHERE segments.date DURING LAST_30_DAYS
  `

  const headers = {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
    'developer-token': config.developerToken,
  }

  if (config.loginCustomerId) {
    headers['login-customer-id'] = config.loginCustomerId
  }

  const response = await fetch(
    `${config.apiBase}/customers/${config.customerId}/googleAds:searchStream`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ query }),
    },
  )

  const data = await response.json()

  if (!response.ok) {
    const message =
      data?.error?.message || data?.error?.details?.[0]?.message || 'Google Ads sync failed'

    await updateConnection({
      workspaceId,
      customerId: config.customerId,
      status: 'ERROR',
      email: null,
      managerAccountId: config.loginCustomerId || null,
      lastSyncedAt: new Date(),
      lastError: message,
    })

    throw new Error(message)
  }

  const rows = Array.isArray(data)
    ? data.flatMap((batch) => batch.results || [])
    : data.results || []

  const aggregateMap = new Map()

  for (const row of rows) {
    const campaignId = String(row.campaign.id)
    const current = aggregateMap.get(campaignId) || {
      externalId: campaignId,
      name: row.campaign.name,
      spend: 0,
      clicks: 0,
      impressions: 0,
      leads: 0,
      revenue: 0,
      status: mapGoogleAdsStatus(row.campaign.status),
      currencyCode: row.customer?.currencyCode || 'USD',
    }

    current.spend += Number(row.metrics?.costMicros || 0) / 1_000_000
    current.clicks += Number(row.metrics?.clicks || 0)
    current.impressions += Number(row.metrics?.impressions || 0)
    current.leads += Number(row.metrics?.conversions || 0)
    current.revenue += Number(row.metrics?.conversionsValue || 0)

    aggregateMap.set(campaignId, current)
  }

  const campaigns = await upsertCampaigns([...aggregateMap.values()], {
    workspaceId,
    customerId: config.customerId,
  })

  await updateConnection({
    workspaceId,
    customerId: config.customerId,
    status: 'CONNECTED',
    email: null,
    managerAccountId: config.loginCustomerId || null,
    lastSyncedAt: new Date(),
    lastError: null,
  })

  return {
    mode: 'live',
    imported: campaigns.length,
    campaigns,
  }
}
