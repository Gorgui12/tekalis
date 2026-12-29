const Product = require("../models/Product");
const Category = require("../models/Category");
const { escapeRegex } = require("../utils/regexEscape");
const { getInactiveCategoryIds, isProductInInactiveCategory, applyActiveCategoryFilter } = require("../utils/categoryVisibility");

// ===============================================
// Liste blanche de champs produit — empêche l'assignation
// de masse (un client ne peut pas injecter rating,
// salesCount, viewCount, etc. via le body).
// ===============================================
const PRODUCT_FIELDS = [
  "name", "slug", "description", "price", "comparePrice", "stock",
  "images", "category", "brand", "specs", "solar", "warranty", "tags",
  "status", "isFeatured", "homepageSection", "metaTitle", "metaDescription",
  "gtin", "mpn", "weight", "condition"
];

const pickFields = (source, allowedKeys) => {
  const result = {};
  for (const key of allowedKeys) {
    if (source[key] !== undefined) result[key] = source[key];
  }
  return result;
};

// ===============================================
// Slug : unicité SANS toucher à l'URL du premier produit.
//
// L'ancien panel admin ajoutait `Date.now()` à chaque import, ce qui
// produisait /products/<nom>-1790729696190 : la même fiche changeait d'URL
// à chaque réimport et toutes les URL déjà indexées passaient en 404.
// Ici on garde le slug tel quel s'il est libre, et on ne suffixe qu'en cas
// de vrai conflit (-2, -3, ...), ce qui est déterministe et lisible.
// Conséquence : réimporter le même catalogue conserve les URL.
//
// slugify() n'est qu'un filet de sécurité pour un produit créé SANS slug.
// Il suit generateSlug() du panel admin : toute suite de non alphanumériques
// (points décimaux, apostrophes, slashes) devient un seul tiret, donc
// "3.0" -> "3-0" et "d'Air" -> "d-air". En import, le slug vient de la
// colonne `slug` du fichier et traverse resolveUniqueSlug() intact
// (175/179 identiques au pipeline ; les 4 écarts sont des slugs édités à la
// main dans sources.csv, pas une règle). Ne jamais régénérer un slug
// existant depuis le nom : cela changerait l'URL d'un produit indexé.
// ===============================================
const slugify = (text) =>

  String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const resolveUniqueSlug = async (baseSlug, excludeId = null) => {
  const base = baseSlug || "produit";
  const query = (slug) =>
    excludeId ? Product.findOne({ slug, _id: { $ne: excludeId } }) : Product.findOne({ slug });

  if (!(await query(base))) return base;

  for (let i = 2; i <= 200; i++) {
    const candidate = `${base}-${i}`;
    if (!(await query(candidate))) return candidate;
  }
  // Repli : on ne bloque jamais la création sur un slug exotique.
  // Fallback incremental deterministe (évite les doublons produits par Date.now())
  let fallback = 201;
  while (fallback <= 9999) {
    const candidate = `${base}-${fallback}`;
    if (!(await query(candidate))) return candidate;
    fallback += 1;
  }
  throw new Error(`Impossible de générer un slug unique pour ${base}`);
};

// ===============================================
// Utilitaire : résoudre les catégories
// ===============================================
const resolveCategoryIds = async (categoryInput) => {
  if (!categoryInput || categoryInput.length === 0) return [];
  const resolvedIds = [];
  for (const cat of categoryInput) {
    if (/^[a-f\d]{24}$/i.test(String(cat))) {
      resolvedIds.push(cat);
      continue;
    }
    let found = await Category.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(cat.trim())}$`, "i") }
    });
    if (!found) {
      found = await Category.create({
        name: cat.trim(),
        slug: cat.trim().toLowerCase().replace(/\s+/g, "-")
      });
    }
    resolvedIds.push(found._id);
  }
  return resolvedIds;
};

// ===============================================
// GET /api/v1/products
// Implémentation commune. `includeInactiveCategories` permet à
// l'admin de voir aussi les produits des catégories désactivées
// (vue publique : ils sont masqués).
// ===============================================
const listProducts = async (req, res, { includeInactiveCategories = false } = {}) => {
  try {
    const {
      sort = "newest",
      page = 1,
      limit = 20,
      search,
      category,
      brand,
      status,
      minPrice,
      maxPrice,
      featured,
      homepageSection,
      fields,
      stock
    } = req.query;

    const filter = {};
    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
        { brand: { $regex: safeSearch, $options: "i" } }
      ];
    }
    if (category) {
      const rawValues = String(category).split(",").map(v => v.trim()).filter(Boolean);
      const objectIds = rawValues.filter(v => /^[a-f\d]{24}$/i.test(v));
      const slugs = rawValues.filter(v => !/^[a-f\d]{24}$/i.test(v));
      const resolvedIds = [...objectIds];
      if (slugs.length) {
        const matchedIds = await Category.find({ slug: { $in: slugs } }).distinct("_id");
        resolvedIds.push(...matchedIds.map(id => String(id)));
      }
      filter.category = { $in: resolvedIds.length ? resolvedIds : [null] };
    }
    if (brand) {
      const brands = String(brand).split(",").map(b => b.trim()).filter(Boolean);
      filter.brand = brands.length > 1
        ? { $in: brands.map(b => new RegExp(`^${escapeRegex(b)}$`, "i")) }
        : { $regex: new RegExp(escapeRegex(brand), "i") };
    }
    if (status) filter.status = status;
    if (stock === "instock") filter.stock = { $gt: 0 };
    else if (stock === "low") filter.stock = { $gt: 0, $lt: 10 };
    else if (stock === "out") filter.stock = 0;
    if (featured === "true") filter.isFeatured = true;
    // "homepageSection" (new / bestseller / promo) : retourne exactement les
    // produits choisis en admin pour cette section de la page d'accueil.
    if (homepageSection === "any") {
      filter.homepageSection = { $in: ["new", "bestseller", "promo"] };
    } else if (homepageSection && homepageSection !== "none") {
      filter.homepageSection = homepageSection;
    }
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    // Exclure les produits rattachés à une catégorie inactive (vue publique)
    // Sauf si la requête provient d'une page catégorie où on veut voir
    // tous les produits de cette catégorie active.
    if (!includeInactiveCategories) {
      const inactiveCategoryIds = await getInactiveCategoryIds();
      applyActiveCategoryFilter(filter, inactiveCategoryIds);
    }

    const sortMap = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      rating: { "rating.average": -1 },
      bestseller: { salesCount: -1 },
      popular: { salesCount: -1 },
      name_asc: { name: 1 },
      name_desc: { name: -1 }
    };
    const normalizedSort = String(sort).replace(/-/g, "_");
    const sortQuery = sortMap[normalizedSort] || sortMap.newest;

    // Projection optionnelle : "fields=a,b,c" réduit la taille des réponses
    // (utilisé par le sitemap qui n'a besoin que de _id, slug, status, updatedAt).
    const projection = String(fields || "")
      .split(",")
      .map(f => f.trim())
      .filter(Boolean)
      .reduce((acc, f) => { acc[f] = 1; return acc; }, {});

    const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
    const limitNum = Math.min(200, Math.max(1, Number.parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .select(projection)
        .sort(sortQuery)
        .skip(skip)
        .limit(limitNum)
        .populate("category", "name slug isActive")
        .lean(),
      Product.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      data: products,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
        hasNext: pageNum < Math.ceil(total / limitNum),
        hasPrev: pageNum > 1
      }
    });
  } catch (error) {
    console.error("❌ Erreur getProducts:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/v1/products — vue publique (produits des catégories inactives masqués)
exports.getProducts = (req, res) =>
  listProducts(req, res, {
    includeInactiveCategories: req.query.includeInactiveCategories === "true",
  });

// GET /api/v1/admin/products — vue admin (inclut les catégories inactives)
exports.getAdminProducts = (req, res) =>
  listProducts(req, res, { includeInactiveCategories: true });

// ===============================================
// GET /api/v1/products/:id
// ===============================================
const findProductByIdOrSlug = async (req, res, { includeInactiveCategories = false } = {}) => {
  try {
    const { id } = req.params;
    const query = /^[a-f\d]{24}$/i.test(id) ? { _id: id } : { slug: id };

    const product = await Product.findOne(query)
      .populate("category", "name slug")
      .lean();

    if (!product) {
      return res.status(404).json({ success: false, message: "Produit introuvable" });
    }

    // Produit rattaché à une catégorie inactive → considéré comme inactif
    if (!includeInactiveCategories) {
      const inactiveCategoryIds = await getInactiveCategoryIds();
      if (isProductInInactiveCategory(product.category, inactiveCategoryIds)) {
        return res.status(404).json({ success: false, message: "Produit introuvable" });
      }
    }

    // Incrémenter les vues de façon non bloquante
    Product.findByIdAndUpdate(product._id, { $inc: { viewCount: 1 } }).exec();

    res.status(200).json({ success: true, data: product });
  } catch (error) {
    console.error("❌ Erreur getProductById:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/v1/products/:id — vue publique
exports.getProductById = (req, res) => findProductByIdOrSlug(req, res);

// GET /api/v1/admin/products/:id — vue admin (inclut les catégories inactives)
exports.getAdminProductById = (req, res) =>
  findProductByIdOrSlug(req, res, { includeInactiveCategories: true });

// ===============================================
// POST /api/v1/products — Admin uniquement
// ===============================================
exports.createProduct = async (req, res) => {
  try {
    const data = pickFields(req.body, PRODUCT_FIELDS);
    const categoryIds = await resolveCategoryIds(data.category || []);
    const images = (data.images || []).filter(img => img.url && img.url.trim() !== "");

    const productData = {
      ...data,
      category: categoryIds,
      images: images.length > 0 ? images : [],
      price: Number(data.price) || 0,
      comparePrice: data.comparePrice ? Number(data.comparePrice) : undefined,
      stock: Number(data.stock) || 0
    };

    if (!productData.slug && productData.name) {
      productData.slug = slugify(productData.name);
    }
    productData.slug = await resolveUniqueSlug(productData.slug);

    const product = await Product.create(productData);

    res.status(201).json({
      success: true,
      data: product,
      message: "Produit créé avec succès"
    });
  } catch (error) {
    console.error("❌ Erreur createProduct:", error);
    if (error.code === 11000 && error.keyPattern?.slug) {
      return res.status(409).json({
        success: false,
        message: `Un produit avec ce slug existe déjà : ${error.keyValue?.slug}`
      });
    }
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ success: false, message: "Données invalides", details: messages });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// ===============================================
// POST /api/v1/products/bulk — Admin uniquement
// ===============================================
exports.bulkCreateProducts = async (req, res) => {
  try {
    const { products } = req.body;

    console.log(`📦 Bulk import: ${products.length} produits à importer`);

    if (!Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ success: false, message: "Aucun produit fourni" });
    }

    if (products.length > 500) {
      return res.status(400).json({ success: false, message: "Maximum 500 produits par import" });
    }

    const results = { success: [], failed: [] };

    for (let i = 0; i < products.length; i++) {
      const data = products[i];
      try {
        const categoryIds = await resolveCategoryIds(data.category || []);
        const images = (data.images || []).filter(img => img.url?.trim());

        const productData = {
          ...data,
          category: categoryIds,
          images,
          price: Number(data.price) || 0,
          stock: Number(data.stock) || 0
        };

        if (!productData.slug && productData.name) {
          productData.slug = slugify(productData.name);
        }
        // Ne suffixe que si le slug est vraiment pris : réimporter le
        // catalogue conserve alors les URL d'origine.
        productData.slug = await resolveUniqueSlug(productData.slug);

        const product = await Product.create(productData);
        results.success.push({ name: product.name, id: product._id });
        console.log(`✅ [${i+1}/${products.length}] Importé: ${product.name}`);
      } catch (err) {
        console.error(`❌ [${i+1}/${products.length}] Échec: ${data.name || "?"} - ${err.message}`);
        results.failed.push({
          name: data.name || "?",
          error: err.code === 11000 ? "Slug dupliqué" : err.message
        });
      }
    }

    console.log(`📊 Résumé import: ${results.success.length} succès, ${results.failed.length} échecs`);

    res.status(207).json({
      success: true,
      summary: {
        total: products.length,
        imported: results.success.length,
        failed: results.failed.length
      },
      results
    });
  } catch (error) {
    console.error("❌ Erreur bulkCreateProducts:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ===============================================
// PUT /api/v1/products/:id — Admin uniquement
// ===============================================
exports.updateProduct = async (req, res) => {
  try {
    const data = pickFields(req.body, PRODUCT_FIELDS);

    // ⚠️ Mise à jour partielle : on ne réécrit que les champs réellement
    // envoyés dans le body. L'action rapide "Section accueil" de l'admin
    // n'envoie que `homepageSection` → il ne faut SURTOUT pas écraser
    // `category` et `images` par des tableaux vides.
    const update = { ...data };
    if (data.category !== undefined) {
      update.category = await resolveCategoryIds(data.category || []);
    }
    if (data.images !== undefined) {
      update.images = (data.images || []).filter(img => img.url?.trim());
    }
    if (data.price !== undefined) update.price = Number(data.price) || 0;
    if (data.comparePrice !== undefined) {
      update.comparePrice = data.comparePrice ? Number(data.comparePrice) : undefined;
    }
    if (data.stock !== undefined) update.stock = Number(data.stock) || 0;

    const updated = await Product.findByIdAndUpdate(
      req.params.id,
      update,
      { new: true, runValidators: true }
    ).populate("category", "name slug");

    if (!updated) {
      return res.status(404).json({ success: false, message: "Produit introuvable" });
    }

    res.status(200).json({
      success: true,
      data: updated,
      message: "Produit mis à jour avec succès"
    });
  } catch (error) {
    console.error("❌ Erreur updateProduct:", error);
    if (error.code === 11000 && error.keyPattern?.slug) {
      return res.status(409).json({
        success: false,
        message: `Un autre produit utilise déjà le slug : ${error.keyValue?.slug}`
      });
    }
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ success: false, message: "Données invalides", details: messages });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// ===============================================
// DELETE /api/v1/products/:id — Admin uniquement
// ===============================================
exports.deleteProduct = async (req, res) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);

    if (!deleted) {
      return res.status(404).json({ success: false, message: "Produit introuvable" });
    }

    res.status(200).json({
      success: true,
      message: "Produit supprimé avec succès"
    });
  } catch (error) {
    console.error("❌ Erreur deleteProduct:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = exports;
