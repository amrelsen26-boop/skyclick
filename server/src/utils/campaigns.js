export function roundMetric(value) {
  return Number(value.toFixed(2))
}

export function withMetrics(campaign) {
  const dailyBudget =
    campaign.dailyBudget === null || campaign.dailyBudget === undefined
      ? null
      : Number(campaign.dailyBudget)
  const spend = Number(campaign.spend || 0)
  const clicks = Number(campaign.clicks || 0)
  const impressions = Number(campaign.impressions || 0)
  const leads = Number(campaign.leads || 0)
  const revenue = Number(campaign.revenue || 0)

  return {
    ...campaign,
    dailyBudget,
    spend,
    clicks,
    impressions,
    leads,
    revenue,
    metrics: {
      ctr: impressions > 0 ? roundMetric((clicks / impressions) * 100) : 0,
      cpc: clicks > 0 ? roundMetric(spend / clicks) : 0,
      cpl: leads > 0 ? roundMetric(spend / leads) : 0,
      roi: spend > 0 ? roundMetric(((revenue - spend) / spend) * 100) : 0,
    },
  }
}

export function parseNumber(value, fallback = 0) {
  if (value === '' || value === undefined || value === null) {
    return fallback
  }

  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}
