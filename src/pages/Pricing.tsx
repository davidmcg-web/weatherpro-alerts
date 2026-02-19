import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Check } from "lucide-react";
import { createCheckout } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

const FREE_FEATURES = [
  "1 saved location",
  "Basic forecast dashboard",
  "Email digest (once per day)",
  "Rain, wind, temp, UV rules",
];

const PRO_FEATURES = [
  "Up to 5 locations",
  "Real-time alerts (hourly evaluation)",
  "Premium rules (thresholds + time windows)",
  "SMS alerts (optional add-on)",
  "Priority support",
];

export default function Pricing() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const PRO_PRICE_ID = import.meta.env.VITE_STRIPE_PRO_PRICE_ID;

  async function handleUpgrade() {
    if (!user?.email || !PRO_PRICE_ID) {
      toast({ title: "Error", description: "Sign in and configure Stripe to upgrade.", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const url = await createCheckout(PRO_PRICE_ID, user.id, user.email);
      window.location.href = url;
    } catch (e) {
      toast({ title: "Error", description: (e as Error).message, variant: "destructive" });
      setLoading(false);
    }
  }

  return (
    <div className="container mx-auto px-4 py-16">
      <div className="text-center mb-12">
        <h1 className="font-display text-4xl font-bold">Simple pricing</h1>
        <p className="mt-2 text-muted-foreground">Start free. Upgrade when you need more.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Free</CardTitle>
            <CardDescription>Get started with basic alerts</CardDescription>
            <div className="mt-2">
              <span className="text-3xl font-bold">$0</span>
              <span className="text-muted-foreground">/month</span>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {FREE_FEATURES.map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-primary" />
                  {f}
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter>
            <Button asChild variant="outline" className="w-full">
              <Link to={user ? "/dashboard" : "/auth"}>
                {user ? "Current plan" : "Start free"}
              </Link>
            </Button>
          </CardFooter>
        </Card>

        <Card className="border-primary">
          <CardHeader>
            <CardTitle>Pro</CardTitle>
            <CardDescription>Real-time alerts and more locations</CardDescription>
            <div className="mt-2">
              <span className="text-3xl font-bold">$9</span>
              <span className="text-muted-foreground">/month</span>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {PRO_FEATURES.map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-primary" />
                  {f}
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter>
            <Button
              className="w-full"
              onClick={handleUpgrade}
              disabled={loading || !user}
            >
              {user ? (loading ? "RedirectingÔÇª" : "Upgrade") : "Sign in to upgrade"}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
