-- Audit sécurité du 2026-11-29 : la fonction increment_listing_views est SECURITY DEFINER
-- sans search_path fixé. On fixe le chemin de recherche pour qu'un objet piégé dans un autre
-- schéma ne puisse pas la détourner. Aucun changement de comportement.
ALTER FUNCTION public.increment_listing_views(uuid) SET search_path = public;
