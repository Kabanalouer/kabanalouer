-- Historique des consultations par fiche et par jour (2026-12-03) : permet au tableau de bord du proprio d'afficher 7 jours,
-- 30 jours et l'année. Le compteur total listings.views_listing est conservé et incrémenté au même endroit (une seule source).
-- Table réservée au serveur : RLS activée, aucune politique, aucun GRANT pour les sessions.
-- Ordre de mise en service : appliquer cette migration AVANT de déployer le code qui appelle record_listing_view.

CREATE TABLE IF NOT EXISTS public.listing_view_daily (
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  day date NOT NULL,
  views integer NOT NULL DEFAULT 0,
  PRIMARY KEY (listing_id, day)
);

ALTER TABLE public.listing_view_daily ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.listing_view_daily FROM anon, authenticated;

-- Une consultation : +1 pour le jour (heure de Montréal) et +1 au total, de façon atomique (plus de lecture puis écriture).
CREATE OR REPLACE FUNCTION public.record_listing_view(p_listing_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.listings WHERE id = p_listing_id) THEN
    RETURN;
  END IF;
  INSERT INTO public.listing_view_daily (listing_id, day, views)
  VALUES (p_listing_id, (now() AT TIME ZONE 'America/Montreal')::date, 1)
  ON CONFLICT (listing_id, day) DO UPDATE SET views = public.listing_view_daily.views + 1;
  UPDATE public.listings SET views_listing = COALESCE(views_listing, 0) + 1 WHERE id = p_listing_id;
END;
$$;

REVOKE ALL ON FUNCTION public.record_listing_view(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_listing_view(uuid) TO service_role;
