import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useSubscription } from "@/hooks/useSubscription";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { searchCity } from "@/lib/api";
import { Plus, Trash2 } from "lucide-react";

const RULE_TYPES = [
  { value: "rain", label: "Rain" },
  { value: "wind", label: "Wind > km/h" },
  { value: "temp_low", label: "Temp < ┬░C" },
  { value: "temp_high", label: "Temp > ┬░C" },
  { value: "uv", label: "UV index" },
];

export default function Locations() {
  const { user } = useAuth();
  const { isPro } = useSubscription();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCity, setNewCity] = useState("");
  const [newLat, setNewLat] = useState("");
  const [newLng, setNewLng] = useState("");

  const { data: locations = [] } = useQuery({
    queryKey: ["locations", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase.from("locations").select("*").eq("user_id", user.id);
      return data ?? [];
    },
    enabled: !!user,
  });

  const addLocation = useMutation({
    mutationFn: async () => {
      const lat = parseFloat(newLat);
      const lng = parseFloat(newLng);
      if (isNaN(lat) || isNaN(lng)) throw new Error("Invalid coordinates");
      const { data, error } = await supabase
        .from("locations")
        .insert({ user_id: user!.id, name: newName || newCity, city: newCity, lat, lng })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["locations"] });
      setDialogOpen(false);
      setNewName("");
      setNewCity("");
      setNewLat("");
      setNewLng("");
      toast({ title: "Location added" });
      navigate(`/locations/${data.id}`);
    },
    onError: (e) => toast({ title: "Error", description: (e as Error).message, variant: "destructive" }),
  });

  const deleteLocation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("locations").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["locations"] });
      toast({ title: "Location removed" });
    },
    onError: (e) => toast({ title: "Error", description: (e as Error).message, variant: "destructive" }),
  });

  const maxLocations = isPro ? 5 : 1;
  const canAdd = locations.length < maxLocations;

  async function handleSearch() {
    if (!search.trim()) return;
    try {
      const data = await searchCity(search);
      if (data?.length) {
        const first = data[0];
        setNewCity(first.name);
        setNewLat(String(first.lat));
        setNewLng(String(first.lon));
      } else {
        toast({ title: "No results", description: "Try a different search.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Search failed", variant: "destructive" });
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display text-3xl font-bold">Locations</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button disabled={!canAdd}>
              <Plus className="mr-2 h-4 w-4" /> Add location
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add location</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex gap-2">
                <Input placeholder="Search city..." value={search} onChange={(e) => setSearch(e.target.value)} />
                <Button variant="outline" onClick={handleSearch}>Search</Button>
              </div>
              <Input placeholder="Name" value={newName} onChange={(e) => setNewName(e.target.value)} />
              <Input placeholder="City" value={newCity} onChange={(e) => setNewCity(e.target.value)} />
              <div className="grid grid-cols-2 gap-2">
                <Input type="number" step="any" placeholder="Lat" value={newLat} onChange={(e) => setNewLat(e.target.value)} />
                <Input type="number" step="any" placeholder="Lng" value={newLng} onChange={(e) => setNewLng(e.target.value)} />
              </div>
              <Button onClick={() => addLocation.mutate()} disabled={addLocation.isPending || !newCity || !newLat || !newLng}>
                Add
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {locations.map((loc) => (
          <Card key={loc.id}>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">{loc.name}</CardTitle>
              <div className="flex gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link to={`/locations/${loc.id}`}>Rules</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link to={`/forecast/${loc.id}`}>Forecast</Link>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deleteLocation.mutate(loc.id)}
                  disabled={locations.length <= 1}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{loc.city} ÔÇö {loc.lat}, {loc.lng}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
