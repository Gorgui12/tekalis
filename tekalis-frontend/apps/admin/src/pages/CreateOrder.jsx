import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaArrowLeft,
  FaBox,
  FaPlus,
  FaSave,
  FaSearch,
  FaTimes,
  FaTrash,
  FaUser
} from "react-icons/fa";
import api from "@shared/api/api";
import { useToast } from "@shared/context/ToastContext";

const PAYMENT_METHODS = [
  { value: "cash", label: "Paiement à la livraison" },
  { value: "wave", label: "Wave" },
  { value: "om", label: "Orange Money" },
  { value: "card", label: "Carte bancaire" },
  { value: "online", label: "Paiement en ligne" },
  { value: "free", label: "Gratuit" }
];

const STATUSES = [
  { value: "pending", label: "En attente" },
  { value: "processing", label: "En traitement" },
  { value: "shipped", label: "Expédiée" },
  { value: "delivered", label: "Livrée" }
];

const getImage = (product) => {
  const image = product?.images?.[0];
  return typeof image === "string" ? image : image?.url || "";
};

const CreateOrder = () => {
  const toast = useToast();
  const navigate = useNavigate();

  const [customerMode, setCustomerMode] = useState("guest");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [users, setUsers] = useState([]);

  const [catalog, setCatalog] = useState([]);
  const [productSearch, setProductSearch] = useState("");
  const [items, setItems] = useState([]);

  const [form, setForm] = useState({
    deliveryName: "",
    deliveryPhone: "",
    deliveryEmail: "",
    deliveryAddress: "",
    deliveryCity: "Dakar",
    deliveryRegion: "Dakar",
    paymentMethod: "cash",
    status: "pending",
    paymentStatus: "pending",
    isPaid: false,
    promoCode: "",
    shippingCost: "",
    discount: "",
    notes: "",
    source: "admin"
  });

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchAll = async (url, limit, extract) => {
      const all = [];
      let page = 1;
      let totalPages = 1;

      do {
        const { data } = await api.get(url, { params: { limit, page } });
        all.push(...extract(data));
        totalPages = data.pagination?.totalPages || 1;
        page += 1;
      } while (page <= totalPages && page <= 20);

      return all;
    };

    const loadData = async () => {
      try {
        const [usersList, productsList] = await Promise.all([
          fetchAll("/admin/users", 100, (data) =>
            Array.isArray(data) ? data : data.users || []
          ),
          fetchAll("/admin/products", 200, (data) =>
            Array.isArray(data) ? data : data.data || data.products || []
          )
        ]);

        setUsers(usersList);
        setCatalog(productsList);
      } catch (error) {
        console.error("Erreur chargement données:", error);
        toast.error("Erreur lors du chargement des clients et produits");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const updateForm = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const selectUser = (user) => {
    setSelectedUserId(user._id);
    setForm((prev) => ({
      ...prev,
      deliveryName: user.name || prev.deliveryName,
      deliveryPhone: user.phone || prev.deliveryPhone,
      deliveryEmail: user.email || prev.deliveryEmail
    }));
  };

  const switchMode = (mode) => {
    setCustomerMode(mode);
    if (mode === "guest") {
      setSelectedUserId("");
    }
  };

  const filteredUsers = useMemo(() => {
    const term = userSearch.trim().toLowerCase();
    if (!term) return users.slice(0, 20);
    return users
      .filter(
        (user) =>
          user.name?.toLowerCase().includes(term) ||
          user.email?.toLowerCase().includes(term)
      )
      .slice(0, 20);
  }, [users, userSearch]);

  const filteredCatalog = useMemo(() => {
    const term = productSearch.trim().toLowerCase();
    if (!term) return catalog;
    return catalog.filter(
      (product) =>
        product.name?.toLowerCase().includes(term) ||
        product.brand?.toLowerCase().includes(term)
    );
  }, [catalog, productSearch]);

  const displayedCatalog = filteredCatalog.slice(0, 50);

  const addProduct = (product) => {
    if (product.stock <= 0) {
      toast.error("Ce produit est en rupture de stock");
      return;
    }
    setItems((prev) => {
      const existing = prev.find((item) => item.product._id === product._id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          toast.error(`Stock maximum atteint pour "${product.name}"`);
          return prev;
        }
        return prev.map((item) =>
          item.product._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1, unitPrice: Number(product.price || 0) }];
    });
  };

  const updateQuantity = (productId, quantity) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.product._id !== productId) return item;
        const next = Math.min(
          Math.max(1, Number(quantity) || 1),
          item.product.stock || 1
        );
        return { ...item, quantity: next };
      })
    );
  };

  const updateUnitPrice = (productId, value) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.product._id !== productId) return item;
        const price = value === "" ? "" : Math.max(0, Number(value) || 0);
        return { ...item, unitPrice: price };
      })
    );
  };

  const removeItem = (productId) => {
    setItems((prev) => prev.filter((item) => item.product._id !== productId));
  };

  const subtotal = items.reduce(
    (sum, item) => sum + (Number(item.unitPrice ?? item.product.price ?? 0) || 0) * item.quantity,
    0
  );
  const shipping = form.shippingCost === "" ? 0 : Math.max(0, Number(form.shippingCost) || 0);
  const discount = Math.min(subtotal, Math.max(0, Number(form.discount) || 0));
  const total = Math.max(0, subtotal - discount + shipping);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (customerMode === "user" && !selectedUserId) {
      toast.error("Sélectionnez un client ou passez en commande invité");
      return;
    }
    if (!form.deliveryName.trim() || !form.deliveryPhone.trim() || !form.deliveryAddress.trim()) {
      toast.error("Le nom, le téléphone et l'adresse de livraison sont requis");
      return;
    }
    if (items.length === 0) {
      toast.error("Ajoutez au moins un produit");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        userId: customerMode === "user" ? selectedUserId : null,
        deliveryName: form.deliveryName.trim(),
        deliveryPhone: form.deliveryPhone.trim(),
        deliveryEmail: form.deliveryEmail.trim() || undefined,
        deliveryAddress: form.deliveryAddress.trim(),
        deliveryCity: form.deliveryCity.trim() || "Dakar",
        deliveryRegion: form.deliveryRegion.trim() || "Dakar",
        paymentMethod: form.paymentMethod,
        status: form.status,
        paymentStatus: form.paymentStatus,
        isPaid: form.paymentStatus === "paid" || form.isPaid,
        promoCode: form.promoCode.trim() || undefined,
        shippingCost: form.shippingCost === "" ? undefined : Math.max(0, Number(form.shippingCost) || 0),
        discount: Math.max(0, Number(form.discount) || 0),
        notes: form.notes.trim() || undefined,
        source: form.source,
        products: items.map((item) => ({
          product: item.product._id,
          quantity: item.quantity,
          price: Math.max(0, Number(item.unitPrice ?? item.product.price ?? 0) || 0)
        }))
      };

      const { data } = await api.post("/admin/orders", payload);
      toast.success("Commande créée avec succès");
      navigate(`/orders/${data.order?._id}`);
    } catch (error) {
      console.error("Erreur création commande:", error);
      const message =
        error.response?.data?.errors?.join(", ") ||
        error.response?.data?.message ||
        "Erreur lors de la création de la commande";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-7xl">
        <div className="mb-8">
          <Link
            to="/orders"
            className="text-blue-600 hover:text-blue-700 font-semibold mb-4 inline-flex items-center gap-2"
          >
            <FaArrowLeft /> Retour aux commandes
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Nouvelle commande manuelle
          </h1>
          <p className="text-gray-600">
            Créez une commande au nom d'un client existant ou d'un client sans compte.
          </p>
          <div className="mt-4 flex items-center gap-3">
            <span className="text-sm font-semibold text-gray-700">Canal de vente :</span>
            {[
              { value: "admin", label: "Saisie admin" },
              { value: "whatsapp", label: "Vente WhatsApp" }
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, source: option.value }))}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                  form.source === option.value
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <FaUser /> Client
              </h2>

              <div className="flex gap-2 mb-4">
                <button
                  type="button"
                  onClick={() => switchMode("guest")}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                    customerMode === "guest"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  Client invité
                </button>
                <button
                  type="button"
                  onClick={() => switchMode("user")}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                    customerMode === "user"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  Client existant
                </button>
              </div>

              {customerMode === "user" && (
                <div className="mb-4">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Rechercher un client
                  </label>
                  <div className="relative">
                    <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Nom ou email..."
                      className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="mt-2 border rounded-lg divide-y max-h-56 overflow-y-auto">
                    {filteredUsers.length === 0 ? (
                      <p className="px-4 py-3 text-sm text-gray-500">
                        Aucun client trouvé
                      </p>
                    ) : (
                      filteredUsers.map((user) => (
                        <button
                          key={user._id}
                          type="button"
                          onClick={() => selectUser(user)}
                          className={`w-full text-left px-4 py-2 hover:bg-gray-50 ${
                            selectedUserId === user._id ? "bg-blue-50" : ""
                          }`}
                        >
                          <p className="text-sm font-semibold text-gray-900">
                            {user.name}
                          </p>
                          <p className="text-xs text-gray-500">{user.email}</p>
                        </button>
                      ))
                    )}
                  </div>

                  {selectedUserId && (
                    <p className="mt-2 text-sm text-green-700 bg-green-50 rounded-lg px-3 py-2">
                      Client sélectionné :{" "}
                      <strong>{form.deliveryName || "—"}</strong>
                      {form.deliveryEmail ? ` (${form.deliveryEmail})` : ""}
                    </p>
                  )}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Nom complet *
                  </label>
                  <input
                    type="text"
                    value={form.deliveryName}
                    onChange={(e) => updateForm("deliveryName", e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Téléphone *
                  </label>
                  <input
                    type="tel"
                    value={form.deliveryPhone}
                    onChange={(e) => updateForm("deliveryPhone", e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.deliveryEmail}
                    onChange={(e) => updateForm("deliveryEmail", e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Adresse de livraison *
                  </label>
                  <input
                    type="text"
                    value={form.deliveryAddress}
                    onChange={(e) => updateForm("deliveryAddress", e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Ville
                  </label>
                  <input
                    type="text"
                    value={form.deliveryCity}
                    onChange={(e) => updateForm("deliveryCity", e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Région
                  </label>
                  <input
                    type="text"
                    value={form.deliveryRegion}
                    onChange={(e) => updateForm("deliveryRegion", e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <FaBox /> Produits
              </h2>

              <div className="relative mb-4">
                <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Rechercher un produit par nom ou marque..."
                  className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <p className="text-xs text-gray-500 mb-2">
                {filteredCatalog.length} produit(s) trouvé(s)
                {filteredCatalog.length > displayedCatalog.length
                  ? ` — ${displayedCatalog.length} premiers affichés, précisez la recherche`
                  : ""}
              </p>

              <div className="border rounded-lg divide-y max-h-64 overflow-y-auto mb-6">
                {filteredCatalog.length === 0 ? (
                  <p className="px-4 py-3 text-sm text-gray-500">
                    Aucun produit trouvé
                  </p>
                ) : (
                  displayedCatalog.map((product) => {
                    const image = getImage(product);
                    const disabled = product.stock <= 0;
                    return (
                      <div
                        key={product._id}
                        className="flex items-center gap-3 px-4 py-2"
                      >
                        {image ? (
                          <img
                            src={image}
                            alt={product.name}
                            className="w-10 h-10 object-cover rounded"
                          />
                        ) : (
                          <div className="w-10 h-10 bg-gray-100 rounded flex items-center justify-center text-gray-400">
                            <FaBox />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">
                            {product.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {(product.price || 0).toLocaleString()} FCFA · Stock:{" "}
                            {product.stock}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => addProduct(product)}
                          disabled={disabled}
                          className="text-blue-600 hover:text-blue-700 p-2 disabled:text-gray-300 disabled:cursor-not-allowed"
                          title="Ajouter"
                        >
                          <FaPlus />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              <h3 className="font-semibold text-gray-900 mb-3">
                Articles de la commande ({items.length})
              </h3>

              {items.length === 0 ? (
                <p className="text-sm text-gray-500">
                  Aucun article ajoutǸ pour le moment.
                </p>
              ) : (
                <div className="space-y-3">
                  {items.map((item) => {
                    const unitPrice = Number(item.unitPrice ?? item.product.price ?? 0) || 0;
                    return (
                      <div
                        key={item.product._id}
                        className="flex items-center gap-3 pb-3 border-b last:border-b-0"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">
                            {item.product.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            Catalogue: {(item.product.price || 0).toLocaleString()} FCFA / unitǸ
                          </p>
                        </div>
                        <input
                          type="number"
                          min="1"
                          max={item.product.stock}
                          value={item.quantity}
                          onChange={(e) =>
                            updateQuantity(item.product._id, e.target.value)
                          }
                          className="w-20 px-2 py-1 border rounded-lg text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                          title="QuantitǸ"
                        />
                        <input
                          type="number"
                          min="0"
                          value={item.unitPrice}
                          onChange={(e) => updateUnitPrice(item.product._id, e.target.value)}
                          className="w-32 px-2 py-1 border rounded-lg text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
                          title="Prix unitaire nǸgociǸ"
                        />
                        <p className="w-28 text-right text-sm font-bold text-gray-900">
                          {(unitPrice * item.quantity).toLocaleString()} FCFA
                        </p>
                        <button
                          type="button"
                          onClick={() => removeItem(item.product._id)}
                          className="text-red-600 hover:text-red-700 p-2"
                          title="Retirer"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                Paiement & statut
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Mode de paiement
                  </label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => updateForm("paymentMethod", e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method.value} value={method.value}>
                        {method.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Statut de la commande
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => updateForm("status", e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {STATUSES.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Statut paiement
                  </label>
                  <select
                    value={form.paymentStatus}
                    onChange={(e) => {
                      const value = e.target.value;
                      updateForm("paymentStatus", value);
                      updateForm("isPaid", value === "paid");
                    }}
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="pending">En attente</option>
                    <option value="awaiting">En attente confirmation</option>
                    <option value="paid">PayǸ</option>
                    <option value="failed">�%chouǸ</option>
                    <option value="refunded">RemboursǸ</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Code promo
                  </label>
                  <input
                    type="text"
                    value={form.promoCode}
                    onChange={(e) => updateForm("promoCode", e.target.value)}
                    placeholder="Optionnel"
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Livraison (FCFA)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.shippingCost}
                      onChange={(e) => updateForm("shippingCost", e.target.value)}
                      placeholder="Auto"
                      className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Remise (FCFA)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.discount}
                      onChange={(e) => updateForm("discount", e.target.value)}
                      placeholder="0"
                      className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Notes internes
                  </label>
                  <textarea
                    value={form.notes}
                    onChange={(e) => updateForm("notes", e.target.value)}
                    rows={3}
                    placeholder="NǸgociation, conditions, etc."
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Récapitulatif</h2>

              <div className="space-y-2 text-sm text-gray-700">
                <div className="flex justify-between">
                  <span>Sous-total</span>
                  <span>{subtotal.toLocaleString()} FCFA</span>
                </div>
                <div className="flex justify-between">
                  <span>Remise</span>
                  <span>-{discount.toLocaleString()} FCFA</span>
                </div>
                <div className="flex justify-between">
                  <span>Livraison</span>
                  <span>{shipping.toLocaleString()} FCFA</span>
                </div>
                <div className="flex justify-between font-bold text-gray-900 border-t pt-2">
                  <span>Total estimé</span>
                  <span>{total.toLocaleString()} FCFA</span>
                </div>
                <p className="text-xs text-gray-500">
                  Les prix unitaires modifiés sont appliqués à cette commande manuelle.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-6 w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <span className="inline-block animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                ) : (
                  <FaSave />
                )}
                {submitting ? "Création..." : "Créer la commande"}
              </button>

              <Link
                to="/orders"
                className="mt-3 w-full bg-white hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg font-semibold border flex items-center justify-center gap-2"
              >
                <FaTimes /> Annuler
              </Link>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateOrder;
