# WeatherPro Alerts

A micro-SaaS that turns weather forecasts into paid, actionable alerts. Users add locations, set rules (rain, wind, temp, UV), and receive alerts via email (free) or SMS (Pro).

## Features

- **Landing + Pricing** ÔÇö Single-page marketing with plan comparison
- **Auth** ÔÇö Magic link or password (Supabase)
- **Locations + Rules** ÔÇö Add locations (city search), create alert rules with thresholds and time windows
- **Rule preview** ÔÇö "Would this have triggered today?" based on current forecast
- **Forecast dashboard** ÔÇö 7-day tiles, trigger likelihood, current conditions
- **Billing** ÔÇö Stripe Checkout (upgrade), Customer Portal (manage), Webhooks (sync status)
- **Alerts job** ÔÇö Cron endpoint to evaluate rules and send notifications

## Tech Stack

- **Frontend:** Vite, React, TypeScript, Tailwind, shadcn/ui
- **Backend:** Express (Node.js)
- **Database:** Supabase (PostgreSQL)
- **Auth:** Supabase Auth
- **Weather:** [WeatherAPI.com](https://www.weatherapi.com/)
- **Payments:** Stripe

## Setup

1. **Clone and install**
   ```bash
   npm install
   ```

2. **Environment variables** ÔÇö Copy `.env.example` to `.env` and fill in:
   - `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (Supabase)
   - `WEATHER_API_KEY` (weatherapi.com)
   - `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (Stripe)
   - `VITE_STRIPE_PRO_PRICE_ID` (Stripe Price ID for Pro plan)

3. **Database** ÔÇö Run Supabase migrations:
   ```bash
   supabase db push
   ```
   Or apply `supabase/migrations/20260218180000_weatherpro_schema.sql` manually.

4. **Stripe** ÔÇö Create products/prices in Stripe Dashboard:
   - Pro subscription (e.g. `price_xxx` with `lookup_key: pro`)
   - Webhook: `https://your-api.com/api/stripe/webhook` for `customer.subscription.*`

5. **Run locally**
   ```bash
   npm run dev        # Frontend (port 8080)
   npm run dev:server  # Backend API (port 3001)
   ```
   Or both: `npm run dev:all`

6. **Cron** ÔÇö Call `POST /api/cron/evaluate-alerts` every 15ÔÇô60 min with `Authorization: Bearer <CRON_SECRET>`.

## Project Structure

```
Ôö£ÔöÇÔöÇ server/           # Express API
Ôöé   Ôö£ÔöÇÔöÇ routes/       # weather, stripe, cron, alerts
Ôöé   ÔööÔöÇÔöÇ services/     # weather, alert-evaluator
Ôö£ÔöÇÔöÇ src/
Ôöé   Ôö£ÔöÇÔöÇ pages/        # Landing, Pricing, Auth, Dashboard, Locations, Forecast, Billing
Ôöé   Ôö£ÔöÇÔöÇ hooks/        # useAuth, useSubscription
Ôöé   ÔööÔöÇÔöÇ lib/          # api.ts
ÔööÔöÇÔöÇ supabase/
    ÔööÔöÇÔöÇ migrations/   # Schema (locations, rules, subscriptions, alert_history)
```
