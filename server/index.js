import "dotenv/config";
import express from "express";
import cors from "cors";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import { weatherRouter } from "./routes/weather.js";
import { stripeRouter } from "./routes/stripe.js";
import { cronRouter } from "./routes/cron.js";
import { alertsRouter } from "./routes/alerts.js";

const app = express();
const PORT = process.env.PORT || 3001;

export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:8080" }));
app.use((req, res, next) => {
  if (req.originalUrl === "/api/stripe/webhook") {
    express.raw({ type: "application/json" })(req, res, next);
  } else {
    express.json()(req, res, next);
  }
});

app.use("/api/weather", weatherRouter);
app.use("/api/stripe", stripeRouter);
app.use("/api/cron", cronRouter);
app.use("/api/alerts", alertsRouter);

app.get("/api/health", (_, res) => res.json({ ok: true }));

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
