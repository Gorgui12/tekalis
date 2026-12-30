"use client";

/**
 * SearchBarLive — Barre de recherche avec résultats en temps réel
 * Affiche : image, nom, prix, stock directement dans le dropdown
 * Mobile-first · a11y · debounce 300ms
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import Link from "next/link"; import { useRouter } from "next/navigation";
import { FaSearch, FaTimes, FaSpinner, FaArrowRight } from 'react-icons/fa';
import api from '@/lib/api';
import { trackSearch } from '@/lib/analytics';


/* ── Debounce hook ─────────────────────────────────────────────────────── */
const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
};

/* ── StockBadge ────────────────────────────────────────────────────────── */
const StockBadge = ({ stock }) => {
  if (stock === 0) return <span className="text-red-400 text-[10px] font-semibold">Rupture</span>;
  if (stock < 5) return <span className="text-orange-400 text-[10px] font-semibold">Stock limité</span>;
  return <span className="text-emerald-400 text-[10px]">En stock</span>;
};

/* ── ResultItem ────────────────────────────────────────────────────────── */
const ResultItem = ({ product, onSelect }) => {
  const image = product.images?.find(i => i.isPrimary)?.url
    || product.images?.[0]?.url
    || product.image
    || '/images/no-image.webp';

  const discount = product.comparePrice
    ? Math.round((1 - product.price / product.comparePrice) * 100)
    : 0;

  return (
    <Link href={`/products/${product.slug || product._id}`}
      onClick={onSelect}
        className="flex items-center gap-3 px-4 py-3 hover:bg-surface-50 dark:hover:bg-surface-800 transition group"
    >
      {/* Image */}
      <div className="w-12 h-12 rounded-xl bg-surface-100 dark:bg-surface-700 overflow-hidden flex-shrink-0">
        <img
          src={image}
          alt={product.name}
          loading="lazy"
          width={120}
          height={120}
          className="w-full h-full object-contain p-1"
        />
      </div>

      {/* Infos */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-surface-900 dark:text-white truncate group-hover:text-brand-600 dark:group-hover:text-brand-400 transition">
          {product.name}
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-sm font-bold text-brand-500 dark:text-brand-400">
            {product.price?.toLocaleString()} FCFA
          </span>
          {discount > 0 && (
            <span className="text-[10px] font-bold text-red-500 bg-red-50 dark:bg-red-900/20 px-1.5 py-0.5 rounded">
              -{discount}%
            </span>
          )}
        </div>
        <StockBadge stock={product.stock} />
      </div>

      {/* Flèche */}
      <FaArrowRight size={11} className="text-surface-300 dark:text-surface-600 group-hover:text-brand-500 transition flex-shrink-0" />
    </Link>
  );
};

/* ── SearchBarLive ─────────────────────────────────────────────────────── */
const SearchBarLive = ({
  placeholder = 'Rechercher un produit, une marque…',
  className = '',
  inputClassName = '',
  maxResults = 6,
  onResultSelect,
}) => {
  const router = useRouter();
  const navigate = (path) => router.push(path);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [recentSearches, setRecentSearches] = useState([]);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);
  const debouncedQuery = useDebounce(query, 300);

  /* Charger recherches récentes depuis localStorage */
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = JSON.parse(localStorage.getItem('tekalis_recent_searches') || '[]');
      setRecentSearches(stored.slice(0, 5));
    } catch {}
  }, []);

  const saveRecentSearch = (term) => {
    if (typeof window === "undefined") return;
    try {
      const current = JSON.parse(localStorage.getItem('tekalis_recent_searches') || '[]');
      const updated = [term, ...current.filter(t => t !== term)].slice(0, 5);
      localStorage.setItem('tekalis_recent_searches', JSON.stringify(updated));
      setRecentSearches(updated);
    } catch {}
  };

  /* Recherche API ──────────────────────────────────────────────────────── */
  useEffect(() => {
    if (!debouncedQuery.trim() || debouncedQuery.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const search = async () => {
      try {
        const { data } = await api.get(`/products?search=${encodeURIComponent(debouncedQuery)}&limit=${maxResults}`);
        if (!cancelled) {
          // Normaliser la réponse selon le format backend
          const items = Array.isArray(data) ? data
            : data.products ? data.products
            : data.data ? data.data : [];
          setResults(items.slice(0, maxResults));
          setActiveIdx(-1);
        }
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    search();
    return () => { cancelled = true; };
  }, [debouncedQuery, maxResults]);

  /* Fermer au clic extérieur */
  useEffect(() => {
    const handler = (e) => {
      if (!dropdownRef.current?.contains(e.target) && !inputRef.current?.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  /* Navigation clavier */
  const handleKeyDown = (e) => {
    const total = results.length;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx(i => Math.min(i + 1, total - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx(i => Math.max(i - 1, -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIdx >= 0 && results[activeIdx]) {
        navigate(`/products/${results[activeIdx]._id}`);
        handleSelect();
      } else if (query.trim()) {
        handleFullSearch();
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  const handleFullSearch = () => {
    if (!query.trim()) return;
    saveRecentSearch(query.trim());
    trackSearch(query.trim());
    navigate(`/products?search=${encodeURIComponent(query.trim())}`);
    setOpen(false);
  };

  const handleSelect = () => {
    if (query.trim()) saveRecentSearch(query.trim());
    setOpen(false);
    setQuery('');
    onResultSelect?.();
  };

  const clearQuery = () => {
    setQuery('');
    setResults([]);
    setOpen(false);
    inputRef.current?.focus();
  };

  const showDropdown = open && (query.length >= 2 || recentSearches.length > 0);

  return (
    <div className={`relative ${className}`}>
      {/* Input */}
      <div className="relative flex items-center">
          <FaSearch
          size={14}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 dark:text-surface-500 pointer-events-none"
        />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={e => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck="false"
          aria-label="Rechercher un produit"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls="search-results-dropdown"
          className={`w-full h-11 pl-10 pr-20 rounded-xl border bg-white dark:bg-surface-800 text-sm text-surface-900 dark:text-white placeholder:text-surface-400 focus:outline-none focus:ring-2 transition ${
            showDropdown
              ? 'border-brand-500 dark:border-brand-500 ring-2 ring-brand-500/20 rounded-b-none'
              : 'border-surface-300 dark:border-surface-600 focus:border-brand-500'
          } ${inputClassName}`}
        />

        {/* Loading indicator */}
        {loading && (
          <FaSpinner size={13} className="absolute right-14 top-1/2 -translate-y-1/2 text-surface-400 animate-spin" />
        )}

        {/* Bouton effacer */}
        {query && (
          <button
            onClick={clearQuery}
            className="absolute right-14 top-1/2 -translate-y-1/2 p-1 text-surface-400 hover:text-surface-600 dark:hover:text-surface-300 transition"
            aria-label="Effacer"
          >
            <FaTimes size={12} />
          </button>
        )}

        {/* Bouton rechercher */}
        <button
          onClick={handleFullSearch}
          disabled={!query.trim()}
          className="absolute right-2 top-1/2 -translate-y-1/2 h-7 px-3 bg-brand-500 hover:bg-brand-600 disabled:bg-surface-200 dark:disabled:bg-surface-700 text-white disabled:text-surface-400 rounded-xl text-xs font-semibold transition"
          aria-label="Lancer la recherche"
        >
          Chercher
        </button>
      </div>

      {/* Dropdown */}
      {showDropdown && (
        <div
          id="search-results-dropdown"
          ref={dropdownRef}
          role="listbox"
          className="absolute top-full left-0 right-0 bg-white dark:bg-surface-900 border border-brand-500 border-t-0 rounded-b-xl shadow-2xl z-50 overflow-hidden max-h-[70vh] overflow-y-auto"
        >
          {/* Résultats */}
          {query.length >= 2 && (
            <>
              {results.length > 0 ? (
                <>
                  <div className="px-4 pt-3 pb-1 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-surface-400 dark:text-surface-500 uppercase tracking-wide">
                      {results.length} résultat{results.length > 1 ? 's' : ''}
                    </span>
                    {results.length >= maxResults && (
                      <button
                        onClick={handleFullSearch}
                        className="text-[11px] text-brand-600 dark:text-brand-400 hover:underline font-semibold"
                      >
                        Voir tous les résultats →
                      </button>
                    )}
                  </div>
                  <div role="list">
                    {results.map((product, idx) => (
                      <div
                        key={product._id}
                        role="option"
                        aria-selected={idx === activeIdx}
                        className={idx === activeIdx ? 'bg-brand-50 dark:bg-brand-900/20' : ''}
                      >
                        <ResultItem product={product} onSelect={handleSelect} />
                      </div>
                    ))}
                  </div>
                  {/* CTA voir tous */}
                  <div className="border-t border-surface-100 dark:border-surface-800">
                    <button
                      onClick={handleFullSearch}
                      className="w-full flex items-center justify-center gap-2 py-3 text-sm font-semibold text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-900/20 transition"
                    >
                      <FaSearch size={12} />
                      Voir tous les résultats pour « {query} »
                    </button>
                  </div>
                </>
              ) : !loading ? (
                <div className="px-4 py-8 text-center">
                  <p className="text-sm text-surface-500 dark:text-surface-400 mb-3">
                    Aucun résultat pour « <strong>{query}</strong> »
                  </p>
                  <Link href="/products"
                    onClick={handleSelect}
                    className="text-sm text-brand-600 dark:text-brand-400 hover:underline"
                  >
                    Parcourir tous les produits
                  </Link>
                </div>
              ) : (
                /* Skeleton chargement */
                <div className="p-4 space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex items-center gap-3 animate-pulse">
                      <div className="w-12 h-12 bg-surface-200 dark:bg-surface-700 rounded-xl flex-shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 bg-surface-200 dark:bg-surface-700 rounded w-3/4" />
                        <div className="h-3 bg-surface-200 dark:bg-surface-700 rounded w-1/3" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* Recherches récentes (quand query vide) */}
          {query.length < 2 && recentSearches.length > 0 && (
            <div className="py-2">
              <div className="px-4 py-1.5 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-surface-400 dark:text-surface-500 uppercase tracking-wide">
                  Recherches récentes
                </span>
                <button
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      localStorage.removeItem('tekalis_recent_searches');
                    }
                    setRecentSearches([]);
                    setOpen(false);
                  }}
                  className="text-[11px] text-surface-400 hover:text-red-500 transition"
                >
                  Effacer
                </button>
              </div>
              {recentSearches.map((term, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setQuery(term);
                    inputRef.current?.focus();
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-surface-50 dark:hover:bg-surface-800 transition text-left"
                >
                  <FaSearch size={11} className="text-surface-400" />
                  <span className="text-sm text-surface-700 dark:text-surface-300">{term}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchBarLive;


