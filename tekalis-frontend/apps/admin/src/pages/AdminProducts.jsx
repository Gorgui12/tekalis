import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  FaPlus,
  FaEdit,
  FaTrash,
  FaEye,
  FaSearch,
  FaTimes,
  FaBox,
  FaStar,
  FaExclamationTriangle,
  FaCheckCircle,
  FaClock
} from "react-icons/fa";
import api from "@shared/api/api";
import { useToast } from "@shared/context/ToastContext";

const CLIENT_URL = import.meta.env.VITE_CLIENT_URL || "https://tekalis.com";
const PAGE_SIZE = 24;

const extractItems = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.products)) return data.products;
  return [];
};

const hasInactiveCategory = (category) => {
  const list = Array.isArray(category) ? category : category ? [category] : [];
  return list.some((c) => c && typeof c === "object" && c.isActive === false);
};

const AdminProducts = () => {
  const toast = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const debouncedSearchRef = useRef("");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "all");
  const [stockFilter, setStockFilter] = useState(searchParams.get("stock") || "all");
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [stats, setStats] = useState({ total: 0, available: 0, outOfStock: 0, lowStock: 0, onHomepage: 0 });
  const requestIdRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchTerm.trim();
      if (next !== debouncedSearchRef.current) {
        debouncedSearchRef.current = next;
        setDebouncedSearch(next);
        setPage(1);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchProducts = useCallback(async (targetPage = page) => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(targetPage));
      params.set("limit", String(PAGE_SIZE));
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (stockFilter !== "all") params.set("stock", stockFilter);
      if (sortBy) params.set("sort", sortBy);
      if (debouncedSearch) params.set("search", debouncedSearch);

      const { data } = await api.get(`/admin/products?${params.toString()}`);
      if (reqId !== requestIdRef.current) return;

      const items = extractItems(data);
      const rawPag = data?.pagination || {};
      const total = Number(rawPag.total ?? items.length) || 0;
      const totalPages = Math.max(1, Number(rawPag.totalPages ?? rawPag.pages) || Math.ceil(total / PAGE_SIZE) || 1);

      if (targetPage > totalPages) {
        setPage(totalPages);
        return;
      }

      setProducts(items);
      setPagination({ total, page: Number(rawPag.page) || targetPage, totalPages });
    } catch (error) {
      if (reqId !== requestIdRef.current) return;
      console.error("Erreur chargement produits:", error);
      toastRef.current.error("Erreur lors du chargement des produits");
    } finally {
      if (reqId === requestIdRef.current) setLoading(false);
    }
  }, [page, statusFilter, stockFilter, sortBy, debouncedSearch]);

  const fetchStats = useCallback(async () => {
    try {
      const queries = [
        "",
        "&status=available",
        "&stock=out",
        "&stock=low",
        "&homepageSection=any",
      ];
      const results = await Promise.all(
        queries.map(async (q) => {
          const { data } = await api.get(`/admin/products?limit=1${q}`);
          return Number(data?.pagination?.total ?? extractItems(data).length) || 0;
        })
      );
      setStats({
        total: results[0],
        available: results[1],
        outOfStock: results[2],
        lowStock: results[3],
        onHomepage: results[4],
      });
    } catch (error) {
      console.error("Erreur chargement statistiques produits:", error);
    }
  }, []);

  useEffect(() => {
    fetchProducts(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, statusFilter, stockFilter, sortBy, debouncedSearch]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const goToPage = (nextPage) => {
    const clamped = Math.min(Math.max(1, nextPage), pagination.totalPages);
    if (clamped !== page) {
      setPage(clamped);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleFilterChange = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Voulez-vous vraiment supprimer ce produit ?")) return;
    try {
      await api.delete(`/products/${id}`);
      toast.success("Produit supprimé avec succès");
      fetchStats();
      if (products.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        fetchProducts(page);
      }
    } catch (error) {
      console.error("Erreur suppression produit:", error);
      toast.error("Échec de la suppression.");
    }
  };

  // MINEUR 13 : Correction PATCH → PUT
  // La route backend est `router.put("/:id")`, pas PATCH.
  const setHomepageSection = async (id, section) => {
    try {
      await api.put(`/products/${id}`, { homepageSection: section });
      setProducts(prev =>
        prev.map(p => p._id === id ? { ...p, homepageSection: section } : p)
      );
      fetchStats();
      toast.success("Section de la page d'accueil mise à jour");
    } catch (error) {
      console.error("Erreur mise à jour produit:", error);
      toast.error("Erreur lors de la mise à jour du produit");
    }
  };

  const SectionBadge = ({ section }) => {
    if (!section || section === "none") return null;
    const configs = {
      new:        { bg: "bg-blue-100", text: "text-blue-700", label: "Nouveautés" },
      bestseller: { bg: "bg-green-100", text: "text-green-700", label: "Meilleures ventes" },
      promo:      { bg: "bg-red-100", text: "text-red-700", label: "Promotions" }
    };
    const config = configs[section] || configs.new;
    return (
      <span className={`${config.bg} ${config.text} px-3 py-1 rounded-full text-xs font-bold`}>
        {config.label}
      </span>
    );
  };

  const StatusBadge = ({ status }) => {
    const configs = {
      available:    { bg: "bg-green-100",  text: "text-green-700",  label: "Disponible",   icon: <FaCheckCircle /> },
      preorder:     { bg: "bg-blue-100",   text: "text-blue-700",   label: "Précommande",  icon: <FaClock /> },
      outofstock:   { bg: "bg-red-100",    text: "text-red-700",    label: "Rupture",      icon: <FaExclamationTriangle /> },
      discontinued: { bg: "bg-gray-100",   text: "text-gray-700",   label: "Arrêté",       icon: <FaTimes /> }
    };
    const config = configs[status] || configs.available;
    return (
      <span className={`${config.bg} ${config.text} px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1`}>
        {config.icon} {config.label}
      </span>
    );
  };

  const StockBadge = ({ stock }) => {
    if (stock === 0) return <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-semibold">Rupture</span>;
    if (stock < 10) return <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-xs font-semibold">Faible ({stock})</span>;
    return <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-semibold">En stock ({stock})</span>;
  };

  if (loading && products.length === 0 && pagination.total === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <Link to="/dashboard" className="text-blue-600 hover:text-blue-700 font-semibold mb-4 inline-block">
            ← Retour au dashboard
          </Link>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">📦 Gestion des produits</h1>
              <p className="text-gray-600">{pagination.total.toLocaleString("fr-FR")} produit(s) • {stats.available.toLocaleString("fr-FR")} disponible(s)</p>
            </div>
            <Link
              to="/products/add"
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold flex items-center gap-2 shadow-md"
            >
              <FaPlus /> Nouveau produit
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          {[
            { label: "Total",       value: stats.total,      bg: "" },
            { label: "Disponibles", value: stats.available,  bg: "bg-green-50",  text: "text-green-700" },
            { label: "Rupture",     value: stats.outOfStock, bg: "bg-red-50",    text: "text-red-700" },
            { label: "Stock faible",value: stats.lowStock,   bg: "bg-orange-50", text: "text-orange-700" },
            { label: "À l'accueil", value: stats.onHomepage, bg: "bg-blue-50",   text: "text-blue-700" }
          ].map(s => (
            <div key={s.label} className={`${s.bg || "bg-white"} rounded-lg shadow-md p-4 text-center`}>
              <p className={`text-2xl font-bold ${s.text || "text-gray-900"}`}>{Number(s.value).toLocaleString("fr-FR")}</p>
              <p className="text-xs text-gray-600">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-6">
          <div className="grid md:grid-cols-5 gap-4">
            <div className="md:col-span-2 relative">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher un produit..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-10 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {searchTerm && (
                <button onClick={() => setSearchTerm("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                  <FaTimes />
                </button>
              )}
            </div>
            <select value={statusFilter} onChange={e => handleFilterChange(setStatusFilter)(e.target.value)} className="border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="all">Tous les statuts</option>
              <option value="available">Disponible</option>
              <option value="preorder">Précommande</option>
              <option value="outofstock">Rupture</option>
              <option value="discontinued">Arrêté</option>
            </select>
            <select value={stockFilter} onChange={e => handleFilterChange(setStockFilter)(e.target.value)} className="border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="all">Tous les stocks</option>
              <option value="instock">En stock</option>
              <option value="low">Stock faible</option>
              <option value="out">Rupture</option>
            </select>
            <select value={sortBy} onChange={e => handleFilterChange(setSortBy)(e.target.value)} className="border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="newest">Plus récents</option>
              <option value="oldest">Plus anciens</option>
              <option value="name_asc">Nom A-Z</option>
              <option value="price_asc">Prix croissant</option>
              <option value="price_desc">Prix décroissant</option>
            </select>
          </div>
        </div>

        {/* Products Grid */}
        {products.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <FaBox className="text-6xl text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg mb-4">Aucun produit trouvé</p>
            <Link to="/products/add" className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold inline-block">
              Créer le premier produit
            </Link>
          </div>
        ) : (
          <div className={`transition-opacity ${loading ? "opacity-60" : "opacity-100"} grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6`}>
            {products.map(product => (
              <div key={product._id} className="bg-white rounded-lg shadow-md hover:shadow-xl transition overflow-hidden">
                {/* Image */}
                <div className="relative">
                  <img
                    src={product.images?.find(img => img.isPrimary)?.url || product.images?.[0]?.url || "https://via.placeholder.com/300"}
                    alt={product.name}
                    className="w-full h-48 object-cover"
                  />
                  <div className="absolute top-2 left-2 flex flex-col gap-1">
                    <SectionBadge section={product.homepageSection} />
                  </div>
                  {product.comparePrice && (
                    <span className="absolute top-2 right-2 bg-red-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                      -{Math.round((1 - product.price / product.comparePrice) * 100)}%
                    </span>
                  )}
                </div>

                {/* Content */}
                <div className="p-4">
                  <h3 className="font-bold text-gray-900 text-sm line-clamp-2 mb-1">{product.name}</h3>
                  <p className="text-xs text-gray-500 mb-2">{product.brand}</p>

                  {product.rating?.average > 0 && (
                    <div className="flex items-center gap-1 mb-2">
                      <FaStar className="text-yellow-400 text-sm" />
                      <span className="text-sm font-semibold text-gray-700">{product.rating.average.toFixed(1)}</span>
                      <span className="text-xs text-gray-500">({product.rating.count})</span>
                    </div>
                  )}

                  <div className="mb-3">
                    {product.comparePrice && (
                      <p className="text-xs text-gray-500 line-through">{product.comparePrice.toLocaleString()} FCFA</p>
                    )}
                    <p className="text-lg font-bold text-blue-600">{product.price.toLocaleString()} FCFA</p>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-3">
                    <StatusBadge status={product.status} />
                    <StockBadge stock={product.stock} />
                    {hasInactiveCategory(product.category) && (
                      <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1">
                        <FaExclamationTriangle /> Catégorie inactive
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 mb-2">
                    <a
                      href={`${CLIENT_URL}/products/${product._id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 rounded-lg font-semibold text-xs text-center flex items-center justify-center gap-1"
                    >
                      <FaEye /> Voir
                    </a>
                    <Link
                      to={`/products/edit/${product._id}`}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg font-semibold text-xs text-center flex items-center justify-center gap-1"
                    >
                      <FaEdit /> Modifier
                    </Link>
                    <button
                      onClick={() => handleDelete(product._id)}
                      className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg"
                    >
                      <FaTrash size={12} />
                    </button>
                  </div>

                  {/* Section accueil */}
                  <select
                    value={product.homepageSection || "none"}
                    onChange={e => setHomepageSection(product._id, e.target.value)}
                    className="w-full py-2 px-2 rounded-lg font-semibold text-xs border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="none">Aucune (pas à l'accueil)</option>
                    <option value="new">Nouveautés</option>
                    <option value="bestseller">Meilleures ventes</option>
                    <option value="promo">Promotions</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination côté serveur */}
        {pagination.totalPages > 1 && (
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white rounded-lg shadow-md p-4">
            <p className="text-sm text-gray-600">
              Page <span className="font-semibold">{pagination.page}</span> sur{" "}
              <span className="font-semibold">{pagination.totalPages}</span> —{" "}
              {pagination.total.toLocaleString("fr-FR")} produit(s)
            </p>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                onClick={() => goToPage(1)}
                disabled={pagination.page <= 1 || loading}
                className="px-3 py-1.5 rounded-lg border text-sm font-semibold disabled:opacity-40 hover:bg-gray-100"
              >
                « Première
              </button>
              <button
                onClick={() => goToPage(pagination.page - 1)}
                disabled={pagination.page <= 1 || loading}
                className="px-3 py-1.5 rounded-lg border text-sm font-semibold disabled:opacity-40 hover:bg-gray-100"
              >
                Précédent
              </button>
              {Array.from({ length: Math.min(7, pagination.totalPages) }, (_, i) => {
                let start = Math.max(1, pagination.page - 3);
                start = Math.min(start, Math.max(1, pagination.totalPages - 6));
                return start + i;
              }).map((pageNum) => (
                <button
                  key={pageNum}
                  onClick={() => goToPage(pageNum)}
                  disabled={loading}
                  className={`min-w-[2.25rem] px-2.5 py-1.5 rounded-lg text-sm font-semibold border ${
                    pageNum === pagination.page
                      ? "bg-blue-600 text-white border-blue-600"
                      : "hover:bg-gray-100"
                  }`}
                >
                  {pageNum}
                </button>
              ))}
              <button
                onClick={() => goToPage(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages || loading}
                className="px-3 py-1.5 rounded-lg border text-sm font-semibold disabled:opacity-40 hover:bg-gray-100"
              >
                Suivant
              </button>
              <button
                onClick={() => goToPage(pagination.totalPages)}
                disabled={pagination.page >= pagination.totalPages || loading}
                className="px-3 py-1.5 rounded-lg border text-sm font-semibold disabled:opacity-40 hover:bg-gray-100"
              >
                Dernière »
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminProducts;
