import { prisma } from '../config/db.js'
import { getTikTokAdsConfig, isTikTokAdsConfigured } from '../config/tiktokAds.js'

function mapTikTokStatus(status) {
  if (!status) return 'UNKNOWN'
  return String(status).toUpperCase()
}

async function upsertTikTokConnection(data) {
  const existing = await prisma.tikTokAdsConnection.findFirst({
    where: { workspaceId: data.workspaceId, advertiserId: data.advertiserId },
  })

  if (existing) {
    return prisma.tikTokAdsConnection.update({
      where: { id: existing.id },
      data,
    })
  }

  return prisma.tikTokAdsConnection.create({
    data,
  })
}

async function upsertCampaigns(campaigns, syncMeta) {
  const synced = []

  for (const campaign of campaigns) {
    const record = await prisma.campaign.upsert({
      where: {
        workspaceId_sourcePlatform_externalId: {
          workspaceId: syncMeta.workspaceId,
          sourcePlatform: 'TIKTOK_ADS',
          externalId: campaign.externalId,
        },
      },
      update: {
        workspaceId: syncMeta.workspaceId,
        name: campaign.name,
        platform: 'TikTok Ads',
        spend: campaign.spend,
        clicks: campaign.clicks,
        impressions: campaign.impressions,
        leads: campaign.leads,
        revenue: campaign.revenue,
        accountId: syncMeta.advertiserId,
        currencyCode: campaign.currencyCode || 'USD',
        status: campaign.status,
        sourcePlatform: 'TIKTOK_ADS',
        lastSyncedAt: new Date(),
        syncError: null,
      },
      create: {
        workspaceId: syncMeta.workspaceId,
        name: campaign.name,
        platform: 'TikTok Ads',
        spend: campaign.spend,
        clicks: campaign.clicks,
        impressions: campaign.impressions,
        leads: campaign.leads,
        revenue: campaign.revenue,
        externalId: campaign.externalId,
        accountId: syncMeta.advertiserId,
        currencyCode: campaign.currencyCode || 'USD',
        status: campaign.status,
        sourcePlatform: 'TIKTOK_ADS',
        lastSyncedAt: new Date(),
      },
    })

    synced.push(record)
  }

  return synced
}

export async function getTikTokAdsStatus(workspaceId) {
  const config = getTikTokAdsConfig()
  const lookupAdvertiserId = config.advertiserId || 'SANDBOX'
  const connection = await prisma.tikTokAdsConnection.findFirst({
    where: { workspaceId, advertiserId: lookupAdvertiserId },
  })

  return {
    configured: isTikTokAdsConfigured(),
    advertiserId: config.advertiserId || '',
    connection,
  }
}

export async function syncTikTokAdsCampaigns(workspaceId) {
  const config = getTikTokAdsConfig()

  if (!isTikTokAdsConfigured()) {
    const sandboxCampaigns = [
      {
        externalId: 'demo-tiktok-1',
        name: 'TikTok Prospecting Sandbox',
        spend: 540,
        clicks: 236,
        impressions: 22400,
        leads: 19,
        revenue: 1800,
        status: 'ACTIVE',
        currencyCode: 'USD',
      },
      {
        externalId: 'demo-tiktok-2',
        name: 'UGC Retargeting Sandbox',
        spend: 280,
        clicks: 141,
        impressions: 15400,
        leads: 11,
        revenue: 970,
        status: 'PAUSED',
        currencyCode: 'USD',
      },
    ]

    await upsertTikTokConnection({
      workspaceId,
      advertiserId: 'SANDBOX',
      status: 'SANDBOX',
      advertiserName: 'TikTok Sandbox Advertiser',
      lastSyncedAt: new Date(),
      lastError: 'TikTok Ads credentials not configured. Sandbox data synced instead.',
    })

    const campaigns = await upsertCampaigns(sandboxCampaigns, {
      workspaceId,
      advertiserId: 'SANDBOX',
    })

    return {
      mode: 'sandbox',
      imported: campaigns.length,
      campaigns,
    }
  }

  const response = await fetch(`${config.apiBase}/report/integrated/get/`, {
    method: 'POST',
    headers: {
      'Access-Token': config.accessToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      advertiser_id: config.advertiserId,
      service_type: 'AUCTION',
      data_level: 'AUCTION_CAMPAIGN',
      report_type: 'BASIC',
      dimensions: ['campaign_id', 'campaign_name'],
      metrics: ['spend', 'clicks', 'impressions', 'conversion', 'conversion_value'],
      page: 1,
      page_size: 100,
    }),
  })

  const data = await response.json()

  if (!response.ok || data?.code !== 0) {
    const message = data?.message || data?.msg || 'TikTok Ads sync failed'

    await upsertTikTokConnection({
      workspaceId,
      advertiserId: config.advertiserId,
      status: 'ERROR',
      advertiserName: null,
      lastSyncedAt: new Date(),
      lastError: message,
    })

    throw new Error(message)
  }

  const rows = Array.isArray(data?.data?.list) ? data.data.list : []
  const campaignsPayload = rows.map((row) => ({
    externalId: String(row.dimensions?.campaign_id || row.campaign_id),
    name: row.dimensions?.campaign_name || row.campaign_name || 'TikTok Campaign',
    spend: Number(row.metrics?.spend || row.spend || 0),
    clicks: Number(row.metrics?.clicks || row.clicks || 0),
    impressions: Number(row.metrics?.impressions || row.impressions || 0),
    leads: Number(row.metrics?.conversion || row.conversion || 0),
    revenue: Number(row.metrics?.conversion_value || row.conversion_value || 0),
    status: mapTikTokStatus(row.status || 'ACTIVE'),
    currencyCode: row.currency || 'USD',
  }))

  const campaigns = await upsertCampaigns(campaignsPayload, {
    workspaceId,
    advertiserId: config.advertiserId,
  })

  await upsertTikTokConnection({
    workspaceId,
    advertiserId: config.advertiserId,
    status: 'CONNECTED',
    advertiserName: 'TikTok Ads Advertiser',
    lastSyncedAt: new Date(),
    lastError: null,
  })

  return {
    mode: 'live',
    imported: campaigns.length,
    campaigns,
  }
}
