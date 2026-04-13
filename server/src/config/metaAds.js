const META_GRAPH_BASE = 'https://graph.facebook.com/v23.0'

export function getMetaAdsConfig() {
  return {
    accessToken: process.env.META_ADS_ACCESS_TOKEN || '',
    adAccountId: process.env.META_ADS_ACCOUNT_ID || '',
    graphBase: META_GRAPH_BASE,
  }
}

export function isMetaAdsConfigured() {
  const config = getMetaAdsConfig()
  return Boolean(config.accessToken && config.adAccountId)
}
