import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useSubscription } from "@/hooks/useSubscription";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getRulePreview } from "@/lib/api";
import { Plus, Trash2, Loader2 } from "lucide-react";

const RULE_TYPES = [
  { value: "rain", label: "Rain", thresholdLabel: "Chance %", defaultThreshold: 50 },
  { value: "wind", label: "Wind", thresholdLabel: "km/h", defaultThreshold: 35 },
  { value: "temp_low", label: "Temp below", thresholdLabel: "┬░C", defaultThreshold: 2 },
  { value: "temp_high", label: "Temp above", thresholdLabel: "┬░C", defaultThreshold: 35 },
  { value: "uv", label: "UV index", thresholdLabel: "", defaultThreshold: 8 },
];

export default function LocationDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { isPro } = useSubscription();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newType, setNewType] = useState("rain");
  const [newThreshold, setNewThreshold] = useState("");
  const [newChannel, setNewChannel] = useState<"email" | "sms">("email");

  const { data: location } = useQuery({
    queryKey: ["location", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("locations").select("*").eq("id", id).single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const { data: rules = [], isLoading: rulesLoading } = useQuery({
    queryKey: ["rules", id],
    queryFn: async () => {
      const { data } = await supabase.from("rules").select("*").eq("location_id", id);
      return data ?? [];
    },
    enabled: !!id,
  });

  const { data: preview, isLoading: previewLoading } = useQuery({
    queryKey: ["rule-preview", id],
    queryFn: () => getRulePreview(id!),
    enabled: !!id,
  });

  const addRule = useMutation({
    mutationFn: async () => {
      const r = RULE_TYPES.find((t) => t.value === newType);
      const threshold = newThreshold ? parseFloat(newThreshold) : r?.defaultThreshold ?? null;
      const { data, error } = await supabase
        .from("rules")
        .insert({
          location_id: id!,
          type: newType,
          threshold,
          channel: newChannel,
          is_premium: isPro ? false : false,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rules", id] });
      queryClient.invalidateQueries({ queryKey: ["rule-preview", id] });
      setDialogOpen(false);
      setNewThreshold("");
      toast({ title: "Rule added" });
    },
    onError: (e) => toast({ title: "Error", description: (e as Error).message, variant: "destructive" }),
  });

  const deleteRule = useMutation({
    mutationFn: async (ruleId: string) => {
      const { error } = await supabase.from("rules").delete().eq("id", ruleId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rules", id] });
      queryClient.invalidateQueries({ queryKey: ["rule-preview", id] });
      toast({ title: "Rule removed" });
    },
    onError: (e) => toast({ title: "Error", description: (e as Error).message, variant: "destructive" }),
  });

  if (!location) return <div className="container py-8">Loading...</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <Button asChild variant="ghost" size="sm">
          <Link to="/locations">ÔåÉ Locations</Link>
        </Button>
      </div>
      <h1 className="font-display text-3xl font-bold mb-2">{location.name}</h1>
      <p className="text-muted-foreground mb-8">{location.city}</p>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Rules</CardTitle>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="mr-1 h-4 w-4" /> Add rule
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add alert rule</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <Select value={newType} onValueChange={setNewType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {RULE_TYPES.map((t) => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div>
                    <label className="text-sm text-muted-foreground">
                      {RULE_TYPES.find((t) => t.value === newType)?.thresholdLabel || "Threshold"}
                    </label>
                    <Input
                      type="number"
                      step="any"
                      placeholder={String(RULE_TYPES.find((t) => t.value === newType)?.defaultThreshold ?? "")}
                      value={newThreshold}
                      onChange={(e) => setNewThreshold(e.target.value)}
                    />
                  </div>
                  <Select value={newChannel} onValueChange={(v) => setNewChannel(v as "email" | "sms")}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="sms" disabled={!isPro}>SMS (Pro)</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button onClick={() => addRule.mutate()} disabled={addRule.isPending}>
                    {addRule.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Add
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            {rulesLoading ? (
              <p className="text-sm text-muted-foreground">Loading...</p>
            ) : rules.length === 0 ? (
              <p className="text-sm text-muted-foreground">No rules yet. Add one to get alerts.</p>
            ) : (
              <ul className="space-y-2">
                {rules.map((r) => (
                  <li key={r.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <span className="text-sm">
                      {RULE_TYPES.find((t) => t.value === r.type)?.label ?? r.type}
                      {r.threshold != null && ` ${r.threshold}`}
                    </span>
                    <Button variant="ghost" size="icon" onClick={() => deleteRule.mutate(r.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Would trigger today?</CardTitle>
            <p className="text-sm text-muted-foreground">Preview based on current forecast</p>
          </CardHeader>
          <CardContent>
            {previewLoading ? (
              <p className="text-sm text-muted-foreground">Loading...</p>
            ) : preview?.triggered?.length ? (
              <ul className="space-y-1">
                {preview.triggered.map((t: { ruleType: string; day: string }, i: number) => (
                  <li key={i} className="text-sm">
                    {t.ruleType} would trigger on {t.day}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No rules would trigger with current forecast.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
