

# 🍳 Recipe Generator & Community App

## Overview
An AI-powered recipe app where users enter ingredients to get recipe suggestions, browse a public recipe feed, and rate & review each other's recipes. Modern & bold design with strong colors and large typography.

---

## Page 1: Home / Recipe Feed
- Bold hero section with app name and tagline
- Public feed of community recipes displayed as large cards with food images, title, average star rating, and ingredient tags
- Search bar to filter recipes by name or ingredient
- Sort options: Newest, Highest Rated, Most Reviewed

## Page 2: Generate Recipes (AI-Powered)
- Users enter a list of ingredients they have
- AI (via Lovable AI) suggests full recipes based on those ingredients — including title, instructions, cook time, and servings
- Users can tweak and save generated recipes, or create recipes fully from scratch using a manual form
- Saved recipes appear on the public feed

## Page 3: Recipe Detail
- Full recipe view: title, ingredients list, step-by-step instructions, cook time, servings
- Star rating (1-5) display with average score
- Reviews section where logged-in users can leave a rating and written review
- Author info shown at top

## Page 4: Authentication (Optional)
- Sign up / log in (email-based) to unlock saving recipes, rating, and reviewing
- Guest users can browse the feed and view recipes without an account
- User profile with display name stored in a profiles table

## Backend (Lovable Cloud)
- **Database tables**: recipes, reviews, profiles
- **AI edge function**: Takes ingredients, calls Lovable AI to generate recipe suggestions
- **Authentication**: Optional email-based sign-up via Supabase Auth
- **Storage**: For recipe images (optional upload)

## Design Direction
- **Modern & bold**: High-contrast colors, large headings, strong accent color (e.g., vibrant orange or red)
- Clean card layouts with generous spacing
- Responsive for mobile and desktop

