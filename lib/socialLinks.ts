// Source unique des profils de réseaux sociaux de Kabanalouer : pied de page,
// blocs « Suivez-nous » après une demande ou une inscription, et `sameAs` du
// JSON-LD Organization (app/layout.tsx). Pour changer un lien, c'est ici.
export const SOCIAL_LINKS = {
  facebook: "https://www.facebook.com/1368523533013420",
  instagram: "https://www.instagram.com/kabanalouer/",
} as const;

export type SocialNetwork = keyof typeof SOCIAL_LINKS;

export const SOCIAL_NETWORKS: SocialNetwork[] = ["facebook", "instagram"];

// Valeur de `sameAs` (schema.org) : les URL des profils, dans l'ordre d'affichage.
export const SOCIAL_SAME_AS: string[] = SOCIAL_NETWORKS.map((n) => SOCIAL_LINKS[n]);
