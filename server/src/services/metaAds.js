import { prisma } from '../config/db.js'
import { getMetaAdsConfig, isMetaAdsConfigured } from '../config/metaAds.js'

function normalizeMetaAccountId(adAccountId) {
  if (!adAccountId) return ''
  return String(adAccountId).startsWith('act_')
    ? String(adAccountId)
    : `act_${adAccountId}`
}

function mapMetaStatus(status) {
  if (!status) return 'UNKNOWN'
  return String(status).toUpperCase()
}

function getMetricTotal(metricList, targetAction) {
  if (!Array.isArray(metricList)) return 0

  return metricList.reduce((sum, item) => {
    if (item?.action_type !== targetAction) {
      return sum
    }

    return sum + Number(item.value || 0)
  }, 0)
}

async function upsertMetaConnection(data) {
  const existing = await prisma.metaAdsConnection.findFirst({
    where: { workspaceId: data.workspaceId, accountId: data.accountId },
  })

  if (existing) {
    return prisma.metaAdsConnection.update({
      where: { id: existing.id },
      data,
    })
  }

  return prisma.metaAdsConnection.create({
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
          sourcePlatform: 'META_ADS',
          externalId: campaign.externalId,
        },
      },
      update: {
        workspaceId: syncMeta.workspaceId,
        name: campaign.name,
        platform: 'Meta Ads',
        spend: campaign.spend,
        clicks: campaign.clicks,
        impressions: campaign.impressions,
        leads: campaign.leads,
        revenue: campaign.revenue,
        accountId: syncMeta.accountId,
        currencyCode: campaign.currencyCode || 'USD',
        status: campaign.status,
        sourcePlatform: 'META_ADS',
        lastSyncedAt: new Date(),
        syncError: null,
      },
      create: {
        workspaceId: syncMeta.workspaceId,
        name: campaign.name,
        platform: 'Meta Ads',
        spend: campaign.spend,
        clicks: campaign.clicks,
        impressions: campaign.impressions,
        leads: campaign.leads,
        revenue: campaign.revenue,
        externalId: campaign.externalId,
        accountId: syncMeta.accountId,
        currencyCode: campaign.currencyCode || 'USD',
        status: campaign.status,
        sourcePlatform: 'META_ADS',
        lastSyncedAt: new Date(),
      },
    })

    synced.push(record)
  }

  return synced
}

export async function getMetaAdsStatus(workspaceId) {
  const config = getMetaAdsConfig()
  const accountId = normalizeMetaAccountId(config.adAccountId)
  const lookupAccountId = accountId || 'act_SANDBOX'
  const connection = lookupAccountId
    ? await prisma.metaAdsConnection.findFirst({
        where: { workspaceId, accountId: lookupAccountId },
      })
    : null

  return {
    configured: isMetaAdsConfigured(),
    accountId,
    connection,
  }
}

export async function syncMetaAdsCampaigns(workspaceId) {
  const config = getMetaAdsConfig()
  const accountId = normalizeMetaAccountId(config.adAccountId)

  if (!isMetaAdsConfigured()) {
    const sandboxCampaigns = [
      {
        externalId: 'demo-meta-1',
        name: 'Meta Leads Sandbox',
        spend: 690,
        clicks: 182,
        impressions: 12600,
        leads: 21,
        revenue: 2500,
        status: 'ACTIVE',
        currencyCode: 'USD',
      },
      {
        externalId: 'demo-meta-2',
        name: 'Instagram Retargeting Sandbox',
        spend: 310,
        clicks: 94,
        impressions: 8700,
        leads: 7,
        revenue: 920,
        status: 'PAUSED',
        currencyCode: 'USD',
      },
    ]

    await upsertMetaConnection({
      workspaceId,
      accountId: 'act_SANDBOX',
      status: 'SANDBOX',
      accountName: 'Meta Sandbox Account',
      lastSyncedAt: new Date(),
      lastError: 'Meta Ads credentials not configured. Sandbox data synced instead.',
    })

    const campaigns = await upsertCampaigns(sandboxCampaigns, {
      workspaceId,
      accountId: 'act_SANDBOX',
    })

    return {
      mode: 'sandbox',
      imported: campaigns.length,
      campaigns,
    }
  }

  const response = await fetch(
    `${config.graphBase}/${accountId}/insights?level=campaign&fields=campaign_id,campaign_name,impressions,clicks,spend,actions,action_values,account_currency,campaign.delivery_info&access_token=${encodeURIComponent(config.accessToken)}`,
  )

  const data = await response.json()

  if (!response.ok) {
    const message = data?.error?.message || 'Meta Ads sync failed'

    await upsertMetaConnection({
      workspaceId,
      accountId,
      status: 'ERROR',
      accountName: null,
      lastSyncedAt: new Date(),
      lastError: message,
    })

    throw new Error(message)
  }

  const campaignsPayload = Array.isArray(data?.data)
    ? data.data.map((campaign) => ({
        externalId: String(campaign.campaign_id),
        name: campaign.campaign_name,
        spend: Number(campaign.spend || 0),
        clicks: Number(campaign.clicks || 0),
        impressions: Number(campaign.impressions || 0),
        leads: getMetricTotal(campaign.actions, 'lead'),
        revenue:
          getMetricTotal(campaign.action_values, 'purchase') ||
          getMetricTotal(campaign.action_values, 'omni_purchase'),
        status: mapMetaStatus(campaign?.campaign?.delivery_info?.status || campaign?.delivery_info?.status),
        currencyCode: campaign.account_currency || 'USD',
      }))
    : []

  const campaigns = await upsertCampaigns(campaignsPayload, {
    workspaceId,
    accountId,
  })

  await upsertMetaConnection({
    workspaceId,
    accountId,
    status: 'CONNECTED',
    accountName: 'Meta Ads Account',
    lastSyncedAt: new Date(),
    lastError: null,
  })

  return {
    mode: 'live',
    imported: campaigns.length,
    campaigns,
  }
}
