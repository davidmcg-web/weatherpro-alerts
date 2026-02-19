import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useSubscription } from "@/hooks/useSubscription";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createPortalSession } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { CreditCard, Check } from "lucide-react";

export default function Billing() {
  const { user } = useAuth();
  const { subscription, plan, customerId, isLoading } = useSubscription();
  const { toast } = useToast();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("success") === "true") {
      toast({ title: "Upgrade complete", description: "Your Pro plan is now active." });
      window.history.replaceState({}, "", "/billing");
    }
  }, [toast]);

  async function handleManageBilling() {
    if (!customerId) {
      toast({ title: "No billing account", description: "Upgrade first to manage billing.", variant: "destructive" });
      return;
    }
    try {
      const url = await createPortalSession(customerId);
      window.location.href = url;
    } catch (e) {
      toast({ title: "Error", description: (e as Error).message, variant: "destructive" });
    }
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground mb-4">Sign in to manage billing.</p>
        <Button asChild>
          <Link to="/auth">Sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="font-display text-3xl font-bold mb-8">Billing</h1>

      {isLoading ? (
        <p className="text-muted-foreground">Loading...</p>
      ) : (
        <div className="grid gap-6 max-w-2xl">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Current plan
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold capitalize">{plan}</p>
                  <p className="text-sm text-muted-foreground">
                    {plan === "pro" ? "Pro plan active" : "Free plan ÔÇö 1 location, email digest"}
                  </p>
                </div>
                {plan === "pro" && (
                  <div className="flex items-center gap-1 text-primary">
                    <Check className="h-4 w-4" /> Active
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {subscription?.stripe_customer_id && (
            <Card>
              <CardHeader>
                <CardTitle>Manage subscription</CardTitle>
                <p className="text-sm text-muted-foreground">Update payment method, cancel, or view invoices</p>
              </CardHeader>
              <CardContent>
                <Button onClick={handleManageBilling}>
                  Open Stripe Customer Portal
                </Button>
              </CardContent>
            </Card>
          )}

          {plan === "free" && (
            <Card>
              <CardContent className="pt-6">
                <p className="text-muted-foreground mb-4">Upgrade to Pro for more locations and real-time alerts.</p>
                <Button asChild>
                  <Link to="/pricing">View pricing</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
