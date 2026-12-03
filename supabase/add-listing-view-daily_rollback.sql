-- Retour arrière de add-listing-view-daily.sql. Remettre aussi l'ancien appel dans le code si on revient en arrière.
DROP FUNCTION IF EXISTS public.record_listing_view(uuid);
DROP TABLE IF EXISTS public.listing_view_daily;
