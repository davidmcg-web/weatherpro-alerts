import { supabase } from "../index.js";

const RULE_TYPES = {
  rain: (point, threshold) => (point.chance_of_rain ?? point.daily_chance_of_rain ?? 0) >= (threshold || 50),
  wind: (point, threshold) => (point.wind_kph ?? point.maxwind_kph ?? 0) >= (threshold || 35),
  temp_low: (point, threshold) => (point.temp_c ?? point.mintemp_c ?? 0) <= (threshold ?? 2),
  temp_high: (point, threshold) => (point.temp_c ?? point.maxtemp_c ?? 0) >= (threshold ?? 35),
  uv: (point, threshold) => (point.uv ?? 0) >= (threshold ?? 8),
};

function inTimeWindow(hourStr, start, end) {
  if (!start && !end) return true;
  const [h] = hourStr.split(" ")[1]?.split(":") || [0];
  const hour = parseInt(h, 10);
  const s = start ? parseInt(start.split(":")[0], 10) : 0;
  const e = end ? parseInt(end.split(":")[0], 10) : 24;
  return hour >= s && hour < e;
}

export async function evaluateRules(locationId, forecast) {
  const { data: rules } = await supabase
    .from("rules")
    .select("*")
    .eq("location_id", locationId);

  if (!rules?.length) return [];

  const triggered = [];
  const daily = forecast.daily || [];
  const hourly = forecast.hourly || [];

  for (const rule of rules) {
    const check = RULE_TYPES[rule.type];
    if (!check) continue;

    const threshold = rule.threshold ? parseFloat(rule.threshold) : null;

    for (const day of daily) {
      const dayHour = day.hour || [];
      const points = dayHour.length ? day.hour : hourly;

      for (const point of points) {
        const time = point.time || day.date;
        if (!inTimeWindow(time, rule.time_window_start, rule.time_window_end)) continue;
        if (check(point, threshold)) {
          triggered.push({ rule, point, day: day.date });
          break;
        }
      }
    }
  }

  return triggered;
}

export async function recordAndDedupe(ruleId, supabaseClient = supabase) {
  const today = new Date().toISOString().split("T")[0];
  const { data: existing } = await supabaseClient
    .from("alert_history")
    .select("id")
    .eq("rule_id", ruleId)
    .gte("triggered_at", `${today}T00:00:00Z`)
    .limit(1)
    .single();

  if (existing) return false;

  await supabaseClient.from("alert_history").insert({
    rule_id: ruleId,
    triggered_at: new Date().toISOString(),
    sent_at: new Date().toISOString(),
  });
  return true;
}
