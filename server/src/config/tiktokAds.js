const TIKTOK_ADS_API_BASE = 'https://business-api.tiktok.com/open_api/v1.3'

export function getTikTokAdsConfig() {
  return {
    accessToken: process.env.TIKTOK_ADS_ACCESS_TOKEN || '',
    advertiserId: process.env.TIKTOK_ADVERTISER_ID || '',
    apiBase: TIKTOK_ADS_API_BASE,
  }
}

export function isTikTokAdsConfigured() {
  const config = getTikTokAdsConfig()
  return Boolean(config.accessToken && config.advertiserId)
}
