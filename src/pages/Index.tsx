import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import RecipeCard from "@/components/RecipeCard";
import { Search, ChefHat, Sparkles, Heart, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

type SortOption = "newest" | "highest" | "most_reviewed";

interface RecipeWithRating {
  id: string;
  title: string;
  description: string | null;
  ingredients: string[];
  cook_time_minutes: number | null;
  servings: number | null;
  image_url: string | null;
  created_at: string;
  user_id: string;
  author_name?: string | null;
  avg_rating: number;
  review_count: number;
}

export default function Index() {
  const [recipes, setRecipes] = useState<RecipeWithRating[]>([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("newest");
  const [loading, setLoading] = useState(true);
  const [donating, setDonating] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();

  useEffect(() => {
    if (searchParams.get("donated") === "success") {
      toast({ title: "Thank you! 💙", description: "Your donation means the world to us!" });
      searchParams.delete("donated");
      setSearchParams(searchParams, { replace: true });
    }
  }, []);

  useEffect(() => {
    fetchRecipes();
  }, []);

  async function fetchRecipes() {
    setLoading(true);
    const { data: recipesData } = await supabase.from("recipes").select("*");
    if (!recipesData) { setLoading(false); return; }

    const { data: reviewsData } = await supabase.from("reviews").select("recipe_id, rating");
    const { data: profilesData } = await supabase.from("profiles").select("user_id, display_name");

    const profileMap = new Map(profilesData?.map(p => [p.user_id, p.display_name]) ?? []);

    const reviewMap = new Map<string, { sum: number; count: number }>();
    reviewsData?.forEach(r => {
      const existing = reviewMap.get(r.recipe_id) ?? { sum: 0, count: 0 };
      existing.sum += r.rating;
      existing.count += 1;
      reviewMap.set(r.recipe_id, existing);
    });

    const enriched: RecipeWithRating[] = recipesData.map(r => {
      const rev = reviewMap.get(r.id);
      return {
        ...r,
        author_name: profileMap.get(r.user_id) ?? "Anonymous",
        avg_rating: rev ? rev.sum / rev.count : 0,
        review_count: rev?.count ?? 0,
      };
    });

    setRecipes(enriched);
    setLoading(false);
  }

  const filtered = recipes
    .filter(r => {
      if (!search) return true;
      const q = search.toLowerCase();
      return r.title.toLowerCase().includes(q) || r.ingredients.some(i => i.toLowerCase().includes(q));
    })
    .sort((a, b) => {
      if (sort === "highest") return b.avg_rating - a.avg_rating;
      if (sort === "most_reviewed") return b.review_count - a.review_count;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary to-accent px-4 py-20 text-primary-foreground">
        <div className="container mx-auto text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <ChefHat className="h-12 w-12" />
            <h1 className="font-display text-5xl font-bold md:text-7xl">FlavorFeed</h1>
          </div>
          <p className="mx-auto max-w-xl text-lg opacity-90">
            Discover, create, and share amazing recipes. Enter your ingredients and let AI cook up something brilliant.
          </p>
          <Button asChild size="lg" variant="secondary" className="mt-8 font-display text-lg">
            <Link to="/generate"><Sparkles className="mr-2 h-5 w-5" /> Generate a Recipe</Link>
          </Button>
        </div>
      </section>

      {/* Donate Banner */}
      <section className="bg-secondary px-4 py-8">
        <div className="container mx-auto flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="text-center sm:text-left">
            <h3 className="font-display text-xl font-bold">Love FlavorFeed?</h3>
            <p className="text-muted-foreground">Help us keep the kitchen running with a $5 donation.</p>
          </div>
          <Button
            size="lg"
            disabled={donating}
            onClick={async () => {
              setDonating(true);
              try {
                const { data, error } = await supabase.functions.invoke("create-donation");
                if (error) throw error;
                if (data?.url) window.location.href = data.url;
              } catch {
                toast({ title: "Error", description: "Could not start donation. Please try again.", variant: "destructive" });
              } finally {
                setDonating(false);
              }
            }}
          >
            {donating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Heart className="mr-2 h-4 w-4" />}
            Donate $5
          </Button>
        </div>
      </section>

      {/* Feed */}
      <section className="container mx-auto px-4 py-10">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-3xl font-bold">Community Recipes</h2>
          <div className="flex gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search recipes or ingredients..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={sort} onValueChange={(v) => setSort(v as SortOption)}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest</SelectItem>
                <SelectItem value="highest">Highest Rated</SelectItem>
                <SelectItem value="most_reviewed">Most Reviewed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-80 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-xl text-muted-foreground">No recipes yet. Be the first to create one!</p>
            <Button asChild size="lg" className="mt-4">
              <Link to="/generate">Create a Recipe</Link>
            </Button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map(r => <RecipeCard key={r.id} {...r} />)}
          </div>
        )}
      </section>
    </div>
  );
}
