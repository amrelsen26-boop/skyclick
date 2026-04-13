const DEFAULT_GRAPH_VERSION = 'v23.0'

export function getWhatsAppConfig() {
  return {
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
    verifyToken: process.env.WHATSAPP_VERIFY_TOKEN || '',
    graphVersion: process.env.WHATSAPP_GRAPH_VERSION || DEFAULT_GRAPH_VERSION,
  }
}

export function isWhatsAppConfigured() {
  const config = getWhatsAppConfig()
  return Boolean(
    config.accessToken && config.phoneNumberId && config.verifyToken,
  )
}

export async function sendWhatsAppTextMessage({ to, body }) {
  const config = getWhatsAppConfig()

  if (!config.accessToken || !config.phoneNumberId) {
    throw new Error('WhatsApp Cloud API is not configured yet')
  }

  const response = await fetch(
    `https://graph.facebook.com/${config.graphVersion}/${config.phoneNumberId}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: {
          body,
        },
      }),
    },
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data?.error?.message || 'Failed to send WhatsApp message')
  }

  return data
}
