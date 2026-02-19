import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchForecast } from "@/lib/api";
import { getRulePreview } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CloudRain, Wind, Thermometer, Sun, Loader2 } from "lucide-react";
import { format } from "date-fns";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  rain: CloudRain,
  wind: Wind,
  temp_low: Thermometer,
  temp_high: Thermometer,
  uv: Sun,
};

export default function Forecast() {
  const { id } = useParams<{ id: string }>();

  const { data: location } = useQuery({
    queryKey: ["location", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("locations").select("*").eq("id", id).single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const { data: forecast, isLoading: forecastLoading } = useQuery({
    queryKey: ["forecast", location?.lat, location?.lng],
    queryFn: () => fetchForecast(parseFloat(location!.lat), parseFloat(location!.lng)),
    enabled: !!location,
  });

  const { data: preview } = useQuery({
    queryKey: ["rule-preview", id],
    queryFn: () => getRulePreview(id!),
    enabled: !!id,
  });

  if (!location) return <div className="container py-8">Loading...</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <Button asChild variant="ghost" size="sm">
          <Link to="/dashboard">ÔåÉ Dashboard</Link>
        </Button>
      </div>
      <h1 className="font-display text-3xl font-bold mb-2">{location.name}</h1>
      <p className="text-muted-foreground mb-8">{location.city}</p>

      {forecastLoading ? (
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading forecast...
        </div>
      ) : forecast ? (
        <>
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Current</CardTitle>
              <p className="text-3xl font-bold">{forecast.current?.temp_c}┬░C</p>
              <p className="text-muted-foreground">{forecast.current?.condition}</p>
              <div className="flex gap-4 mt-2 text-sm">
                <span>Wind: {forecast.current?.wind_kph} km/h</span>
                <span>UV: {forecast.current?.uv}</span>
                <span>Precip: {forecast.current?.precip_mm} mm</span>
              </div>
            </CardHeader>
          </Card>

          <h2 className="font-display text-xl font-semibold mb-4">7-day forecast</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {forecast.daily?.slice(0, 7).map((day: { date: string; maxtemp_c: number; mintemp_c: number; condition: string; daily_chance_of_rain: number }) => (
              <Card key={day.date}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{format(new Date(day.date), "EEE, MMM d")}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{day.maxtemp_c}┬░ / {day.mintemp_c}┬░</p>
                  <p className="text-sm text-muted-foreground">{day.condition}</p>
                  <p className="text-xs text-muted-foreground">Rain: {day.daily_chance_of_rain}%</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {preview?.triggered?.length > 0 && (
            <Card className="mt-8">
              <CardHeader>
                <CardTitle>Trigger likelihood</CardTitle>
                <p className="text-sm text-muted-foreground">Rules that would fire with current forecast</p>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {preview.triggered.map((t: { ruleType: string; day: string }, i: number) => {
                    const Icon = ICONS[t.ruleType] ?? Sun;
                    return (
                      <div key={i} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted">
                        <Icon className="h-4 w-4" />
                        <span className="text-sm">{t.ruleType} on {t.day}</span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      ) : (
        <p className="text-muted-foreground">Unable to load forecast. Ensure the API is configured.</p>
      )}
    </div>
  );
}
