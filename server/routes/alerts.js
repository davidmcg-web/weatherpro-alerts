import { Router } from "express";
import { supabase } from "../index.js";
import { fetchForecast, normalizeForecast } from "../services/weather.js";
import { evaluateRules } from "../services/alert-evaluator.js";

export const alertsRouter = Router();
const API_KEY = process.env.WEATHER_API_KEY;

alertsRouter.get("/preview/:locationId", async (req, res) => {
  if (!API_KEY) return res.status(500).json({ error: "Weather API not configured" });
  const { locationId } = req.params;

  const { data: loc } = await supabase.from("locations").select("lat, lng").eq("id", locationId).single();
  if (!loc) return res.status(404).json({ error: "Location not found" });

  const raw = await fetchForecast(parseFloat(loc.lat), parseFloat(loc.lng), API_KEY);
  const forecast = normalizeForecast(raw);
  const triggered = await evaluateRules(locationId, forecast);

  res.json({ triggered: triggered.map((t) => ({ ruleId: t.rule.id, ruleType: t.rule.type, day: t.day })) });
});
