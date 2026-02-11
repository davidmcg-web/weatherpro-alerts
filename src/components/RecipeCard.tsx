import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, Users } from "lucide-react";
import StarRating from "./StarRating";

interface RecipeCardProps {
  id: string;
  title: string;
  description?: string | null;
  ingredients: string[];
  cook_time_minutes?: number | null;
  servings?: number | null;
  image_url?: string | null;
  avg_rating?: number;
  review_count?: number;
  author_name?: string | null;
}

export default function RecipeCard({
  id, title, description, ingredients, cook_time_minutes, servings, image_url, avg_rating = 0, review_count = 0, author_name,
}: RecipeCardProps) {
  return (
    <Link to={`/recipe/${id}`}>
      <Card className="group overflow-hidden transition-all hover:shadow-lg hover:-translate-y-1">
        <div className="aspect-[4/3] overflow-hidden bg-muted">
          {image_url ? (
            <img src={image_url} alt={title} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
          ) : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-primary/20 to-accent/20">
              <span className="text-5xl">🍳</span>
            </div>
          )}
        </div>
        <CardContent className="p-5">
          <h3 className="font-display text-xl font-bold text-foreground line-clamp-1">{title}</h3>
          {description && <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{description}</p>}
          
          <div className="mt-3 flex items-center gap-2">
            <StarRating rating={avg_rating} size="sm" />
            <span className="text-xs text-muted-foreground">({review_count})</span>
          </div>

          <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
            {cook_time_minutes && (
              <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{cook_time_minutes}min</span>
            )}
            {servings && (
              <span className="flex items-center gap-1"><Users className="h-3 w-3" />{servings} servings</span>
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {ingredients.slice(0, 4).map((ing) => (
              <Badge key={ing} variant="secondary" className="text-xs font-normal">{ing}</Badge>
            ))}
            {ingredients.length > 4 && (
              <Badge variant="outline" className="text-xs font-normal">+{ingredients.length - 4}</Badge>
            )}
          </div>

          {author_name && (
            <p className="mt-3 text-xs text-muted-foreground">by {author_name}</p>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
