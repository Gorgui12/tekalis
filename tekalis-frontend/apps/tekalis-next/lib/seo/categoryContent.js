/**
 * lib/seo/categoryContent.js
 *
 * Contenu editorial des pages categories, separe du code pour etre relu
 * facilement par le proprietaire (cf. CONTENT_BACKLOG.md).
 *
 * ---------------------------------------------------------------------------
 * AVERTISSEMENT - NE PAS PUBLIER SANS VALIDATION PROPRIETAIRE
 * ---------------------------------------------------------------------------
 * 1. Mention « Venant » : 15 produits (tous en smartphones, Apple et Samsung)
 *    portent cette mention dans leur nom, et sont tous enregistres avec
 *    `condition: "new"` en base. On les decrit ici comme des appareils
 *    d'occasion reconditionnes, ce qui correspond a l'usage courant du terme
 *    au Senegal. Si le proprietaire entend autre chose, ce texte doit change.
 * 2. Aucun prix, stock, marque ou modele de ce fichier n'est invente : les
 *    marques citees ont ete verifiees dans l'API au 2026-10-05, les prix et
 *    le stock restent affiches a partir de l'API, pas d'ici.
 * 3. Aucune superlatif (« le plus vendu », « le moins cher ») : aucune donnee
 *    de vente fiable ne permet de les soutenir.
 * ---------------------------------------------------------------------------
 */

import { SHIPPING_CLAIM, PAYMENT_CLAIM, RETURNS_CLAIM, WARRANTY_CLAIM } from './config';

export const CATEGORY_CONTENT = {
  smartphones: {
    title: 'Smartphones Venant à Dakar - iPhone & Samsung Prix FCFA',
    description:
      'Smartphones venant iPhone et Samsung Galaxy à Dakar. Appareils d’occasion contrôlés, prix en FCFA, garantie et livraison 24-48h au Sénégal.',
    h1: 'Smartphones venant',
    intro: `Smartphones venant Apple et Samsung chez Tekalis, boutique d'électronique située Fann, Rue 14 à Dakar. Ce rayon regroupe des appareils d'occasion contrôlés avant mise en vente, proposés à un prix plus accessible que le neuf.

Chaque fiche indique clairement l'état du téléphone, la capacité de stockage, le prix en FCFA et le stock disponible. Les modèles venant sont vérifiés avant commercialisation pour offrir un bon rapport qualité-prix aux clients à Dakar et partout au Sénégal.

Chaque appareil est vérifié sur ses fonctions essentielles avant d'être proposé au catalogue. Au moment de commander, vous pouvez nous solliciter par téléphone ou via WhatsApp pour confirmer la capacité en gigaoctets, la couleur et la disponibilité exacte du modèle souhaité.

Vous cherchez un smartphone scellé neuf ? Consultez aussi notre catégorie Smartphones scellés pour les appareils neufs sous emballage.`,
    faqs: [
      {
        q: 'Que signifie « Venant » sur un smartphone ?',
        a: "Un smartphone venant est un appareil d'occasion importé et contrôlé avant la mise en vente. Son état et son prix sont indiqués sur la fiche produit.",
      },
      {
        q: 'Quelle différence entre un smartphone venant et un smartphone scellé ?',
        a: "Un smartphone venant est un appareil d'occasion contrôlé. Un smartphone scellé est un appareil neuf, sous emballage d'origine, jamais utilisé.",
      },
      {
        q: 'Livrez-vous les smartphones venant à Dakar ?',
        a: `${SHIPPING_CLAIM}. ${PAYMENT_CLAIM}.`,
      },
    ],
  },

  'smartphones-scelles': {
    title: 'Smartphones Scellés Neufs à Dakar - Prix en FCFA | Tekalis',
    description:
      'Achetez des smartphones scellés neufs à Dakar : iPhone, Samsung, Xiaomi et plus. Prix en FCFA, garantie constructeur, livraison 24-48h au Sénégal.',
    h1: 'Smartphones scellés',
    intro: `Smartphones scellés neufs chez Tekalis à Dakar. Un téléphone scellé est un appareil neuf, sous emballage d'origine du fabricant, jamais activé ni utilisé. C'est le choix idéal pour les clients qui veulent un smartphone neuf avec garantie constructeur.

Chaque fiche produit affiche le prix en FCFA, la capacité de stockage, l'état neuf scellé et la disponibilité en stock. Tekalis livre à Dakar en 24 à 48 h et propose le paiement à la livraison, Wave, Orange Money ou Free Money.

Vous pouvez choisir votre modèle selon le stockage, la taille d'écran et la marque directement sur la page. Avant de finaliser votre commande, notre équipe confirme la disponibilité réelle de l'article dans notre boutique de Dakar.

Retrouvez ici les smartphones neufs scellés pour un achat sécurisé au Sénégal, avec facture et accompagnement client.`,
    faqs: [
      {
        q: 'Qu’est-ce qu’un smartphone scellé ?',
        a: "Un smartphone scellé est un téléphone neuf, encore dans son emballage d'origine fabricant. Il n'a pas été utilisé ni activé avant l'achat.",
      },
      {
        q: 'Les smartphones scellés ont-ils une garantie ?',
        a: `${WARRANTY_CLAIM}. La durée et les conditions sont indiquées sur chaque fiche produit.`,
      },
      {
        q: 'Livrez-vous les smartphones scellés au Sénégal ?',
        a: `${SHIPPING_CLAIM}. ${PAYMENT_CLAIM}.`,
      },
    ],
  },

  ordinateurs: {
    title: 'Ordinateurs Portables Venant à Dakar - Prix en FCFA | Tekalis',
    description:
      'Ordinateurs portables venant à Dakar : HP, Dell, Lenovo et plus. PC d’occasion contrôlés, prix en FCFA, livraison 24-48h au Sénégal.',
    h1: 'Ordinateurs portables venant',
    intro: `Ordinateurs portables venant chez Tekalis, boutique située Fann, Rue 14 à Dakar. Ce rayon regroupe des PC portables d'occasion contrôlés avant mise en vente, adaptés au bureau, aux études, au télétravail et à un usage professionnel.

Chaque fiche indique le processeur, la mémoire vive, le stockage, l'état du produit, le prix en FCFA et le stock disponible. Les ordinateurs venant offrent un excellent rapport qualité-prix pour équiper une équipe, un étudiant ou un entrepreneur au Sénégal.

Ces machines conviennent à la bureautique, à la navigation web et aux logiciels de gestion courants. Pour bien comparer les offres, regardez le type de disque, la quantité de mémoire et la taille de la dalle affichés sur chaque page produit.

Pour un ordinateur neuf sous emballage, consultez aussi la catégorie Laptops scellés.`,
    faqs: [
      {
        q: 'Un ordinateur venant est-il fiable ?',
        a: "Les ordinateurs venant proposés par Tekalis sont contrôlés avant mise en vente. La fiche produit précise les caractéristiques, l'état et le prix pour vous aider à choisir en toute transparence.",
      },
      {
        q: 'Quelle différence entre ordinateur venant et laptop scellé ?',
        a: "Un ordinateur venant est un appareil d'occasion contrôlé. Un laptop scellé est un ordinateur neuf, sous emballage d'origine, jamais utilisé.",
      },
      {
        q: 'Livrez-vous les ordinateurs venant à Dakar ?',
        a: `${SHIPPING_CLAIM}. ${PAYMENT_CLAIM}.`,
      },
    ],
  },

  laptops: {
    title: 'Laptops Scellés Neufs à Dakar - MacBook, HP, Dell | Tekalis',
    description:
      'Laptops scellés neufs à Dakar : MacBook, HP, Dell, Lenovo et Asus. PC portables neufs sous emballage, prix FCFA, livraison 24-48h au Sénégal.',
    h1: 'Laptops scellés',
    intro: `Laptops scellés neufs chez Tekalis à Dakar. Ce rayon regroupe des ordinateurs portables neufs, sous emballage d'origine, pour les professionnels, étudiants, créateurs et entreprises au Sénégal.

Vous y trouverez des modèles MacBook, HP, Dell, Lenovo ou Asus selon les arrivages, avec leurs caractéristiques détaillées : processeur, RAM, stockage, écran et système. Chaque fiche indique le prix en FCFA, la disponibilité en stock et l'état neuf scellé.

Un ordinateur portable neuf vous évite les traces d'usure et s'accompagne d'une garantie constructeur dont la durée figure sur la fiche. Les tailles d'écran, les options de stockage et les capacités de batterie varient d'une référence à l'autre selon l'arrivage.

Pour un ordinateur portable d'occasion contrôlé à prix réduit, consultez la catégorie Ordinateurs portables venant.`,
    faqs: [
      {
        q: 'Qu’est-ce qu’un laptop scellé ?',
        a: "Un laptop scellé est un ordinateur portable neuf, encore dans son emballage d'origine fabricant, non utilisé et non activé.",
      },
      {
        q: 'Les laptops scellés sont-ils garantis ?',
        a: `${WARRANTY_CLAIM}. Les conditions de garantie sont précisées sur chaque fiche produit.`,
      },
      {
        q: 'Livrez-vous les laptops scellés à Dakar ?',
        a: `${SHIPPING_CLAIM}. ${PAYMENT_CLAIM}.`,
      },
    ],
  },

  'pc-bureau': {
    title: 'PC de bureau à Dakar - Tout-en-un, tours et écrans | Tekalis',
    description:
      'PC de bureau à Dakar : tours, mini PC, tout-en-un HP, Lenovo, Dell et iMac, ainsi que moniteurs Full HD. Prix en FCFA, livraison 24-48h au Sénégal.',
    h1: 'PC de bureau',
    intro: `PC de bureau à Dakar chez Tekalis, boutique d'informatique et d'électronique située Fann, Rue 14. Ce rayon s'adresse aux bureaux, aux entreprises, aux étudiants et aux familles qui cherchent un poste fixe complet plutôt qu'un ordinateur portable.

Vous y trouverez des ordinateurs tout-en-un qui intègrent l'écran et le boîtier dans un seul appareil, des tours de bureau et des mini PC signés HP, Lenovo, Dell et Apple, notamment les gammes ThinkCentre, IdeaCentre et OptiPlex selon les arrivages. Des écrans PC HP et Lenovo, en Full HD ou en version incurvée pour le jeu, complètent le rayon pour équiper ou renouveler un poste de travail.

Chaque fiche détaille le processeur, la mémoire vive, le stockage, la diagonale d'écran lorsqu'elle s'applique, le prix en FCFA et la disponibilité en stock. Pour une machine transportable, consultez aussi nos catégories d'ordinateurs portables et de laptops.`,
    faqs: [
      {
        q: 'Quel est l’intérêt d’un ordinateur tout-en-un ?',
        a: "Un tout-en-un réunit l'écran et les composants de l'ordinateur dans un seul boîtier. Il réduit l'encombrement sur le bureau et limite les câbles visibles.",
      },
      {
        q: 'Ces PC de bureau conviennent-ils à une utilisation bureautique ?',
        a: "Oui, la plupart des tours, mini PC et tout-en-un du rayon sont adaptés à la bureautique, aux logiciels de gestion et à la navigation web. Comparez le processeur, la mémoire vive et le stockage sur chaque fiche.",
      },
      {
        q: 'Livrez-vous les PC de bureau à Dakar ?',
        a: `${SHIPPING_CLAIM}. ${PAYMENT_CLAIM}.`,
      },
    ],
  },
audio: {
    title: 'Audio - Casques, enceintes et barres de son',
    description:
      'Casques, écouteurs, enceintes et barres de son au prix en FCFA à Dakar. JBL, Sony, LG, Lenovo : livraison 24 à 48 h au Sénégal.',
    h1: 'Audio : casques, enceintes et barres de son',
    intro: `L'audio chez Tekalis, boutique située Fann, Rue 14 à Dakar, se répartit entre trois usages : écouter de la musique seul, regarder un film, ou sonoriser un salon.

Ce rayon regroupe les enceintes portables et les barres de son JBL, dont l'enceinte JBL Charge 5 40 W et la barre JBL Cinema SB170 avec caisson de graves, ainsi que la barre de son LG SQC2 300 W Bluetooth. S'y ajoutent les casques et écouteurs Sony, les écouteurs Oraimo, les casques Lenovo et les écouteurs Anker.

Chaque fiche indique la puissance en watts quand elle existe, l'autonomie de la batterie et les fonctions annoncées par le fabricant. Le prix est affiché en FCFA et la livraison se fait à Dakar en 24 à 48 h.`,
    faqs: [
      {
        q: 'Quelle différence entre une enceinte portable et une barre de son ?',
        a: "L'enceinte portable se transporte et fonctionne souvent sur batterie ; la barre de son est fixée sous un téléviseur et se branche au secteur. Choisissez selon l'usage.",
      },
      {
        q: 'Livrez-vous le matériel audio partout au Sénégal ?',
        a: `${SHIPPING_CLAIM}.`,
      },
    ],
  },

  tv: {
    title: 'Smart TV et télévisions - Prix en FCFA à Dakar',
    description:
      'Smart TV Hisense, Samsung, LG et TCL de 43 à 50 pouces au prix en FCFA à Dakar. Écrans 4K UHD, livraison 24 à 48 h au Sénégal.',
    h1: 'Télévisions et Smart TV',
    intro: `Choisir une télévision, c'est d'abord choisir une diagonale et une définition. Ce rayon regroupe les Smart TV de 43 à 50 pouces disponibles au showroom de Tekalis, à Fann, Rue 14 à Dakar.

On y trouve la Smart TV LG 50 pouces 4K UHD NanoCell, la Smart TV Samsung 43 pouces 4K UHD Crystal CU7000 et plusieurs modèles Hisense en 4K UHD Smart HDR, complétés par des références Westpool, TCL et Innova. Le NanoCell est une technologie d'image liée à la marque LG ; le Crystal est la dénomination propre à Samsung. Le nom de chaque modèle indique la diagonale et la résolution.

La fiche précise la diagonale, la définition et les fonctions, le prix est affiché en FCFA, et la livraison se fait en 24 à 48 h à Dakar.`,
    faqs: [
      {
        q: 'Quelle taille d\'écran choisir pour un salon ?',
        a: "Pour un salon, on retient généralement 43 à 50 pouces. Pour une chambre, 32 pouces suffisent. La diagonale exacte figure sur la fiche de chaque modèle.",
      },
      {
        q: 'Livrez-vous les télévisions à Dakar ?',
        a: `${SHIPPING_CLAIM}.`,
      },
    ],
  },

  ventilation: {
    title: 'Ventilateurs et rafraîchisseurs d\'air',
    description:
      'Ventilateurs et rafraîchisseurs d\'air au prix en FCFA à Dakar. Binatone, Midea, Westpool, Sayona : livraison 24 à 48 h au Sénégal.',
    h1: 'Ventilateurs et rafraîchisseurs d\'air',
    intro: `La chaleur à Dakar concerne toute l'année, pas seulement la saison sèche. Ce rayon regroupe les deux familles d'appareils qui y répondent : les ventilateurs, qui déplacent l'air, et les rafraîchisseurs d'air, qui le refroidissent et l'humidifient.

Les ventilateurs de tour Binatone, Sayona et Smart Technology occupent une grande partie du rayon, avec le ventilateur tour Smart Technology silencieux comme modèle de référence. Les rafraîchisseurs d'air incluent le Midea 10 L avec télécommande et le Westpool 8 L, qui se déplacent d'une pièce à l'autre.

Les fiches indiquent la puissance, la capacité en litres pour les rafraîchisseurs et les accessoires fournis. Le prix est en FCFA, la livraison à Dakar en 24 à 48 h.`,
    faqs: [
      {
        q: 'Ventilateur ou rafraîchisseur d\'air : lequel choisir ?',
        a: "Le ventilateur déplace l'air et consomme peu ; le rafraîchisseur abaisse la température perçue de quelques degrés et humidifie l'air. Dans un climat très humide, le rafraîchisseur apporte peu de confort ; dans un climat sec, il aide davantage.",
      },
      {
        q: 'Livrez-vous les ventilateurs partout au Sénégal ?',
        a: `${SHIPPING_CLAIM}.`,
      },
    ],
  },
climatisation: {
    title: 'Climatiseurs split et inverter - Prix en FCFA',
    description:
      'Climatiseurs split Hisense, LG, Samsung, TCL et Midea au prix en FCFA à Dakar. 12000 BTU inverter, livraison 24 à 48 h au Sénégal.',
    h1: 'Climatiseurs et climatisation',
    intro: `Un climatiseur se choisit par sa puissance, exprimée en BTU, qui doit correspondre à la surface à rafraîchir. Ce rayon regroupe les modèles split 12000 BTU en circulation d'air ou en inverter, proposés chez Tekalis à Fann, Rue 14 à Dakar.

On y trouve le split LG 12000 BTU Dual Inverter, le split Samsung 12000 BTU Inverter, le split Midea 12000 BTU Inverter R32 et des références Hisense, ainsi que des modèles Westpool, TCL et Roch. Un appareil enverter fait tourner son compresseur à vitesse variable, ce qui réduit la consommation et le bruit par rapport à un modèle standard ; la lettre R32 désigne le fluide employed.

Chaque fiche indique la puissance en BTU, la technologie et le fluide. Le prix est en FCFA.`,
    faqs: [
      {
        q: 'Quelle différence entre un split standard et un split inverter ?',
        a: "Le modèle inverter ajuste sa puissance en continu, ce qui évite les démarrages et arrêts répétés, réduit le bruit et la consommation. Le modèle standard fonctionne à puissance constante.",
      },
      {
        q: 'Assurez-vous l\'installation du climatiseur ?',
        a: "L'installation peut être assurée à Dakar et en banlieue. Contactez le showroom avant de commander pour connaître le délai et le tarif de pose.",
      },
    ],
  },

  electromenager: {
    title: 'Électroménager - Réfrigérateurs et machines',
    description:
      'Réfrigérateurs, machines à laver, micro-ondes et air fryer au prix en FCFA à Dakar. Samsung, LG, Roch, Westpool, Moulinex : livraison 24-48h.',
    h1: 'Électroménager',
    intro: `Réfrigérateurs, machines à laver, congélateurs, fours et appareils de cuisson : ce rayon regroupe l'équipement qui structure une maison. Les produits sont vendus chez Tekalis, boutique de Fann, Rue 14 à Dakar.

On y trouve le réfrigérateur combiné Samsung 260 L No Frost, la machine à laver hublot LG 8 kg Inverter Direct Drive et la machine à laver automatique hublot Roch 7 kg, complétés par des références Westpool, Smart Technology, Moulinex, Hisense et LG. La capacité en litres pour un réfrigérateur, et en kilogrammes pour un lave-linge, figure dans le nom du produit : ce sont les deux chiffres à comparer en premier.

Les fiches indiquent le prix en FCFA et le stock. La livraison à Dakar se fait en 24 à 48 h.`,
    faqs: [
      {
        q: 'Qu\'est-ce que la fonction No Frost sur un réfrigérateur ?',
        a: "Un réfrigérateur No Frost refroidit par circulation d'air, sans givre sur les parois. Il n'a pas besoin d'être dégrivé et la conservation des aliments est plus régulière.",
      },
      {
        q: 'L\'électroménager est-il livré à Dakar ?',
        a: `${SHIPPING_CLAIM}. L'installation des appareils volumineux peut être assurée à Dakar et en banlieue : contactez-nous avant de commander.`,
      },
    ],
  },

  'energie-solaire': {
    title: 'Énergie solaire - Panneaux, batteries, onduleurs',
    description:
      'Onduleurs hybrides MPPT, batteries gel 12V et panneaux solaires au prix en FCFA à Dakar. Felicity, Must, Ritar, Jinko : livraison 24-48h.',
    h1: 'Énergie solaire',
    intro: `L'énergie solaire est devenue l'alternative au groupe électrogène à Dakar. Ce rayon regroupe les trois familles d'appareils qui composent une installation : les panneaux, les batteries de stockage et l'onduleur qui convertit le courant.

On y trouve l'onduleur hybride solaire 5 kW 48 V MPPT et l'onduleur hybride solaire 3 kW 24 V MPPT, la batterie solaire gel 12 V 200 Ah C10, ainsi que des références Felicity Solar, Must, Suer, Ritar et les panneaux Jinko Solar. La puissance de l'onduleur, la tension de la batterie et la tension MPPT doivent rester cohérentes entre elles : le dimensionnement se fait en fonction de la consommation réelle du logement.

Le prix est affiché en FCFA. ${SHIPPING_CLAIM}.`,
    faqs: [
      {
        q: 'Comment choisir la batterie d\'une installation solaire ?',
        a: "La capacité doit correspondre à la puissance de l'onduleur et à l'autonomie souhaitée : une batterie 12 V 200 Ah stocke environ 2,4 kWh dans des conditions correctes. Faites valider le dimensionnement par un conseiller.",
      },
      {
        q: 'Que signifie MPPT sur un onduleur ?',
        a: "MPPT est un régulateur de charge qui extrait le maximum de puissance des panneaux, y compris quand leur intensité varie avec l'ensoleillement. Il améliore le rendement de la production photovoltaïque.",
      },
    ],
  },
gaming: {
    title: 'Gaming - PC gamers, manettes et écrans',
    description:
      'PC portable gamer, manettes PS5 et écrans 144 Hz au prix en FCFA à Dakar. HP Victus, Samsung Odyssey, Redragon : livraison 24-48h.',
    h1: 'Gaming',
    intro: `Une configuration de jeu se construit par étapes : la machine, l'écran, puis les périphériques. Ce rayon regroupe les ensembles gamer vendus chez Tekalis à Fann, Rue 14 à Dakar.

On y trouve le PC portable gamer HP Victus 15 Core i5 avec carte graphique GTX 1650, l'écran PC gamer incurvé Samsung Odyssey G3 de 24 pouces en 144 Hz, et la manette officielle PS5 DualSense Wireless, ainsi que les références Redragon pour le clavier et la souris. La marque Microsoft figure également au rayon pour ses manettes.

Le taux de rafraîchissement de 144 Hz de l'Odyssey et le 144 Hz de la mention désignent la fluidité de l'image affichée. Chaque fiche indique le prix en FCFA et le stock réel.`,
    faqs: [
      {
        q: 'Quelle différence entre un écran 60 Hz et un écran 144 Hz ?',
        a: "144 Hz affiche jusqu'à 144 images par seconde au lieu de 60, ce qui rend les mouvements plus fluides. L'intérêt est réel dans les jeux, peu dans la bureautique.",
      },
      {
        q: 'Pouvez-vous adviser une configuration de jeu ?',
        a: "Oui, venez au showroom de Fann, Rue 14 à Dakar, ou contactez-nous par téléphone et WhatsApp : nous vous aidons à choisir selon votre budget et vos jeux.",
      },
    ],
  },

  informatique: {
    title: 'Informatique - Écrans, stockage et imprimantes',
    description:
      'Écrans PC, SSD externes, onduleurs et imprimantes au prix en FCFA à Dakar. HP, SanDisk, Logitech, Epson, APC : livraison 24-48h au Sénégal.',
    h1: 'Informatique',
    intro: `Écrans, stockage, protection électrique et impression : ce rayon couvre tout ce qui complète un ordinateur portable ou un poste fixe chez Tekalis, boutique de Fann, Rue 14 à Dakar.

On y trouve l'écran PC HP P22h G4 de 21,5 pouces Full HD avec réglage ergonomique, le SSD externe portable SanDisk Extreme 500 Go USB-C, l'onduleur APC Back-UPS 650 VA 230 V et des références Logitech, Toshiba, Epson et Havit. L'onduleur protège la machine contre les coupures de courant, ce qui est un point important à Dakar.

La fiche indique la taille, la résolution, la capacité ou la puissance, selon l'équipement. Le prix est affiché en FCFA et la livraison à Dakar se fait en 24 à 48 h.`,
    faqs: [
      {
        q: 'Pourquoi utiliser un onduleur avec un ordinateur ?',
        a: "Un onduleur fournit quelques minutes d'autonomie lors d'une coupure et protège contre les surtensions. Il évite la perte de données et l'endommagement de la machine.",
      },
      {
        q: 'Livrez-vous le matériel informatique au Sénégal ?',
        a: `${SHIPPING_CLAIM}.`,
      },
    ],
  },

  reseau: {
    title: 'Réseau - Routeurs, Wi-Fi mesh et switchs',
    description:
      'Routeurs Wi-Fi 6, kits mesh et switchs TP-Link au prix en FCFA à Dakar. Réseau et connectivité, livraison 24 à 48 h au Sénégal.',
    h1: 'Réseau et connectivité',
    intro: `Un Wi-Fi lent vient le plus souvent du routeur et de sa position, pas de l'opérateur. Ce rayon regroupe les équipements réseau de Tekalis, boutique située Fann, Rue 14 à Dakar.

L'essentiel du catalogue est signé TP-Link, avec notamment le routeur Wi-Fi 6 Archer AX12 Gigabit, le système Wi-Fi mesh Deco E4 en pack de 2 et le switch Gigabit 16 ports 10/100/1000 Mbps, auxquels s'ajoute une référence ZTE. Le Deco E4 est la solution adaptée quand la box ne couvre pas l'ensemble du logement ; un routeur seul suffit pour un petit appartement. Le mot gigabit désigne le débit du lien, pas celle d'Internet.

Les prix sont en FCFA et la livraison à Dakar se fait en 24 à 48 h.`,
    faqs: [
      {
        q: 'Routeur ou kit mesh : que choisir ?',
        a: "Un routeur couvre un petit logement sans obstacle. Un kit mesh est préférable dans une maison sur plusieurs niveaux ou avec des murs épais, car il supprime les zones sans couverture.",
      },
      {
        q: 'Livrez-vous les équipements réseau partout au Sénégal ?',
        a: `${SHIPPING_CLAIM}.`,
      },
    ],
  },
accessoires: {
    title: 'Accessoires téléphone et informatique',
    description:
      'Chargeurs, power banks, câbles USB-C et clés USB au prix en FCFA à Dakar. Apple, Samsung, HP, Anker, SanDisk : livraison 24-48h.',
    h1: 'Accessoires et périphériques',
    intro: `Un accessoire à 5 000 FCFA peut prolonger de deux ans l'usage d'un téléphone ou d'un portable. Ce rayon regroupe chez Tekalis, boutique de Fann, Rue 14 à Dakar, les chargeurs, les batteries externes, les câbles, les coques et le stockage.

On y trouve le chargeur rapide Apple 20 W Type-C, le chargeur Samsung Super Fast Charging 25 W, les chargeurs HP USB-C 65 W, le power bank Anker 20 000 mAh, la clé USB 3.0 SanDisk Ultra 64 Go et un disque dur externe SSD 512 Go USB-C. Les câbles USB-C vers USB-C 60 W et USB-C vers Lightning, le hub USB-C 7-en-1 et la coque antichoc compatible MagSafe iPhone complètent l'ensemble.

La fiche indique la puissance, la capacité ou la connectique. Les prix sont en FCFA.`,
    faqs: [
      {
        q: 'Comment choisir le bon chargeur pour mon téléphone ?',
        a: "Choisissez la puissance et le connectique indiqués par le fabricant de votre appareil : USB-C pour la plupart des modèles récents, Lightning pour les iPhone Plus anciens. Un chargeur plus puissant que celui d'origine peut endommager la batterie ; un chargeur moins puissant recharge simplement plus lentement.",
      },
      {
        q: 'Puis-je retourner un accessoire ?',
        a: `${RETURNS_CLAIM}. Consultez la page retours pour les modalités exactes.`,
      },
    ],
  },

  divertissement: {
    title: 'Photo, vidéo et multimédia à Dakar - Prix en FCFA | Tekalis',
    description:
      'Appareils photo et vidéo Insta360, Canon, DJI, webcams Logitech, boîtiers streaming Apple TV et vidéoprojecteurs à Dakar. Prix en FCFA, livraison 24-48h.',
    h1: 'Photo, vidéo et multimédia',
    intro: `Photo, vidéo et multimédia chez Tekalis, boutique située Fann, Rue 14 à Dakar. Ce rayon réunit le matériel d'image, les équipements de visioconférence et les appareils de diffusion sur écran pour la maison comme pour les réunions professionnelles.

Côté photo et vidéo, on trouve des caméras 360 degrés et d'action Insta360 X4, Insta360 Ace Pro et Insta360 GO 3, des appareils reflex Canon EOS, ainsi que des stabilisateurs et trépieds DJI Osmo, Zhiyun, Earldom et WIWU. Pour les appels vidéo et les salles de réunion, le rayon propose des webcams et systèmes de visioconférence Logitech et Insta360.

Côté multimédia, retrouvez les boîtiers de streaming Apple TV 4K, Google Chromecast avec Google TV HD et Amazon Fire TV Stick Lite, le boîtier Xiaomi Mi Box S, les vidéoprojecteurs Wanbo T2 Max et Xiaomi Smart Projector 2, ainsi que des casques de réalité virtuelle. Chaque fiche détaille les caractéristiques, le stock et le prix en FCFA.`,
    faqs: [
      {
        q: 'Que regroupe le rayon Photo, vidéo et multimédia ?',
        a: "Il réunit les caméras photo et vidéo, les stabilisateurs et trépieds, les webcams et matériel de visioconférence, ainsi que les boîtiers de streaming, vidéoprojecteurs et casques de réalité virtuelle.",
      },
      {
        q: 'Streaming ou vidéoprojecteur : que choisir ?',
        a: "Le boîtier de streaming transforme un téléviseur en écran connecté. Le vidéoprojecteur agrandit l'image sur un mur ou un écran, ce qui convient à une pièce sombre ou à une grande famille. Les deux peuvent se combiner.",
      },
      {
        q: 'Livrez-vous ces appareils partout au Sénégal ?',
        a: `${SHIPPING_CLAIM}.`,
      },
    ],
  },

  mobilite: {
    title: 'Trottinettes et vélos électriques',
    description:
      'Trottinettes électriques Segway et Xiaomi, vélos électriques et casques au prix en FCFA à Dakar. Ninebot, Fiido : livraison 24-48h au Sénégal.',
    h1: 'Mobilité électrique',
    intro: `Les déplacements courts à Dakar se font de plus en plus en trottinette ou en vélo électrique. Ce rayon regroupe les modèles vendus chez Tekalis à Fann, Rue 14 à Dakar.

On y trouve la trottinette électrique Segway Ninebot F20D 300 W, la trottinette Ninebot Segway E2 Plus, deux modèles Xiaomi — la Xiaomi Scooter 4 Go et la Mi Electric Scooter 3 Lite — ainsi qu'un vélo à assistance électrique pliable 250 W Fiido. La puissance du moteur est indiquée en watts : 300 W correspond à un usage quotidien en ville. Une trottinette électrique pour enfant et adolescent 120 W complète l'ensemble pour les plus jeunes.

S'y ajoutent les accessoires associés : casque de protection urbain LED, sac à dos mobilité, support smartphone et mini compresseur à air Xiaomi.`,
    faqs: [
      {
        q: 'Faut-il un casque pour une trottinette électrique ?',
        a: "Oui, le port du casque est obligatoire et indispensable. Un modèle réglable, léger et certifié, est disponible au rayon avec la trottinette.",
      },
      {
        q: 'Livrez-vous les trottinettes électriques partout au Sénégal ?',
        a: `${SHIPPING_CLAIM}. Ces articles sont volumineux : contactez-nous pour connaître le tarif de livraison à votre quartier.`,
      },
    ],
  },

  tablettes: {
    title: 'Tablettes Venant à Dakar - iPad et tablettes Android | Tekalis',
    description:
      'Tablettes venant à Dakar : iPad, Samsung Galaxy Tab, Lenovo et Android. Tablettes d’occasion contrôlées, prix FCFA, livraison 24-48h au Sénégal.',
    h1: 'Tablettes venant',
    intro: `Tablettes venant chez Tekalis à Dakar. Ce rayon regroupe des tablettes d'occasion contrôlées avant mise en vente, idéales pour les cours, la lecture, le streaming, le travail léger ou un usage familial.

Vous y trouverez selon les arrivages des iPad, Samsung Galaxy Tab, Lenovo ou autres tablettes Android. Chaque fiche indique la taille d'écran, le stockage, l'état, le prix en FCFA et la disponibilité.

Le choix dépend surtout de votre usage quotidien : lecture de documents, applications scolaires, visioconférence ou navigation internet. La capacité de stockage se mesure en gigaoctets et la mémoire vive influence la fluidité lorsque vous ouvrez plusieurs applications en même temps. Les fiches précisent également la connectivité Wi-Fi ou 4G lorsque cette information est disponible.

Pour une tablette neuve sous emballage, consultez la catégorie Tablettes scellées.`,
    faqs: [
      {
        q: 'Une tablette venant est-elle testée avant vente ?',
        a: "Les tablettes venant proposées par Tekalis sont contrôlées avant mise en vente. La fiche produit indique le modèle, l'état et les caractéristiques disponibles.",
      },
      {
        q: 'Quelle différence entre tablette venant et tablette scellée ?',
        a: "Une tablette venant est un appareil d'occasion contrôlé. Une tablette scellée est une tablette neuve, sous emballage d'origine.",
      },
      {
        q: 'Livrez-vous les tablettes venant au Sénégal ?',
        a: `${SHIPPING_CLAIM}. ${PAYMENT_CLAIM}.`,
      },
    ],
  },

  'tablettes-scelles': {
    title: 'Tablettes Scellées Neuves à Dakar - iPad, Samsung | Tekalis',
    description:
      'Tablettes scellées neuves à Dakar : iPad, Samsung Galaxy Tab, Lenovo, Xiaomi. Prix FCFA, garantie constructeur, livraison 24-48h au Sénégal.',
    h1: 'Tablettes scellées',
    intro: `Tablettes scellées neuves chez Tekalis à Dakar. Une tablette scellée est un appareil neuf, sous emballage d'origine fabricant, jamais utilisé. Ce rayon est pensé pour les clients qui veulent une tablette neuve avec garantie et achat sécurisé.

Retrouvez des tablettes Apple iPad, Samsung Galaxy Tab, Lenovo, Xiaomi ou autres modèles Android selon le stock. Chaque fiche affiche le prix en FCFA, la taille d'écran, le stockage, l'état neuf scellé et la disponibilité.

Ces appareils conviennent aussi bien aux étudiants qu'aux professionnels qui souhaitent consulter leurs documents et assister à des réunions en ligne. Le chargeur et les accessoires inclus dans le carton dépendent du fabricant et sont précisés lorsque l'information est connue.

Tekalis livre les tablettes scellées à Dakar et partout au Sénégal, avec facture et options de paiement locales.`,
    faqs: [
      {
        q: 'Qu’est-ce qu’une tablette scellée ?',
        a: "Une tablette scellée est une tablette neuve, encore dans son emballage d'origine fabricant, jamais activée ni utilisée.",
      },
      {
        q: 'Les tablettes scellées sont-elles garanties ?',
        a: `${WARRANTY_CLAIM}. Vérifiez la durée de garantie indiquée sur la fiche produit.`,
      },
      {
        q: 'Livrez-vous les tablettes scellées à Dakar ?',
        a: `${SHIPPING_CLAIM}. ${PAYMENT_CLAIM}.`,
      },
    ],
  },

  securite: {
    title: 'Sécurité à Dakar - Caméras, alarmes et vidéosurveillance | Tekalis',
    description:
      'Sécurité à Dakar : caméras de surveillance Hikvision, IMOU, Ezviz, kits d’alarme, interphones vidéo et enregistreurs NVR/DVR. Prix en FCFA.',
    h1: 'Sécurité',
    intro: `Sécurité et vidéosurveillance à Dakar chez Tekalis, boutique située Fann, Rue 14. Ce rayon regroupe le matériel de protection pour les maisons, les commerces, les bureaux et les entrepôts, avec un large choix de références Hikvision ainsi que des modèles IMOU, Ezviz, Fosvision et Tenda.

Le catalogue comprend des caméras de surveillance dôme, bullet ou rotatives pour l'intérieur et l'extérieur, certaines compatibles Wi-Fi, d'autres alimentées par panneau solaire avec carte 4G. On y trouve aussi des kits d'alarme sans fil, des détecteurs de mouvement, des détecteurs de fumée, des contacts magnétiques et des sirènes ou claviers associés.

Pour la supervision et l'accès, le rayon propose des enregistreurs NVR et DVR Hikvision, des kits d'interphone vidéo adaptés aux villas et immeubles, ainsi que des accessoires de contrôle d'accès et de câblage comme les alimentations 12 V et les connecteurs. Chaque fiche précise le prix en FCFA et le stock disponible.`,
    faqs: [
      {
        q: 'Quelles marques de vidéosurveillance sont proposées ?',
        a: "Le rayon est dominé par Hikvision, complété par des références IMOU, Ezviz, Fosvision et quelques accessoires réseau Tenda selon le stock.",
      },
      {
        q: 'Comment choisir entre un kit d’alarme et des caméras ?',
        a: "Le kit d'alarme signale une intrusion ou une ouverture de porte, tandis que les caméras assurent la visualisation et l'enregistrement des images. Les deux équipements peuvent se combiner.",
      },
      {
        q: 'Livrez-vous le matériel de sécurité à Dakar ?',
        a: `${SHIPPING_CLAIM}. ${PAYMENT_CLAIM}.`,
      },
    ],
  },

  consommables: {
    title: 'Consommables à Dakar - Toners, cartouches et papier A4 | Tekalis',
    description:
      'Consommables à Dakar : cartouches de toner HP, Canon, encre Epson EcoTank, papier A4, étiquettes et rubans. Prix en FCFA, livraison 24-48h.',
    h1: 'Consommables',
    intro: `Consommables d'impression et de bureau à Dakar chez Tekalis, situé Fann, Rue 14. Ce rayon rassemble les fournitures nécessaires pour faire fonctionner vos imprimantes au quotidien, que vous équipiez un bureau à domicile, une administration ou une entreprise.

La sélection comprend des cartouches de toner laser originales et compatibles pour les marques HP et Canon, avec des références courantes comme les modèles 12A, 05A, 117A et C-EXV. Vous trouverez également des cartouches d'encre et des bouteilles d'encre Epson EcoTank pour les imprimantes jet d'encre, ainsi que des références compatibles No.One selon les machines.

Pour le papier et l'étiquetage, le rayon propose du papier A4 en cartons de plusieurs rames, des étiquettes autocollantes, des rubans d'impression pour imprimantes d'étiquettes DYMO et des rubans pour cartes Evolis. Pensez à vérifier la référence exacte de votre cartouche sur l'emballage ou la fiche produit avant de commander : chaque page indique le prix en FCFA et la disponibilité en stock.`,
    faqs: [
      {
        q: 'Comment vérifier la compatibilité d’une cartouche de toner ?',
        a: "Repérez la référence inscrite sur votre cartouche actuelle ou dans le manuel de votre imprimante, puis comparez-la avec la référence indiquée sur la fiche produit.",
      },
      {
        q: 'Proposez-vous des cartouches compatibles en plus des originales ?',
        a: "Oui, le rayon mélange des cartouches dites originales et des versions compatibles ou High Copy. La mention figure dans le nom et la description du produit.",
      },
      {
        q: 'Livrez-vous les consommables au Sénégal ?',
        a: `${SHIPPING_CLAIM}. ${PAYMENT_CLAIM}.`,
      },
    ],
  },
};

/**
 * Repli pour une categorie sans contenu editorial : on ne fabrique pas de texte
 * quand meme. Le titre est construit a partir du nom de la categorie renvoye
 * par l'API, et l'introduction ne contient que des faits de boutique.
 */
export function buildFallbackCategoryContent(category) {
  const name = category?.name || 'Produits';
  return {
    title: `${name} - Prix en FCFA au Sénégal | Tekalis`,
    description: `${name} en vente à Dakar chez Tekalis, boutique d'électronique au Sénégal. Prix en FCFA et livraison à Dakar en 24 à 48 h.`,
    h1: name,
    intro: `${name} disponibles au showroom de Tekalis, situé Fann, Rue 14 à Dakar. Chaque fiche indique le prix en FCFA, le stock réel et les caractéristiques techniques du produit. ${SHIPPING_CLAIM}. ${PAYMENT_CLAIM}.`,
    faqs: [],
  };
}