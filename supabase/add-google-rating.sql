-- Note Google d'une fiche : le lieu Google est relié soit par le propriétaire, soit automatiquement (règles strictes, voir
-- lib/googleMatch.ts), soit par l'admin. Une tâche met la note et le nombre d'avis à jour (Places API New, côté serveur).
-- Aucun texte d'avis n'est enregistré. Toutes les colonnes sont vides par défaut : une fiche sans lieu Google n'affiche rien.
--   google_match_source : owner (choisi par le proprio) · auto (trouvé par le serveur) · admin · removed (retiré par le proprio,
--   ne plus jamais relier automatiquement)
--   google_match_checked_at : dernière tentative automatique sans résultat sûr (nouvel essai après 90 jours)

ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS google_place_id text,
  ADD COLUMN IF NOT EXISTS google_name text,
  ADD COLUMN IF NOT EXISTS google_rating numeric(2,1),
  ADD COLUMN IF NOT EXISTS google_review_count integer,
  ADD COLUMN IF NOT EXISTS google_maps_url text,
  ADD COLUMN IF NOT EXISTS google_rating_updated_at timestamptz,
  ADD COLUMN IF NOT EXISTS google_match_source text,
  ADD COLUMN IF NOT EXISTS google_match_checked_at timestamptz;

ALTER TABLE public.listings DROP CONSTRAINT IF EXISTS listings_google_match_source_check;
ALTER TABLE public.listings ADD CONSTRAINT listings_google_match_source_check
  CHECK (google_match_source IS NULL OR google_match_source IN ('owner', 'auto', 'admin', 'removed'));

-- Protection : une session (propriétaire ou visiteur) ne peut jamais écrire ces colonnes, sinon un proprio pourrait s'inventer une
-- note. Seul le serveur (client service) les écrit : route de choix du lieu, tâches planifiées, admin.
CREATE OR REPLACE FUNCTION public.protect_listing_google_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF coalesce(auth.role(), '') IN ('anon', 'authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.google_place_id IS NOT NULL OR NEW.google_name IS NOT NULL OR NEW.google_rating IS NOT NULL
         OR NEW.google_review_count IS NOT NULL OR NEW.google_maps_url IS NOT NULL
         OR NEW.google_rating_updated_at IS NOT NULL OR NEW.google_match_source IS NOT NULL
         OR NEW.google_match_checked_at IS NOT NULL THEN
        RAISE EXCEPTION 'Modification non autorisée' USING ERRCODE = '42501';
      END IF;
    ELSIF NEW.google_place_id IS DISTINCT FROM OLD.google_place_id
       OR NEW.google_name IS DISTINCT FROM OLD.google_name
       OR NEW.google_rating IS DISTINCT FROM OLD.google_rating
       OR NEW.google_review_count IS DISTINCT FROM OLD.google_review_count
       OR NEW.google_maps_url IS DISTINCT FROM OLD.google_maps_url
       OR NEW.google_rating_updated_at IS DISTINCT FROM OLD.google_rating_updated_at
       OR NEW.google_match_source IS DISTINCT FROM OLD.google_match_source
       OR NEW.google_match_checked_at IS DISTINCT FROM OLD.google_match_checked_at THEN
      RAISE EXCEPTION 'Modification non autorisée' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_listing_google_columns ON public.listings;
CREATE TRIGGER protect_listing_google_columns
  BEFORE INSERT OR UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.protect_listing_google_columns();

-- Colonnes publiques : lues par les sessions anon et authenticated (voir lib/listingColumns.ts).
GRANT SELECT (google_place_id, google_name, google_rating, google_review_count, google_maps_url, google_rating_updated_at,
              google_match_source, google_match_checked_at)
  ON public.listings TO anon, authenticated;
