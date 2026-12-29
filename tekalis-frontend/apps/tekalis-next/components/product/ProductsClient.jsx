"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  FaSearch,
  FaList,
  FaTimes,
  FaThLarge,
  FaTh,
} from "react-icons/fa";

import ProductCard from "@/components/product/ProductCard";
import useDebounce from "@/lib/hooks/useDebounce";
import Pagination from "@/components/shared/Pagination";
import { trackViewCategory, trackProductImpressions } from "@/lib/analytics";

const Products = ({
  initialProducts = [],
  pagination,
  categories = [],
  filters: serverFilters = {},
}) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const searchParam = serverFilters.search || "";
  const categoryParam = serverFilters.category || "all";
  const sortParam = serverFilters.sort || "newest";

  const [searchTerm, setSearchTerm] = useState(searchParam);
  const [viewMode, setViewMode] = useState("grid");
  const debouncedSearch = useDebounce(searchTerm, 500);
  const isFirstSearchEffect = useRef(true);

  useEffect(() => {
    setSearchTerm(searchParam);
  }, [searchParam]);

  const buildUrl = useCallback(
    (overrides = {}) => {
      const merged = {
        page: pagination?.page || 1,
        search: searchParam,
        category: categoryParam,
        sort: sortParam,
        ...overrides,
      };
      const params = new URLSearchParams();
      if (merged.search) params.set("search", merged.search);
      if (merged.category && merged.category !== "all") params.set("category", merged.category);
      if (merged.sort && merged.sort !== "newest") params.set("sort", merged.sort);
      if (Number(merged.page) > 1) params.set("page", String(merged.page));

      const qs = params.toString();
      return `/products${qs ? `?${qs}` : ""}`;
    },
    [pagination?.page, searchParam, categoryParam, sortParam]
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
    if (isFirstSearchEffect.current) {
      isFirstSearchEffect.current = false;
      return;
    }
    if ((debouncedSearch || "") !== searchParam) {
      navigateTo({ search: debouncedSearch || "" }, { replace: true, scroll: false });
    }
  }, [debouncedSearch, searchParam, navigateTo]);

  useEffect(() => {
    if (categoryParam !== "all") trackViewCategory(categoryParam);
  }, [categoryParam]);

  useEffect(() => {
    if (initialProducts.length === 0 || isPending) return undefined;
    const t = setTimeout(() => trackProductImpressions(initialProducts), 300);
    return () => clearTimeout(t);
  }, [initialProducts, isPending]);

  const total = Number.isFinite(Number(pagination?.total)) ? Number(pagination.total) : initialProducts.length;
  const currentPage = Number(pagination?.page) || 1;
  const totalPages = Number(pagination?.totalPages ?? pagination?.pages) || 1;

  const selectedCategoryLabel =
    categoryParam === "all"
      ? "Toutes les catégories"
      : categories.find((c) => c.slug === categoryParam)?.name || categoryParam;

  return (
    <div className="min-h-screen bg-surface-50 dark:bg-surface-900 py-8">
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Header */}
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-6">
          <h2 className="text-4xl font-bold text-surface-900 dark:text-white font-display">
            Tous les Produits
          </h2>
          <p className="text-sm text-surface-600 dark:text-surface-300">
            <span className="font-semibold text-surface-900 dark:text-white">{total.toLocaleString("fr-FR")}</span>{" "}
            produit{total > 1 ? "s" : ""}
            {categoryParam !== "all" ? ` dans ${selectedCategoryLabel}` : ""}
            {totalPages > 1 ? ` — Page ${currentPage} sur ${totalPages}` : ""}
            {isPending ? " · Mise à jour..." : ""}
          </p>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher un produit..."
            className="w-full pl-12 pr-12 py-4 bg-white dark:bg-surface-800 text-surface-900 dark:text-white border-2 border-surface-200 dark:border-surface-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm("")}
              aria-label="Effacer la recherche"
              className="absolute right-4 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-600"
            >
              <FaTimes />
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div className="flex flex-wrap gap-3">
            <select
              value={categoryParam}
              onChange={(e) => navigateTo({ category: e.target.value }, { replace: true, scroll: false })}
              aria-label="Filtrer par catégorie"
              className="bg-white dark:bg-surface-800 text-surface-900 dark:text-white border-2 border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            >
              <option value="all">Toutes les catégories</option>
              {categories.map((cat) => (
                <option key={cat.slug || cat._id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              value={sortParam}
              onChange={(e) => navigateTo({ sort: e.target.value }, { replace: true, scroll: false })}
              aria-label="Trier les produits"
              className="bg-white dark:bg-surface-800 text-surface-900 dark:text-white border-2 border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            >
              <option value="newest">Plus récents</option>
              <option value="price-asc">Prix croissant</option>
              <option value="price-desc">Prix décroissant</option>
              <option value="popular">Plus populaires</option>
              <option value="rating">Mieux notés</option>
              <option value="name-asc">Nom (A-Z)</option>
            </select>
          </div>

          {/* View mode */}
          <div className="flex gap-2 items-center">
            <button
              onClick={() => setViewMode("grid")}
              aria-label="Vue grille"
              className={`p-2 rounded-lg ${viewMode === "grid" ? "bg-brand-500 text-white" : "text-surface-500 hover:bg-surface-200"}`}
            >
              <FaThLarge />
            </button>
            <button
              onClick={() => setViewMode("compact")}
              aria-label="Vue compacte"
              className={`p-2 rounded-lg ${viewMode === "compact" ? "bg-brand-500 text-white" : "text-surface-500 hover:bg-surface-200"}`}
            >
              <FaTh />
            </button>
            <button
              onClick={() => setViewMode("list")}
              aria-label="Vue liste"
              className={`p-2 rounded-lg ${viewMode === "list" ? "bg-brand-500 text-white" : "text-surface-500 hover:bg-surface-200"}`}
            >
              <FaList />
            </button>
          </div>
        </div>

        {/* Display */}
        {initialProducts.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-surface-800 rounded-2xl border border-surface-200 dark:border-surface-700">
            <p className="text-surface-600 dark:text-surface-400 mb-4">
              Aucun produit trouvé.
            </p>
            {(searchParam || categoryParam !== "all" || sortParam !== "newest") && (
              <button
                onClick={() => {
                  setSearchTerm("");
                  navigateTo({ search: "", category: "all", sort: "newest" }, { replace: true });
                }}
                className="text-sm font-semibold text-brand-600 hover:underline"
              >
                Réinitialiser les filtres
              </button>
            )}
          </div>
        ) : (
          <>
            <div
              className={`transition-opacity ${isPending ? "opacity-60" : "opacity-100"} grid gap-3 sm:gap-4 md:gap-5 lg:gap-6 ${
                viewMode === "list"
                  ? "grid-cols-1"
                  : viewMode === "compact"
                  ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
                  : "grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
              }`}
            >
              {initialProducts.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-8 md:mt-12">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={(page) => navigateTo({ page }, { replace: false, scroll: true })}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Products;
