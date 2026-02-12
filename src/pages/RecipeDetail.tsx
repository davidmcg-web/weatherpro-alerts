import { useState, useEffect } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import StarRating from "@/components/StarRating";
import { Clock, Users, ArrowLeft, Send, Loader2, Coffee } from "lucide-react";
import { Link } from "react-router-dom";

interface Recipe {
  id: string;
  title: string;
  description: string | null;
  ingredients: string[];
  instructions: string[];
  cook_time_minutes: number | null;
  servings: number | null;
  image_url: string | null;
  user_id: string;
  created_at: string;
}

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  user_id: string;
  display_name?: string | null;
}

export default function RecipeDetail() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();

  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [authorName, setAuthorName] = useState<string>("Anonymous");
  const [loading, setLoading] = useState(true);
  const [coffeeLoading, setCoffeeLoading] = useState(false);

  const [newRating, setNewRating] = useState(0);
  const [newComment, setNewComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (id) fetchRecipe();
  }, [id]);

  useEffect(() => {
    if (searchParams.get("coffee") === "success") {
      toast({ title: "Thank you! ☕", description: "Your coffee was sent successfully." });
    }
  }, [searchParams]);

  async function fetchRecipe() {
    setLoading(true);
    const { data: recipeData } = await supabase.from("recipes").select("*").eq("id", id!).single();
    if (!recipeData) { setLoading(false); return; }
    setRecipe(recipeData);

    const { data: profile } = await supabase.from("profiles").select("display_name").eq("user_id", recipeData.user_id).single();
    if (profile) setAuthorName(profile.display_name ?? "Anonymous");

    const { data: reviewsData } = await supabase.from("reviews").select("*").eq("recipe_id", id!).order("created_at", { ascending: false });
    if (reviewsData) {
      const userIds = [...new Set(reviewsData.map(r => r.user_id))];
      const { data: profiles } = await supabase.from("profiles").select("user_id, display_name").in("user_id", userIds);
      const nameMap = new Map(profiles?.map(p => [p.user_id, p.display_name]) ?? []);
      setReviews(reviewsData.map(r => ({ ...r, display_name: nameMap.get(r.user_id) ?? "Anonymous" })));
    }
    setLoading(false);
  }

  const avgRating = reviews.length > 0 ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;
  const userAlreadyReviewed = reviews.some(r => r.user_id === user?.id);

  async function submitReview() {
    if (!user || newRating === 0) return;
    if (newComment.length > 1000) {
      toast({ title: "Comment too long", description: "Maximum 1000 characters allowed.", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from("reviews").insert({
      recipe_id: id!,
      user_id: user.id,
      rating: newRating,
      comment: newComment.trim() || null,
    });
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Review submitted!" });
      setNewRating(0);
      setNewComment("");
      fetchRecipe();
    }
    setSubmitting(false);
  }

  async function buyACoffee() {
    if (!user) return;
    setCoffeeLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-coffee-payment", {
        body: { recipeId: id, authorName },
      });
      if (error) throw error;
      if (data?.url) window.open(data.url, "_blank");
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
    setCoffeeLoading(false);
  }

  if (loading) return <div className="container mx-auto px-4 py-20 text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" /></div>;
  if (!recipe) return <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">Recipe not found.</div>;

  return (
    <div className="container mx-auto max-w-3xl px-4 py-10">
      <Link to="/" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to Feed
      </Link>

      {recipe.image_url && (
        <div className="mb-6 aspect-video overflow-hidden rounded-xl">
          <img src={recipe.image_url} alt={recipe.title} className="h-full w-full object-cover" />
        </div>
      )}

      <h1 className="font-display text-4xl font-bold">{recipe.title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">by {authorName}</p>

      {user && recipe.user_id !== user.id && (
        <Button
          onClick={buyACoffee}
          disabled={coffeeLoading}
          variant="outline"
          className="mt-3 gap-2"
        >
          {coffeeLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Coffee className="h-4 w-4" />}
          Buy {authorName} a Coffee — $3
        </Button>
      )}

      <div className="mt-3 flex items-center gap-4">
        <StarRating rating={avgRating} />
        <span className="text-sm text-muted-foreground">{avgRating.toFixed(1)} ({reviews.length} reviews)</span>
      </div>

      <div className="mt-4 flex items-center gap-4 text-sm text-muted-foreground">
        {recipe.cook_time_minutes && <span className="flex items-center gap-1"><Clock className="h-4 w-4" />{recipe.cook_time_minutes} min</span>}
        {recipe.servings && <span className="flex items-center gap-1"><Users className="h-4 w-4" />{recipe.servings} servings</span>}
      </div>

      {recipe.description && <p className="mt-4 text-foreground">{recipe.description}</p>}

      <section className="mt-8">
        <h2 className="font-display text-2xl font-bold mb-3">Ingredients</h2>
        <div className="flex flex-wrap gap-2">
          {recipe.ingredients.map(ing => <Badge key={ing} variant="secondary">{ing}</Badge>)}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-2xl font-bold mb-3">Instructions</h2>
        <ol className="space-y-3">
          {recipe.instructions.map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{i + 1}</span>
              <p className="pt-0.5">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Reviews */}
      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold mb-6">Reviews</h2>

        {user && !userAlreadyReviewed && (
          <Card className="mb-8">
            <CardContent className="p-6">
              <p className="font-medium mb-2">Leave a Review</p>
              <StarRating rating={newRating} interactive onRate={setNewRating} size="lg" />
              <Textarea
                className="mt-3"
                placeholder="Share your thoughts (optional)"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                maxLength={1000}
              />
              <p className="mt-1 text-xs text-muted-foreground text-right">{newComment.length}/1000</p>
              <Button onClick={submitReview} disabled={newRating === 0 || submitting} className="mt-3">
                {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                Submit Review
              </Button>
            </CardContent>
          </Card>
        )}

        {!user && (
          <Card className="mb-8">
            <CardContent className="p-6 text-center">
              <p className="text-muted-foreground">
                <Link to="/auth" className="text-primary font-medium hover:underline">Sign in</Link> to leave a review.
              </p>
            </CardContent>
          </Card>
        )}

        {reviews.length === 0 ? (
          <p className="text-muted-foreground">No reviews yet. Be the first!</p>
        ) : (
          <div className="space-y-4">
            {reviews.map(review => (
              <Card key={review.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-sm">{review.display_name}</p>
                    <StarRating rating={review.rating} size="sm" />
                  </div>
                  {review.comment && <p className="mt-2 text-sm text-muted-foreground">{review.comment}</p>}
                  <p className="mt-2 text-xs text-muted-foreground">{new Date(review.created_at).toLocaleDateString()}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
