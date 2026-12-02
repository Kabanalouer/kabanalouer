-- Retour arrière de add-google-rating.sql
DROP TRIGGER IF EXISTS protect_listing_google_columns ON public.listings;
DROP FUNCTION IF EXISTS public.protect_listing_google_columns();
ALTER TABLE public.listings DROP CONSTRAINT IF EXISTS listings_google_match_source_check;
ALTER TABLE public.listings
  DROP COLUMN IF EXISTS google_place_id,
  DROP COLUMN IF EXISTS google_name,
  DROP COLUMN IF EXISTS google_rating,
  DROP COLUMN IF EXISTS google_review_count,
  DROP COLUMN IF EXISTS google_maps_url,
  DROP COLUMN IF EXISTS google_rating_updated_at,
  DROP COLUMN IF EXISTS google_match_source,
  DROP COLUMN IF EXISTS google_match_checked_at;
