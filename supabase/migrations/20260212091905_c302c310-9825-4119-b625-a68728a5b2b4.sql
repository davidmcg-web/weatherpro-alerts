ALTER TABLE public.reviews ADD CONSTRAINT review_comment_length CHECK (char_length(comment) <= 1000);
ALTER TABLE public.reviews ADD CONSTRAINT review_rating_range CHECK (rating >= 1 AND rating <= 5);