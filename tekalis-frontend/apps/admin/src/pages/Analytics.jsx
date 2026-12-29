import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { 
  FaArrowUp, 
  FaArrowDown,
  FaDownload
} from "react-icons/fa";
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from "recharts";
import api from "@shared/api/api";
import { formatCompactPrice } from "@shared/outils/formatters";

const EMPTY_ANALYTICS = {
  stats: {},
  revenue: [],
  categories: [],
  topProducts: [],
  customers: []
};

const AdminAnalytics = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState("30days"); // 7days, 30days, 90days, year
  const [analyticsData, setAnalyticsData] = useState(EMPTY_ANALYTICS);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const fetchAnalytics = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get(`/admin/analytics?period=${period}`, {
          signal: controller.signal
        });
        if (!active) return;
        setAnalyticsData({
          ...EMPTY_ANALYTICS,
          ...data,
          stats: { ...(data?.stats || {}) }
        });
      } catch (err) {
        if (!active || controller.signal.aborted) return;
        console.error("Erreur chargement analytics:", err);
        setAnalyticsData(EMPTY_ANALYTICS);
        setError(err.response?.data?.message || "Impossible de charger les analytics");
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchAnalytics();
    return () => {
      active = false;
      controller.abort();
    };
  }, [period]);

  // Colors for charts
  const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

  const periodLabel = (p) =>
    p === "7days" ? "7 jours" : p === "30days" ? "30 jours" : p === "90days" ? "90 jours" : "12 derniers mois";

  const toCSV = (rows) => {
    const header = Object.keys(rows[0] || {});
    // Colonne "date" en premier si présente (lisibilité des séries)
    header.sort((a, b) => (a === "date" ? -1 : b === "date" ? 1 : 0));
    return [header, ...rows.map((r) => header.map((k) => `"${String(r?.[k] ?? "").replace(/"/g, '""')}"`))]
      .map((line) => line.join(";"))
      .join("\n");
  };

  const download = (filename, content) => {
    const blob = new Blob(["\ufeff" + content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExport = () => {
    const { stats = {}, revenue = [], topProducts = [], categories = [], customers = [] } = analyticsData;
    const sections = [];
    sections.push("=== KPIs ===");
    sections.push(toCSV([
      { metric: "Revenu encaissé (FCFA)", value: stats.totalRevenue ?? 0 },
      { metric: "Commandes validées", value: stats.totalOrders ?? 0 },
      { metric: "Commandes payées", value: stats.paidOrders ?? 0 },
      { metric: "Commandes site", value: stats.siteOrders ?? 0 },
      { metric: "Commandes WhatsApp", value: stats.whatsappOrders ?? 0 },
      { metric: "Panier moyen (FCFA)", value: stats.avgOrderValue ?? 0 },
      { metric: "Nouveaux clients", value: stats.newCustomers ?? 0 },
      { metric: "Sessions", value: stats.sessions ?? 0 },
      { metric: "Pages vues", value: stats.views ?? 0 },
      { metric: "Sessions avec fiche produit", value: stats.productSessions ?? 0 },
      { metric: "Funnel ajout panier", value: stats.funnel?.addedToCart ?? 0 },
      { metric: "Funnel checkout", value: stats.funnel?.initiatedCheckout ?? 0 },
      { metric: "Funnel paiement", value: stats.funnel?.addPaymentInfo ?? 0 },
      { metric: "Funnel clic WhatsApp", value: stats.funnel?.whatsappClick ?? 0 },
      { metric: "Taux de conversion (%)", value: stats.conversionRate ?? 0 },
    ]));
    sections.push("=== Revenu par jour ===");
    sections.push(toCSV(revenue));
    sections.push("=== Top produits ===");
    sections.push(toCSV(topProducts.map((p) => ({ name: p.name, sales: p.sales, revenue: p.revenue }))));
    sections.push("=== Ventes par catégorie ===");
    sections.push(toCSV(categories.map((c) => ({ name: c.name, sales: c.sales, revenue: c.revenue }))));
    sections.push("=== Clients ===");
    sections.push(toCSV(customers));
    download(`analytics-${period}-${new Date().toISOString().split("T")[0]}.csv`, sections.join("\n\n"));
  };

  // StatCard Component
  const StatCard = ({ title, value, change, icon, color, subtitle }) => {
    const hasChange = typeof change === "number" && Number.isFinite(change);
    const isPositive = hasChange && change >= 0;
    
    return (
      <div className="bg-white rounded-lg shadow-md p-6 border-l-4" style={{ borderColor: color }}>
        <div className="flex items-center justify-between mb-4">
          <div className={`p-3 rounded-full`} style={{ backgroundColor: `${color}20` }}>
            <div style={{ color }} className="text-2xl">{icon}</div>
          </div>
          <span className={`flex items-center gap-1 text-sm font-semibold ${
            !hasChange ? "text-gray-400" : isPositive ? "text-green-600" : "text-red-600"
          }`}>
            {hasChange && (isPositive ? <FaArrowUp /> : <FaArrowDown />)}
            {hasChange ? `${Math.abs(change)}%` : "—"}
          </span>
        </div>
        <h3 className="text-gray-600 text-sm font-medium mb-1">{title}</h3>
        <p className="text-3xl font-bold text-gray-900">{value}</p>
        {subtitle && <p className="text-sm text-gray-500 mt-2">{subtitle}</p>}
      </div>
    );
  };

  // Custom Tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 shadow-lg rounded-lg border">
          <p className="font-semibold text-gray-900 mb-2">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} style={{ color: entry.color }} className="text-sm">
              {entry.name}: {Number(entry.value ?? 0).toLocaleString("fr-FR")} {entry.name.includes("Revenue") ? "FCFA" : ""}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (loading) {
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
          <Link
            to="/dashboard"
            className="text-blue-600 hover:text-blue-700 font-semibold mb-4 inline-block"
          >
            ← Retour au dashboard
          </Link>
          
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                📊 Analytics & Rapports
              </h1>
              <p className="text-gray-600">
                Analyse détaillée des performances de votre boutique
              </p>
            </div>

            <div className="flex gap-3">
              {/* Period Filter */}
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="7days">7 derniers jours</option>
                <option value="30days">30 derniers jours</option>
                <option value="90days">90 derniers jours</option>
                <option value="year">12 derniers mois</option>
              </select>

              {/* Export Button */}
              <button
                onClick={handleExport}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2"
              >
                <FaDownload /> Exporter
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <StatCard
            title="Revenu total"
            value={formatCompactPrice(analyticsData.stats.totalRevenue ?? 0)}
            change={analyticsData.stats.revenueChange}
            icon="💰"
            color="#10b981"
            subtitle={`Commandes payées · ${periodLabel(period)}`}
          />
          
          <StatCard
            title="Commandes validées"
            value={(analyticsData.stats.totalOrders ?? 0).toLocaleString("fr-FR")}
            change={analyticsData.stats.ordersChange}
            icon="🛒"
            color="#3b82f6"
            subtitle={`${analyticsData.stats.paidOrders ?? 0} payées · ${analyticsData.stats.siteOrders ?? 0} site · ${analyticsData.stats.whatsappOrders ?? 0} WhatsApp`}
          />
          
          <StatCard
            title="Panier moyen"
            value={formatCompactPrice(analyticsData.stats.avgOrderValue ?? 0)}
            change={analyticsData.stats.avgOrderChange}
            icon="📈"
            color="#f59e0b"
            subtitle="Sur commandes payées"
          />
          
          <StatCard
            title="Nouveaux clients"
            value={(analyticsData.stats.newCustomers ?? 0).toLocaleString("fr-FR")}
            change={analyticsData.stats.customersChange}
            icon="👥"
            color="#8b5cf6"
            subtitle="Inscriptions sur la période"
          />

          <StatCard
            title="Visiteurs uniques"
            value={(analyticsData.stats.visitors ?? 0).toLocaleString("fr-FR")}
            change={analyticsData.stats.visitorsChange}
            icon="🌐"
            color="#06b6d4"
            subtitle={`${analyticsData.stats.sessions ?? 0} sessions · ${analyticsData.stats.views ?? 0} pages vues`}
          />

          <StatCard
            title="Taux conversion"
            value={`${(analyticsData.stats.conversionRate ?? 0).toLocaleString("fr-FR")}%`}
            change={analyticsData.stats.conversionChange}
            icon="✨"
            color="#ef4444"
            subtitle="Commandes validées / sessions avec fiche produit"
          />
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-2">
            🔻 Entonnoir de conversion
          </h2>
          <p className="text-sm text-gray-500 mb-6">
            Sessions uniques ayant consulté une fiche produit ({periodLabel(period)}) · consentement requis
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { label: "Fiche produit vue", value: analyticsData.stats.funnel?.productView ?? 0 },
              { label: "Ajout au panier", value: analyticsData.stats.funnel?.addedToCart ?? 0 },
              { label: "Clic WhatsApp", value: analyticsData.stats.funnel?.whatsappClick ?? 0 },
              { label: "Début de checkout", value: analyticsData.stats.funnel?.initiatedCheckout ?? 0 },
              { label: "Confirmation paiement", value: analyticsData.stats.funnel?.addPaymentInfo ?? 0 },
              { label: "Commandes validées", value: analyticsData.stats.totalOrders ?? 0 },
            ].map((step) => {
              const base = analyticsData.stats.funnel?.productView ?? 0;
              const rate = base > 0 ? Math.round((step.value / base) * 1000) / 10 : 0;
              return (
                <div key={step.label} className="border rounded-lg p-4">
                  <p className="text-sm text-gray-600">{step.label}</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {step.value.toLocaleString("fr-FR")}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">{rate}% des sessions fiche produit</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Revenue Chart */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">
            📈 Évolution du chiffre d'affaires
          </h2>
          
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={analyticsData.revenue}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis yAxisId="revenue" tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`} />
              <YAxis yAxisId="orders" orientation="right" allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Line
                type="monotone"
                yAxisId="revenue"
                dataKey="revenue"
                name="Revenu (FCFA)"
                stroke="#3b82f6"
                strokeWidth={3}
                dot={{ r: 5 }}
                activeDot={{ r: 8 }}
              />
              <Line
                type="monotone"
                yAxisId="orders"
                dataKey="orders"
                name="Commandes"
                stroke="#10b981"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="grid lg:grid-cols-2 gap-6 mb-6">
          {/* Top Products */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">
              🏆 Top Produits
            </h2>
            
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analyticsData.topProducts}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="revenue" name="Revenu (FCFA)" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Categories Distribution */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">
              📊 Répartition par catégorie
            </h2>
            
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={analyticsData.categories}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {analyticsData.categories.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>

            {/* Legend */}
            <div className="mt-4 space-y-2">
              {analyticsData.categories.map((cat, index) => (
                <div key={index} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    ></div>
                    <span className="text-gray-700">{cat.name}</span>
                  </div>
                  <span className="font-semibold text-gray-900">
                    {((cat.revenue ?? 0) / 1000000).toFixed(1)}M FCFA
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Customer Acquisition */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">
            👥 Acquisition de clients
          </h2>
          
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={analyticsData.customers}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Bar dataKey="new" name="Nouveaux" fill="#10b981" />
              <Bar dataKey="returning" name="Récurrents" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Key Metrics */}
        <div className="mt-6 bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">
            📌 Métriques clés
          </h2>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="border-l-4 border-blue-600 pl-4">
              <p className="text-sm text-gray-600 mb-1">Chiffre d'affaires</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCompactPrice(analyticsData.stats.totalRevenue ?? 0)}
              </p>
            </div>

            <div className="border-l-4 border-green-600 pl-4">
              <p className="text-sm text-gray-600 mb-1">Panier moyen</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCompactPrice(analyticsData.stats.avgOrderValue ?? 0)}
              </p>
            </div>

            <div className="border-l-4 border-purple-600 pl-4">
              <p className="text-sm text-gray-600 mb-1">Taux de conversion</p>
              <p className="text-2xl font-bold text-gray-900">
                {(analyticsData.stats.conversionRate ?? 0).toLocaleString("fr-FR")}%
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Commandes validées ÷ sessions avec fiche produit. Le comptage
                des visites nécessite le consentement, contrairement aux pings
                anonymes GA4.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminAnalytics;