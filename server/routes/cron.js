import { Router } from "express";
import { supabase } from "../index.js";
import { fetchForecast, normalizeForecast } from "../services/weather.js";
import { evaluateRules, recordAndDedupe } from "../services/alert-evaluator.js";

export const cronRouter = Router();
const CRON_SECRET = process.env.CRON_SECRET;
const API_KEY = process.env.WEATHER_API_KEY;

function requireCronAuth(req, res, next) {
  const auth = req.headers.authorization?.replace("Bearer ", "");
  if (CRON_SECRET && auth !== CRON_SECRET) return res.status(401).json({ error: "Unauthorized" });
  next();
}

cronRouter.post("/evaluate-alerts", requireCronAuth, async (req, res) => {
  if (!API_KEY) return res.status(500).json({ error: "Weather API not configured" });

  try {
    const { data: locations } = await supabase.from("locations").select("id, lat, lng, user_id");
    if (!locations?.length) return res.json({ processed: 0 });

    let sent = 0;
    for (const loc of locations) {
      const raw = await fetchForecast(parseFloat(loc.lat), parseFloat(loc.lng), API_KEY);
      const forecast = normalizeForecast(raw);
      const triggered = await evaluateRules(loc.id, forecast);

      for (const { rule } of triggered) {
        const ok = await recordAndDedupe(rule.id);
        if (ok) {
          // TODO: send email/SMS via Resend/Twilio
          sent++;
        }
      }
    }

    res.json({ processed: locations.length, sent });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});
