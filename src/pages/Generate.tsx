import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Sparkles, Plus, X, Loader2, Save, ChefHat } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface GeneratedRecipe {
  title: string;
  description: string;
  ingredients: string[];
  instructions: string[];
  cook_time_minutes: number;
  servings: number;
}

export default function Generate() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // AI tab state
  const [ingredientInput, setIngredientInput] = useState("");
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);
  const [suggestions, setSuggestions] = useState<GeneratedRecipe[]>([]);

  // Manual tab state
  const [manualTitle, setManualTitle] = useState("");
  const [manualDescription, setManualDescription] = useState("");
  const [manualIngredients, setManualIngredients] = useState("");
  const [manualInstructions, setManualInstructions] = useState("");
  const [manualCookTime, setManualCookTime] = useState("");
  const [manualServings, setManualServings] = useState("");
  const [saving, setSaving] = useState(false);

  function addIngredient() {
    const trimmed = ingredientInput.trim();
    if (trimmed && !ingredients.includes(trimmed)) {
      setIngredients([...ingredients, trimmed]);
      setIngredientInput("");
    }
  }

  async function generateRecipes() {
    if (ingredients.length === 0) return;
    setGenerating(true);
    setSuggestions([]);

    try {
      const { data, error } = await supabase.functions.invoke("generate-recipes", {
        body: { ingredients },
      });
      if (error) throw error;
      setSuggestions(data.recipes ?? []);
    } catch (e: any) {
      toast({ title: "Error", description: e.message || "Failed to generate recipes", variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  }

  async function saveRecipe(recipe: GeneratedRecipe) {
    if (!user) {
      toast({ title: "Sign in required", description: "Please sign in to save recipes.", variant: "destructive" });
      navigate("/auth");
      return;
    }

    setSaving(true);
    const { error } = await supabase.from("recipes").insert({
      user_id: user.id,
      title: recipe.title,
      description: recipe.description,
      ingredients: recipe.ingredients,
      instructions: recipe.instructions,
      cook_time_minutes: recipe.cook_time_minutes,
      servings: recipe.servings,
    });

    if (error) {
      toast({ title: "Error", description: "Failed to save recipe", variant: "destructive" });
    } else {
      toast({ title: "Recipe saved!", description: "Your recipe is now on the community feed." });
      navigate("/");
    }
    setSaving(false);
  }

  async function saveManualRecipe() {
    if (!user) {
      toast({ title: "Sign in required", description: "Please sign in to save recipes.", variant: "destructive" });
      navigate("/auth");
      return;
    }
    if (!manualTitle.trim()) return;

    setSaving(true);
    const { error } = await supabase.from("recipes").insert({
      user_id: user.id,
      title: manualTitle.trim(),
      description: manualDescription.trim() || null,
      ingredients: manualIngredients.split("\n").map(s => s.trim()).filter(Boolean),
      instructions: manualInstructions.split("\n").map(s => s.trim()).filter(Boolean),
      cook_time_minutes: manualCookTime ? parseInt(manualCookTime) : null,
      servings: manualServings ? parseInt(manualServings) : null,
    });

    if (error) {
      toast({ title: "Error", description: "Failed to save recipe", variant: "destructive" });
    } else {
      toast({ title: "Recipe saved!", description: "Your recipe is now on the community feed." });
      navigate("/");
    }
    setSaving(false);
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-4xl font-bold mb-2">Create a Recipe</h1>
      <p className="text-muted-foreground mb-8">Let AI generate recipes from your ingredients, or write your own.</p>

      <Tabs defaultValue="ai" className="w-full">
        <TabsList className="mb-6 w-full">
          <TabsTrigger value="ai" className="flex-1"><Sparkles className="mr-2 h-4 w-4" />AI Generate</TabsTrigger>
          <TabsTrigger value="manual" className="flex-1"><ChefHat className="mr-2 h-4 w-4" />Manual</TabsTrigger>
        </TabsList>

        <TabsContent value="ai">
          <Card>
            <CardHeader>
              <CardTitle className="font-display">What ingredients do you have?</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. chicken, garlic, lemon..."
                  value={ingredientInput}
                  onChange={(e) => setIngredientInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addIngredient())}
                />
                <Button variant="outline" onClick={addIngredient}><Plus className="h-4 w-4" /></Button>
              </div>

              {ingredients.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {ingredients.map(ing => (
                    <Badge key={ing} variant="secondary" className="gap-1 text-sm">
                      {ing}
                      <X className="h-3 w-3 cursor-pointer" onClick={() => setIngredients(ingredients.filter(i => i !== ing))} />
                    </Badge>
                  ))}
                </div>
              )}

              <Button
                onClick={generateRecipes}
                disabled={ingredients.length === 0 || generating}
                className="mt-6 w-full"
                size="lg"
              >
                {generating ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Generating...</> : <><Sparkles className="mr-2 h-4 w-4" />Generate Recipes</>}
              </Button>
            </CardContent>
          </Card>

          {suggestions.length > 0 && (
            <div className="mt-8 space-y-6">
              <h2 className="font-display text-2xl font-bold">AI Suggestions</h2>
              {suggestions.map((recipe, i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <h3 className="font-display text-xl font-bold">{recipe.title}</h3>
                    <p className="mt-1 text-muted-foreground">{recipe.description}</p>
                    <div className="mt-3 flex gap-4 text-sm text-muted-foreground">
                      <span>⏱ {recipe.cook_time_minutes} min</span>
                      <span>🍽 {recipe.servings} servings</span>
                    </div>
                    <div className="mt-3">
                      <p className="text-sm font-medium mb-1">Ingredients:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {recipe.ingredients.map(ing => (
                          <Badge key={ing} variant="outline" className="text-xs">{ing}</Badge>
                        ))}
                      </div>
                    </div>
                    <div className="mt-3">
                      <p className="text-sm font-medium mb-1">Instructions:</p>
                      <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                        {recipe.instructions.map((step, j) => <li key={j}>{step}</li>)}
                      </ol>
                    </div>
                    <Button onClick={() => saveRecipe(recipe)} disabled={saving} className="mt-4">
                      <Save className="mr-2 h-4 w-4" /> Save to Feed
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="manual">
          <Card>
            <CardContent className="space-y-4 p-6">
              <div>
                <label className="text-sm font-medium">Title *</label>
                <Input value={manualTitle} onChange={e => setManualTitle(e.target.value)} placeholder="My Amazing Recipe" />
              </div>
              <div>
                <label className="text-sm font-medium">Description</label>
                <Input value={manualDescription} onChange={e => setManualDescription(e.target.value)} placeholder="A brief description..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Cook Time (min)</label>
                  <Input type="number" value={manualCookTime} onChange={e => setManualCookTime(e.target.value)} placeholder="30" />
                </div>
                <div>
                  <label className="text-sm font-medium">Servings</label>
                  <Input type="number" value={manualServings} onChange={e => setManualServings(e.target.value)} placeholder="4" />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">Ingredients (one per line)</label>
                <Textarea value={manualIngredients} onChange={e => setManualIngredients(e.target.value)} placeholder={"2 cups flour\n1 egg\n1 cup milk"} rows={5} />
              </div>
              <div>
                <label className="text-sm font-medium">Instructions (one step per line)</label>
                <Textarea value={manualInstructions} onChange={e => setManualInstructions(e.target.value)} placeholder={"Preheat oven to 350°F\nMix dry ingredients\nAdd wet ingredients"} rows={5} />
              </div>
              <Button onClick={saveManualRecipe} disabled={saving || !manualTitle.trim()} className="w-full" size="lg">
                {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</> : <><Save className="mr-2 h-4 w-4" />Save Recipe</>}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
