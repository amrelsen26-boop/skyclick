import twilio from 'twilio'

let twilioClient = null

export function getTwilioConfig() {
  return {
    accountSid: process.env.TWILIO_ACCOUNT_SID || '',
    authToken: process.env.TWILIO_AUTH_TOKEN || '',
    phoneNumber: process.env.TWILIO_PHONE_NUMBER || '',
    publicBaseUrl: process.env.PUBLIC_BASE_URL || '',
  }
}

export function isTwilioConfigured() {
  const config = getTwilioConfig()
  return Boolean(
    config.accountSid &&
      config.authToken &&
      config.phoneNumber &&
      config.publicBaseUrl,
  )
}

export function getTwilioClient() {
  if (!isTwilioConfigured()) {
    return null
  }

  if (!twilioClient) {
    const config = getTwilioConfig()
    twilioClient = twilio(config.accountSid, config.authToken)
  }

  return twilioClient
}
