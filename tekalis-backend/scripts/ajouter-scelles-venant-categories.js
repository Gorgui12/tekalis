const mongoose = require("mongoose");
const Product = require("../models/Product");
const Category = require("../models/Category");

const APPLY = process.argv.includes("--apply");

const CATEGORY_DEFS = [
  {
    slug: "smartphones",
    name: "Smartphones",
    seoTitle: "Smartphones venant à Dakar - iPhone & Samsung | Tekalis",
    seoDescription: "Smartphones venant iPhone et Samsung à Dakar. Appareils d’occasion contrôlés, prix FCFA, livraison 24-48h au Sénégal.",
  },
  {
    slug: "smartphones-scelles",
    name: "Smartphones scellés",
    seoTitle: "Smartphones scellés neufs à Dakar - Prix FCFA | Tekalis",
    seoDescription: "Smartphones scellés neufs à Dakar : iPhone, Samsung, Xiaomi. Neufs sous emballage, garantie, livraison 24-48h au Sénégal.",
  },
  {
    slug: "ordinateurs",
    name: "Ordinateurs",
    seoTitle: "Ordinateurs portables venant à Dakar - Prix FCFA | Tekalis",
    seoDescription: "Ordinateurs portables venant à Dakar : HP, Dell, Lenovo. PC d’occasion contrôlés, prix FCFA, livraison 24-48h au Sénégal.",
  },
  {
    slug: "laptops",
    name: "Laptops",
    seoTitle: "Laptops scellés neufs à Dakar - MacBook, HP, Dell | Tekalis",
    seoDescription: "Laptops scellés neufs à Dakar : MacBook, HP, Dell, Lenovo. Neufs sous emballage, garantie, livraison au Sénégal.",
  },
  {
    slug: "tablettes",
    name: "Tablettes",
    seoTitle: "Tablettes venant à Dakar - iPad & Android | Tekalis",
    seoDescription: "Tablettes venant à Dakar : iPad, Samsung, Lenovo. Tablettes d’occasion contrôlées, prix FCFA, livraison Sénégal.",
  },
  {
    slug: "tablettes-scelles",
    name: "Tablettes scellées",
    seoTitle: "Tablettes scellées neuves à Dakar - iPad, Samsung | Tekalis",
    seoDescription: "Tablettes scellées neuves à Dakar : iPad, Samsung, Lenovo. Neuves sous emballage, garantie, livraison Sénégal.",
  },
];

const VENANT_TO_SCELLE = {
  smartphones: "smartphones-scelles",
  ordinateurs: "laptops",
  tablettes: "tablettes-scelles",
};

const LENOVO_VENANT_PRICE = 140000;
const LENOVO_SCELLE_PRICE = Math.round(LENOVO_VENANT_PRICE * 1.3);
const LENOVO_PRODUCTS = [
  {
    name: "Tablette Lenovo M10 Venant",
    slug: "tablette-lenovo-m10-venant",
    description:
      "Tablette Lenovo M10 venant, contrôlée avant mise en vente. Idéale pour navigation, vidéos, études et usage familial. Livraison 24-48h à Dakar et partout au Sénégal.",
    shortDescription: "Lenovo M10 venant contrôlée, prix FCFA, livraison Sénégal.",
    price: LENOVO_VENANT_PRICE,
    stock: 25,
    brand: "Lenovo",
    model: "M10",
    status: "available",
    condition: "used",
    images: [],
    tags: ["tablette", "lenovo", "m10", "venant", "android", "dakar", "senegal"],
    metaTitle: "Tablette Lenovo M10 Venant à Dakar - Prix FCFA | Tekalis",
    metaDescription:
      "Tablette Lenovo M10 venant à Dakar au prix de 140 000 FCFA. Contrôlée avant vente, stock disponible, livraison 24-48h au Sénégal.",
    categorySlug: "tablettes",
  },
  {
    name: "Tablette Lenovo M10 Scellée",
    slug: "tablette-lenovo-m10-scellee",
    description:
      "Tablette Lenovo M10 scellée, neuve sous emballage d'origine. Idéale pour navigation, vidéos, études et usage familial. Garantie constructeur et livraison rapide au Sénégal.",
    shortDescription: "Lenovo M10 scellée neuve sous emballage, livraison Sénégal.",
    price: LENOVO_SCELLE_PRICE,
    stock: 25,
    brand: "Lenovo",
    model: "M10",
    status: "available",
    condition: "new",
    images: [],
    tags: ["tablette", "lenovo", "m10", "scellé", "neuf", "android", "dakar", "senegal"],
    metaTitle: "Tablette Lenovo M10 Scellée Neuve à Dakar - Prix FCFA | Tekalis",
    metaDescription:
      `Tablette Lenovo M10 scellée neuve à Dakar au prix de ${LENOVO_SCELLE_PRICE.toLocaleString("fr-FR")} FCFA. Neuve sous emballage, garantie constructeur, livraison 24-48h au Sénégal.`,
    categorySlug: "tablettes-scelles",
  },
];

function asObjectIdString(v) {
  if (!v) return "";
  if (typeof v === "string") return v;
  if (v._id) return String(v._id);
  return String(v);
}

async function upsertCategories() {
  const bySlug = new Map();
  for (const def of CATEGORY_DEFS) {
    let cat = await Category.findOne({ slug: def.slug });
    if (!cat) {
      if (APPLY) {
        cat = await Category.create({
          name: def.name,
          slug: def.slug,
          seoTitle: def.seoTitle,
          seoDescription: def.seoDescription,
          isActive: true,
        });
        console.log(`  ADD CAT ${def.slug}`);
      } else {
        console.log(`  PLAN ADD CAT ${def.slug}`);
        cat = { ...def, _id: null, _plan: true };
      }
    } else {
      const patch = {};
      if (cat.seoTitle !== def.seoTitle) patch.seoTitle = def.seoTitle;
      if (cat.seoDescription !== def.seoDescription) patch.seoDescription = def.seoDescription;
      if (cat.isActive !== true) patch.isActive = true;
      if (Object.keys(patch).length) {
        if (APPLY) {
          await Category.updateOne({ _id: cat._id }, { $set: patch });
          console.log(`  UPD CAT ${def.slug}`);
        } else {
          console.log(`  PLAN UPD CAT ${def.slug} ${Object.keys(patch).join(",")}`);
        }
      } else {
        console.log(`  OK  CAT ${def.slug}`);
      }
    }
    if (cat) bySlug.set(def.slug, cat);
  }
  for (const def of CATEGORY_DEFS) {
    if (!bySlug.has(def.slug)) {
      const cat = await Category.findOne({ slug: def.slug });
      if (cat) bySlug.set(def.slug, cat);
      else bySlug.set(def.slug, { ...def, _id: null, _plan: true });
    }
  }
  return bySlug;
}

function buildSealedSlug(sourceSlug) {
  const base = String(sourceSlug || "").replace(/-scellee?$|-neuf$/g, "");
  return `${base}-scelle`;
}

function buildSealedName(name) {
  const n = String(name || "").trim();
  if (/scell[ée]/i.test(n)) return n;
  if (/venant/i.test(n)) return n.replace(/\bvenant\b/i, "Scellé");
  return `${n} Scellé`;
}

function buildSealedDoc(source, targetCategoryId) {
  const slug = buildSealedSlug(source.slug);
  const name = buildSealedName(source.name);
  const desc = String(source.description || "");
  const sealedDesc = /scell[ée]|neuf sous emballage/i.test(desc)
    ? desc
    : `${desc}\n\nVersion scellée : produit neuf sous emballage d'origine, jamais utilisé, avec garantie constructeur.`.trim();
  const venantPrice = Number(source.price) || 0;
  const sealedPrice = Math.round(venantPrice * 1.3);
  return {
    name,
    slug,
    description: sealedDesc,
    shortDescription: source.shortDescription || undefined,
    price: sealedPrice,
    comparePrice: source.comparePrice && source.comparePrice > sealedPrice ? source.comparePrice : undefined,
    stock: typeof source.stock === "number" ? source.stock : 0,
    brand: source.brand,
    model: source.model,
    status: source.status || "available",
    condition: "new",
    images: Array.isArray(source.images) ? source.images : [],
    specs: source.specs || undefined,
    tags: Array.from(new Set([...(source.tags || []).filter(t=>!/venant/i.test(String(t))), "scellé", "neuf", "sous emballage"])),
    warranty: source.warranty || undefined,
    category: [targetCategoryId],
    metaTitle: source.metaTitle ? source.metaTitle.replace(/venant/i, "Scellé Neuf") : `${name} | Tekalis Sénégal`,
    metaDescription: source.metaDescription
      ? source.metaDescription.replace(/venant/i, "scellé neuf").replace(/contrôl[ée]e?s? avant (mise en )?vente/i, "neuf sous emballage d'origine")
      : `${name} à Dakar. Neuf sous emballage, garantie constructeur, livraison 24-48h au Sénégal.`,
  };
}

async function upsertLenovo(categories) {
  for (const p of LENOVO_PRODUCTS) {
    const cat = categories.get(p.categorySlug);
    if (!cat) { console.log(`  SKIP LENOVO ${p.slug} (category missing)`); continue; }
    const doc = { ...p }; delete doc.categorySlug;
    if (cat._plan) { console.log(`  PLAN ${APPLY ? "ADD" : "ADD"} LENOVO ${p.slug} (category pending)`); continue; }
    doc.category = [cat._id];
    const existing = await Product.findOne({ slug: p.slug });
    if (existing) {
      if (APPLY) { await Product.updateOne({ _id: existing._id }, { $set: doc }); console.log(`  UPD LENOVO ${p.slug}`); }
      else console.log(`  PLAN UPD LENOVO ${p.slug}`);
    } else {
      if (APPLY) { await Product.create(doc); console.log(`  ADD LENOVO ${p.slug}`); }
      else console.log(`  PLAN ADD LENOVO ${p.slug}`);
    }
  }
}

async function createSealedVersions(categories) {
  for (const [venantSlug, sealedSlug] of Object.entries(VENANT_TO_SCELLE)) {
    const venantCat = categories.get(venantSlug);
    const sealedCat = categories.get(sealedSlug);
    if (!venantCat) { console.log(`  SKIP MAP ${venantSlug} -> ${sealedSlug} (source missing)`); continue; }
    if (venantCat._plan) { console.log(`  SKIP MAP ${venantSlug} -> ${sealedSlug} (source category pending)`); continue; }
    const sources = await Product.find({ category: venantCat._id }).lean();
    console.log(`\n[${venantSlug} -> ${sealedSlug}] sources: ${sources.length}`);
    for (const source of sources) {
      // Venant products must be condition "used"
      if (source.condition !== "used") {
        if (APPLY) { await Product.updateOne({ _id: source._id }, { $set: { condition: "used" } }); console.log(`  UPD VENANT condition=used ${source.slug}`); }
        else console.log(`  PLAN UPD VENANT condition=used ${source.slug}`);
      }

      if (sealedCat._plan) {
        const sealedDoc = buildSealedDoc(source, null);
        console.log(`  PLAN ADD SCELLE ${sealedDoc.slug} price=${sealedDoc.price} (category pending)`);
        continue;
      }
      const sealedDoc = buildSealedDoc(source, sealedCat._id);
      const existing = await Product.findOne({ slug: sealedDoc.slug }).lean() ||
        await Product.findOne({ brand: source.brand, model: source.model, name: sealedDoc.name }).lean();
      if (existing) {
        const cats = (existing.category || []).map(asObjectIdString);
        if (!cats.includes(String(sealedCat._id))) cats.push(String(sealedCat._id));
        const patch = {
          category: cats.map((id) => new mongoose.Types.ObjectId(id)),
          status: existing.status || "available",
          condition: "new",
          price: sealedDoc.price,
          comparePrice: sealedDoc.comparePrice,
        };
        if (!Array.isArray(existing.images)) patch.images = [];
        if (APPLY) { await Product.updateOne({ _id: existing._id }, { $set: patch }); console.log(`  UPD SCELLE ${sealedDoc.slug}`); }
        else console.log(`  PLAN UPD SCELLE ${sealedDoc.slug} price=${sealedDoc.price}`);
        continue;
      }
      if (APPLY) { await Product.create(sealedDoc); console.log(`  ADD SCELLE ${sealedDoc.slug} price=${sealedDoc.price}`); }
      else console.log(`  PLAN ADD SCELLE ${sealedDoc.slug} price=${sealedDoc.price}`);
    }
  }
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) { console.error("MONGODB_URI manquante. Utiliser: node --env-file=.env scripts/ajouter-scelles-venant-categories.js [--apply]"); process.exit(1); }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  console.log(`Connecté à MongoDB. Mode: ${APPLY ? "APPLY" : "DRY-RUN"}`);
  try {
    const categories = await upsertCategories();
    await upsertLenovo(categories);
    await createSealedVersions(categories);
    console.log("\nTerminé.");
  } finally { await mongoose.disconnect(); }
}

main().catch((err) => { console.error("ERREUR:", err); process.exit(1); });
