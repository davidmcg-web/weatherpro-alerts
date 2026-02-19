import { Router } from "express";
import { supabase } from "../index.js";
import { fetchForecast, normalizeForecast, isCacheValid } from "../services/weather.js";

export const weatherRouter = Router();
const API_KEY = process.env.WEATHER_API_KEY;

weatherRouter.get("/search", async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.status(400).json({ error: "q required" });
    const key = process.env.WEATHER_API_KEY;
    if (!key) return res.json([]);
    const res2 = await fetch(`https://api.weatherapi.com/v1/search.json?key=${key}&q=${encodeURIComponent(q)}`);
    const data = await res2.json();
    res.json(data || []);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

weatherRouter.get("/forecast", async (req, res) => {
  try {
    const { lat, lng } = req.query;
    if (!lat || !lng) return res.status(400).json({ error: "lat and lng required" });
    if (!API_KEY) return res.status(500).json({ error: "Weather API not configured" });

    const latR = parseFloat(lat).toFixed(4);
    const lngR = parseFloat(lng).toFixed(4);

    const { data: cached } = await supabase
      .from("weather_cache")
      .select("data, fetched_at")
      .eq("lat", latR)
      .eq("lng", lngR)
      .order("fetched_at", { ascending: false })
      .limit(1)
      .single();

    if (cached && isCacheValid(cached.fetched_at)) {
      return res.json(cached.data);
    }

    const raw = await fetchForecast(parseFloat(lat), parseFloat(lng), API_KEY);
    const normalized = normalizeForecast(raw);

    await supabase.from("weather_cache").upsert(
      { lat: parseFloat(latR), lng: parseFloat(lngR), data: normalized, fetched_at: new Date().toISOString() },
      { onConflict: "lat,lng" }
    );

    res.json(normalized);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});
