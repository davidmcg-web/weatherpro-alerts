import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useSubscription } from "@/hooks/useSubscription";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin, Plus, Bell, CreditCard } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export default function Dashboard() {
  const { user } = useAuth();
  const { plan, isPro } = useSubscription();

  const { data: locations = [] } = useQuery({
    queryKey: ["locations", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase.from("locations").select("*").eq("user_id", user.id);
      return data ?? [];
    },
    enabled: !!user,
  });

  const { data: rulesCount = 0 } = useQuery({
    queryKey: ["rules-count", locations],
    queryFn: async () => {
      if (!locations?.length) return 0;
      const locIds = locations.map((l) => l.id);
      const { count } = await supabase
        .from("rules")
        .select("*", { count: "exact", head: true })
        .in("location_id", locIds);
      return count ?? 0;
    },
    enabled: !!locations?.length,
  });

  const maxLocations = isPro ? 5 : 1;
  const canAddLocation = locations.length < maxLocations;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <h1 className="font-display text-3xl font-bold">Dashboard</h1>
        <div className="flex gap-2">
          {!isPro && (
            <Button asChild variant="outline" size="sm">
              <Link to="/pricing">
                <CreditCard className="mr-1 h-4 w-4" /> Upgrade
              </Link>
            </Button>
          )}
          <Button asChild size="sm">
            <Link to="/billing">
              <CreditCard className="mr-1 h-4 w-4" /> Billing
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Plan</CardTitle>
            <span className="text-xs font-medium text-muted-foreground">{plan}</span>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {isPro ? "Pro plan active" : "Free plan ÔÇö 1 location"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Locations</CardTitle>
            <span className="text-xs font-medium">{locations.length} / {maxLocations}</span>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm" disabled={!canAddLocation}>
              <Link to="/locations">
                <Plus className="mr-1 h-4 w-4" /> Add location
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Rules</CardTitle>
            <span className="text-xs font-medium">{rulesCount}</span>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link to="/locations">
                <Bell className="mr-1 h-4 w-4" /> Manage
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8">
        <h2 className="font-display text-xl font-semibold mb-4">Your locations</h2>
        {locations.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <MapPin className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">No locations yet</p>
              <Button asChild disabled={!canAddLocation}>
                <Link to="/locations">
                  <Plus className="mr-2 h-4 w-4" /> Add your first location
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {locations.map((loc) => (
              <Card key={loc.id}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-base">{loc.name}</CardTitle>
                  <Button asChild variant="ghost" size="sm">
                    <Link to={`/forecast/${loc.id}`}>View forecast</Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{loc.city}</p>
                  <Button asChild variant="outline" size="sm" className="mt-2">
                    <Link to={`/locations/${loc.id}`}>Edit rules</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
