import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { ChefHat, LogOut, Plus, User } from "lucide-react";

export default function Navbar() {
  const { user, signOut } = useAuth();

  return (
    <nav className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-md">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <ChefHat className="h-8 w-8 text-primary" />
          <span className="font-display text-2xl font-bold text-foreground">FlavorFeed</span>
        </Link>

        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="sm">
            <Link to="/">Browse</Link>
          </Button>
          {user ? (
            <>
              <Button asChild size="sm">
                <Link to="/generate"><Plus className="mr-1 h-4 w-4" /> Create</Link>
              </Button>
              <Button variant="ghost" size="icon" onClick={signOut}>
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Button asChild size="sm" variant="outline">
              <Link to="/auth"><User className="mr-1 h-4 w-4" /> Sign In</Link>
            </Button>
          )}
        </div>
      </div>
    </nav>
  );
}
