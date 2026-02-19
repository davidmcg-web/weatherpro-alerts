import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

export default function Auth() {
  const { signUp, signIn, signInWithMagicLink } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [magicSent, setMagicSent] = useState(false);

  async function handleSignIn() {
    setLoading(true);
    const { error } = await signIn(email, password);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      navigate("/dashboard");
    }
    setLoading(false);
  }

  async function handleSignUp() {
    setLoading(true);
    const { error } = await signUp(email, password, displayName);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Check your email", description: "We've sent you a confirmation link." });
    }
    setLoading(false);
  }

  async function handleMagicLink() {
    setLoading(true);
    const { error } = await signInWithMagicLink(email);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      setMagicSent(true);
      toast({ title: "Check your email", description: "We've sent you a magic link." });
    }
    setLoading(false);
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="font-display text-3xl">WeatherPro Alerts</CardTitle>
          <CardDescription>Sign in to manage your locations and alerts.</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="magic">
            <TabsList className="w-full mb-4">
              <TabsTrigger value="magic" className="flex-1">Magic link</TabsTrigger>
              <TabsTrigger value="password" className="flex-1">Password</TabsTrigger>
            </TabsList>

            <TabsContent value="magic" className="space-y-4">
              <Input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button onClick={handleMagicLink} disabled={loading || !email} className="w-full">
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Send magic link
              </Button>
              {magicSent && (
                <p className="text-sm text-muted-foreground text-center">
                  Check your inbox and click the link to sign in.
                </p>
              )}
            </TabsContent>

            <TabsContent value="password" className="space-y-4">
              <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <Input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <Button onClick={handleSignIn} disabled={loading} className="w-full">
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Sign In
              </Button>
              <div className="border-t pt-4">
                <p className="text-sm text-muted-foreground mb-2">New user?</p>
                <Input placeholder="Display Name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                <Button onClick={handleSignUp} disabled={loading} variant="outline" className="w-full mt-2">
                  Sign Up
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
