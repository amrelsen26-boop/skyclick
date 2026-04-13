# SkyClick Agency OS

SkyClick Agency OS is a fullstack monorepo for running a white-label agency SaaS with:

- CRM pipeline and lead tracking
- Campaign analytics and KPI dashboard
- AI assistant, campaign analyzer, and ad generator
- WhatsApp, Voice AI, and follow-up automation
- Google Ads, Meta Ads, and TikTok Ads integrations
- Multi-tenant workspaces, billing, marketplace, funnels, and branding

## Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- Database: PostgreSQL + Prisma

## Project Structure

```text
client/   React frontend
server/   Express API and static app hosting
prisma/   Prisma schema
```

## Local Development

1. Install dependencies:

```bash
npm install
```

2. Copy environment variables:

```bash
cp .env.example .env
```

3. Update `.env` with your local PostgreSQL connection and app settings.

4. Push the database schema:

```bash
npm exec prisma db push
```

5. Build the frontend:

```bash
npm run build:client
```

6. Start the backend:

```bash
npm run dev:server
```

The backend serves the frontend build on the same port, so open:

```text
http://localhost:5000
```

## Admin Login

- Email: `admin@skyclick.local`
- Password: `Admin@123456`

Change this immediately before production launch.

## Production Deployment

Use `.env.production.example` as the base file for the live server.

## Push to GitHub

```bash
git init
git add .
git commit -m "Initial production-ready SkyClick Agency OS"
git branch -M main
git remote add origin <YOUR_GITHUB_REPO_URL>
git push -u origin main
```

## After You Buy Hosting and Domain

1. Upload or clone the project onto your server.
2. Create `.env` from `.env.example`.
   For production, prefer copying `.env.production.example`.
3. Fill production values:
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `CLIENT_URL`
   - `PUBLIC_BASE_URL`
   - live API keys for Stripe, OpenAI, WhatsApp, Twilio, Meta, TikTok
4. Install dependencies:

```bash
npm install
```

5. Push Prisma schema:

```bash
npm exec prisma db push
```

6. Create or refresh the admin account:

```bash
npm run seed:admin
```

7. Run production readiness check:

```bash
npm run check:prod
```

8. Build frontend:

```bash
npm run build:client
```

9. Start the app:

```bash
npm start
```

10. Put Nginx in front of the app and attach your domain and SSL.

Detailed references:

- `DEPLOYMENT-CHECKLIST.md`
- `SERVICES-SETUP.md`

### Option 1: VPS with Node.js + PM2

1. Clone the repository on your server.
2. Install Node.js 20+ and PostgreSQL or connect to managed PostgreSQL.
3. Copy `.env.example` to `.env` and fill in real production values.
4. Install dependencies:

```bash
npm install
```

5. Build the frontend:

```bash
npm run build:client
```

6. Start with PM2:

```bash
npx pm2 start ecosystem.config.cjs
```

7. Put Nginx in front of the app and point your domain to the server.

### Option 2: Docker

1. Fill `.env` with production values.
2. Build and run:

```bash
docker compose -f docker-compose.production.yml up -d --build
```

3. Attach a reverse proxy such as Nginx or Traefik for HTTPS and your domain.

## Domain and HTTPS

- Point your domain A record to your server IP
- Use Nginx or Traefik to terminate SSL
- Update:
  - `CLIENT_URL`
  - `PUBLIC_BASE_URL`
  - `STRIPE_*_URL`

## Before Launch

- Replace `JWT_SECRET` with a long random value
- Replace all sandbox/mock credentials with live keys
- Create a real PostgreSQL backup strategy
- Put the app behind HTTPS
- Use a production process manager like PM2 or Docker
- Add log monitoring and uptime checks
- Visit `/api/system/readiness` to check if the project is ready for core launch

## Important Notes

- The app currently uses real production-ready structure for auth, workspaces, billing, branding, analytics, and API serving.
- OpenAI, Stripe, WhatsApp, Twilio, and ads integrations need live credentials to move from mock or sandbox mode into full production.
