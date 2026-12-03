export interface RegionConfig {
  slug: string;
  name: string;
  slugEn: string;
  nameEn: string;
  dbValue: string;       // Exact value stored in Supabase listings.region
  locative: string;      // French locative phrase
  genitive: string;      // Complément « de » : « des Laurentides », « de Charlevoix », « du Nunavik »
  seoText: string[];     // 2–3 SEO paragraphs
  headingName?: string;  // Titre/H1 de la page région quand il diffère du nom court (SEO)
  heroImage: string;     // Photo d'en-tête, hébergée dans /images/regions/<slug>.webp (choix du 2026-10-01)
}

export const REGIONS: RegionConfig[] = [
  {
    slug: "laurentides",
    name: "Laurentides",
    slugEn: "laurentians",
    nameEn: "Laurentians",
    dbValue: "Laurentides",
    locative: "dans les Laurentides",
    genitive: "des Laurentides",
    heroImage: "/images/regions/laurentides-v2.webp",
    seoText: [
      "Les Laurentides constituent la destination de chalet la plus populaire du Québec, et pour cause : ski alpin à Mont-Tremblant et Saint-Sauveur, randonnée pédestre, lacs cristallins et vélo de montagne rythment les quatre saisons. À moins de deux heures de Montréal, cette région enchante autant les familles en quête de calme que les groupes d'amis en mode aventure.",
      "Louer un chalet dans les Laurentides, c'est choisir entre des propriétés au bord du lac idéales pour la baignade et le kayak, des refuges boisés avec jacuzzi au fond des bois, ou des chalets de luxe à deux pas des remontées mécaniques. L'hébergement s'adapte à tous les budgets et tous les styles de vacances.",
      "De Saint-Jérôme à Mont-Laurier en passant par Sainte-Agathe-des-Monts, les Laurentides offrent une diversité de paysages et d'activités incomparable. Réservez tôt — les chalets s'arrachent les fins de semaine de ski et les semaines d'été.",
    ],
  },
  {
    slug: "charlevoix",
    name: "Charlevoix",
    slugEn: "charlevoix",
    nameEn: "Charlevoix",
    dbValue: "Charlevoix",
    locative: "dans Charlevoix",
    genitive: "de Charlevoix",
    heroImage: "/images/regions/charlevoix-v2.webp",
    seoText: [
      "Charlevoix est l'une des régions les plus spectaculaires du Québec, avec ses panoramas sur le fleuve Saint-Laurent, ses montagnes abruptes et ses villages de charme comme Baie-Saint-Paul et La Malbaie. Classé Réserve mondiale de la biosphère par l'UNESCO, Charlevoix attire les amateurs de nature, de gastronomie et d'art depuis des décennies.",
      "Un chalet dans Charlevoix, c'est le privilège de se réveiller face au fleuve ou en altitude, d'observer les bélugas depuis la rive, et de dîner dans des restaurants qui valorisent les produits locaux — agneau de l'île aux Coudres, fromages fins, bières artisanales. Le Massif de Charlevoix offre l'une des meilleures descentes à ski de l'est du Canada.",
      "Toutes saisons, Charlevoix séduira ceux qui cherchent l'authenticité québécoise : randonnée dans les parcs régionaux, kayak de mer, festival d'art, ou simplement se ressourcer dans un chalet face au fleuve avec un bon livre et un feu de foyer.",
    ],
  },
  {
    slug: "cantons-de-lest",
    name: "Cantons-de-l'Est",
    slugEn: "eastern-townships",
    nameEn: "Eastern Townships",
    dbValue: "Estrie (Cantons-de-l'Est)",
    locative: "dans les Cantons-de-l'Est",
    genitive: "des Cantons-de-l'Est",
    heroImage: "/images/regions/cantons-de-lest-v2.webp",
    seoText: [
      "Les Cantons-de-l'Est (Estrie) sont une région de collines verdoyantes, de lacs pittoresques et de vignobles florissants, à moins d'une heure et demie de Montréal. Les chalets au bord du lac Memphrémagog, de l'Orford ou du Massawippi offrent un cadre bucolique en toute saison.",
      "En été, on pratique le vélo, la randonnée sur les sentiers de l'Appalachian Trail, la planche à pagaie et la baignade. À l'automne, la région se couvre de feuillage flamboyant — les Cantons sont réputés comme l'une des plus belles destinations au Québec pour les couleurs. L'hiver, le mont Orford et le Sutton attirent les skieurs.",
      "La région regorge de marchés locaux, de cidreries, de fromagers et de vignobles à visiter. Louer un chalet dans les Cantons-de-l'Est, c'est combiner nature, gastronomie et détente dans un environnement paisible.",
    ],
  },
  {
    slug: "lanaudiere",
    name: "Lanaudière",
    slugEn: "lanaudiere",
    nameEn: "Lanaudière",
    dbValue: "Lanaudière",
    locative: "dans Lanaudière",
    genitive: "de Lanaudière",
    heroImage: "/images/regions/lanaudiere.webp",
    seoText: [
      "La région de Lanaudière, juste au nord de Montréal, est un vaste territoire de lacs, de rivières et de forêts boréales idéal pour les amoureux de la nature sauvage. Du Bas-Lanaudière agricole aux montagnes du Haut-Lanaudière, la région offre une grande diversité de paysages et d'activités de plein air.",
      "L'été, les rivières L'Assomption, Ouareau et Rouge sont prisées pour le canot, le kayak et le rafting. Les lacs du Haut-Lanaudière accueillent de nombreux chalets et pourvoiries. La région abrite aussi le Festival de Lanaudière, l'un des plus importants festivals de musique classique en Amérique du Nord.",
      "En hiver, les sentiers de ski de fond et de motoneige s'étendent à perte de vue. Plusieurs centres de ski, dont Val Saint-Côme, animent la saison froide. Un chalet dans Lanaudière, c'est la garantie d'une escapade ressourçante loin de l'agitation urbaine.",
    ],
  },
  {
    slug: "mauricie",
    name: "Mauricie",
    slugEn: "mauricie",
    nameEn: "Mauricie",
    dbValue: "Mauricie",
    locative: "en Mauricie",
    genitive: "de la Mauricie",
    heroImage: "/images/regions/mauricie-v2.webp",
    seoText: [
      "La Mauricie est une région de nature grandiose, dominée par le parc national de la Mauricie — 536 km² de forêts, de lacs et de rivières. Ce parc est l'un des plus beaux du Québec pour le canot-camping, la randonnée et l'observation de la faune. La rivière Saint-Maurice et ses paysages sauvages complètent le tableau.",
      "Louer un chalet en Mauricie, c'est profiter d'un accès direct aux sentiers du parc national, aux rivières à truites, aux forêts où rôdent l'orignal et l'ours. Shawinigan, réinventée en ville de culture et de plein air, est une base idéale pour explorer la région.",
      "L'hiver, la région se transforme : motoneige sur des centaines de kilomètres de sentiers balisés, raquettes en forêt, pêche sur glace. Toute l'année, la Mauricie est une invitation à ralentir et à se reconnecter avec la nature.",
    ],
  },
  {
    slug: "outaouais",
    name: "Outaouais",
    slugEn: "outaouais",
    nameEn: "Outaouais",
    dbValue: "Outaouais",
    locative: "en Outaouais",
    genitive: "de l'Outaouais",
    heroImage: "/images/regions/outaouais.webp",
    seoText: [
      "L'Outaouais est une région méconnue et pourtant magnifique, aux portes de Gatineau et d'Ottawa. Le parc de la Gatineau offre 361 km² de sentiers, de lacs et de panoramas sur la vallée. Plus au nord, la vallée de la Petite-Nation et la région de Montebello séduisent par leur nature préservée et leur atmosphère authentique.",
      "Un chalet en Outaouais, c'est la possibilité de combiner nature sauvage et vie culturelle. La rivière des Outaouais et ses affluents sont idéaux pour le canot, la pêche et le kayak. Le Château Montebello et ses environs offrent des paysages sublimes en toute saison.",
      "En été, on profite des lacs de la Petite-Nation et des sentiers de vélo de montagne. L'automne est splendide avec les couleurs des feuilles. En hiver, le parc de la Gatineau propose l'un des meilleurs réseaux de ski de fond de la région.",
    ],
  },
  {
    slug: "saguenay-lac-saint-jean",
    name: "Saguenay–Lac-Saint-Jean",
    slugEn: "saguenay-lac-saint-jean",
    nameEn: "Saguenay–Lac-Saint-Jean",
    dbValue: "Saguenay–Lac-Saint-Jean",
    locative: "au Saguenay–Lac-Saint-Jean",
    genitive: "du Saguenay–Lac-Saint-Jean",
    heroImage: "/images/regions/saguenay-lac-saint-jean-v2.webp",
    seoText: [
      "Le Saguenay–Lac-Saint-Jean est une région de caractère, fière de son identité bleuette et de ses paysages spectaculaires. Le fjord du Saguenay, l'un des plus impressionnants en Amérique du Nord, contraste avec les grandes étendues plates et agricoles du Lac-Saint-Jean.",
      "Le tour du Lac-Saint-Jean à vélo (250 km) est une expérience légendaire. La pêche au doré, à l'omble de fontaine et au brochet est réputée dans la région. L'été, les myrtilles sauvages envahissent les sous-bois. Le parc national du Fjord-du-Saguenay et le parc national de la Pointe-Taillon offrent des expériences de plein air inoubliables.",
      "En hiver, les sentiers de motoneige s'étendent sur des milliers de kilomètres. Un chalet au bord du Lac-Saint-Jean en hiver, avec le coucher de soleil sur la glace et un feu crépitant dans l'âtre, est une expérience unique au monde.",
    ],
  },
  {
    slug: "bas-saint-laurent",
    name: "Bas-Saint-Laurent",
    slugEn: "bas-saint-laurent",
    nameEn: "Bas-Saint-Laurent",
    dbValue: "Bas-Saint-Laurent",
    locative: "dans le Bas-Saint-Laurent",
    genitive: "du Bas-Saint-Laurent",
    heroImage: "/images/regions/bas-saint-laurent.webp",
    seoText: [
      "Le Bas-Saint-Laurent s'étend le long du fleuve Saint-Laurent, entre Rivière-du-Loup et Matane, offrant des paysages côtiers à couper le souffle. Le parc national du Bic, avec ses promontoires rocheux et ses phoques, est l'un des joyaux de la région.",
      "Un chalet dans le Bas-Saint-Laurent, c'est profiter du fleuve dans toute sa majesté — pêche au saumon sur la rivière Mitis ou Matapédia, kayak de mer dans les archipels, observation des baleines au large. La région est aussi reconnue pour ses fruits de mer, agneaux de lait et fromages artisanaux.",
      "En hiver, les randonnées en raquettes dans les Appalaches, la pêche sur glace et les sentiers de motoneige attirent les adeptes de plein air. Le Bas-Saint-Laurent offre un dépaysement complet et une hospitalité chaleureuse.",
    ],
  },
  {
    // Slug URL volontairement inchangé ("gaspesie") pour ne pas casser les
    // liens existants — seuls name/dbValue changent pour refléter le vrai
    // découpage officiel MAMH (région 11 : Gaspésie--Îles-de-la-Madeleine),
    // qui inclut aussi les 2 municipalités des Îles-de-la-Madeleine
    // (voir lib/municipalities.json). seoText/locative pas retouchés ici —
    // le contenu ne parle encore que de la péninsule gaspésienne.
    slug: "gaspesie",
    name: "Gaspésie–Îles-de-la-Madeleine",
    slugEn: "gaspesie-iles-de-la-madeleine",
    nameEn: "Gaspésie–Îles-de-la-Madeleine",
    dbValue: "Gaspésie–Îles-de-la-Madeleine",
    locative: "en Gaspésie",
    genitive: "de la Gaspésie",
    heroImage: "/images/regions/gaspesie.webp",
    seoText: [
      "La Gaspésie, c'est le bout du monde québécois — et c'est précisément ce qui la rend inoubliable. Avec le rocher Percé et l'île Bonaventure, le parc national de la Gaspésie et ses sommets dépassant 1 000 mètres, les falaises de la côte sauvage et les villages de pêcheurs accrochés au bord du fleuve, la Gaspésie est une destination d'exception.",
      "Louer un chalet en Gaspésie, c'est vivre l'expérience d'une région préservée où la nature reprend tous ses droits. La pêche au saumon dans les rivières Bonaventure, York ou Matapédia est légendaire. Le mont Albert offre des randonnées alpines uniques au Québec.",
      "La Gaspésie se mérite — il faut conduire plusieurs heures depuis Québec ou Montréal — mais ceux qui font ce voyage reviennent changés. Une destination pour les amants de grands espaces et les chercheurs d'aventures authentiques.",
    ],
  },
  {
    slug: "abitibi-temiscamingue",
    name: "Abitibi-Témiscamingue",
    slugEn: "abitibi-temiscamingue",
    nameEn: "Abitibi-Témiscamingue",
    dbValue: "Abitibi-Témiscamingue",
    locative: "en Abitibi-Témiscamingue",
    genitive: "de l'Abitibi-Témiscamingue",
    heroImage: "/images/regions/abitibi-temiscamingue.webp",
    seoText: [
      "L'Abitibi-Témiscamingue est une région de forêt boréale, de lacs immenses et de ciel étoilé comme nulle part ailleurs au Québec. Éloignée des grands centres, elle attire les voyageurs en quête de nature sauvage intacte, de pêche sportive et d'authenticité. Les aurores boréales y sont visibles plusieurs nuits par hiver.",
      "Le lac Témiscamingue, le réservoir Kipawa et les centaines de lacs de la région offrent une pêche exceptionnelle : doré, brochet, touladi et omble de fontaine. Les pourvoiries de l'Abitibi sont parmi les meilleures du Québec.",
      "Louer un chalet en Abitibi-Témiscamingue, c'est choisir l'aventure et la déconnexion totale — et rentrer chez soi avec des souvenirs de nature pure qui durent toute une vie.",
    ],
  },
  {
    slug: "cote-nord",
    name: "Côte-Nord",
    slugEn: "cote-nord",
    nameEn: "Côte-Nord",
    dbValue: "Côte-Nord",
    locative: "sur la Côte-Nord",
    genitive: "de la Côte-Nord",
    heroImage: "/images/regions/cote-nord.webp",
    seoText: [
      "La Côte-Nord est l'une des régions les plus sauvages du Québec, s'étirant sur plus de 1 300 km le long du fleuve Saint-Laurent. C'est ici que les bélugas et les baleines bleues fréquentent les eaux du fjord du Saguenay, offrant des spectacles d'observation de la faune marine incomparables.",
      "Tadoussac et les Bergeronnes sont les capitales mondiales de l'observation des baleines. Les archipels de Mingan, classés Réserve de la biosphère, abritent des formations calcaires uniques. L'île d'Anticosti est un paradis pour la pêche au saumon.",
      "Louer un chalet sur la Côte-Nord, c'est accepter de s'éloigner de tout pour mieux se retrouver. Les routes sont longues, les espaces sont immenses, et les étoiles sont plus nombreuses que partout ailleurs au Québec.",
    ],
  },
  {
    slug: "monteregie",
    name: "Montérégie",
    slugEn: "monteregie",
    nameEn: "Montérégie",
    dbValue: "Montérégie",
    locative: "en Montérégie",
    genitive: "de la Montérégie",
    heroImage: "/images/regions/monteregie.webp",
    seoText: [
      "La Montérégie est la région agricole par excellence du Québec, parsemée de vergers, de vignobles, de cidreries et de fromageries artisanales. À moins d'une heure de Montréal, elle offre un contraste saisissant avec la vie urbaine : champs à perte de vue, montérégiennes et le majestueux fleuve Saint-Laurent.",
      "L'agrotourisme est roi en Montérégie : cueillette de pommes et de fraises, dégustations de vins et de cidres de glace, marchés publics. Les amateurs de plein air apprécieront les sentiers du parc national du Mont-Saint-Bruno et les pistes cyclables le long du Saint-Laurent.",
      "Un chalet en Montérégie, c'est profiter de la campagne québécoise dans ce qu'elle a de plus généreux, tout en restant proche de Montréal. Idéal pour les escapades de fin de semaine en famille ou en couple, toute l'année.",
    ],
  },
  {
    slug: "chaudiere-appalaches",
    name: "Chaudière-Appalaches",
    slugEn: "chaudiere-appalaches",
    nameEn: "Chaudière-Appalaches",
    dbValue: "Chaudière-Appalaches",
    locative: "en Chaudière-Appalaches",
    genitive: "de Chaudière-Appalaches",
    heroImage: "/images/regions/chaudiere-appalaches.webp",
    seoText: [
      "Chaudière-Appalaches s'étend sur la rive sud du Saint-Laurent, face à Québec, entre les plaines du fleuve et les premiers contreforts des Appalaches. La région est une porte d'entrée vers les paysages des Appalaches québécoises, avec leurs vallées boisées, leurs rivières à truites et leurs sommets arrondis.",
      "La rivière Chaudière traverse la région en offrant de nombreux spots de pêche et de kayak. Les parcs régionaux des Appalaches et de Frontenac proposent des activités de plein air variées en toute saison. La région est aussi réputée pour ses acériculteurs de renom et ses ponts couverts historiques.",
      "Un chalet en Chaudière-Appalaches, c'est la tranquillité des campagnes québécoises à quelques minutes de la Vieille Capitale, avec ses cabanes à sucre, ses fromageries artisanales et ses paysages enneigés l'hiver.",
    ],
  },
  {
    // Slug FR « capitale-nationale » (2026-12-03) : /chalets/quebec concurrençait
    // l'accueil sur « location chalet québec ». L'ancien slug « quebec »
    // redirige en 308 (next.config.ts). dbValue INCHANGÉ (valeur brute déjà en base pour
    // les annonces existantes) — voir getRegionByDbValue().
    slug: "capitale-nationale",
    name: "Région de Québec",
    headingName: "Région de Québec (Capitale-Nationale)",
    slugEn: "quebec-city-region",
    nameEn: "Québec City Region",
    dbValue: "Québec (ville et région)",
    locative: "dans la région de Québec",
    genitive: "de la région de Québec",
    heroImage: "/images/regions/quebec.webp",
    seoText: [
      "La région de Québec englobe la ville de Québec et sa vieille ville fortifiée, mais aussi les magnifiques campagnes de la Côte-de-Beaupré, de l'Île d'Orléans et du nord jusqu'à la réserve faunique des Laurentides. Louer un chalet dans cette région, c'est combiner culture urbaine et nature sauvage à quelques kilomètres de distance.",
      "L'Île d'Orléans, surnommée le « jardin du Québec », offre des tables champêtres, des fromageries et des vergers dans un cadre pastoral unique. La Côte-de-Beaupré mène à la grandiose chute Montmorency et au mont Sainte-Anne, l'une des importantes stations de ski alpin de l'est du Canada.",
      "Le parc de la Jacques-Cartier, au nord de Québec, est un paradis de canot-camping l'été et de raquettes l'hiver. Un chalet dans la région de Québec vous place au cœur de l'histoire et de la nature québécoise.",
    ],
  },
  {
    // 15e région ajoutée — absente à tort des 14 précédentes alors que
    // "Centre-du-Québec" est une vraie région administrative officielle
    // (80 municipalités au répertoire MAMH, voir lib/municipalities.json).
    slug: "centre-du-quebec",
    name: "Centre-du-Québec",
    slugEn: "centre-du-quebec",
    nameEn: "Centre-du-Québec",
    dbValue: "Centre-du-Québec",
    locative: "au Centre-du-Québec",
    genitive: "du Centre-du-Québec",
    heroImage: "https://images.unsplash.com/photo-1500534623283-312aade485b7?w=1920&q=80",
    seoText: [
      "Le Centre-du-Québec doit son nom à sa position géographique, à mi-chemin entre Montréal et Québec, sur la rive sud du Saint-Laurent. Région agricole et forestière, elle abrite la vaste plaine du lac Saint-Pierre — le plus grand lac fluvial du Saint-Laurent, reconnu Réserve mondiale de la biosphère par l'UNESCO — ainsi que les collines boisées des Bois-Francs, autour de Victoriaville.",
      "Un chalet au Centre-du-Québec, c'est profiter d'une nature accessible et paisible : rives du lac Saint-Pierre pour l'observation d'oiseaux et la pêche, sentiers des Bois-Francs pour la randonnée et le vélo, et une tradition acéricole bien vivante avec de nombreuses cabanes à sucre familiales.",
      "Drummondville, Victoriaville et Bécancour sont les principaux pôles de la région, mais la campagne environnante — rangs agricoles, villages tranquilles, rivières et forêts — reste l'attrait principal pour une escapade en chalet, à moins de deux heures de Montréal comme de Québec.",
    ],
  },
  // Régions ajoutées le 2026-10-01 : plus aucune municipalité du répertoire
  // MAMH n'est exclue (Montréal, Laval, et Nord-du-Québec scindé selon les
  // régions touristiques officielles).
  {
    slug: "montreal",
    name: "Montréal",
    slugEn: "montreal",
    nameEn: "Montreal",
    dbValue: "Montréal",
    locative: "à Montréal",
    genitive: "de Montréal",
    heroImage: "/images/regions/montreal.webp",
    seoText: [
      "Montréal, la plus grande ville du Québec, se découvre aussi côté nature : le parc du Mont-Royal au cœur de la ville, les parcs-nature de l'Ouest-de-l'Île comme le Cap-Saint-Jacques et le Bois-de-l'Île-Bizard, et les berges du fleuve et de la rivière des Prairies.",
      "Louer une maison ou un chalet à Montréal, c'est profiter d'un pied-à-terre près des festivals, des quartiers animés du Plateau et du Vieux-Montréal, et des grandes tables de la ville, tout en gardant un accès rapide aux régions de chalets voisines comme les Laurentides et les Cantons-de-l'Est.",
      "Les propriétés à louer y sont surtout des maisons, des lofts et des résidences au bord de l'eau dans l'Ouest-de-l'Île. Une bonne option pour une escapade urbaine en groupe ou en famille.",
    ],
  },
  {
    slug: "laval",
    name: "Laval",
    slugEn: "laval",
    nameEn: "Laval",
    dbValue: "Laval",
    locative: "à Laval",
    genitive: "de Laval",
    heroImage: "/images/regions/laval.webp",
    seoText: [
      "Laval est une île située entre la rivière des Prairies et la rivière des Mille Îles, juste au nord de Montréal. Malgré sa proximité avec la métropole, elle compte de nombreux espaces verts et un accès privilégié à l'eau.",
      "Le parc de la Rivière-des-Mille-Îles est l'un des attraits phares de la région : canot, kayak et planche à pagaie l'été, patin et ski de fond l'hiver. Le Centre de la nature et les berges aménagées complètent l'offre de plein air.",
      "Louer une maison à Laval, c'est séjourner près de Montréal tout en profitant d'un cadre plus calme, à la porte des Laurentides.",
    ],
  },
  {
    slug: "eeyou-istchee-baie-james",
    name: "Eeyou Istchee Baie-James",
    slugEn: "eeyou-istchee-james-bay",
    nameEn: "Eeyou Istchee James Bay",
    dbValue: "Eeyou Istchee Baie-James",
    locative: "en Eeyou Istchee Baie-James",
    genitive: "d'Eeyou Istchee Baie-James",
    heroImage: "/images/regions/eeyou-istchee-baie-james.webp",
    seoText: [
      "Eeyou Istchee Baie-James est un immense territoire du Nord québécois, partagé entre les communautés cries d'Eeyou Istchee et les villes de la Jamésie comme Chibougamau, Chapais, Matagami et Lebel-sur-Quévillon. Forêt boréale, rivières puissantes et milliers de lacs dominent le paysage.",
      "La région abrite le lac Mistassini, le plus grand lac naturel d'eau douce du Québec, et la route de la Baie-James, qui mène jusqu'à Radisson et aux grandes centrales hydroélectriques. Pêche, chasse, canot-camping et observation des aurores boréales y attirent les amateurs de grands espaces.",
      "Louer un chalet en Eeyou Istchee Baie-James, c'est vivre la nature nordique à son état le plus pur, loin de tout, avec la possibilité de découvrir la culture crie.",
    ],
  },
  {
    slug: "nunavik",
    name: "Nunavik",
    slugEn: "nunavik",
    nameEn: "Nunavik",
    dbValue: "Nunavik",
    locative: "au Nunavik",
    genitive: "du Nunavik",
    heroImage: "/images/regions/nunavik.webp",
    seoText: [
      "Le Nunavik est la région la plus au nord du Québec, au-delà du 55e parallèle. Territoire des Inuits, il compte 14 villages nordiques, dont Kuujjuaq, le plus grand, et n'est accessible que par avion.",
      "Toundra à perte de vue, fjords, troupeaux de caribous et aurores boréales font du Nunavik une destination unique. Les parcs nationaux des Pingualuit, avec son célèbre cratère, de Kuururjuaq et de Tursujuq protègent des paysages spectaculaires.",
      "Séjourner au Nunavik, c'est découvrir la culture inuite et une nature arctique hors du commun. Un voyage qui se planifie à l'avance, idéalement avec les gens de la région.",
    ],
  },
];

export function getRegionBySlug(slug: string): RegionConfig | undefined {
  return REGIONS.find((r) => r.slug === slug);
}

export function getRegionByEnSlug(slugEn: string): RegionConfig | undefined {
  return REGIONS.find((r) => r.slugEn === slugEn);
}

export function getRegionByDbValue(dbValue: string): RegionConfig | undefined {
  return REGIONS.find((r) => r.dbValue === dbValue);
}

export function getRegionSlugs(): string[] {
  return REGIONS.map((r) => r.slug);
}

export function getRegionEnSlugs(): string[] {
  return REGIONS.map((r) => r.slugEn);
}
