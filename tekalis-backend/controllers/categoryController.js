// ===============================================
// 8. CONTROLLER - categoryController.js
// Logique complexe de filtration
// ===============================================
const Product = require("../models/Product");
const Category = require("../models/Category");
const { escapeRegex } = require("../utils/regexEscape");

exports.getProductsByCategory = async (req, res) => {
  try {
    const { slug } = req.params;
    const {
      page = 1,
      limit = 12,
      sort = "-createdAt",
      minPrice,
      maxPrice,
      brand,
      processor,
      ram,
      storage,
      screen,
      rating,
      inStock,
      search
    } = req.query;

    // Trouver la catégorie
    const category = await Category.findOne({ slug, isActive: true });
    if (!category) {
      return res.status(404).json({ message: "Catégorie introuvable" });
    }

    // Construction du filtre dynamique
    const filter = { category: category._id };
    
    // Filtres de prix
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    
    // Filtres de marque (multiple)
    if (brand) {
      filter.brand = { $in: brand.split(",") };
    }
    
    // Filtres de spécifications (Logique complexe)
    if (processor) {
      filter["specs.processorBrand"] = { $in: processor.split(",") };
    }
    
    if (ram) {
      // Ex: ram=8GB,16GB,32GB
      const ramValues = ram.split(",");
      filter["specs.ram"] = { $in: ramValues };
    }
    
    if (storage) {
      // Ex: storage=256GB,512GB,1TB
      const storageValues = storage.split(",");
      filter["specs.storage"] = { $in: storageValues };
    }
    
    if (screen) {
      // Ex: screen=13-14,15-16
      const screenRanges = screen.split(",");
      const screenFilters = screenRanges.map(range => {
        if (range === "13-14") return { "specs.screen": /^1[34]/ };
        if (range === "15-16") return { "specs.screen": /^1[56]/ };
        if (range === "17+") return { "specs.screen": /^(1[789]|[2-9][0-9])/ };
        return null;
      }).filter(Boolean);
      
      if (screenFilters.length > 0) {
        filter.$or = screenFilters;
      }
    }
    
    // Filtre de notation
    if (rating) {
      filter["rating.average"] = { $gte: Number(rating) };
    }
    
    // Stock disponible uniquement
    if (inStock === "true") {
      filter.stock = { $gt: 0 };
    }

    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { brand: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } }
      ];
    }

    // On ne filtre pas les produits par catégorie inactive ici car
    // la catégorie courante est déjà vérifiée comme étant active (line 28).
    // Le filtre par catégorie inactive s'applique seulement sur la liste
    // publique générale (/products) pour masher les produits orphelins.

    // Tri
    let sortOption = {};
    switch (sort) {
      case "price-asc":
      case "price_asc":
        sortOption = { price: 1 };
        break;
      case "price-desc":
      case "price_desc":
        sortOption = { price: -1 };
        break;
      case "rating":
        sortOption = { "rating.average": -1, "rating.count": -1 };
        break;
      case "popular":
      case "bestseller":
        sortOption = { salesCount: -1 };
        break;
      case "name":
      case "name-asc":
      case "name_asc":
        sortOption = { name: 1 };
        break;
      case "name-desc":
      case "name_desc":
        sortOption = { name: -1 };
        break;
      default:
        sortOption = { createdAt: -1 };
    }

    // Pagination
    const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [products, total, availableFilters] = await Promise.all([
      Product.find(filter)
        .populate("category", "name slug")
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Product.countDocuments(filter),
      // Options de filtres calculées sur toute la catégorie (indépendamment
      // des filtres de marque/prix actifs) pour que la sidebar reste stable.
      Product.aggregate([
      {
        $match: { category: category._id }
      },
      {
        $group: {
          _id: null,
          brands: { $addToSet: "$brand" },
          processors: { $addToSet: "$specs.processorBrand" },
          rams: { $addToSet: "$specs.ram" },
          storages: { $addToSet: "$specs.storage" },
          minPrice: { $min: "$price" },
          maxPrice: { $max: "$price" }
        }
      }
    ])
    ]);

    res.status(200).json({
      success: true,
      category: {
        name: category.name,
        slug: category.slug,
        seoDescription: category.seoDescription,
        banner: category.banner
      },
      products,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      },
      availableFilters: availableFilters[0] || {}
    });
  } catch (error) {
    console.error("❌ Erreur getProductsByCategory:", error);
    res.status(500).json({ message: error.message });
  }
};

// Récupérer toutes les catégories (pour menu)
exports.getAllCategories = async (req, res) => {
  try {
    const categories = await Category.find({ isActive: true })
      .sort({ order: 1, name: 1 })
      .lean();
    
    // Organiser en hiérarchie
    const rootCategories = categories.filter(c => !c.parent);
    const categoriesWithChildren = rootCategories.map(root => ({
      ...root,
      children: categories.filter(c => 
        c.parent && c.parent.toString() === root._id.toString()
      )
    }));
    
    res.status(200).json({
      success: true,
      categories: categoriesWithChildren
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

