# Deployment Checklist

Use this checklist when moving SkyClick Agency OS to a real server and domain.

## 1. Server baseline

- Install Node.js 22+
- Install PostgreSQL or prepare a managed PostgreSQL instance
- Install Nginx
- Install PM2 or Docker
- Open ports `80` and `443`
- Point your domain DNS to the server IP

## 2. Project setup

- Clone the GitHub repository
- Copy `.env.production.example` to `.env`
- Fill all required production values
- Run `npm install`
- Run `npm exec prisma db push`
- Run `npm run seed:admin`
- Run `npm run check:prod`
- Run `npm run build:client`

## 3. Start the app

- PM2:
  - `npx pm2 start ecosystem.config.cjs`
  - `npx pm2 save`
- Or Docker:
  - `docker compose -f docker-compose.production.yml up -d --build`

## 4. Reverse proxy and SSL

- Copy `nginx.skyclick.conf` into your Nginx sites config
- Replace `app.yourdomain.com` with the real domain
- Reload Nginx
- Issue an SSL certificate with Let's Encrypt
- Force HTTPS after SSL is active

## 5. Final validation

- Visit `/api/health`
- Visit `/api/system/readiness`
- Log in with the seeded admin account
- Confirm database writes work
- Confirm the dashboard loads on the real domain
- Confirm webhook URLs match the real domain

## 6. Live integrations

These features need live credentials before they work in production:

- OpenAI
- Stripe
- WhatsApp Cloud API
- Twilio
- Meta Ads
- TikTok Ads
- Google Ads
