-- Site web du proprio + nettoyage des textes libres (2026-12-12)
--
-- 1. users.website_url (facultatif) : affiché dans la section « Votre proprio »
--    de la fiche publique, avec rel="ugc nofollow noopener noreferrer".
-- 2. La vue public_profiles expose website_url (colonne ajoutée à la FIN).
-- 3. Garde-fous côté base, valables pour TOUS les chemins d'écriture (navigateur,
--    API, importation, cron) :
--      - website_url : http(s) seulement, 200 caractères max, domaine avec un
--        point, pas de raccourcisseur, pas de lien vers kabanalouer.ca ;
--      - balises HTML retirées de bio, bio_en, bio_fr, description,
--        description_en, host_reply et host_reply_translated.
--    Les mêmes règles vivent dans lib/url.ts et lib/sanitizeText.ts (messages
--    d'erreur clairs côté application).
-- La RLS existante (« Les utilisateurs modifient leur propre profil »,
-- auth.uid() = id) couvre déjà la nouvelle colonne : chaque proprio ne peut
-- modifier que sa propre ligne.

ALTER TABLE public.users ADD COLUMN IF NOT EXISTS website_url text;

CREATE OR REPLACE VIEW public.public_profiles AS
SELECT id, name, bio, avatar_url, created_at, bio_en, bio_fr, website_url
FROM public.users;

-- Retire les balises HTML (<a ...>, </a>, <script>, <!-- -->) et garde le texte.
-- Le motif exige une lettre ou « ! » après « < » : « 2 < 3 » reste intact.
CREATE OR REPLACE FUNCTION public.strip_html_tags(input text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE WHEN input IS NULL THEN NULL
              ELSE regexp_replace(input, '</?[a-zA-Z!][^>]*>', '', 'g') END;
$$;

CREATE OR REPLACE FUNCTION public.sanitize_users_text()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  host text;
BEGIN
  NEW.bio    := public.strip_html_tags(NEW.bio);
  NEW.bio_en := public.strip_html_tags(NEW.bio_en);
  NEW.bio_fr := public.strip_html_tags(NEW.bio_fr);

  IF NEW.website_url IS NOT NULL THEN
    host := substring(NEW.website_url from '^https?://([^/?#@[:space:]]+)');
    IF length(NEW.website_url) > 200
       OR host IS NULL
       OR host !~ '^[A-Za-z0-9.-]+(:[0-9]+)?$'
       OR split_part(host, ':', 1) !~ '\.'
       OR split_part(host, ':', 1) ~* '(^|\.)(bit\.ly|tinyurl\.com|t\.co|goo\.gl|ow\.ly|is\.gd|buff\.ly|cutt\.ly)$'
       OR split_part(host, ':', 1) ~* '(^|\.)kabanalouer\.ca$'
    THEN
      RAISE EXCEPTION 'Adresse web invalide' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS a_sanitize_users_text ON public.users;
CREATE TRIGGER a_sanitize_users_text
  BEFORE INSERT OR UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.sanitize_users_text();

CREATE OR REPLACE FUNCTION public.sanitize_listing_text()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.description    := public.strip_html_tags(NEW.description);
  NEW.description_en := public.strip_html_tags(NEW.description_en);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS a_sanitize_listing_text ON public.listings;
CREATE TRIGGER a_sanitize_listing_text
  BEFORE INSERT OR UPDATE OF description, description_en ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.sanitize_listing_text();

CREATE OR REPLACE FUNCTION public.sanitize_review_reply()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.host_reply            := public.strip_html_tags(NEW.host_reply);
  NEW.host_reply_translated := public.strip_html_tags(NEW.host_reply_translated);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS a_sanitize_review_reply ON public.reviews;
CREATE TRIGGER a_sanitize_review_reply
  BEFORE INSERT OR UPDATE OF host_reply, host_reply_translated ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.sanitize_review_reply();
