const GOOGLE_ADS_API_BASE = 'https://googleads.googleapis.com/v22'

export function getGoogleAdsConfig() {
  return {
    developerToken: process.env.GOOGLE_ADS_DEVELOPER_TOKEN || '',
    clientId: process.env.GOOGLE_ADS_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_ADS_CLIENT_SECRET || '',
    refreshToken: process.env.GOOGLE_ADS_REFRESH_TOKEN || '',
    customerId: process.env.GOOGLE_ADS_CUSTOMER_ID || '',
    loginCustomerId: process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID || '',
    apiBase: GOOGLE_ADS_API_BASE,
  }
}

export function isGoogleAdsConfigured() {
  const config = getGoogleAdsConfig()
  return Boolean(
    config.developerToken &&
      config.clientId &&
      config.clientSecret &&
      config.refreshToken &&
      config.customerId,
  )
}
