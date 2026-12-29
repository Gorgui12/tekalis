"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ProductCard from "@/components/product/ProductCard";
import Pagination from "@/components/shared/Pagination";
import { FaFilter, FaThLarge, FaList, FaTruck, FaShieldAlt } from "react-icons/fa";
import { PRIX_GUIDES } from "@/lib/utils/prixGuides";
import useDebounce from "@/lib/hooks/useDebounce";

// ── Metadata SEO par catégorie ────────────────────────────────────────────────
const CATEGORY_SEO = {
  smartphones: {
    title: "Smartphones Venant à Dakar - iPhone & Samsung Prix FCFA",
    h1: "Smartphones venant",
    description: "Smartphones venant iPhone et Samsung à Dakar. Appareils d’occasion contrôlés, prix FCFA, livraison 24-48h au Sénégal.",
    descriptionLong: "Découvrez nos smartphones venant à Dakar : iPhone, Samsung Galaxy et autres modèles contrôlés avant mise en vente. Pour un appareil neuf sous emballage, consultez les smartphones scellés.",
    keywords: ["smartphone venant Dakar", "iPhone venant Dakar", "Samsung venant Sénégal", "téléphone occasion contrôlé Dakar"],
    faqs: [
      { q: "Que signifie un smartphone venant ?", a: "Un appareil d'occasion contrôlé avant mise en vente." },
      { q: "Différence avec un smartphone scellé ?", a: "Le venant est d'occasion contrôlé ; le scellé est neuf sous emballage d'origine." },
      { q: "Livrez-vous à Dakar ?", a: "Oui, livraison 24-48h à Dakar. Paiement à la livraison, Wave, Orange Money ou Free Money." },
    ],
  },
  "smartphones-scelles": {
    title: "Smartphones Scellés Neufs à Dakar - Prix FCFA | Tekalis",
    h1: "Smartphones scellés",
    description: "Smartphones scellés neufs à Dakar : iPhone, Samsung, Xiaomi. Neufs sous emballage, garantie, prix FCFA, livraison 24-48h.",
    descriptionLong: "Achetez un smartphone scellé neuf à Dakar. Appareil neuf sous emballage d'origine, jamais utilisé, avec garantie constructeur et livraison rapide au Sénégal.",
    keywords: ["smartphone scellé Dakar", "téléphone neuf scellé Sénégal", "iPhone scellé Dakar", "Samsung scellé Dakar"],
    faqs: [
      { q: "Qu’est-ce qu’un smartphone scellé ?", a: "Un téléphone neuf dans son emballage d'origine fabricant, jamais activé ni utilisé." },
      { q: "Les smartphones scellés sont-ils garantis ?", a: "Oui, garantie constructeur selon la fiche produit." },
      { q: "Livrez-vous au Sénégal ?", a: "Oui, livraison 24-48h à Dakar et paiement à la livraison, Wave ou Orange Money." },
    ],
  },
  ordinateurs: {
    title: "Ordinateurs Portables Venant à Dakar - Prix FCFA | Tekalis",
    h1: "Ordinateurs portables venant",
    description: "Ordinateurs portables venant à Dakar : HP, Dell, Lenovo. PC d’occasion contrôlés, prix FCFA, livraison 24-48h au Sénégal.",
    descriptionLong: "PC portables venant contrôlés avant vente pour études, télétravail et professionnels. Pour du neuf, consultez les laptops scellés.",
    keywords: ["ordinateur portable venant Dakar", "laptop occasion contrôlé Dakar", "PC portable pas cher Sénégal"],
    faqs: [
      { q: "Les ordinateurs venant sont-ils testés ?", a: "Oui, contrôlés avant mise en vente avec caractéristiques sur la fiche." },
      { q: "Différence avec un laptop scellé ?", a: "Le venant est d'occasion contrôlé ; le laptop scellé est neuf sous emballage d'origine." },
      { q: "Livrez-vous à Dakar ?", a: "Oui, livraison 24-48h à Dakar et partout au Sénégal." },
    ],
  },
  laptops: {
    title: "Laptops Scellés Neufs à Dakar - MacBook, HP, Dell | Tekalis",
    h1: "Laptops scellés",
    description: "Laptops scellés neufs à Dakar : MacBook, HP, Dell, Lenovo. Neufs sous emballage, prix FCFA, livraison Sénégal.",
    descriptionLong: "Laptops scellés neufs à Dakar : MacBook, HP, Dell, Lenovo selon stock. Neufs sous emballage d'origine, garantie et livraison rapide.",
    keywords: ["laptop scellé Dakar", "PC portable neuf Dakar", "MacBook scellé Sénégal"],
    faqs: [
      { q: "Qu’est-ce qu’un laptop scellé ?", a: "Un ordinateur portable neuf, sous emballage d'origine, jamais utilisé." },
      { q: "Garantie incluse ?", a: "Oui, garantie constructeur selon la fiche produit." },
      { q: "Livrez-vous au Sénégal ?", a: "Oui, livraison 24-48h à Dakar et 3-5 jours en régions." },
    ],
  },
  tablettes: {
    title: "Tablettes Venant à Dakar - iPad & Android Prix FCFA | Tekalis",
    h1: "Tablettes venant",
    description: "Tablettes venant à Dakar : iPad, Samsung, Lenovo. Tablettes d’occasion contrôlées, prix FCFA, livraison Sénégal.",
    descriptionLong: "Tablettes venant contrôlées à Dakar : iPad, Samsung Galaxy Tab, Lenovo et Android. Pour du neuf, consultez les tablettes scellées.",
    keywords: ["tablette venant Dakar", "iPad venant Dakar", "tablette occasion contrôlée Sénégal"],
    faqs: [
      { q: "Les tablettes venant sont-elles contrôlées ?", a: "Oui, contrôlées avant mise en vente avec état indiqué sur la fiche." },
      { q: "Existe-t-il des tablettes scellées ?", a: "Oui, voir la catégorie Tablettes scellées." },
      { q: "Livrez-vous à Dakar ?", a: "Oui, livraison 24-48h à Dakar." },
    ],
  },
  "tablettes-scelles": {
    title: "Tablettes Scellées Neuves à Dakar - iPad, Samsung | Tekalis",
    h1: "Tablettes scellées",
    description: "Tablettes scellées neuves à Dakar : iPad, Samsung, Lenovo, Xiaomi. Neuves sous emballage, prix FCFA, livraison Sénégal.",
    descriptionLong: "Tablettes scellées neuves à Dakar : iPad, Samsung Galaxy Tab, Lenovo, Xiaomi selon stock. Garantie constructeur et livraison rapide.",
    keywords: ["tablette scellée Dakar", "iPad scellé Dakar", "tablette neuve emballage Sénégal"],
    faqs: [
      { q: "Qu’est-ce qu’une tablette scellée ?", a: "Une tablette neuve sous emballage d'origine fabricant, jamais utilisée." },
      { q: "Garantie incluse ?", a: "Oui, garantie constructeur selon la fiche produit." },
      { q: "Livrez-vous au Sénégal ?", a: "Oui, livraison 24-48h à Dakar et partout au Sénégal." },
    ],
  },
  gaming: {
    title: "Gaming à Dakar — PC, Manettes & Accessoires | Tekalis",
    h1: "Gaming & Jeux Vidéo",
    description: "PC gaming, manettes de jeux vidéo et accessoires gaming à Dakar : consoles et setup complet pour gamers, livrés rapidement au Sénégal.",
    descriptionLong: "Le setup de vos rêves démarre ici : PC gaming performant, manettes pour tous les styles de jeu et accessoires gaming de qualité. Nos conseillers vous aident à composer votre configuration, avec livraison rapide dans toute la région de Dakar.",
    keywords: ["PC gaming Dakar", "manette jeux vidéo Dakar", "accessoires gaming Dakar"],
    faqs: [
      { q: "La PS5 est-elle disponible en stock ?", a: "Consultez notre stock en temps réel. Nous réapprovisionnons régulièrement." },
    ],
  },
  tv: {
    title: "Smart TV Dakar — Téléviseurs 4K Pas Chers | Sénégal",
    h1: "Téléviseurs & TV",
    description: "Télévisions pas chères et Smart TV 4K à Dakar, avec livraison rapide et installation au Sénégal. Le home cinéma maison devient simple.",
    descriptionLong: "De la petite Smart TV de chambre au grand écran du salon, chaque téléviseur est neuf, vérifié et livré avec soin à Dakar. Un large choix de tailles, du 32 au 85 pouces, au prix le plus juste du marché sénégalais.",
    keywords: ["Smart TV Dakar", "TV 4K prix Sénégal", "télévision pas cher Dakar", "home cinéma Dakar"],
    faqs: [
      { q: "Livrez-vous les grandes TV ?", a: "Oui, nous livrons tous les formats. Des équipes spécialisées s'occupent des très grandes dalles." },
    ],
  },
  electromenager: {
    title: "Électroménager Dakar — Réfrigérateurs & Machines à Laver",
    h1: "Électroménager",
    description: "Réfrigérateurs pas chers, machines à laver et électroménager de cuisine à Dakar. Gros et petit électroménager livrés et installés au Sénégal.",
    descriptionLong: "Équipez toute la maison sans vous déplacer : réfrigérateurs, machines à laver, fours et petit électroménager au meilleur prix à Dakar. Nous livrons et installons vos appareils dans toute la région, garantie incluse.",
    keywords: ["électroménager Dakar", "réfrigérateur pas cher Dakar", "machine à laver Dakar"],
    faqs: [],
  },
  climatiseurs: {
    title: "Climatiseur Dakar — Inverter au Meilleur Prix | Sénégal",
    h1: "Climatiseurs & Climatisation",
    description: "Climatiseur split ou inverter au bon prix à Dakar, livré et installé par nos techniciens au Sénégal. Rafraîchissez votre maison avec un climatiseur adapté.",
    descriptionLong: "Le climatiseur idéal existe pour chaque pièce : split inverter économe pour la chambre, gainable pour le salon. Nous livrons, installons et entretenons votre climatisation à Dakar, avec un prix transparent et une garantie constructeur.",
    keywords: ["climatiseur Dakar", "climatiseur prix Sénégal"],
    faqs: [
      { q: "Proposez-vous l'installation ?", a: "Oui, nous proposons l'installation de vos climatiseurs à Dakar et banlieue par notre équipe." },
    ],
  },
  'energie-solaire': {
    title: "Énergie Solaire & Panneaux Solaires à Dakar | Tekalis Sénégal",
    h1: "Énergie Solaire",
    description: "Kits solaires, panneaux photovoltaïques et batteries pour maison au Sénégal. Solutions d'autonomie énergétique à Dakar. Installation professionnelle disponible. Prix compétitifs.",
    descriptionLong: "Avec le fort ensoleillement du Sénégal, l'énergie solaire est une solution pour réduire vos factures d'électricité. Tekalis propose des kits solaires pour particuliers et entreprises à Dakar : panneaux solaires, batteries et onduleurs. Installation professionnelle disponible.",
    keywords: ["panneau solaire Dakar", "kit solaire Sénégal", "énergie solaire maison Dakar", "prix panneau solaire Sénégal"],
    faqs: [
      { q: "Quelle capacité solaire pour une maison ?", a: "La capacité dépend de vos appareils et de votre consommation. Contactez-nous pour un devis personnalisé." },
    ],
  },
  accessoires: {
    title: "Accessoires Téléphone Dakar — Chargeurs, Power Banks",
    h1: "Accessoires & Périphériques",
    description: "Coques, chargeurs rapides, power banks et montres connectées pour votre téléphone à Dakar. Tous les accessoires tech, livrés rapidement au Sénégal.",
    descriptionLong: "De la power bank de secours au chargeur rapide pour recharger en plein trajet, en passant par la montre connectée et les coques de protection, tout est disponible dans notre boutique en ligne. Livraison sous 24-48h à Dakar et paiement à la livraison.",
    keywords: ["accessoires téléphone Dakar", "chargeur rapide Dakar", "power bank Dakar", "montre connectée Dakar"],
    faqs: [],
  },
  audio: {
    title: "Casques & Écouteurs Audio Dakar — Bluetooth | Tekalis",
    h1: "Audio — Casques & Enceintes",
    description: "Écouteurs sans fil, casques Bluetooth et enceintes Bluetooth à Dakar pour un son de qualité au meilleur prix. Essai avant achat, garantie incluse.",
    descriptionLong: "Des écouteurs sans fil discrets aux casques confortables, en passant par les enceintes portables, nous avons le son qu'il vous faut. Équipements neufs, garantis et livrés rapidement à Dakar.",
    keywords: ["écouteurs sans fil Dakar", "casque Bluetooth Dakar", "enceinte Bluetooth Dakar"],
    faqs: [],
  },
};

// Fallback pour catégories non listées
const DEFAULT_SEO = (slug) => {
  const label = slug ? slug.replace(/-/g, ' ') : 'Produits';
  return {
    title: `${label} à Dakar | Tekalis Sénégal`,
    h1: label,
    description: `Achetez ${label} en ligne à Dakar avec livraison rapide au Sénégal. Garantie constructeur incluse. Tekalis — votre boutique tech de confiance.`,
    descriptionLong: `Découvrez notre sélection de ${label} disponibles à Dakar avec livraison rapide partout au Sénégal. Tekalis vous garantit des produits authentiques avec garantie constructeur et service après-vente disponible.`,
    keywords: [`${label} Dakar`, `${label} Sénégal`, `acheter ${label} Dakar`],
    faqs: [],
  };
};

// ── Composant principal ───────────────────────────────────────────────────────
const CategoryPage = ({
  products = [],
  slug: initialSlug,
  pagination,
  availableBrands = [],
  filters: serverFilters = {},
}) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const slug = initialSlug || null;
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState("grid");

  const minPriceParam = serverFilters.minPrice || "";
  const maxPriceParam = serverFilters.maxPrice || "";
  const brandParam = serverFilters.brand || "";
  const sortParam = serverFilters.sort || "newest";

  const [minPrice, setMinPrice] = useState(minPriceParam);
  const [maxPrice, setMaxPrice] = useState(maxPriceParam);
  const debouncedMinPrice = useDebounce(minPrice, 500);
  const debouncedMaxPrice = useDebounce(maxPrice, 500);
  const isFirstPriceEffect = useRef(true);

  const selectedBrands = useMemo(
    () => brandParam.split(",").map((b) => b.trim()).filter(Boolean),
    [brandParam]
  );

  const brandOptions = useMemo(
    () => [...new Set([...availableBrands, ...selectedBrands])].sort(),
    [availableBrands, selectedBrands]
  );

  useEffect(() => {
    setMinPrice(minPriceParam);
    setMaxPrice(maxPriceParam);
  }, [minPriceParam, maxPriceParam]);

  const buildUrl = useCallback(
    (overrides = {}) => {
      const merged = {
        page: pagination?.page || 1,
        sort: sortParam,
        minPrice: minPriceParam,
        maxPrice: maxPriceParam,
        brand: brandParam,
        ...overrides,
      };
      const params = new URLSearchParams();
      if (Number(merged.page) > 1) params.set("page", String(merged.page));
      if (merged.sort && merged.sort !== "newest") params.set("sort", merged.sort);
      if (merged.minPrice) params.set("minPrice", String(merged.minPrice));
      if (merged.maxPrice) params.set("maxPrice", String(merged.maxPrice));
      if (merged.brand) params.set("brand", merged.brand);

      const qs = params.toString();
      return `/category/${slug}${qs ? `?${qs}` : ""}`;
    },
    [slug, pagination?.page, sortParam, minPriceParam, maxPriceParam, brandParam]
  );

  const navigateTo = useCallback(
    (overrides, { replace = true, scroll = true } = {}) => {
      const next = overrides.page !== undefined ? overrides : { ...overrides, page: 1 };
      const url = buildUrl(next);
      startTransition(() => {
        if (replace) router.replace(url, { scroll });
        else router.push(url, { scroll });
      });
    },
    [buildUrl, router]
  );

  useEffect(() => {
    if (isFirstPriceEffect.current) {
      isFirstPriceEffect.current = false;
      return;
    }
    const nextMin = debouncedMinPrice || "";
    const nextMax = debouncedMaxPrice || "";
    if (nextMin !== minPriceParam || nextMax !== maxPriceParam) {
      navigateTo({ minPrice: nextMin, maxPrice: nextMax }, { replace: true, scroll: false });
    }
  }, [debouncedMinPrice, debouncedMaxPrice, minPriceParam, maxPriceParam, navigateTo]);

  const toggleBrand = (brand) => {
    const nextBrands = selectedBrands.includes(brand)
      ? selectedBrands.filter((b) => b !== brand)
      : [...selectedBrands, brand];
    navigateTo({ brand: nextBrands.join(",") }, { replace: true, scroll: false });
  };

  const resetFilters = () => {
    setMinPrice("");
    setMaxPrice("");
    navigateTo(
      { minPrice: "", maxPrice: "", brand: "", sort: "newest", page: 1 },
      { replace: true, scroll: false }
    );
  };

  const total = Number.isFinite(Number(pagination?.total)) ? Number(pagination.total) : products.length;
  const currentPage = Number(pagination?.page) || 1;
  const totalPages = Number(pagination?.pages) || 1;
  const hasActiveFilters = Boolean(minPrice || maxPrice || brandParam || sortParam !== "newest");

  return (
    <div className="bg-surface-50 dark:bg-surface-900 pb-8 pt-4">

      <div className="container mx-auto px-4">

        {/* ── HERO SEO (visible + indexable) ───────────────────────────── */}
        <div className="bg-white dark:bg-surface-800 rounded-2xl shadow-card p-6 md:p-8 mb-8 border border-surface-100 dark:border-surface-700">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <div>
              {/*
                Le H1 « <categorie> à Dakar » et l'introduction sont rendus
                serveur dans app/category/[slug]/page.jsx, présents dans le
                HTML brut. Ce bloc affiche le total de la catégorie (issu de
                la base entière, pas seulement de la page courante).
              */}
              <p className="text-sm text-surface-600 dark:text-surface-300">
                Produits disponibles dans cette catégorie
              </p>
            </div>
            <div className="flex items-center gap-2 bg-brand-50 px-4 py-2 rounded-xl shrink-0">
              <span className="text-2xl font-bold text-brand-600">{total.toLocaleString("fr-FR")}</span>
              <span className="text-surface-600 text-sm">produit{total > 1 ? 's' : ''}</span>
            </div>
          </div>

          {/* Badges de confiance — reinforcement du différenciateur */}
          <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-surface-100 dark:border-surface-700">
            <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 px-3 py-1.5 rounded-full">
              <FaTruck size={12} />
              <span>Livraison rapide Dakar</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-brand-700 bg-brand-50 px-3 py-1.5 rounded-full">
              <FaShieldAlt size={12} />
              <span>Garantie constructeur</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-purple-700 bg-purple-50 px-3 py-1.5 rounded-full">
              <span>Wave · Orange Money · Livraison</span>
            </div>
          </div>

          {/* Guides de prix — liens internes vers les pages ciblées "prix ... fcfa/dakar" */}
          {slug === "smartphones" && (
            <div className="mt-4 pt-4 border-t border-surface-100 dark:border-surface-700 flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-surface-900 dark:text-white">
                Guides de prix :
              </span>
              {PRIX_GUIDES.map((guide) => (
                <Link
                  key={guide.slug}
                  href={`/prix/${guide.slug}`}
                  className="text-xs text-brand-600 dark:text-brand-400 hover:underline font-semibold"
                >
                  {guide.h1}
                </Link>
              ))}
              <Link href="/prix" className="text-xs text-surface-600 dark:text-surface-300 hover:text-brand-600 font-semibold">
                Voir tout →
              </Link>
            </div>
          )}
        </div>

        <div className="flex flex-col lg:flex-row gap-6">

          {/* ── FILTRES SIDEBAR ───────────────────────────────────────── */}
          <aside className={`lg:w-60 flex-shrink-0 ${showFilters ? "block" : "hidden lg:block"}`}>
            <div className="bg-white dark:bg-surface-800 rounded-2xl shadow-card p-5 sticky top-24 border border-surface-100 dark:border-surface-700">
              <h2 className="text-base font-bold text-surface-900 dark:text-white mb-4">Filtres</h2>

              {/* Prix */}
              <div className="mb-5">
                <p className="text-sm font-semibold text-surface-700 dark:text-surface-200 mb-2">Prix (FCFA)</p>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="0"
                    placeholder="Min"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="w-full border border-surface-200 dark:border-surface-600 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Max"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="w-full border border-surface-200 dark:border-surface-600 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              {/* Marques */}
              {brandOptions.length > 0 && (
                <div className="mb-5">
                  <p className="text-sm font-semibold text-surface-700 dark:text-surface-200 mb-2">Marque</p>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {brandOptions.map((brand) => (
                      <label key={brand} className="flex items-center gap-2 cursor-pointer text-sm text-surface-700 dark:text-surface-200 hover:text-brand-600">
                        <input
                          type="checkbox"
                          checked={selectedBrands.includes(brand)}
                          onChange={() => toggleBrand(brand)}
                          className="rounded text-brand-500"
                        />
                        {brand}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Tri */}
              <div>
                <p className="text-sm font-semibold text-surface-700 dark:text-surface-200 mb-2">Trier par</p>
                <select
                  value={sortParam}
                  onChange={(e) => navigateTo({ sort: e.target.value }, { replace: true, scroll: false })}
                  className="w-full border border-surface-200 dark:border-surface-600 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="newest">Plus récents</option>
                  <option value="price-asc">Prix croissant</option>
                  <option value="price-desc">Prix décroissant</option>
                  <option value="rating">Mieux notés</option>
                  <option value="popular">Plus populaires</option>
                  <option value="name">Nom (A-Z)</option>
                </select>
              </div>

              {/* Reset */}
              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  className="mt-4 w-full text-sm text-red-600 hover:text-red-700 font-semibold"
                >
                  Réinitialiser les filtres
                </button>
              )}
            </div>
          </aside>

          {/* ── GRILLE PRODUITS ───────────────────────────────────────── */}
          <div className="flex-1">

            {/* Barre d'outils */}
            <div className="bg-white dark:bg-surface-800 rounded-2xl shadow-card p-4 mb-4 flex items-center justify-between border border-surface-100 dark:border-surface-700">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="lg:hidden bg-brand-500 text-white px-4 py-2 rounded-xl font-semibold text-sm flex items-center gap-2"
              >
                <FaFilter size={12} />
                Filtres
              </button>
              <p className="text-sm text-surface-600 dark:text-surface-300 hidden lg:block">
                <span className="font-semibold text-surface-900 dark:text-white">{total.toLocaleString("fr-FR")}</span> produit{total > 1 ? "s" : ""}
                {totalPages > 1 ? ` — Page ${currentPage} sur ${totalPages}` : ""}
              </p>
              <div className="flex gap-2 items-center">
                {isPending && (
                  <span className="text-xs text-brand-600 font-medium px-2">Mise à jour...</span>
                )}
                <button onClick={() => setViewMode("grid")} aria-label="Vue grille" className={`p-2 rounded ${viewMode === "grid" ? "bg-brand-500 text-white" : "text-surface-500 hover:bg-surface-100 dark:hover:bg-surface-700"}`}>
                  <FaThLarge size={14} />
                </button>
                <button onClick={() => setViewMode("list")} aria-label="Vue liste" className={`p-2 rounded ${viewMode === "list" ? "bg-brand-500 text-white" : "text-surface-500 hover:bg-surface-100 dark:hover:bg-surface-700"}`}>
                  <FaList size={14} />
                </button>
              </div>
            </div>

            {/* Produits */}
            {products.length === 0 ? (
              <div className="bg-white dark:bg-surface-800 rounded-2xl shadow-card p-12 text-center border border-surface-100 dark:border-surface-700">
                <div className="text-5xl mb-4">🔍</div>
                <h3 className="text-lg font-bold text-surface-900 dark:text-white mb-2">Aucun produit trouvé</h3>
                <p className="text-surface-600 dark:text-surface-300 mb-6">Essayez de modifier vos filtres ou <Link href="/products" className="text-brand-600 hover:underline">voir tous les produits</Link></p>
              </div>
            ) : (
              <div className={`transition-opacity ${isPending ? "opacity-60" : "opacity-100"} ${viewMode === "grid"
                ? "grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4"
                : "space-y-4"
              }`}>
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <div className="mt-8 flex justify-center">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={(page) => navigateTo({ page }, { replace: false, scroll: true })}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CategoryPage;
