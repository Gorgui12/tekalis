"use client";

/**
 * tekalis-seo/pages/CategoryPage.optimized.jsx
 * 
 * Remplace COMPLÈTEMENT :
 * tekalis-frontend/apps/client/src/pages/CategoryPage.jsx
 * 
 * Améliorations SEO :
 * - SEOHead dynamique par catégorie
 * - H1 visible avec mots-clés
 * - Description textuelle indexable par Google
 * - Breadcrumb Schema.org
 * - Données structurées par catégorie
 */

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { fetchProducts } from "@/store/slices/productSlice";
import ProductCard from "@/components/product/ProductCard";
import { Breadcrumb } from "@/components/seo/Breadcrumb";
import { FaFilter, FaThLarge, FaList, FaTruck, FaShieldAlt } from "react-icons/fa";
import { PRIX_GUIDES } from "@/lib/utils/prixGuides";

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

// ── Helper normalisation catégorie ────────────────────────────────────────────
const getCatName = (cat) => {
  if (!cat) return null;
  if (typeof cat === "string") return cat;
  if (typeof cat === "object") return cat.name || cat._id?.toString() || null;
  return String(cat);
};

// ── Composant principal ───────────────────────────────────────────────────────
const CategoryPage = ({ products: initialProducts = [], seo: initialSeo, slug: initialSlug }) => {
  // Compatibilité : le param peut s'appeler slug, category, categorySlug, etc.
  const params = useParams();
  const slug = initialSlug ?? params.slug ?? params.categoryName ?? params.category ?? params.categorySlug ?? params.id ?? null;
  const dispatch = useDispatch();
  const { allProducts: reduxItems, isLoading } = useSelector((state) => state.products);
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState("grid");
  const [filters, setFilters] = useState({
    minPrice: "",
    maxPrice: "",
    brands: [],
    sort: "newest",
  });

  const seo = initialSeo ?? CATEGORY_SEO[slug] ?? DEFAULT_SEO(slug);
  
  // Utiliser les produits SSR initiaux (déjà filtrés par le backend),
  // puis Redux si aucune donnée SSR n'est disponible.
  const usingServerData = initialProducts.length > 0;
  const items = usingServerData ? initialProducts : reduxItems;

  useEffect(() => {
    // Charger les produits via Redux pour les interactions client
    dispatch(fetchProducts());
  }, [dispatch]);

  // Filtrage des produits
  const filteredProducts = useMemo(() => {
    if (!items || !Array.isArray(items)) return [];
    let result = [...items];

    // Le filtre par slug n'est appliqué QUE si les produits viennent de
    // Redux (liste complète non filtrée). Les produits SSR sont déjà
    // filtrés côté serveur via GET /products?category=<id> : réappliquer
    // un filtre textuel (name.includes(slug)) casserait les catégories
    // dont le nom accentué ne contient pas le slug normalisé
    // (ex: "Électroménager" ne contient pas "electromenager").
    if (slug && !usingServerData) {
      result = result.filter((p) => {
        const categories = Array.isArray(p.category) ? p.category : p.category ? [p.category] : [];
        return categories.some((cat) => {
          const name = getCatName(cat);
          return name?.toLowerCase().includes(slug.toLowerCase());
        });
      });
    }

    if (filters.minPrice) result = result.filter((p) => p.price >= Number(filters.minPrice));
    if (filters.maxPrice) result = result.filter((p) => p.price <= Number(filters.maxPrice));
    if (filters.brands.length > 0) result = result.filter((p) => filters.brands.includes(p.brand));

    const sorted = [...result];
    switch (filters.sort) {
      case "price-asc": return sorted.sort((a, b) => a.price - b.price);
      case "price-desc": return sorted.sort((a, b) => b.price - a.price);
      case "rating": return sorted.sort((a, b) => (b.rating?.average || 0) - (a.rating?.average || 0));
      default: return sorted.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }
  }, [items, slug, filters, usingServerData]);

  // Marques disponibles
  const availableBrands = useMemo(() => {
    return [...new Set(filteredProducts.map((p) => p.brand).filter(Boolean))];
  }, [filteredProducts]);

  const toggleBrand = (brand) => {
    setFilters((prev) => ({
      ...prev,
      brands: prev.brands.includes(brand)
        ? prev.brands.filter((b) => b !== brand)
        : [...prev.brands, brand],
    }));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center mt-20">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-brand-500 mx-auto mb-4" />
          <p className="text-surface-600">Chargement des produits...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-50 py-8 mt-20">

      <div className="container mx-auto px-4">

        {/* ── BREADCRUMB ────────────────────────────────────────────────── */}
        <Breadcrumb
          items={[
            { name: 'Produits', path: '/products' },
            { name: seo.h1, path: `/category/${slug}` },
          ]}
        />

        {/* ── HERO SEO (visible + indexable) ───────────────────────────── */}
        <div className="bg-white dark:bg-surface-800 rounded-2xl shadow-card p-6 md:p-8 mb-8 border border-surface-100">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
<div>
              {/*
                Pas de titre ici : le H1 « <categorie> à Dakar » et
                l'introduction sont rendus serveur dans app/category/[slug]/page.jsx,
                donc presents dans le HTML brut. Ce bloc ne conserve que le
                compteur de produits, qui depend des filtres client.
              */}
            </div>
            <div className="flex items-center gap-2 bg-brand-50 px-4 py-2 rounded-xl shrink-0">
              <span className="text-2xl font-bold text-brand-600">{filteredProducts.length}</span>
              <span className="text-surface-600 text-sm">produit{filteredProducts.length > 1 ? 's' : ''}</span>
            </div>
          </div>

          {/* Badges de confiance — reinforcement du différenciateur */}
          <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-surface-100">
            <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 px-3 py-1.5 rounded-full">
              <FaTruck size={12} />
              <span>Livraison rapide Dakar</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-brand-700 bg-brand-50 px-3 py-1.5 rounded-full">
              <FaShieldAlt size={12} />
              <span>Garantie constructeur</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-purple-700 bg-purple-50 px-3 py-1.5 rounded-full">
              <span>💳</span>
              <span>Wave · Orange Money · Livraison</span>
            </div>
          </div>

          {/* Guides de prix — liens internes vers les pages ciblées "prix ... fcfa/dakar" */}
          {slug === "smartphones" && (
            <div className="mt-4 pt-4 border-t border-surface-100 flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-surface-900 dark:text-white">
                💰 Guides de prix :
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
            <div className="bg-white dark:bg-surface-800 rounded-2xl shadow-card p-5 sticky top-24 border border-surface-100">
              <h2 className="text-base font-bold text-surface-900 dark:text-white mb-4">Filtres</h2>

              {/* Prix */}
              <div className="mb-5">
                <p className="text-sm font-semibold text-surface-700 mb-2">Prix (FCFA)</p>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="Min"
                    value={filters.minPrice}
                    onChange={(e) => setFilters((p) => ({ ...p, minPrice: e.target.value }))}
                    className="w-full border border-surface-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <input
                    type="number"
                    placeholder="Max"
                    value={filters.maxPrice}
                    onChange={(e) => setFilters((p) => ({ ...p, maxPrice: e.target.value }))}
                    className="w-full border border-surface-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              {/* Marques */}
              {availableBrands.length > 0 && (
                <div className="mb-5">
                  <p className="text-sm font-semibold text-surface-700 mb-2">Marque</p>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {availableBrands.map((brand) => (
                      <label key={brand} className="flex items-center gap-2 cursor-pointer text-sm text-surface-700 hover:text-brand-600">
                        <input
                          type="checkbox"
                          checked={filters.brands.includes(brand)}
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
                <p className="text-sm font-semibold text-surface-700 mb-2">Trier par</p>
                <select
                  value={filters.sort}
                  onChange={(e) => setFilters((p) => ({ ...p, sort: e.target.value }))}
                  className="w-full border border-surface-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="newest">Plus récents</option>
                  <option value="price-asc">Prix croissant</option>
                  <option value="price-desc">Prix décroissant</option>
                  <option value="rating">Mieux notés</option>
                </select>
              </div>

              {/* Reset */}
              {(filters.minPrice || filters.maxPrice || filters.brands.length > 0) && (
                <button
                  onClick={() => setFilters({ minPrice: "", maxPrice: "", brands: [], sort: "newest" })}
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
            <div className="bg-white dark:bg-surface-800 rounded-2xl shadow-card p-4 mb-4 flex items-center justify-between border border-surface-100">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="lg:hidden bg-brand-500 text-white px-4 py-2 rounded-xl font-semibold text-sm flex items-center gap-2"
              >
                <FaFilter size={12} />
                Filtres
              </button>
              <p className="text-sm text-surface-600 hidden lg:block">
                <span className="font-semibold text-surface-900 dark:text-white">{filteredProducts.length}</span> produit{filteredProducts.length > 1 ? "s" : ""}
              </p>
              <div className="flex gap-2">
                <button onClick={() => setViewMode("grid")} className={`p-2 rounded ${viewMode === "grid" ? "bg-brand-500 text-white" : "text-surface-500 hover:bg-surface-100 dark:hover:bg-surface-800"}`}>
                  <FaThLarge size={14} />
                </button>
                <button onClick={() => setViewMode("list")} className={`p-2 rounded ${viewMode === "list" ? "bg-brand-500 text-white" : "text-surface-500 hover:bg-surface-100 dark:hover:bg-surface-800"}`}>
                  <FaList size={14} />
                </button>
              </div>
            </div>

            {/* Produits */}
            {filteredProducts.length === 0 ? (
              <div className="bg-white dark:bg-surface-800 rounded-2xl shadow-card p-12 text-center border border-surface-100">
                <div className="text-5xl mb-4">🔍</div>
                <h3 className="text-lg font-bold text-surface-900 dark:text-white mb-2">Aucun produit trouvé</h3>
                <p className="text-surface-600 mb-6">Essayez de modifier vos filtres ou <Link href="/products" className="text-brand-600 hover:underline">voir tous les produits</Link></p>
              </div>
            ) : (
              <div className={viewMode === "grid"
                ? "grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4"
                : "space-y-4"
              }>
                {filteredProducts.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            )}

            {/*
              L'introduction, les FAQ et le maillage interne sont desormais
              rendus serveur dans app/category/[slug]/page.jsx : ils sont donc
              presents dans le HTML brut. On ne les duplique pas ici, ce qui
              evite deux H1 et deux blocs FAQ sur la meme page.
            */}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CategoryPage;
