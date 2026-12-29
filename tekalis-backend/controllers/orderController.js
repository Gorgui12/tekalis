// ===============================================
// controllers/orderController.js
// ✅ FIX : utilise EmailService (consolidation email)
//    plus de nodemailer direct dans ce controller
// ✅ FIX : createWarranty appelé après création commande
// ===============================================
const crypto = require("crypto");
const Order = require("../models/Order");
const Product = require("../models/Product");
const Cart = require("../models/Cart");
const PromoCode = require("../models/PromoCode");
const User = require("../models/User");
const { escapeRegex } = require("../utils/regexEscape");
const { getInactiveCategoryIds, isProductInInactiveCategory } = require("../utils/categoryVisibility");
const EmailService = require("../services/emailService");
const warrantyController = require("./warrantyController");
const PricingService = require("../services/pricingService");
const Settings = require("../models/Settings");

// ===============================================
// POST /api/v1/orders — Créer une commande
// ===============================================
exports.createOrder = async (req, res) => {
  try {
    const {
      products,
      paymentMethod,
      deliveryName,
      deliveryPhone,
      deliveryEmail,
      deliveryAddress,
      deliveryCity,
      deliveryRegion,
      promoCode
    } = req.body;

    if (!products || products.length === 0) {
      return res.status(400).json({ message: "Aucun produit dans la commande" });
    }

    // Commande invité : `req.user` est absent (middleware optionalAuth).
    const userId = req.user?._id || null;
    const isGuest = !userId;

    // ─── Vérification et décrément du stock ───────────────────────────────────
    const productIds = products.map(p => p.product);
    const dbProducts = await Product.find({ _id: { $in: productIds } });

    const productMap = {};
    dbProducts.forEach(p => { productMap[p._id.toString()] = p; });

    const stockErrors = [];
    const inactiveCategoryIds = await getInactiveCategoryIds();
    for (const item of products) {
      const dbProduct = productMap[item.product];
      if (!dbProduct) {
        stockErrors.push(`Produit ${item.product} introuvable`);
        continue;
      }
      if (isProductInInactiveCategory(dbProduct.category, inactiveCategoryIds)) {
        stockErrors.push(`"${dbProduct.name}" n'est plus disponible`);
        continue;
      }
      if (dbProduct.stock < item.quantity) {
        stockErrors.push(`Stock insuffisant pour "${dbProduct.name}" (disponible: ${dbProduct.stock})`);
      }
    }

    if (stockErrors.length > 0) {
      return res.status(400).json({ message: "Problème de stock", errors: stockErrors });
    }

    // ─── Recalcul du prix côté serveur (jamais de confiance au client) ────────
    // Les prix unitaires et le total sont recalculés depuis les données
    // produits en base : le totalPrice/shippingCost envoyés par le client
    // sont ignorés (mass assignment / falsification de prix).
    const validProducts = products.map(item => ({
      product: item.product,
      quantity: item.quantity,
      price: productMap[item.product].price
    }));

    const pricing = await PricingService.calculateOrderTotal(
      validProducts,
      promoCode,
      userId
    );
    if (pricing.promoError) {
      return res.status(400).json({ message: pricing.promoError });
    }

    // ─── Créer la commande ────────────────────────────────────────────────────
    // Un jeton aléatoire est remis au client invité : c'est la seule preuve
    // d'accès à sa commande, l'ObjectId seul étant devinable.
    const guestAccessToken = isGuest
      ? crypto.randomBytes(24).toString("hex")
      : undefined;

    const newOrder = new Order({
      user: userId,
      products: validProducts,
      totalPrice: pricing.total,
      shippingCost: pricing.shippingCost,
      paymentMethod,
      deliveryName,
      deliveryPhone,
      deliveryAddress,
      deliveryCity: deliveryCity || "Dakar",
      deliveryRegion: deliveryRegion || "Dakar",
      ...(isGuest
        ? {
            customerInfo: {
              name: deliveryName,
              phone: deliveryPhone,
              email: deliveryEmail || undefined
            },
            guestAccessToken
          }
        : {})
    });

    await newOrder.save();

    // ─── Décrémenter le stock (opération atomique) ────────────────────────────
    const bulkOps = products.map(item => ({
      updateOne: {
        filter: { _id: item.product },
        update: {
          $inc: { stock: -item.quantity, salesCount: item.quantity }
        }
      }
    }));
    await Product.bulkWrite(bulkOps);

    // ─── Incrémenter l'usage du code promo ───────────────────────────────────
    if (promoCode) {
      try {
        const promoUpdate = { $inc: { usageCount: 1 } };
        // usedBy est un tableau d'utilisateurs : un invité n'y a pas sa place.
        if (userId) {
          promoUpdate.$push = {
            usedBy: {
              user: userId,
              usedAt: new Date(),
              orderAmount: pricing.total
            }
          };
        }
        await PromoCode.findOneAndUpdate(
          { code: promoCode.trim().toUpperCase(), isActive: true },
          promoUpdate
        );
      } catch (promoErr) {
        console.error("⚠️ Erreur mise à jour code promo:", promoErr.message);
      }
    }

    // ─── Vider le panier (le panier invité vit côté client) ──────────────────
    if (userId) {
      await Cart.findOneAndUpdate(
        { user: userId },
        { $set: { items: [], subtotal: 0, discount: 0, total: 0, promoCode: undefined } }
      );
    }

    // ─── Répondre immédiatement ───────────────────────────────────────────────
    res.status(201).json({ success: true, ...newOrder.toObject() });

    // ─── Tâches en arrière-plan (non bloquantes) ──────────────────────────────

    // ✅ FIX : Créer les garanties pour chaque produit de la commande
    // warrantyController.createWarranty n'était jamais appelé avant
    // (une garantie est rattachée à un compte : rien à créer pour un invité).
    if (userId) {
      warrantyController.createWarranty({
        _id: newOrder._id,
        user: userId,
        products: newOrder.products
      }).catch(err => console.error("⚠️ Erreur création garanties:", err.message));
    }

    // ✅ FIX : Email via EmailService (consolidation — plus de nodemailer direct)
    const populatedOrder = await Order.findById(newOrder._id)
      .populate("products.product", "name price images");

    const customer = {
      name: req.user?.name || deliveryName,
      email: req.user?.email || deliveryEmail || null
    };

    // Email de confirmation au client (non bloquant). Un invité sans email
    // n'en reçoit simplement pas : la commande reste valable.
    if (customer.email) {
      EmailService.sendOrderConfirmation(
        populatedOrder.toObject(),
        customer
      ).catch(err => console.error("⚠️ Email confirmation commande non envoyé:", err.message));
    }

    EmailService.notifyAdminNewOrder(
      { ...populatedOrder.toObject(), promoCode },
      customer
    ).catch(err => console.error("⚠️ Email admin non envoyé:", err.message));

  } catch (error) {
    console.error("❌ Erreur createOrder:", error);
    res.status(500).json({ message: error.message });
  }
};

// ===============================================
// POST /api/v1/admin/orders �?" CrǸer une commande/facture manuelle (Admin)
// Permet �� l'admin de saisir une commande au nom d'un client existant
// ou invitǸ, avec possibilitǸ de nǸgocier prix, remise et livraison.
// ===============================================
exports.createManualOrder = async (req, res) => {
  try {
    const {
      userId = null,
      deliveryName,
      deliveryPhone,
      deliveryEmail,
      deliveryAddress,
      deliveryCity,
      deliveryRegion,
      paymentMethod = "cash",
      promoCode,
      status = "pending",
      isPaid = false,
      paymentStatus,
      products,
      shippingCost,
      discount,
      notes,
      source = "admin"
    } = req.body;

    if (!Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ message: "Aucun produit dans la commande" });
    }

    if (!["site", "whatsapp", "admin"].includes(source)) {
      return res.status(400).json({ message: "Canal de commande invalide" });
    }

    const validStatuses = ["pending", "processing", "shipped", "delivered", "cancelled"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Statut invalide" });
    }

    const validPaymentMethods = ["cash", "online", "wave", "om", "free", "card"];
    if (!validPaymentMethods.includes(paymentMethod)) {
      return res.status(400).json({ message: "Mode de paiement invalide" });
    }

    const validPaymentStatuses = ["pending", "awaiting", "paid", "failed", "refunded"];
    if (paymentStatus && !validPaymentStatuses.includes(paymentStatus)) {
      return res.status(400).json({ message: "Statut de paiement invalide" });
    }

    // �"?�"?�"? Client existant ou commande invitǸ �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
    let user = null;
    if (userId) {
      user = await User.findById(userId).select("name email phone");
      if (!user) {
        return res.status(404).json({ message: "Client introuvable" });
      }
    }

    const name = String(deliveryName || user?.name || "").trim();
    const phone = String(deliveryPhone || user?.phone || "").trim();
    const email = String(deliveryEmail || user?.email || "").trim();
    const address = String(deliveryAddress || "").trim();

    if (!name || !phone || !address) {
      return res.status(400).json({
        message: "Le nom, le tǸlǸphone et l'adresse de livraison sont requis"
      });
    }

    // �"?�"?�"? Normalisation et vǸrification du stock �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
    const normalized = products.map(item => {
      const rawPrice = item.price;
      const hasCustomPrice = rawPrice !== undefined && rawPrice !== null && rawPrice !== "";
      return {
        product: item.product || item.productId,
        quantity: Math.max(1, parseInt(item.quantity, 10) || 1),
        customPrice: hasCustomPrice ? Number(rawPrice) : null
      };
    });

    const invalidPrice = normalized.find(
      item => item.customPrice !== null && (!Number.isFinite(item.customPrice) || item.customPrice < 0)
    );
    if (invalidPrice) {
      return res.status(400).json({ message: "Prix de ligne invalide" });
    }

    const productIds = normalized.map(p => p.product);
    const dbProducts = await Product.find({ _id: { $in: productIds } });
    const productMap = {};
    dbProducts.forEach(p => { productMap[p._id.toString()] = p; });

    const stockErrors = [];
    for (const item of normalized) {
      const dbProduct = productMap[item.product];
      if (!dbProduct) {
        stockErrors.push(`Produit ${item.product} introuvable`);
        continue;
      }
      if (dbProduct.stock < item.quantity) {
        stockErrors.push(
          `Stock insuffisant pour "${dbProduct.name}" (disponible: ${dbProduct.stock})`
        );
      }
    }
    if (stockErrors.length > 0) {
      return res.status(400).json({ message: "Probl��me de stock", errors: stockErrors });
    }

    // �"?�"?�"? Calcul des prix (override admin autorisǸ pour nǸgociation) �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
    const validProducts = normalized.map(item => ({
      product: item.product,
      quantity: item.quantity,
      price: Math.round(item.customPrice !== null ? item.customPrice : productMap[item.product].price)
    }));

    const subtotal = validProducts.reduce((sum, item) => sum + item.price * item.quantity, 0);

    let manualDiscount = Number(discount || 0);
    let manualShipping = shippingCost !== undefined && shippingCost !== null && shippingCost !== ""
      ? Number(shippingCost)
      : null;

    if (!Number.isFinite(manualDiscount) || manualDiscount < 0) {
      return res.status(400).json({ message: "Remise invalide" });
    }
    if (manualShipping !== null && (!Number.isFinite(manualShipping) || manualShipping < 0)) {
      return res.status(400).json({ message: "Frais de livraison invalides" });
    }

    let promoDiscount = 0;
    if (promoCode) {
      const pricing = await PricingService.calculateOrderTotal(
        validProducts.map(p => ({ ...p })),
        promoCode,
        user?._id || null
      );
      if (pricing.promoError) {
        return res.status(400).json({ message: pricing.promoError });
      }
      promoDiscount = Number(pricing.discount || 0);
      if (manualShipping === null) manualShipping = Number(pricing.shippingCost || 0);
    }

    if (manualShipping === null) {
      const settings = await Settings.findById("site_settings").lean();
      const freeThreshold = settings?.shipping?.freeShippingThreshold ?? 50000;
      const standardCost = settings?.shipping?.standardCost ?? 2500;
      manualShipping = subtotal >= freeThreshold ? 0 : standardCost;
    }

    const totalDiscount = Math.min(subtotal, Math.round(manualDiscount + promoDiscount));
    const total = Math.max(0, Math.round(subtotal - totalDiscount + manualShipping));

    const resolvedPaymentStatus = paymentStatus || (isPaid ? "paid" : "pending");
    const resolvedIsPaid = resolvedPaymentStatus === "paid" || !!isPaid;

    const newOrder = new Order({
      user: user?._id || null,
      products: validProducts,
      totalPrice: total,
      shippingCost: Math.round(manualShipping),
      discount: totalDiscount,
      notes: String(notes || "").trim().slice(0, 2000),
      isManual: true,
      source,
      paymentMethod,
      paymentStatus: resolvedPaymentStatus,
      isPaid: resolvedIsPaid,
      paidAt: resolvedIsPaid ? new Date() : undefined,
      status,
      deliveryName: name,
      deliveryPhone: phone,
      deliveryAddress: address,
      deliveryCity: deliveryCity || "Dakar",
      deliveryRegion: deliveryRegion || "Dakar",
      ...(user
        ? {}
        : {
            customerInfo: {
              name,
              phone,
              email: email || undefined
            }
          })
    });

    await newOrder.save();

    // ─── Décrémenter le stock (sauf commande déjà annulée) ──────────────────
    if (status !== "cancelled") {
      const bulkOps = normalized.map(item => ({
        updateOne: {
          filter: { _id: item.product },
          update: { $inc: { stock: -item.quantity, salesCount: item.quantity } }
        }
      }));
      await Product.bulkWrite(bulkOps);
    }

    // ─── Incrémenter l'usage du code promo ──────────────────────────────────
    if (promoCode && status !== "cancelled") {
      try {
        const promoUpdate = { $inc: { usageCount: 1 } };
        if (user) {
          promoUpdate.$push = {
            usedBy: {
              user: user._id,
              usedAt: new Date(),
              orderAmount: total
            }
          };
        }
        await PromoCode.findOneAndUpdate(
          { code: promoCode.trim().toUpperCase(), isActive: true },
          promoUpdate
        );
      } catch (promoErr) {
        console.error("⚠️ Erreur mise à jour code promo:", promoErr.message);
      }
    }

    // ─── Vider le panier du client s'il en a un ─────────────────────────────
    if (user) {
      await Cart.findOneAndUpdate(
        { user: user._id },
        { $set: { items: [], subtotal: 0, discount: 0, total: 0, promoCode: undefined } }
      );
    }

    const populatedOrder = await Order.findById(newOrder._id)
      .populate("user", "name email phone")
      .populate("products.product", "name price images");

    res.status(201).json({ success: true, order: populatedOrder });

    // ─── Tâches en arrière-plan ──────────────────────────────────────────────
    if (user && status !== "cancelled") {
      warrantyController.createWarranty({
        _id: newOrder._id,
        user: user._id,
        products: newOrder.products
      }).catch(err => console.error("⚠️ Erreur création garanties:", err.message));
    }

    if (email) {
      EmailService.sendOrderConfirmation(
        populatedOrder.toObject(),
        { name, email }
      ).catch(err => console.error("⚠️ Email confirmation commande non envoyé:", err.message));
    }
  } catch (error) {
    console.error("❌ Erreur createManualOrder:", error);
    res.status(500).json({ message: error.message });
  }
};

// ===============================================
// GET /api/v1/orders — Toutes les commandes (Admin)
// ===============================================
exports.getAllOrders = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      paymentStatus,
      search
    } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { orderNumber: { $regex: safeSearch, $options: "i" } },
        { deliveryName: { $regex: safeSearch, $options: "i" } },
        { deliveryPhone: { $regex: safeSearch, $options: "i" } }
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate("user", "name email")
        .populate("products.product", "name price images")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Order.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      orders,
      pagination: {
        page: Number(page),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ===============================================
// GET /api/v1/orders/my-orders — Commandes utilisateur
// ===============================================
exports.getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .populate("products.product", "name price images")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ===============================================
// GET /api/v1/orders/:id — Détail commande
// ===============================================
exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("user", "name email phone")
      .populate("products.product", "name price images warranty");

    if (!order) {
      return res.status(404).json({ message: "Commande introuvable" });
    }

    const isOwner =
      order.user && order.user._id.toString() === req.user._id.toString();
    // Un admin doit pouvoir consulter une commande invité (order.user null).
    if (!isOwner && !req.user.isAdmin) {
      return res.status(403).json({ message: "Accès refusé" });
    }

    res.status(200).json({ success: true, order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ===============================================
// GET /api/v1/orders/guest/:id?token=... — Commande invité
// ===============================================
// Route publique : le jeton opaque généré à la création (guestAccessToken)
// fait office de preuve d'accès. On ne renvoie aucune donnée de compte.
exports.getGuestOrder = async (req, res) => {
  try {
    const { token } = req.query;

    if (!token || typeof token !== "string") {
      return res.status(403).json({ message: "Accès refusé" });
    }

    const order = await Order.findById(req.params.id)
      .populate("products.product", "name price images");

    if (!order) {
      return res.status(404).json({ message: "Commande introuvable" });
    }

    const expected = order.guestAccessToken;
    if (!expected) {
      return res.status(403).json({ message: "Accès refusé" });
    }

    // Comparaison à temps constant (mêmes longueurs sinon timingSafeEqual jette).
    const a = Buffer.from(token);
    const b = Buffer.from(expected);
    const valid = a.length === b.length && crypto.timingSafeEqual(a, b);

    if (!valid) {
      return res.status(403).json({ message: "Accès refusé" });
    }

    res.status(200).json({ success: true, order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ===============================================
// PUT /api/v1/orders/:id/cancel — Annuler sa commande (client)
// ===============================================
exports.cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: "Commande introuvable" });
    }

    // Seul le propriétaire (ou un admin) peut annuler. Une commande invité
    // n'a pas de propriétaire connecté : annulation réservée au service client.
    const isOwner =
      order.user && order.user.toString() === req.user._id.toString();
    if (!isOwner && !req.user.isAdmin) {
      return res.status(403).json({ message: "Accès refusé" });
    }

    if (order.status === "cancelled") {
      return res.status(400).json({ message: "Cette commande est déjà annulée" });
    }

    // Une commande expédiée ou livrée ne peut plus être annulée par le client
    if (["shipped", "delivered"].includes(order.status) && !req.user.isAdmin) {
      return res.status(400).json({
        message: "Cette commande ne peut plus être annulée. Contactez le service client."
      });
    }

    order.status = "cancelled";
    await order.save();

    // Remettre le stock (création de commande l'avait décrémenté)
    const bulkOps = order.products.map(item => ({
      updateOne: {
        filter: { _id: item.product },
        update: { $inc: { stock: item.quantity, salesCount: -item.quantity } }
      }
    }));
    if (bulkOps.length > 0) await Product.bulkWrite(bulkOps);

    res.status(200).json({ success: true, message: "Commande annulée", order });

    // Email de mise à jour de statut au client (non bloquant)
    const populated = await Order.findById(order._id).populate("user", "name email");
    if (populated?.user?.email) {
      EmailService.sendOrderStatusUpdate(populated, populated.user, "cancelled")
        .catch(err => console.error("⚠️ Email annulation non envoyé:", err.message));
    }
  } catch (error) {
    console.error("❌ Erreur cancelOrder:", error);
    res.status(500).json({ message: error.message });
  }
};

// ===============================================
// PUT /api/v1/orders/:id/status — Modifier statut (Admin)
// ===============================================
exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const validStatuses = ["pending", "processing", "shipped", "delivered", "cancelled"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Statut invalide" });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate("user", "name email");

    if (!order) {
      return res.status(404).json({ message: "Commande introuvable" });
    }

    // Remettre le stock en cas d'annulation
    if (status === "cancelled") {
      const bulkOps = order.products.map(item => ({
        updateOne: {
          filter: { _id: item.product },
          update: { $inc: { stock: item.quantity, salesCount: -item.quantity } }
        }
      }));
      await Product.bulkWrite(bulkOps);
    }

    res.status(200).json({ success: true, order });

    // Email de mise à jour de statut au client (non bloquant).
    // Commande invité : les coordonnées viennent de customerInfo.
    const recipient = order.user?.email
      ? order.user
      : order.customerInfo?.email
        ? { name: order.customerInfo.name || order.deliveryName, email: order.customerInfo.email }
        : null;

    if (recipient) {
      EmailService.sendOrderStatusUpdate(order, recipient, status)
        .catch(err => console.error("⚠️ Email statut non envoyé:", err.message));
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ===============================================
// PUT /api/v1/orders/:id/pay — Marquer comme payé (Admin)
// ===============================================
exports.markAsPaid = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Commande introuvable" });
    }

    order.isPaid = true;
    order.paidAt = new Date();
    order.paymentStatus = "paid";
    if (order.status === "pending") order.status = "processing";

    await order.save();

    res.status(200).json({ success: true, message: "Commande marquée comme payée", order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ===============================================
// DELETE /api/v1/orders/:id — Supprimer (Admin)
// ===============================================
exports.deleteOrder = async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Commande introuvable" });
    }
    res.status(200).json({ success: true, message: "Commande supprimée" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = exports;