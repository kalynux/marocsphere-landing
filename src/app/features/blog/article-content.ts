import { ArticleContent } from './article-blocks';

/**
 * Editorial content for every MarocSphere story.
 *
 * All sentences are taken verbatim from the existing sources
 * (blogs.json + the original article pages) and reorganized into
 * content blocks. No facts are invented and no existing text is dropped.
 * Images are the project's own travel photography, matched to the
 * section each one illustrates.
 */

const IMG = {
  guide: '/images/blog/guide-ultime-voyage-maroc.jpg',
  sites: '/images/blog/sites-touristiques-maroc.jpg',
  agence: '/images/blog/agence-voyage-maroc.jpg',
  circuits: '/images/blog/circuits-personnalises.jpg',
  budget: '/images/blog/budget-maroc.jpg',
  famille: '/images/blog/famille-maroc.jpg',
  noces: '/images/blog/noces-maroc.jpg',
  roadTrip: '/images/blog/road-trip-maroc.jpg',
  location: '/images/blog/location-voiture-maroc.jpg',
  train: '/images/blog/train-maroc.jpg',
  hotels: '/images/blog/hotels-riads-maroc.jpg',
  insolite: '/images/blog/hebergement-insolite-maroc.jpg',
  gastronomie: '/images/blog/gastronomie-maroc.jpg',
  souk: '/images/blog/souk-marrakech.jpg',
  atlas: '/images/blog/randonnee-atlas.jpg',
  sahara: '/images/blog/sahara-merzouga.jpg',
  villes: '/images/blog/villes-imperiales.jpg',
  culture: '/images/blog/culture-maroc.jpg',
  securite: '/images/blog/securite-maroc.jpg',
  solo: '/images/blog/voyage-solo-maroc.jpg',
  marrakechHero:
    '/images/blog/marrakech-hero.png',
  marrakechRooftop:
    '/images/blog/marrakech-rooftop.png',
  marrakechCraft:
    '/images/blog/marrakech-craft.png',
} as const;

export const ARTICLES: ArticleContent[] = [
  // ────────────────────────────────────────────────────────────
  // Le Guide Ultime du Voyage au Maroc
  // ────────────────────────────────────────────────────────────
  {
    slug: 'guide-ultime-voyage-maroc',
    title: 'Le Guide Ultime du Voyage au Maroc',
    category: 'Guide général',
    description:
      'Un guide complet et exhaustif pour préparer votre séjour au Maroc : formalités, climat, itinéraires, budget et conseils culturels.',
    heroImage: IMG.guide,
    heroAlt: 'Lumières du matin sur les paysages et la médina du Maroc',
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: "Le Maroc est une destination fascinante qui attire chaque année des millions de voyageurs en quête de dépaysement, de culture et d'aventure.",
      },
      {
        kind: 'paragraph',
        text: "Ce guide ultime a été conçu pour vous accompagner dès la phase de planification jusqu'à votre retour à la maison.",
      },
    ],
    sections: [
      {
        id: 'formalites',
        title: 'Avant le départ : les formalités',
        blocks: [
          {
            kind: 'paragraph',
            text: "Nous commençons par les formalités administratives : selon votre nationalité, vous aurez besoin d'un visa ou non, et nous vous expliquons comment l'obtenir si nécessaire.",
          },
          {
            kind: 'imageText',
            src: IMG.agence,
            alt: 'Préparer son voyage au Maroc avec un accompagnement professionnel',
            side: 'end',
            paragraphs: [
              'Vérifiez ces points plusieurs semaines avant la date prévue : un simple document oublié peut bouleverser tout un itinéraire. Une fois cette question réglée, place au cœur du sujet : comprendre le pays que vous allez traverser.',
            ],
          },
        ],
      },
      {
        id: 'climat',
        title: 'Quand partir : lire le climat',
        blocks: [
          {
            kind: 'paragraph',
            text: "Ensuite, nous abordons la question du climat : le Maroc a des saisons très contrastées, avec des hivers frais dans l'Atlas et des étés brûlants dans le Sahara.",
          },
          {
            kind: 'imagePair',
            images: [
              { src: IMG.atlas, alt: "Hiver frais dans les montagnes de l'Atlas" },
              { src: IMG.sahara, alt: 'Été brûlant dans les dunes du Sahara' },
            ],
            caption: "Deux saisons, deux Marocs : l'Atlas frais et le Sahara ardent.",
          },
          {
            kind: 'highlight',
            variant: 'tip',
            text: 'La meilleure période pour voyager se situe entre mars et mai, puis entre septembre et novembre, où les températures sont agréables partout.',
          },
        ],
      },
      {
        id: 'budget',
        title: 'Définir son budget',
        blocks: [
          {
            kind: 'paragraph',
            text: "Nous vous aidons également à définir votre budget, en vous donnant des fourchettes de prix pour l'hébergement, la nourriture, les transports et les activités.",
          },
          {
            kind: 'image',
            src: IMG.budget,
            alt: 'Voyager au Maroc en maîtrisant son budget',
            ratio: 'standard',
            caption: 'Hébergement, nourriture, transports, activités : quatre postes à anticiper.',
            tag: 'Budget',
          },
        ],
      },
      {
        id: 'formules',
        title: 'Choisir sa façon de voyager',
        blocks: [
          {
            kind: 'imageText',
            src: IMG.circuits,
            alt: 'Circuit organisé, road trip ou séjour en riad : trois façons de découvrir le Maroc',
            side: 'start',
            paragraphs: [
              'Que vous préfériez un circuit organisé en groupe, un road trip en voiture de location, ou un séjour détente dans un riad, nous vous donnons les clés pour faire le bon choix.',
            ],
          },
        ],
      },
      {
        id: 'usages',
        title: 'Voyager avec respect',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Enfin, nous intégrons des conseils sur les usages locaux, la tenue vestimentaire, et les règles de politesse pour que vous soyez respectueux et bien accueilli.',
          },
          {
            kind: 'image',
            src: IMG.culture,
            alt: 'Traditions et hospitalité marocaines',
            ratio: 'cinematic',
            caption: "Les usages locaux, première clé d'un accueil chaleureux.",
            tag: 'Culture',
          },
        ],
      },
    ],
    closing: [
      'Ce guide est votre boussole pour une aventure marocaine réussie, que vous soyez un voyageur débutant ou un habitué du pays.',
    ],
  },

  // ────────────────────────────────────────────────────────────
  // Les Meilleurs Sites Touristiques à Découvrir au Maroc
  // ────────────────────────────────────────────────────────────
  {
    slug: 'meilleurs-sites-touristiques-maroc',
    title: 'Les Meilleurs Sites Touristiques à Découvrir au Maroc',
    category: 'Tourisme',
    description:
      'Sélection détaillée des plus beaux lieux à visiter : médinas, désert, montagnes, plages et sites historiques classés.',
    heroImage: IMG.sites,
    heroAlt: 'Sites touristiques emblématiques du Maroc',
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: 'Le Maroc est un véritable musée à ciel ouvert, avec une diversité de paysages et de patrimoines qui laissent les visiteurs sans voix.',
      },
    ],
    sections: [
      {
        id: 'marrakech',
        title: 'Marrakech, cœur battant du royaume',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Parmi les sites incontournables, la place Jemaa El-Fna à Marrakech est le cœur battant de la ville, avec ses charmeurs de serpents, ses conteurs et ses étals de nourriture.',
          },
          {
            kind: 'paragraph',
            text: 'Non loin de là, les jardins Majorelle, créés par le peintre Jacques Majorelle, offrent une oasis de calme avec leur célèbre bleu intense.',
          },
          {
            kind: 'image',
            src: IMG.souk,
            alt: 'La place Jemaa El-Fna et les souks de Marrakech',
            ratio: 'cinematic',
            caption: 'Jemaa El-Fna, là où la ville rouge bat au rythme des conteurs et des étals.',
            tag: 'Marrakech',
          },
        ],
      },
      {
        id: 'histoire-nature',
        title: 'Histoire antique et grands espaces',
        blocks: [
          {
            kind: 'paragraph',
            text: "Les ruines romaines de Volubilis, classées au patrimoine mondial de l'UNESCO, sont un témoignage magnifique de l'époque antique, avec ses mosaïques et ses colonnes.",
          },
          {
            kind: 'imageText',
            src: IMG.villes,
            alt: "Ruines romaines de Volubilis, classées au patrimoine mondial de l'UNESCO",
            side: 'start',
            paragraphs: [
              "Pour les amoureux de la nature, les cascades d'Ouzoud, au cœur du Moyen Atlas, sont impressionnantes avec leurs chutes d'eau de plus de 100 mètres, où vous pouvez même observer des singes magots.",
              "Les gorges du Todra, quant à elles, sont un paradis pour les randonneurs et les grimpeurs, avec des falaises de calcaire qui s'élèvent à 300 mètres.",
            ],
          },
        ],
      },
      {
        id: 'desert-cote',
        title: "Du désert à l'Atlantique",
        blocks: [
          {
            kind: 'paragraph',
            text: "Côté désert, les dunes de l'Erg Chebbi à Merzouga sont parmi les plus hautes et les plus photogéniques du Sahara, idéales pour une nuit sous les étoiles.",
          },
          {
            kind: 'image',
            src: IMG.sahara,
            alt: "Dunes de l'Erg Chebbi à Merzouga, idéales pour une nuit sous les étoiles",
            ratio: 'cinematic',
            caption: "L'Erg Chebbi : les dunes les plus photogéniques du Sahara.",
            tag: 'Sahara',
          },
          {
            kind: 'paragraph',
            text: "N'oublions pas les plages d'Essaouira, réputées pour le surf et une atmosphère bohème, ni la ville bleue de Chefchaouen, qui est un véritable rêve pour les photographes.",
          },
        ],
      },
      {
        id: 'infos-pratiques',
        title: 'Organiser votre itinéraire',
        blocks: [
          {
            kind: 'highlight',
            variant: 'info',
            text: "Chaque site a ses propres horaires, prix d'entrée et meilleures périodes de visite.",
          },
          {
            kind: 'paragraph',
            text: 'Dans cet article, nous vous fournissons toutes ces informations pratiques pour que vous puissiez organiser votre itinéraire sans rien manquer.',
          },
        ],
      },
    ],
    closing: ['Préparez-vous à des découvertes qui resteront gravées dans votre mémoire.'],
  },

  // ────────────────────────────────────────────────────────────
  // Comment Choisir la Meilleure Agence de Voyage au Maroc
  // ────────────────────────────────────────────────────────────
  {
    slug: 'choisir-agence-voyage-maroc',
    title: 'Comment Choisir la Meilleure Agence de Voyage au Maroc',
    category: 'Agences',
    description:
      'Critères détaillés pour sélectionner une agence fiable, vérifier les avis, comparer les offres et éviter les arnaques.',
    heroImage: IMG.agence,
    heroAlt: 'Choisir une agence de voyage fiable au Maroc',
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: "Le choix de votre agence de voyage est une étape cruciale qui peut déterminer la réussite ou l'échec de votre séjour au Maroc.",
      },
      {
        kind: 'paragraph',
        text: 'Face à une offre pléthorique, il est essentiel de savoir repérer les prestataires sérieux et professionnels. Dans cet article, nous vous guidons pas à pas.',
      },
    ],
    sections: [
      {
        id: 'licence',
        title: 'Vérifier la licence officielle',
        blocks: [
          {
            kind: 'paragraph',
            text: "Tout d'abord, vérifiez que l'agence possède une licence officielle délivrée par le ministère du Tourisme marocain, ce qui garantit qu'elle respecte les normes en vigueur.",
          },
          {
            kind: 'image',
            src: IMG.guide,
            alt: 'Un séjour bien encadré commence par une agence licenciée',
            ratio: 'cinematic',
            caption: 'Une licence officielle, premier gage de sérieux.',
            tag: 'Repère',
          },
        ],
      },
      {
        id: 'avis',
        title: 'Lire les avis clients',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Ensuite, consultez les avis clients sur des plateformes comme TripAdvisor, Google Reviews ou Trustpilot.',
          },
          {
            kind: 'paragraph',
            text: 'Ne vous fiez pas uniquement aux notes globales, mais lisez les commentaires détaillés pour repérer les points récurrents (ponctualité, qualité des guides, état des véhicules).',
          },
        ],
      },
      {
        id: 'devis',
        title: 'Exiger un devis détaillé',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Nous vous conseillons de demander un devis écrit détaillé qui mentionne tous les services inclus : hôtels, repas, excursions, guides, taxes et assurances.',
          },
          {
            kind: 'highlight',
            variant: 'tip',
            text: 'Méfiez-vous des offres trop agressives qui cachent souvent des suppléments cachés.',
          },
        ],
      },
      {
        id: 'comparer',
        title: 'Comparer avant de réserver',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Comparez plusieurs agences en ligne, mais aussi les agences locales sur place, qui peuvent offrir des tarifs plus compétitifs.',
          },
          {
            kind: 'imageText',
            src: IMG.circuits,
            alt: 'Itinéraire personnalisé conçu avec une agence de voyage',
            side: 'end',
            paragraphs: [
              'Une bonne agence doit être réactive à vos questions et vous proposer des itinéraires personnalisables selon vos envies.',
            ],
          },
        ],
      },
      {
        id: 'questions',
        title: 'Les questions à poser',
        blocks: [
          {
            kind: 'quote',
            text: '"Quels sont les hôtels proposés ?", "Le guide parle-t-il français ?", "Que se passe-t-il en cas d\'annulation ?"',
            attribution: 'Trois questions qui font la différence',
          },
        ],
      },
    ],
    closing: [
      "En suivant ces recommandations, vous éviterez les mauvaises surprises et profiterez d'un voyage serein et bien encadré.",
    ],
  },

  // ────────────────────────────────────────────────────────────
  // Circuits Personnalisés : L'Art du Voyage sur Mesure
  // ────────────────────────────────────────────────────────────
  {
    slug: 'circuits-personnalises-maroc',
    title: "Circuits Personnalisés : L'Art du Voyage sur Mesure",
    category: 'Circuits',
    description:
      'Pourquoi opter pour un circuit sur mesure ? Flexibilité, authenticité, expériences uniques et itinéraire 100% personnalisé.',
    heroImage: IMG.circuits,
    heroAlt: 'Voyage sur mesure au Maroc, pensé selon vos envies',
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: 'Les circuits personnalisés sont la tendance montante pour les voyageurs qui souhaitent sortir des sentiers battus et vivre une expérience authentique.',
      },
      {
        kind: 'paragraph',
        text: 'Contrairement aux circuits de groupe standardisés qui suivent un itinéraire figé, un voyage sur mesure est entièrement conçu selon vos goûts, votre rythme et votre budget.',
      },
    ],
    sections: [
      {
        id: 'itineraire',
        title: 'Composer son propre itinéraire',
        blocks: [
          {
            kind: 'paragraph',
            text: "Vous décidez du nombre de jours dans chaque ville, du type d'hébergement (riad, hôtel, campement dans le désert), et des activités que vous souhaitez privilégier : randonnées dans l'Atlas, cours de cuisine marocaine, visites de souks, ou encore nuits sous les étoiles dans le Sahara.",
          },
          {
            kind: 'imagePair',
            images: [
              {
                src: IMG.atlas,
                alt: "Randonnée dans l'Atlas, au choix dans un circuit sur mesure",
              },
              { src: IMG.sahara, alt: 'Nuit sous les étoiles dans le Sahara' },
            ],
            caption: "De la randonnée dans l'Atlas aux nuits sous les étoiles : vous choisissez.",
          },
        ],
      },
      {
        id: 'guide-prive',
        title: 'Avec un chauffeur-guide privé',
        blocks: [
          {
            kind: 'imageText',
            src: IMG.roadTrip,
            alt: 'Chauffeur-guide privé au volant, pour découvrir les trésors cachés du Maroc',
            side: 'start',
            paragraphs: [
              'Vous pouvez également choisir de voyager avec un chauffeur-guide privé qui sera votre confident et vous fera découvrir des trésors cachés que les touristes ne voient jamais.',
            ],
          },
        ],
      },
      {
        id: 'pour-qui',
        title: 'Une formule pour chaque voyageur',
        blocks: [
          {
            kind: 'paragraph',
            text: "Cette formule est idéale pour les couples en lune de miel, les familles avec enfants, ou les groupes d'amis qui veulent une expérience intime et exclusive.",
          },
          {
            kind: 'imagePair',
            images: [
              { src: IMG.noces, alt: 'Voyage de noces intimiste au Maroc' },
              { src: IMG.famille, alt: 'Voyage en famille au Maroc' },
            ],
            caption: "Du voyage de noces à l'aventure en famille.",
          },
        ],
      },
      {
        id: 'construire',
        title: 'Construire son voyage, étape par étape',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Dans cet article, nous vous expliquons comment construire votre propre itinéraire étape par étape, quels sont les coûts associés, et comment trouver des prestataires de confiance.',
          },
          {
            kind: 'paragraph',
            text: "Nous partageons également des exemples d'itinéraires sur mesure pour vous inspirer, comme un voyage de 7 jours entre Marrakech et le Sahara, ou un circuit de 14 jours reliant les villes impériales aux plages de l'Atlantique.",
          },
          {
            kind: 'highlight',
            variant: 'insight',
            text: "Un voyage de 7 jours entre Marrakech et le Sahara, ou un circuit de 14 jours reliant les villes impériales aux plages de l'Atlantique : deux exemples qui montrent l'étendue des possibles.",
          },
        ],
      },
    ],
    closing: [
      'Avec un circuit personnalisé, chaque jour est une nouvelle aventure qui vous ressemble vraiment.',
    ],
  },

  // ────────────────────────────────────────────────────────────
  // Voyager au Maroc avec un Budget Serré
  // ────────────────────────────────────────────────────────────
  {
    slug: 'voyage-maroc-budget',
    title: 'Voyager au Maroc avec un Budget Serré',
    category: 'Budget',
    description:
      'Astuces économiques pour profiter du Maroc sans se ruiner : hébergements bon marché, transport, repas et activités abordables.',
    heroImage: IMG.budget,
    heroAlt: 'Voyager au Maroc avec un petit budget',
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: "Le Maroc est l'une des destinations les plus abordables d'Afrique du Nord, mais avec quelques astuces supplémentaires, vous pouvez réduire encore vos dépenses sans sacrifier la qualité de votre expérience.",
      },
      {
        kind: 'paragraph',
        text: 'Dans cet article, nous vous livrons tous nos secrets pour voyager au Maroc avec un petit budget.',
      },
    ],
    sections: [
      {
        id: 'hebergement',
        title: 'Dormir pour quelques euros',
        blocks: [
          {
            kind: 'imageText',
            src: IMG.hotels,
            alt: 'Riad familial abordable à Marrakech',
            side: 'start',
            paragraphs: [
              "Pour l'hébergement, privilégiez les riads familiaux et les auberges de jeunesse, qui proposent des chambres propres et conviviales à partir de 15 à 25 euros par nuit.",
            ],
          },
        ],
      },
      {
        id: 'repas',
        title: 'Bien manger à petit prix',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Pour les repas, évitez les restaurants touristiques et dirigez-vous vers les échoppes locales où vous pourrez déguster un tajine, un couscous ou des brochettes pour moins de 5 euros.',
          },
          {
            kind: 'paragraph',
            text: 'Les marchés de rue sont également une excellente option pour manger à petit prix.',
          },
          {
            kind: 'image',
            src: IMG.gastronomie,
            alt: 'Tajine, couscous et brochettes servis dans une échoppe locale',
            ratio: 'standard',
            caption:
              "Un tajine généreux pour moins de 5 euros, servi à l'écart des cartes touristiques.",
            tag: 'Gastronomie',
          },
        ],
      },
      {
        id: 'transports',
        title: 'Se déplacer sans se ruiner',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Concernant les transports, les bus CTM et les trains ONCF sont économiques, confortables et relient les principales villes du pays.',
          },
          {
            kind: 'paragraph',
            text: 'Les taxis collectifs (grands taxis) sont une alternative très abordable pour les trajets interurbains.',
          },
          {
            kind: 'image',
            src: IMG.train,
            alt: 'Train ONCF reliant les principales villes du Maroc',
            ratio: 'cinematic',
            caption: 'Bus CTM et trains ONCF : le réseau économique du pays.',
            tag: 'Transport',
          },
        ],
      },
      {
        id: 'activites',
        title: 'Activités gratuites et négociation',
        blocks: [
          {
            kind: 'paragraph',
            text: "Pour les activités, de nombreuses randonnées dans l'Atlas sont gratuites, et la visite des médinas ne nécessite pas de guide payant si vous êtes curieux et aventureux.",
          },
          {
            kind: 'highlight',
            variant: 'tip',
            text: 'Nous vous conseillons également de négocier les prix dans les souks, mais toujours avec le sourire et respect.',
          },
        ],
      },
      {
        id: 'hors-saison',
        title: 'Voyager hors saison',
        blocks: [
          {
            kind: 'highlight',
            variant: 'info',
            text: 'Enfin, pensez à voyager hors saison (automne ou printemps) pour bénéficier de tarifs plus avantageux sur les vols et les hôtels.',
          },
        ],
      },
    ],
    closing: [
      'Avec ces astuces, vous pourrez profiter pleinement du Maroc tout en maîtrisant votre budget, et même faire des économies pour prolonger votre séjour.',
    ],
  },

  // ────────────────────────────────────────────────────────────
  // Voyage au Maroc en Famille
  // ────────────────────────────────────────────────────────────
  {
    slug: 'voyage-maroc-famille',
    title: 'Voyage au Maroc en Famille',
    category: 'Famille',
    description:
      'Le Maroc est une destination idéale pour les familles : activités pour enfants, hôtels familiaux, sécurité et conseils pratiques.',
    heroImage: IMG.famille,
    heroAlt: 'Famille voyageant au Maroc',
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: 'Voyager en famille au Maroc est une expérience riche en découvertes et en émotions partagées.',
      },
      {
        kind: 'paragraph',
        text: 'Le pays est très accueillant avec les enfants, et de nombreuses activités sont spécialement conçues pour eux.',
      },
    ],
    sections: [
      {
        id: 'activites',
        title: 'Des activités pensées pour les enfants',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Dans les villes comme Marrakech, vous pouvez visiter les jardins de la Ménara, où les enfants peuvent courir et observer les oiseaux, ou encore le musée de la Palmeraie, qui propose des ateliers de poterie.',
          },
          {
            kind: 'paragraph',
            text: "Les plages d'Essaouira et d'Agadir sont idéales pour des baignades en toute sécurité, avec des eaux calmes et des clubs de plage pour les petits.",
          },
          {
            kind: 'imageText',
            src: IMG.sahara,
            alt: 'Promenade à dos de dromadaire dans le désert, un souvenir inoubliable pour toute la famille',
            side: 'end',
            paragraphs: [
              'Dans le désert, une promenade à dos de dromadaire est un souvenir inoubliable pour toute la famille.',
            ],
          },
        ],
      },
      {
        id: 'hebergement',
        title: 'Choisir le bon hébergement',
        blocks: [
          {
            kind: 'paragraph',
            text: "Pour l'hébergement, choisissez des hôtels qui disposent de piscines, de clubs pour enfants et de menus adaptés.",
          },
          {
            kind: 'image',
            src: IMG.hotels,
            alt: 'Hôtel familial avec piscine au Maroc',
            ratio: 'standard',
            caption: 'Piscine, club enfants, menus adaptés : les critères qui changent tout.',
            tag: 'Hébergement',
          },
        ],
      },
      {
        id: 'sante-securite',
        title: 'Santé et sécurité des petits',
        blocks: [
          {
            kind: 'highlight',
            variant: 'tip',
            text: "Nous vous donnons aussi des conseils sur la sécurité : veillez à la protection solaire, à l'hydratation, et évitez les aliments trop épicés pour les jeunes enfants.",
          },
          {
            kind: 'highlight',
            variant: 'info',
            text: 'Préparez une trousse de premiers secours avec des médicaments de base.',
          },
        ],
      },
      {
        id: 'rythme',
        title: 'Un rythme souple',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Le rythme des visites doit être souple, en alternant les activités culturelles et les moments de détente.',
          },
        ],
      },
    ],
    closing: [
      'Avec une bonne organisation, votre voyage en famille au Maroc sera non seulement agréable, mais aussi éducatif pour les enfants, qui découvriront une culture riche et une nature préservée.',
      "Nous vous recommandons également de privilégier les circuits privés avec un guide qui saura captiver l'attention des plus jeunes.",
    ],
  },

  // ────────────────────────────────────────────────────────────
  // Voyage de Noces au Maroc
  // ────────────────────────────────────────────────────────────
  {
    slug: 'voyage-noces-maroc',
    title: 'Voyage de Noces au Maroc',
    category: 'Noces',
    description:
      'Lune de miel au Maroc : hôtels de charme, dîners romantiques, excursions en amoureux et paysages envoûtants.',
    heroImage: IMG.noces,
    heroAlt: 'Lune de miel romantique au Maroc',
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: "Le Maroc est une destination de rêve pour les jeunes mariés en quête d'évasion et de romantisme.",
      },
      {
        kind: 'paragraph',
        text: "Le pays offre une palette de décors enchanteurs : les riads intimistes de Marrakech avec leurs patios fleuris, les suites luxueuses avec vue sur l'océan à Essaouira, et les campements privés dans le désert du Sahara où vous pouvez dormir sous les étoiles.",
      },
      {
        kind: 'imagePair',
        images: [
          { src: IMG.hotels, alt: 'Riad intimiste avec patio fleuri à Marrakech' },
          { src: IMG.sahara, alt: 'Campement privé dans le désert du Sahara' },
        ],
        caption: 'Des patios fleuris de Marrakech aux campements privés du Sahara.',
      },
    ],
    sections: [
      {
        id: 'marrakech',
        title: 'Marrakech, premiers instants',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Pour votre lune de miel, nous vous recommandons de commencer par Marrakech, où vous pourrez flâner dans les souks, prendre un hammam en couple, et dîner aux chandelles dans un riad avec musique traditionnelle.',
          },
          {
            kind: 'image',
            src: IMG.souk,
            alt: 'Flânerie dans les souks de Marrakech',
            ratio: 'cinematic',
            caption: 'Souks, hammam, dîner aux chandelles : Marrakech en amoureux.',
            tag: 'Marrakech',
          },
        ],
      },
      {
        id: 'merzouga',
        title: 'Une nuit magique à Merzouga',
        blocks: [
          {
            kind: 'imageText',
            src: IMG.sahara,
            alt: 'Tente berbère dans le désert de Merzouga',
            side: 'start',
            paragraphs: [
              'Ensuite, direction le désert de Merzouga pour une nuit magique dans une tente berbère avec un dîner au feu de camp et une séance de musique gnawa.',
            ],
          },
        ],
      },
      {
        id: 'essaouira',
        title: "Essaouira, l'épilogue face à l'océan",
        blocks: [
          {
            kind: 'paragraph',
            text: 'Terminez par Essaouira, une ville côtière paisible où vous pourrez vous promener sur la plage, faire du surf ou simplement profiter de la brise marine.',
          },
        ],
      },
      {
        id: 'hotels',
        title: 'Les hôtels de charme pour les couples',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Dans cet article, nous vous listons les meilleurs hôtels de charme pour les couples, comme le Riad Yasmine, le La Mamounia, ou le Sofitel Essaouira.',
          },
          {
            kind: 'image',
            src: IMG.hotels,
            alt: 'Hôtel de charme pour couples au Maroc',
            ratio: 'standard',
            caption: 'Riad Yasmine, La Mamounia, Sofitel Essaouira : notre sélection.',
            tag: 'Sélection',
          },
        ],
      },
      {
        id: 'activites-deux',
        title: 'Activités à deux',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Nous vous conseillons aussi sur les activités à deux : balade en calèche au coucher du soleil, cours de cuisine marocaine, ou excursion en quad dans les dunes.',
          },
          {
            kind: 'highlight',
            variant: 'tip',
            text: "Pour rendre votre séjour encore plus spécial, n'hésitez pas à demander à votre hôtel des petites attentions (pétales de roses, champagne, massage en couple).",
          },
        ],
      },
    ],
    closing: [
      'Le Maroc est le cadre idéal pour célébrer votre amour et créer des souvenirs qui dureront toute une vie.',
    ],
  },

  // ────────────────────────────────────────────────────────────
  // Road Trip au Maroc : Itinéraires et Conseils
  // ────────────────────────────────────────────────────────────
  {
    slug: 'road-trip-maroc',
    title: 'Road Trip au Maroc : Itinéraires et Conseils',
    category: 'Transport',
    description:
      'Planifiez votre road trip au Maroc : itinéraires détaillés, location de voiture, sécurité routière et étapes incontournables.',
    heroImage: IMG.roadTrip,
    heroAlt: 'Road trip sur les routes du Maroc',
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: "Le road trip est sans conteste l'un des moyens les plus excitants de découvrir le Maroc, car il vous offre une liberté totale pour explorer chaque recoin du pays.",
      },
      {
        kind: 'paragraph',
        text: 'Que vous partiez pour une semaine ou trois semaines, un itinéraire bien préparé est la clé du succès.',
      },
    ],
    sections: [
      {
        id: 'itineraires',
        title: 'Deux itinéraires, deux ambiances',
        blocks: [
          {
            kind: 'paragraph',
            text: "Nous vous proposons plusieurs options : un circuit classique de 10 jours reliant Casablanca, Rabat, Fès, Merzouga, Ouarzazate et Marrakech ; ou un itinéraire plus aventureux incluant les montagnes de l'Atlas et la côte atlantique.",
          },
          {
            kind: 'imagePair',
            images: [
              {
                src: IMG.villes,
                alt: 'Étape urbaine du circuit classique, entre Casablanca, Rabat et Fès',
              },
              { src: IMG.atlas, alt: "Itinéraire aventureux dans les montagnes de l'Atlas" },
            ],
            caption: "Le circuit classique des villes impériales, ou l'aventure par l'Atlas.",
          },
          {
            kind: 'paragraph',
            text: "Pour chaque étape, nous détaillons les distances, le temps de conduite, l'état des routes (nationales et autoroutes), et les points d'intérêt à ne pas manquer.",
          },
        ],
      },
      {
        id: 'vehicule',
        title: 'Choisir le bon véhicule',
        blocks: [
          {
            kind: 'imageText',
            src: IMG.location,
            alt: 'Voiture de location adaptée aux pistes du désert marocain',
            side: 'end',
            paragraphs: [
              "Nous abordons également les aspects pratiques : le choix du véhicule (privilégiez un diesel pour l'autonomie et une voiture avec une bonne garde au sol pour les pistes du désert), les agences de location fiables, les assurances nécessaires, et les documents exigés (permis de conduire international recommandé).",
            ],
          },
        ],
      },
      {
        id: 'conduite',
        title: 'Conduite et sécurité routière',
        blocks: [
          {
            kind: 'highlight',
            variant: 'tip',
            text: 'Côté sécurité, nous vous rappelons les règles de conduite au Maroc (limitations de vitesse, port de la ceinture, conduite en montagne) et les précautions à prendre, comme éviter de conduire la nuit sur les routes de campagne.',
          },
        ],
      },
      {
        id: 'carburant',
        title: 'Carburant et péages',
        blocks: [
          {
            kind: 'highlight',
            variant: 'info',
            text: 'Nous vous donnons également des conseils sur le carburant (les stations-service sont nombreuses sur les axes principaux), les péages, et les zones de danger.',
          },
        ],
      },
    ],
    closing: [
      "Avec ces recommandations, vous pouvez partir l'esprit tranquille pour un road trip inoubliable, avec des paysages à couper le souffle à chaque virage.",
    ],
  },

  // ────────────────────────────────────────────────────────────
  // Location de Voiture au Maroc : Guide Pratique
  // ────────────────────────────────────────────────────────────
  {
    slug: 'location-voiture-maroc',
    title: 'Location de Voiture au Maroc : Guide Pratique',
    category: 'Transport',
    description:
      "Tout ce qu'il faut savoir pour louer une voiture au Maroc : documents, assurances, agences, prix et pièges à éviter.",
    heroImage: IMG.location,
    heroAlt: 'Location de voiture au Maroc',
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: 'Louer une voiture au Maroc est une option très populaire pour les voyageurs qui souhaitent explorer le pays à leur propre rythme.',
      },
      {
        kind: 'paragraph',
        text: 'Cependant, il y a plusieurs aspects à connaître pour éviter les mauvaises surprises.',
      },
    ],
    sections: [
      {
        id: 'documents',
        title: 'Les documents nécessaires',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Dans ce guide pratique, nous commençons par les documents nécessaires : vous devez présenter votre permis de conduire national (si celui-ci est en caractères latins) ou un permis de conduire international (fortement recommandé), votre passeport en cours de validité, et une carte de crédit pour le paiement de la caution.',
          },
          {
            kind: 'highlight',
            variant: 'info',
            text: 'Permis national en caractères latins ou permis international, passeport en cours de validité, carte de crédit pour la caution : les trois indispensables.',
          },
        ],
      },
      {
        id: 'agence',
        title: 'Internationales ou locales ?',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Les agences internationales comme Hertz, Avis ou Europcar proposent des véhicules modernes bien entretenus, mais leurs tarifs sont souvent plus élevés que les agences locales.',
          },
          {
            kind: 'paragraph',
            text: 'Nous vous conseillons de comparer les prix sur plusieurs plateformes et de lire attentivement les conditions de location : kilométrage illimité ou non, assurance tous risques ou franchise, et pénalités de retard.',
          },
          {
            kind: 'image',
            src: IMG.roadTrip,
            alt: 'Voiture de location sur une route marocaine',
            ratio: 'cinematic',
            caption: 'Comparez les conditions : kilométrage, franchise, pénalités.',
            tag: 'Conseil',
          },
        ],
      },
      {
        id: 'frais-caches',
        title: 'Éviter les frais cachés',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Nous mettons en garde contre les agences locales peu scrupuleuses qui peuvent ajouter des frais cachés ou vous facturer des dommages inexistants.',
          },
          {
            kind: 'highlight',
            variant: 'tip',
            text: 'Pour éviter cela, inspectez minutieusement le véhicule avec le loueur, prenez des photos avant le départ, et faites noter toute rayure ou impact.',
          },
        ],
      },
      {
        id: 'assurances',
        title: 'Comprendre les assurances',
        blocks: [
          {
            kind: 'paragraph',
            text: "Le choix de l'assurance est également crucial : nous vous expliquons la différence entre la responsabilité civile, la collision damage waiver (CDW) et la protection contre le vol.",
          },
        ],
      },
      {
        id: 'carburant-negociation',
        title: 'Carburant et négociation',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Enfin, nous vous donnons des astuces pour économiser sur le carburant (les stations-service sont moins chères en ville que sur les autoroutes) et pour négocier le prix de location si vous réservez sur place.',
          },
        ],
      },
    ],
    closing: [
      'Avec ces informations, vous serez un locataire averti et vous roulerez en toute sérénité.',
    ],
  },

  // ────────────────────────────────────────────────────────────
  // Voyager en Train au Maroc (ONCF)
  // ────────────────────────────────────────────────────────────
  {
    slug: 'train-maroc',
    title: 'Voyager en Train au Maroc (ONCF)',
    category: 'Transport',
    description:
      'Le train est un mode de transport sûr et confortable au Maroc : réseau, TGV, tarifs, réservation et conseils voyageurs.',
    heroImage: IMG.train,
    heroAlt: 'Train ONCF traversant les paysages marocains',
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: "Le réseau ferroviaire marocain, géré par l'Office National des Chemins de Fer (ONCF), est l'un des plus modernes d'Afrique.",
      },
      {
        kind: 'paragraph',
        text: 'La ligne à grande vitesse (TGV) Al Boraq relie Tanger à Casablanca en seulement 2 heures et 30 minutes, avec des trains ultramodernes pouvant atteindre 320 km/h.',
      },
      {
        kind: 'quote',
        text: 'Tanger → Casablanca en 2 h 30, à bord de trains ultramodernes pouvant atteindre 320 km/h.',
        attribution: 'La ligne à grande vitesse Al Boraq',
      },
    ],
    sections: [
      {
        id: 'reseau',
        title: 'Un réseau moderne et confortable',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Pour les autres destinations comme Rabat, Fès, Meknès ou Kenitra, des trains classiques assurent des liaisons régulières et ponctuelles.',
          },
          {
            kind: 'paragraph',
            text: 'Voyager en train au Maroc est à la fois économique, écologique et confortable, avec des voitures de première et deuxième classe.',
          },
          {
            kind: 'imageText',
            src: IMG.villes,
            alt: 'Gares des villes impériales reliées par le train : Rabat, Fès, Meknès',
            side: 'start',
            paragraphs: [
              'Rabat, Fès, Meknès : les villes impériales sont desservies par des liaisons régulières et ponctuelles.',
            ],
          },
        ],
      },
      {
        id: 'billets',
        title: 'Billets, tarifs et réductions',
        blocks: [
          {
            kind: 'paragraph',
            text: "Dans cet article, nous vous expliquons comment réserver vos billets en ligne sur le site officiel de l'ONCF ou directement en gare, quels sont les tarifs selon les distances et les classes, et comment profiter des réductions pour les groupes ou les étudiants.",
          },
        ],
      },
      {
        id: 'conseils-gare',
        title: 'Nos conseils en gare',
        blocks: [
          {
            kind: 'highlight',
            variant: 'tip',
            text: 'Nous vous donnons aussi des conseils pratiques : arrivez à la gare au moins 20 minutes avant le départ, surtout pour le TGV, et surveillez vos bagages dans les gares très fréquentées.',
          },
          {
            kind: 'highlight',
            variant: 'info',
            text: "Les trains sont souvent climatisés, mais il est conseillé d'emporter une petite bouteille d'eau et des en-cas.",
          },
        ],
      },
      {
        id: 'paysages',
        title: 'Les plus beaux paysages défilent',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Les paysages que vous admirez depuis le train sont magnifiques, entre plaines verdoyantes, montagnes et côtes.',
          },
          {
            kind: 'image',
            src: IMG.atlas,
            alt: "Montagnes de l'Atlas aperçues depuis la fenêtre du train",
            ratio: 'cinematic',
            caption: 'Plaines verdoyantes, montagnes et côtes : le Maroc défile à la fenêtre.',
            tag: 'Paysages',
          },
        ],
      },
    ],
    closing: [
      'Que vous voyagiez pour affaires ou pour le plaisir, le train reste une option de premier choix pour vos déplacements entre les grandes villes marocaines.',
    ],
  },

  // ────────────────────────────────────────────────────────────
  // Meilleurs Hôtels et Riads au Maroc
  // ────────────────────────────────────────────────────────────
  {
    slug: 'meilleurs-hotels-riads-maroc',
    title: 'Meilleurs Hôtels et Riads au Maroc',
    category: 'Hébergement',
    description:
      "Sélection des meilleurs hébergements : riads traditionnels, hôtels de luxe, auberges et maisons d'hôtes.",
    heroImage: IMG.hotels,
    heroAlt: 'Riad traditionnel marocain avec patio fleuri',
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: "L'hébergement au Maroc est une expérience à part entière.",
      },
      {
        kind: 'paragraph',
        text: 'Les riads, ces maisons traditionnelles marocaines avec un jardin intérieur ou une cour, sont une véritable immersion dans la culture locale.',
      },
      {
        kind: 'imageText',
        src: IMG.hotels,
        alt: "Patio fleuri d'un riad traditionnel de Marrakech",
        side: 'end',
        paragraphs: [
          'À Marrakech, des riads comme le Riad Yasmine, le Riad El Fenn ou la Villa des Orangers sont célèbres pour leur décoration soignée, leur patio fleuri et leur accueil chaleureux.',
        ],
      },
    ],
    sections: [
      {
        id: 'luxe',
        title: 'Palaces et adresses haut de gamme',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Pour les amateurs de luxe, des palaces comme le La Mamounia à Marrakech ou le Four Seasons à Casablanca offrent des prestations haut de gamme avec des spas, des piscines et des restaurants étoilés.',
          },
        ],
      },
      {
        id: 'essaouira-desert',
        title: "Vue sur l'océan, nuits au désert",
        blocks: [
          {
            kind: 'paragraph',
            text: "À Essaouira, vous trouverez des hôtels avec vue sur l'océan, comme le Sofitel ou le Dar El Hikma.",
          },
          {
            kind: 'paragraph',
            text: 'Dans le désert, des camps de luxe comme le Merzouga Luxury Camp proposent des tentes berbères avec salles de bain privatives et dîners gastronomiques.',
          },
          {
            kind: 'imagePair',
            images: [
              { src: IMG.insolite, alt: "Hébergement de charme près d'Essaouira" },
              { src: IMG.sahara, alt: 'Camp de luxe dans les dunes de Merzouga' },
            ],
            caption: "De l'océan d'Essaouira aux camps de luxe de Merzouga.",
          },
        ],
      },
      {
        id: 'reservation',
        title: 'Réserver au meilleur prix',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Dans cet article, nous classons les meilleurs établissements par ville et par budget (petit, moyen, grand).',
          },
          {
            kind: 'highlight',
            variant: 'tip',
            text: "Nous donnons aussi des conseils pour réserver au meilleur prix : réservez à l'avance pour les périodes de forte affluence (printemps et automne), et lisez les avis récents sur la propreté et la qualité du service.",
          },
        ],
      },
      {
        id: 'economique',
        title: 'Options économiques et authentiques',
        blocks: [
          {
            kind: 'paragraph',
            text: "Nous mentionnons également les options plus économiques comme les auberges de jeunesse et les maisons d'hôtes chez l'habitant, qui offrent une expérience authentique à prix modéré.",
          },
        ],
      },
    ],
    closing: [
      "Que vous cherchiez le charme, le luxe ou l'authenticité, vous trouverez votre bonheur parmi notre sélection.",
    ],
  },

  // ────────────────────────────────────────────────────────────
  // Hébergement Insolite au Maroc
  // ────────────────────────────────────────────────────────────
  {
    slug: 'hebergement-insolite-maroc',
    title: 'Hébergement Insolite au Maroc',
    category: 'Hébergement',
    description:
      'Sortez des sentiers battus : tentes berbères, dômes dans le désert, cabanes dans les arbres et écolodges.',
    heroImage: IMG.insolite,
    heroAlt: 'Hébergement insolite au cœur des paysages marocains',
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: "Pour les voyageurs en quête d'originalité et d'expériences uniques, l'hébergement insolite au Maroc est une option à ne pas négliger.",
      },
      {
        kind: 'paragraph',
        text: "Imaginez dormir sous une tente berbère en plein cœur du Sahara, avec le ciel étoilé comme seul toit, ou passer une nuit dans un dôme transparent au milieu des dunes de l'Erg Chebbi, où vous pouvez observer les étoiles depuis votre lit.",
      },
      {
        kind: 'image',
        src: IMG.sahara,
        alt: "Dôme transparent et tentes berbères au milieu des dunes de l'Erg Chebbi",
        ratio: 'cinematic',
        caption:
          "Un dôme transparent au milieu des dunes de l'Erg Chebbi, les étoiles pour plafond.",
        tag: 'Sahara',
      },
    ],
    sections: [
      {
        id: 'options',
        title: 'Des options insolites partout',
        blocks: [
          {
            kind: 'paragraph',
            text: "D'autres options insolites incluent des maisons troglodytes dans la région de l'Atlas, des cabanes en bois perchées dans les arbres près d'Essaouira, ou des écolodges écologiques construits avec des matériaux locaux dans les montagnes.",
          },
          {
            kind: 'imageText',
            src: IMG.atlas,
            alt: 'Écolodge écologique construit avec des matériaux locaux dans les montagnes',
            side: 'start',
            paragraphs: [
              'Ces hébergements offrent une immersion totale dans la nature, loin du bruit des villes, tout en proposant un confort surprenant (lits douillets, douches chaudes, repas typiques).',
            ],
          },
        ],
      },
      {
        id: 'bien-choisir',
        title: 'Comment bien choisir',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Dans cet article, nous vous présentons les meilleurs hébergements insolites du Maroc, avec leurs coordonnées, leurs tarifs et les activités à proximité.',
          },
          {
            kind: 'highlight',
            variant: 'tip',
            text: "Nous vous donnons aussi des conseils pour bien choisir : vérifiez les avis sur la qualité du couchage, la température nocturne (surtout dans le désert en hiver), et l'accès en voiture.",
          },
        ],
      },
    ],
    closing: [
      "Une nuit insolite est souvent l'un des moments forts d'un voyage au Maroc, et vous repartirez avec des souvenirs photographiques inoubliables.",
    ],
  },

  // ────────────────────────────────────────────────────────────
  // Gastronomie Marocaine : Plats et Restaurants
  // ────────────────────────────────────────────────────────────
  {
    slug: 'gastronomie-marocaine',
    title: 'Gastronomie Marocaine : Plats et Restaurants',
    category: 'Gastronomie',
    description:
      'Découvrez les plats incontournables, les épices, les traditions culinaires et les meilleures adresses de restaurants.',
    heroImage: IMG.gastronomie,
    heroAlt: 'Plats emblématiques de la gastronomie marocaine',
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: 'La gastronomie marocaine est un véritable voyage sensoriel qui marie les saveurs sucrées et salées, les épices chaudes et les herbes fraîches.',
      },
    ],
    sections: [
      {
        id: 'plats',
        title: 'Les plats incontournables',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Le plat le plus célèbre est sans doute le tajine, un ragoût mijoté dans un plat en terre cuite avec des légumes, de la viande ou du poisson, parfumé au cumin, au safran et au gingembre.',
          },
          {
            kind: 'image',
            src: IMG.gastronomie,
            alt: 'Tajine mijoté parfumé au cumin, au safran et au gingembre',
            ratio: 'cinematic',
            caption:
              'Le tajine, ragoût mijoté à la terre cuite, parfumé au cumin, safran et gingembre.',
            tag: 'Tajine',
          },
          {
            kind: 'paragraph',
            text: 'Le couscous, servi traditionnellement le vendredi, est un mélange de semoule, de légumes, de viande et de raisins secs.',
          },
          {
            kind: 'paragraph',
            text: 'Ne manquez pas non plus les pastillas, ces feuilletés sucrés-salés au pigeon ou au poulet, saupoudrés de sucre glace et de cannelle.',
          },
        ],
      },
      {
        id: 'street-food',
        title: 'Street food et douceurs',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Côté street food, goûtez aux brochettes, aux merguez et aux sardinettes frites.',
          },
          {
            kind: 'paragraph',
            text: 'Pour les desserts, les cornes de gazelle, les chebakia et les gâteaux aux amandes sont des délices.',
          },
          {
            kind: 'image',
            src: IMG.souk,
            alt: 'Étals de street food dans les souks marocains',
            ratio: 'standard',
            caption: 'Brochettes, merguez et sardinettes frites au détour des étals.',
            tag: 'Street food',
          },
        ],
      },
      {
        id: 'adresses',
        title: 'Les meilleures adresses',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Dans cet article, nous vous guidons vers les meilleurs restaurants pour goûter à ces plats authentiques.',
          },
          {
            kind: 'imageText',
            src: IMG.hotels,
            alt: 'Restaurant dans un riad, adresse recommandée au Maroc',
            side: 'end',
            paragraphs: [
              "Nous vous recommandons des adresses à Marrakech (Comptoir Darna, Le Jardin), à Fès (Riad Maison Bleue), et à Casablanca (Rick's Café).",
            ],
          },
        ],
      },
      {
        id: 'commander',
        title: 'Commander comme un local',
        blocks: [
          {
            kind: 'highlight',
            variant: 'tip',
            text: 'Nous vous donnons aussi des conseils pour commander : demandez "c\'est épicé ?" si vous préférez les plats doux, et n\'oubliez pas le thé à la menthe après le repas.',
          },
        ],
      },
    ],
    closing: [
      "La cuisine marocaine est généreuse et conviviale, et elle est l'un des grands plaisirs de tout séjour dans ce pays.",
    ],
  },

  // ────────────────────────────────────────────────────────────
  // Médina de Marrakech : Shopping et Souks
  // ────────────────────────────────────────────────────────────
  {
    slug: 'medina-marrakech-shopping',
    title: 'Médina de Marrakech : Shopping et Souks',
    category: 'Shopping',
    description:
      'Guide complet pour naviguer dans les souks de Marrakech : artisanat, tapis, cuir, épices et art de la négociation.',
    heroImage: IMG.souk,
    heroAlt: 'Ruelles animées des souks de la médina de Marrakech',
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: "La médina de Marrakech est l'un des plus grands souks d'Afrique, un labyrinthe de ruelles étroites où l'on trouve de tout, des tapis berbères aux lanternes en cuivre, en passant par les épices, les vêtements traditionnels, et les poteries.",
      },
      {
        kind: 'paragraph',
        text: 'Le shopping dans la médina est une expérience immersive, mais il faut savoir où aller et comment négocier.',
      },
      {
        kind: 'image',
        src: IMG.souk,
        alt: 'Étals de tapis berbères, lanternes en cuivre et épices dans la médina',
        ratio: 'cinematic',
        caption: 'Tapis berbères, lanternes en cuivre, épices : le labyrinthe des souks.',
        tag: 'Médina',
      },
    ],
    sections: [
      {
        id: 'secteurs',
        title: 'Les secteurs des souks',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Dans ce guide, nous vous proposons un itinéraire pour découvrir les différents secteurs : le souk des teinturiers, le souk des bijoutiers, le souk des tanneurs, et le souk des étoffes.',
          },
        ],
      },
      {
        id: 'negociation',
        title: "L'art de la négociation",
        blocks: [
          {
            kind: 'paragraph',
            text: "Nous vous expliquons l'art de la négociation : commencez toujours par un prix très inférieur à celui annoncé (environ 30 % du prix de départ), soyez souriant et poli, et n'ayez pas peur de vous éloigner si le prix ne vous convient pas.",
          },
          {
            kind: 'paragraph',
            text: 'Les vendeurs marocains sont généralement ouverts à la discussion et aiment le marchandage.',
          },
          {
            kind: 'highlight',
            variant: 'tip',
            text: "Commencez toujours par environ 30 % du prix annoncé, restez souriant et poli : et n'ayez pas peur de vous éloigner si le prix ne vous convient pas.",
          },
        ],
      },
      {
        id: 'qualite',
        title: 'Reconnaître la qualité',
        blocks: [
          {
            kind: 'imageText',
            src: IMG.gastronomie,
            alt: 'Épices fraîches vendues dans les souks de Marrakech',
            side: 'start',
            paragraphs: [
              'Nous vous conseillons aussi sur la qualité des produits : vérifiez la densité des tapis, la finesse du cuir, et la fraîcheur des épices.',
            ],
          },
        ],
      },
      {
        id: 'arnaques',
        title: 'Éviter les pièges',
        blocks: [
          {
            kind: 'highlight',
            variant: 'info',
            text: 'Pour éviter les arnaques, méfiez-vous des guides qui vous proposent de vous emmener dans des ateliers "privés" ; ils sont souvent commissionnés.',
          },
        ],
      },
      {
        id: 'prendre-son-temps',
        title: 'Prendre son temps',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Prenez le temps de flâner, de comparer les prix et de boire un thé à la menthe avec un marchand pour créer un lien.',
          },
        ],
      },
    ],
    closing: [
      "Le shopping à Marrakech est bien plus qu'un simple achat, c'est un échange culturel et une aventure en soi.",
    ],
  },

  // ────────────────────────────────────────────────────────────
  // Randonnées et Trekking dans l'Atlas Marocain
  // ────────────────────────────────────────────────────────────
  {
    slug: 'randonnee-trekking-atlas',
    title: "Randonnées et Trekking dans l'Atlas Marocain",
    category: 'Aventure',
    description:
      'Des randonnées faciles aux ascensions difficiles : itinéraires, guides, équipement et meilleures saisons.',
    heroImage: IMG.atlas,
    heroAlt: 'Sommets du Haut Atlas marocain',
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: "Le Haut Atlas marocain est un paradis pour les amateurs de randonnée et de trekking, avec des sommets qui dépassent les 4 000 mètres, comme le légendaire mont Toubkal (4 167 m), le plus haut d'Afrique du Nord.",
      },
      {
        kind: 'paragraph',
        text: "Les possibilités sont infinies : des randonnées d'une journée dans les vallées verdoyantes d'Imlil ou d'Ourika, des treks de plusieurs jours traversant des villages berbères isolés, et des ascensions techniques pour les alpinistes confirmés.",
      },
      {
        kind: 'image',
        src: IMG.atlas,
        alt: 'Vallées verdoyantes et sommets de plus de 4 000 mètres du Haut Atlas',
        ratio: 'cinematic',
        caption: "Le Toubkal (4 167 m), toit de l'Afrique du Nord, domine les vallées de l'Atlas.",
        tag: 'Haut Atlas',
      },
    ],
    sections: [
      {
        id: 'itineraires',
        title: 'Les itinéraires pour tous les niveaux',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Dans cet article, nous vous présentons les meilleurs itinéraires pour tous les niveaux : le trek du Toubkal en 3 jours, la randonnée des Aït Bougmez, ou le circuit des lacs du Tassaout.',
          },
        ],
      },
      {
        id: 'equipement',
        title: "L'équipement nécessaire",
        blocks: [
          {
            kind: 'highlight',
            variant: 'info',
            text: "Nous vous conseillons sur l'équipement nécessaire : chaussures de randonnée solides, vêtements chauds (car les nuits sont fraîches en altitude), bâtons de marche, et sac à dos léger.",
          },
        ],
      },
      {
        id: 'guide-local',
        title: 'Partir avec un guide local berbère',
        blocks: [
          {
            kind: 'paragraph',
            text: "Nous recommandons toujours d'engager un guide local berbère qui connaît parfaitement la région, les sentiers et la culture locale.",
          },
          {
            kind: 'paragraph',
            text: 'Il pourra aussi vous préparer des repas traditionnels en pleine montagne.',
          },
          {
            kind: 'imageText',
            src: IMG.culture,
            alt: 'Guide local berbère partageant la culture de sa région',
            side: 'end',
            paragraphs: [
              'Un guide local connaît parfaitement la région, les sentiers et la culture : et prépare des repas traditionnels en pleine montagne.',
            ],
          },
        ],
      },
      {
        id: 'saisons',
        title: 'La meilleure saison',
        blocks: [
          {
            kind: 'highlight',
            variant: 'tip',
            text: 'La meilleure saison pour la randonnée est de mai à octobre, où les températures sont agréables et les sentiers dégagés.',
          },
          {
            kind: 'highlight',
            variant: 'info',
            text: 'En hiver, les sommets sont enneigés et nécessitent un équipement spécial.',
          },
        ],
      },
    ],
    closing: [
      "Avec une bonne préparation, la randonnée dans l'Atlas est une expérience physique et spirituelle inoubliable, au contact d'une nature préservée et des populations accueillantes.",
    ],
  },

  // ────────────────────────────────────────────────────────────
  // Séjour au Sahara : Merzouga et Erg Chebbi
  // ────────────────────────────────────────────────────────────
  {
    slug: 'sejour-sahara-merzouga',
    title: 'Séjour au Sahara : Merzouga et Erg Chebbi',
    category: 'Désert',
    description:
      'Vivez une expérience unique dans le désert marocain : dunes, dromadaires, nuits sous les étoiles et camps berbères.',
    heroImage: IMG.sahara,
    heroAlt: "Dunes de l'Erg Chebbi à Merzouga au coucher du soleil",
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: "Le Sahara marocain, et en particulier la région de Merzouga avec ses dunes de l'Erg Chebbi, est l'un des paysages les plus emblématiques du pays.",
      },
      {
        kind: 'paragraph',
        text: 'Les dunes, qui peuvent atteindre 200 mètres de hauteur, changent de couleur au fil de la journée, passant du doré au rouge orangé au coucher du soleil.',
      },
      {
        kind: 'image',
        src: IMG.sahara,
        alt: 'Dunes de 200 mètres passant du doré au rouge orangé au coucher du soleil',
        ratio: 'cinematic',
        caption: 'Du doré au rouge orangé : les dunes de 200 mètres changent avec la lumière.',
        tag: 'Erg Chebbi',
      },
    ],
    sections: [
      {
        id: 'dromadaires-campements',
        title: 'Dromadaires et campements berbères',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Un séjour dans le désert commence souvent par une promenade à dos de dromadaire à travers les dunes, une expérience à la fois paisible et magique.',
          },
          {
            kind: 'imageText',
            src: IMG.insolite,
            alt: 'Campement berbère avec tentes confortables dans le désert',
            side: 'start',
            paragraphs: [
              "Vous passerez la nuit dans un campement berbère, avec des tentes confortables, un dîner traditionnel autour d'un feu de camp, et une veillée au son des tambours gnawas.",
            ],
          },
        ],
      },
      {
        id: 'etoiles',
        title: 'Nuits sous les étoiles',
        blocks: [
          {
            kind: 'paragraph',
            text: "Le ciel nocturne du Sahara est d'une clarté exceptionnelle, permettant d'observer la Voie lactée et des constellations rares.",
          },
          {
            kind: 'quote',
            text: "Le ciel nocturne du Sahara est d'une clarté exceptionnelle : la Voie lactée et des constellations rares s'offrent à ceux qui lèvent les yeux.",
            attribution: 'Merzouga, après le dernier feu de camp',
          },
        ],
      },
      {
        id: 'pratique',
        title: 'Informations pratiques',
        blocks: [
          {
            kind: 'paragraph',
            text: "Dans cet article, nous vous donnons toutes les informations pratiques : comment rejoindre Merzouga depuis Marrakech ou Fès (en voiture ou en bus), les meilleures périodes pour visiter (évitez l'été à cause de la chaleur écrasante), et les types de camps disponibles (du camp économique au camp de luxe avec douche privée).",
          },
          {
            kind: 'highlight',
            variant: 'info',
            text: "Évitez l'été à cause de la chaleur écrasante ; du camp économique au camp de luxe avec douche privée, chaque budget trouve son campement.",
          },
        ],
      },
      {
        id: 'activites',
        title: 'Activités complémentaires',
        blocks: [
          {
            kind: 'imageText',
            src: IMG.roadTrip,
            alt: 'Excursion en 4x4 autour de Merzouga',
            side: 'end',
            paragraphs: [
              "Nous vous conseillons sur les activités complémentaires : quad dans les dunes, excursions en 4x4 vers les mines de M'fis, ou visite du village de Khamlia, connu pour sa musique gnawa.",
            ],
          },
        ],
      },
    ],
    closing: [
      'Le Sahara est un lieu de silence, de contemplation et de connexion avec la nature, qui restera à jamais gravé dans votre mémoire.',
    ],
  },

  // ────────────────────────────────────────────────────────────
  // Villes Impériales du Maroc
  // ────────────────────────────────────────────────────────────
  {
    slug: 'villes-imperiales-maroc',
    title: 'Villes Impériales du Maroc',
    category: 'Culture',
    description:
      "Marrakech, Fès, Meknès et Rabat : découvrez les quatre villes impériales, berceaux de l'histoire marocaine.",
    heroImage: IMG.villes,
    heroAlt: 'Monuments historiques des villes impériales du Maroc',
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: 'Les quatre villes impériales du Maroc – Marrakech, Fès, Meknès et Rabat – sont des joyaux historiques qui témoignent de la puissance et de la richesse des dynasties marocaines successives.',
      },
      {
        kind: 'imagePair',
        images: [
          { src: IMG.souk, alt: 'Médina animée de Marrakech, la ville rouge' },
          { src: IMG.villes, alt: 'Remparts et monuments des villes impériales' },
        ],
        caption: 'Quatre villes, quatre caractères : un patrimoine impérial unique.',
      },
    ],
    sections: [
      {
        id: 'quatre-villes',
        title: 'Quatre villes, quatre caractères',
        blocks: [
          { kind: 'subheading', text: 'Marrakech, la « ville rouge »' },
          {
            kind: 'paragraph',
            text: 'Marrakech, la "ville rouge", est célèbre pour sa médina animée, son palais de la Bahia et ses jardins.',
          },
          { kind: 'subheading', text: 'Fès, la capitale spirituelle' },
          {
            kind: 'paragraph',
            text: "Fès, la capitale spirituelle, abrite l'une des plus anciennes universités du monde (Al Quaraouiyine) et un immense labyrinthe de ruelles où le temps semble s'être arrêté.",
          },
          { kind: 'subheading', text: 'Meknès, la ville des cent portes' },
          {
            kind: 'paragraph',
            text: 'Meknès, la ville des cent portes, est connue pour ses imposantes remparts et son mausolée de Moulay Ismail.',
          },
          { kind: 'subheading', text: 'Rabat, la capitale administrative' },
          {
            kind: 'paragraph',
            text: "Rabat, la capitale administrative, possède des monuments comme la Tour Hassan et le mausolée de Mohammed V, avec une vue magnifique sur l'océan Atlantique.",
          },
          {
            kind: 'paragraph',
            text: "Chaque ville a son caractère propre et offre une immersion unique dans l'histoire, l'architecture et la culture du Maroc.",
          },
        ],
      },
      {
        id: 'itineraire-semaine',
        title: "Un itinéraire d'une semaine",
        blocks: [
          {
            kind: 'paragraph',
            text: 'Dans cet article, nous vous proposons un itinéraire pour les visiter toutes en une semaine, avec les sites incontournables, les meilleurs hôtels, et les restaurants typiques.',
          },
          {
            kind: 'imageText',
            src: IMG.train,
            alt: 'Train reliant les villes impériales entre elles',
            side: 'start',
            paragraphs: [
              'Nous vous donnons aussi des astuces pour vous déplacer entre elles (train, bus, voiture) et pour profiter de chaque ville à votre rythme.',
            ],
          },
        ],
      },
    ],
    closing: [
      "Les villes impériales sont l'âme du Maroc, et leur visite est un passage obligé pour tout voyageur souhaitant comprendre la profondeur de ce pays.",
    ],
  },

  // ────────────────────────────────────────────────────────────
  // Traditions et Culture Marocaine
  // ────────────────────────────────────────────────────────────
  {
    slug: 'traditions-culture-maroc',
    title: 'Traditions et Culture Marocaine',
    category: 'Culture',
    description:
      "Comprendre les coutumes, l'étiquette, la religion, les fêtes et le mode de vie des Marocains pour un voyage respectueux.",
    heroImage: IMG.culture,
    heroAlt: 'Traditions et hospitalité marocaines',
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: 'Pour profiter pleinement de votre séjour au Maroc, il est essentiel de comprendre et de respecter les traditions et la culture locales.',
      },
      {
        kind: 'paragraph',
        text: 'Le Maroc est un pays à majorité musulmane, avec une forte influence berbère et andalouse.',
      },
    ],
    sections: [
      {
        id: 'politesse',
        title: 'Politesse et salutations',
        blocks: [
          {
            kind: 'paragraph',
            text: 'La politesse est très importante : les Marocains sont chaleureux et hospitaliers, mais ils apprécient que les étrangers respectent leurs coutumes.',
          },
          {
            kind: 'highlight',
            variant: 'tip',
            text: 'Il est de bon ton de saluer en disant "Salam Alaikum" et de demander "Labas ?" (comment ça va ?) avant d\'entamer une conversation.',
          },
        ],
      },
      {
        id: 'tenue',
        title: 'La tenue vestimentaire',
        blocks: [
          {
            kind: 'paragraph',
            text: 'La tenue vestimentaire doit être modeste, surtout dans les quartiers traditionnels et les mosquées : évitez les shorts et les décolletés, et préférez des vêtements couvrants.',
          },
        ],
      },
      {
        id: 'ramadan-fetes',
        title: 'Ramadan et fêtes religieuses',
        blocks: [
          {
            kind: 'highlight',
            variant: 'info',
            text: 'Pendant le mois de Ramadan, les Marocains jeûnent du lever au coucher du soleil ; il est alors conseillé de ne pas manger, boire ou fumer en public pendant cette période.',
          },
          {
            kind: 'paragraph',
            text: "Les fêtes religieuses comme l'Aïd el-Fitr et l'Aïd el-Adha sont des moments de grande convivialité, mais aussi de fortes affluences et de fermetures de commerces.",
          },
        ],
      },
      {
        id: 'usages',
        title: 'Les usages au quotidien',
        blocks: [
          {
            kind: 'imageText',
            src: IMG.souk,
            alt: 'Échanges dans un souk marocain',
            side: 'start',
            paragraphs: [
              'Dans cet article, nous vous donnons un guide complet des usages à connaître : comment se comporter dans un souk, comment refuser une invitation poliment, et comment manger un tajine avec les mains.',
            ],
          },
        ],
      },
    ],
    closing: [
      "En faisant preuve de respect et d'ouverture d'esprit, vous serez accueilli comme un invité de marque, et votre voyage sera enrichi par des échanges humains authentiques.",
    ],
  },

  // ────────────────────────────────────────────────────────────
  // Sécurité au Maroc : Conseils aux Voyageurs
  // ────────────────────────────────────────────────────────────
  {
    slug: 'securite-maroc',
    title: 'Sécurité au Maroc : Conseils aux Voyageurs',
    category: 'Sécurité',
    description:
      'Le Maroc est un pays sûr, mais voici les recommandations pour éviter les arnaques, les vols et les situations dangereuses.',
    heroImage: IMG.securite,
    heroAlt: 'Voyager en sécurité au Maroc',
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: 'Le Maroc est globalement un pays sûr pour les touristes, avec un taux de criminalité relativement faible, surtout dans les zones touristiques.',
      },
      {
        kind: 'paragraph',
        text: 'Cependant, comme dans toute destination, il est important de rester vigilant et de connaître les risques les plus courants.',
      },
    ],
    sections: [
      {
        id: 'arnaques',
        title: 'Les arnaques les plus fréquentes',
        blocks: [
          {
            kind: 'paragraph',
            text: "Les arnaques sont souvent les problèmes les plus fréquents : faux guides qui proposent leurs services, taxis qui refusent le compteur, commerçants qui gonflent les prix pour les étrangers, ou enfants qui sollicitent de l'argent.",
          },
          {
            kind: 'image',
            src: IMG.souk,
            alt: 'Souk animé où la vigilance reste de mise',
            ratio: 'standard',
            caption: 'Faux guides, taxis sans compteur, prix gonflés : les pièges classiques.',
            tag: 'Vigilance',
          },
        ],
      },
      {
        id: 'reflexes',
        title: 'Les bons réflexes',
        blocks: [
          {
            kind: 'highlight',
            variant: 'tip',
            text: 'Refusez poliment les offres non sollicitées, exigez le compteur dans les taxis, négociez fermement dans les souks, et n\'acceptez jamais de suivre un inconnu dans une boutique "privée".',
          },
        ],
      },
      {
        id: 'securite-personnelle',
        title: 'Sécurité personnelle au quotidien',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Pour la sécurité personnelle, évitez de vous promener seul la nuit dans les quartiers isolés, et gardez vos objets de valeur (portefeuille, téléphone, passeport) dans une poche fermée ou un sac bandoulière.',
          },
          {
            kind: 'imageText',
            src: IMG.solo,
            alt: 'Voyageur prudent gardant ses objets de valeur en sécurité',
            side: 'end',
            paragraphs: [
              'Les zones très fréquentées comme la place Jemaa El-Fna sont des cibles pour les pickpockets ; soyez attentif à votre sac.',
            ],
          },
        ],
      },
      {
        id: 'urgence',
        title: 'En cas de problème',
        blocks: [
          {
            kind: 'paragraph',
            text: 'En cas de problème, les autorités marocaines sont généralement réactives, et vous pouvez contacter la police touristique ou les gendarmes.',
          },
          {
            kind: 'highlight',
            variant: 'info',
            title: 'Numéros d’urgence',
            text: '19 pour la police, 15 pour les secours.',
          },
        ],
      },
    ],
    closing: [
      'En suivant ces recommandations, vous pourrez profiter du Maroc en toute sérénité et vous concentrer sur les merveilles du pays.',
    ],
  },

  // ────────────────────────────────────────────────────────────
  // Voyager en Solo au Maroc
  // ────────────────────────────────────────────────────────────
  {
    slug: 'voyage-solo-maroc',
    title: 'Voyager en Solo au Maroc : Conseils pour les Indépendants',
    category: 'Solo',
    description:
      'Astuces et recommandations pour les voyageurs seuls au Maroc : sécurité, rencontres, itinéraires et autonomie.',
    heroImage: IMG.solo,
    heroAlt: 'Voyageur indépendant explorant le Maroc en solo',
    author: 'MarocSphere',
    language: 'fr',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: 'Voyager en solo au Maroc est une aventure très enrichissante, mais qui nécessite une bonne préparation et une certaine prudence.',
      },
    ],
    sections: [
      {
        id: 'solo-au-quotidien',
        title: 'Voyager seul, au quotidien',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Pour les femmes seules, le Maroc peut être plus intimidant en raison de certaines habitudes de rue (regards insistants, interpellations).',
          },
          {
            kind: 'paragraph',
            text: "Il est recommandé de s'habiller de manière modeste, de se tenir dans les zones fréquentées, et de faire confiance à son intuition.",
          },
          {
            kind: 'paragraph',
            text: 'Les hommes seuls seront souvent abordés par des guides ou des commerçants, mais un simple "non merci" poli suffit.',
          },
          {
            kind: 'image',
            src: IMG.solo,
            alt: 'Voyageur en solo dans les rues du Maroc',
            ratio: 'cinematic',
            caption:
              'Tenue modeste, zones fréquentées, intuition : les trois réflexes du voyageur seul.',
            tag: 'Solo',
          },
        ],
      },
      {
        id: 'preparation',
        title: 'Bien préparer son voyage',
        blocks: [
          {
            kind: 'highlight',
            variant: 'info',
            text: 'Choisissez des hébergements bien notés et en centre-ville, informez un proche de votre itinéraire, et souscrivez à une assurance voyage internationale.',
          },
        ],
      },
      {
        id: 'rencontres',
        title: 'Faire des rencontres',
        blocks: [
          {
            kind: 'paragraph',
            text: "Pour les rencontres, le Maroc est un pays très social, et il est facile de se faire des amis dans les auberges, les cafés ou lors d'excursions.",
          },
          {
            kind: 'imageText',
            src: IMG.gastronomie,
            alt: 'Cours de cuisine marocaine en groupe',
            side: 'start',
            paragraphs: [
              'Nous vous recommandons de participer à des activités de groupe (randonnée, cours de cuisine) pour briser la solitude.',
            ],
          },
        ],
      },
      {
        id: 'deplacements',
        title: 'Se déplacer en solo',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Côté itinéraire, un road trip en solo est tout à fait envisageable, mais préférez les grands axes et évitez les routes de montagne la nuit.',
          },
          {
            kind: 'paragraph',
            text: "Les bus et les trains sont sécurisés et vous permettront de rencontrer d'autres voyageurs.",
          },
          {
            kind: 'image',
            src: IMG.train,
            alt: 'Train sécurisé reliant les grandes villes du Maroc',
            ratio: 'standard',
            caption: "Bus et trains sécurisés : l'occasion de rencontrer d'autres voyageurs.",
            tag: 'Transport',
          },
        ],
      },
    ],
    closing: [
      'Avec un peu de courage et de bon sens, le voyage en solo au Maroc est une expérience libératrice qui vous permettra de vous découvrir vous-même tout en découvrant ce pays magnifique.',
    ],
  },

  // ────────────────────────────────────────────────────────────
  // The Hidden Soul of Marrakech
  // ────────────────────────────────────────────────────────────
  {
    slug: 'hiddensoulofmarrakech',
    title: 'The Hidden Soul of Marrakech',
    category: 'Hidden Marrakech',
    description:
      "Beyond the rush of the souks, a quieter city unfolds:through courtyard light, maker's hands, and the rituals that give the Red City its pulse.",
    heroImage: IMG.marrakechHero,
    heroAlt: 'A quiet Marrakech riad courtyard in early morning light',
    author: 'Leïla Bennani',
    authorRole: 'Local culture writer · Marrakech',
    language: 'en',
    intro: [
      {
        kind: 'paragraph',
        lead: true,
        text: 'At dawn, the medina releases the hush it keeps from the day. Behind unmarked doors, courtyards collect pale light; bread ovens warm their first loaves; jasmine drifts over tiled fountains. This is the Marrakech that rewards an unhurried itinerary.',
      },
    ],
    sections: [
      {
        id: 'morning',
        title: 'Before the city wakes',
        blocks: [
          {
            kind: 'paragraph',
            text: 'We followed the faint clink of a tea glass through lanes still cool from the night, looking for the small gestures that rarely make a postcard but stay with you long after a journey ends.',
          },
          {
            kind: 'image',
            src: IMG.marrakechRooftop,
            alt: 'Marrakech rooftops and the Atlas Mountains at blue hour',
            ratio: 'cinematic',
            caption: 'From a rooftop, the city turns indigo before it becomes gold.',
            tag: 'Marrakech, 06:12',
          },
        ],
      },
      {
        id: 'unplanned',
        title: 'Leave room for the unplanned',
        blocks: [
          {
            kind: 'paragraph',
            text: 'The most generous encounters here happen between destinations. A shopkeeper offers directions, then tea. A doorway frames an unexpected garden. A few spare minutes become an hour with someone who has spent a lifetime mastering one material.',
          },
          {
            kind: 'quote',
            text: '“A city is understood by what it reveals when you stop trying to find it.”',
            attribution: 'Leïla Bennani',
          },
        ],
      },
      {
        id: 'craft',
        title: 'The poetry of making',
        blocks: [
          {
            kind: 'imageText',
            src: IMG.marrakechCraft,
            alt: 'An artisan painting a zellige tile in a Marrakech workshop',
            side: 'start',
            paragraphs: [
              'In the workshops beyond the main square, patience is visible. It gathers in hand-cut tile, cedar carving and leather softened with time. Ask before you photograph. Listen before you buy. The story of an object is often its most beautiful part.',
            ],
          },
          {
            kind: 'highlight',
            variant: 'insight',
            text: 'Visit a cooperative in the late morning, when makers are settled into their work and conversation can unfold without rushing.',
          },
        ],
      },
      {
        id: 'ritual',
        title: 'The afternoon tea ritual',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Mint tea is not a stop between activities. It is the activity. Take it on a shaded terrace with msemen, and watch the square reassemble itself below. Order slowly; stay longer than you intended.',
          },
          {
            kind: 'highlight',
            variant: 'info',
            title: 'The tea, in numbers',
            text: '3 ingredients · 10 unhurried mins · ∞ refills offered.',
          },
        ],
      },
      {
        id: 'after-dark',
        title: 'When dusk arrives',
        blocks: [
          {
            kind: 'paragraph',
            text: 'At dusk, the city lets its shadows lengthen. Choose a small restaurant with three tables, a musician in the corner, and a view of the rooftops. Let your evening be an invitation, not an itinerary.',
          },
          {
            kind: 'quote',
            text: '“The real luxury is being welcomed somewhere you did not know to look.”',
            attribution: 'A note from the MarocSphere field journal',
          },
        ],
      },
    ],
    closing: [],
  },
];

/** Find an article by its route slug. */
export function findArticle(slug: string): ArticleContent | undefined {
  return ARTICLES.find((a) => a.slug === slug);
}
