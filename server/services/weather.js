const WEATHER_API_BASE = "https://api.weatherapi.com/v1";
const CACHE_MINUTES = 30;

export async function fetchForecast(lat, lng, apiKey) {
  if (!apiKey) throw new Error("Weather API key required");
  const url = `${WEATHER_API_BASE}/forecast.json?key=${apiKey}&q=${lat},${lng}&days=7&aqi=no&alerts=yes`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Weather API error: ${res.status}`);
  return res.json();
}

export function normalizeForecast(apiResponse) {
  const { location, forecast, current, alerts } = apiResponse;
  const hourly = forecast?.forecastday?.[0]?.hour || [];
  const daily = forecast?.forecastday || [];

  return {
    location: {
      name: location?.name,
      region: location?.region,
      country: location?.country,
      lat: location?.lat,
      lon: location?.lon,
    },
    current: {
      temp_c: current?.temp_c,
      condition: current?.condition?.text,
      wind_kph: current?.wind_kph,
      uv: current?.uv,
      precip_mm: current?.precip_mm,
    },
    hourly: hourly.map((h) => ({
      time: h.time,
      temp_c: h.temp_c,
      wind_kph: h.wind_kph,
      uv: h.uv,
      precip_mm: h.precip_mm,
      chance_of_rain: h.chance_of_rain,
    })),
    daily: daily.map((d) => ({
      date: d.date,
      maxtemp_c: d.day?.maxtemp_c,
      mintemp_c: d.day?.mintemp_c,
      condition: d.day?.condition?.text,
      maxwind_kph: d.day?.maxwind_kph,
      uv: d.day?.uv,
      daily_chance_of_rain: d.day?.daily_chance_of_rain,
      hour: d.hour?.map((h) => ({
        time: h.time,
        temp_c: h.temp_c,
        wind_kph: h.wind_kph,
        uv: h.uv,
        precip_mm: h.precip_mm,
        chance_of_rain: h.chance_of_rain,
      })),
    })),
    alerts: (alerts?.alert || []).map((a) => ({
      headline: a.headline,
      msgtype: a.msgtype,
      severity: a.severity,
    })),
  };
}

export function isCacheValid(fetchedAt) {
  const age = (Date.now() - new Date(fetchedAt).getTime()) / 60000;
  return age < CACHE_MINUTES;
}
