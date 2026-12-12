DROP TRIGGER IF EXISTS a_sanitize_review_reply ON public.reviews;
DROP TRIGGER IF EXISTS a_sanitize_listing_text ON public.listings;
DROP TRIGGER IF EXISTS a_sanitize_users_text ON public.users;
DROP FUNCTION IF EXISTS public.sanitize_review_reply();
DROP FUNCTION IF EXISTS public.sanitize_listing_text();
DROP FUNCTION IF EXISTS public.sanitize_users_text();
DROP FUNCTION IF EXISTS public.strip_html_tags(text);
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT id, name, bio, avatar_url, created_at, bio_en, bio_fr FROM public.users;
ALTER TABLE public.users DROP COLUMN IF EXISTS website_url;
