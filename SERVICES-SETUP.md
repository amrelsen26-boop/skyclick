# Services Setup

This file shows what each external service needs before the production domain can use it fully.

## Core app

- `DATABASE_URL`
- `JWT_SECRET`
- `CLIENT_URL`
- `PUBLIC_BASE_URL`
- `NODE_ENV=production`

## OpenAI

Used for:

- AI chat assistant
- Campaign analyzer
- Ad generator
- Decision engine upgrade from rules to AI
- Voice text-to-speech

Required env:

- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `OPENAI_TTS_MODEL`
- `OPENAI_TTS_VOICE`

## Stripe

Used for:

- Subscription checkout
- Billing portal
- Webhooks

Required env:

- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRICE_STARTER`
- `STRIPE_PRICE_PRO`
- `STRIPE_PRICE_AGENCY`
- `STRIPE_SUCCESS_URL`
- `STRIPE_CANCEL_URL`
- `STRIPE_PORTAL_RETURN_URL`

## WhatsApp Cloud API

Used for:

- Inbound webhook handling
- AI auto-replies

Required env:

- `WHATSAPP_ACCESS_TOKEN`
- `WHATSAPP_PHONE_NUMBER_ID`
- `WHATSAPP_VERIFY_TOKEN`
- `WHATSAPP_GRAPH_VERSION`

Webhook URL:

- `https://app.yourdomain.com/api/whatsapp/webhook`

## Twilio

Used for:

- Outbound AI calling
- Call status callbacks

Required env:

- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_PHONE_NUMBER`

Callback URLs:

- `https://app.yourdomain.com/api/voice/twiml/outbound`
- `https://app.yourdomain.com/api/voice/status-callback`

## Meta Ads

Required env:

- `META_ADS_ACCESS_TOKEN`
- `META_ADS_ACCOUNT_ID`

## TikTok Ads

Required env:

- `TIKTOK_ADS_ACCESS_TOKEN`
- `TIKTOK_ADVERTISER_ID`

## Google Ads

The codebase supports sync flow, but production use still needs your Google Ads API credentials and account access on the server env before going live.
