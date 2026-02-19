import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { CloudRain, Wind, Thermometer, Sun, Bell, MapPin } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen">
      <section className="container mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-5xl font-bold tracking-tight md:text-6xl">
          WeatherPro Alerts
        </h1>
        <p className="mt-4 text-xl text-muted-foreground max-w-2xl mx-auto">
          Turn forecasts into actionable alerts. Pick your location, set your rules, and get notified when it matters.
        </p>
        <div className="mt-8 flex flex-wrap gap-4 justify-center">
          <Button asChild size="lg">
            <Link to="/auth">Start free</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link to="/pricing">View pricing</Link>
          </Button>
        </div>
      </section>

      <section className="border-t bg-muted/30 py-16">
        <div className="container mx-auto px-4">
          <h2 className="font-display text-2xl font-bold text-center mb-12">How it works</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="flex flex-col items-center text-center p-6 rounded-lg bg-background border">
              <MapPin className="h-12 w-12 text-primary mb-4" />
              <h3 className="font-semibold">Add locations</h3>
              <p className="text-sm text-muted-foreground mt-2">City search or coordinates. Track weather where it matters.</p>
            </div>
            <div className="flex flex-col items-center text-center p-6 rounded-lg bg-background border">
              <Bell className="h-12 w-12 text-primary mb-4" />
              <h3 className="font-semibold">Set rules</h3>
              <p className="text-sm text-muted-foreground mt-2">Rain, wind, temp, UV. Custom thresholds and time windows.</p>
            </div>
            <div className="flex flex-col items-center text-center p-6 rounded-lg bg-background border">
              <CloudRain className="h-12 w-12 text-primary mb-4" />
              <h3 className="font-semibold">Get alerts</h3>
              <p className="text-sm text-muted-foreground mt-2">Email daily (free) or real-time + SMS (Pro).</p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="container mx-auto px-4">
          <h2 className="font-display text-2xl font-bold text-center mb-12">Rule types</h2>
          <div className="flex flex-wrap justify-center gap-6">
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-muted">
              <CloudRain className="h-5 w-5" />
              <span>Rain</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-muted">
              <Wind className="h-5 w-5" />
              <span>Wind &gt; 35 km/h</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-muted">
              <Thermometer className="h-5 w-5" />
              <span>Temp &lt; 2┬░C</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-muted">
              <Sun className="h-5 w-5" />
              <span>UV high</span>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t bg-muted/30 py-16">
        <div className="container mx-auto px-4 text-center">
          <h2 className="font-display text-2xl font-bold mb-4">Ready to get started?</h2>
          <p className="text-muted-foreground mb-6">Free tier: 1 location, email digest. No credit card required.</p>
          <Button asChild size="lg">
            <Link to="/auth">Sign up free</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
