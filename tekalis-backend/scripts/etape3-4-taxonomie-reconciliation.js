const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const { EJSON } = require("bson");

const APPLY = process.argv.includes("--apply");
const REF = require("./data/etape3-4-reference.json");

const MENU_ORDER = [
  "smartphones",
  "smartphones-scelles",
  "ordinateurs",
  "laptops",
  "pc-bureau",
  "tablettes",
  "tablettes-scelles",
  "gaming",
  "audio",
  "tv",
  "divertissement",
  "electromenager",
  "climatisation",
  "ventilation",
  "energie-solaire",
  "mobilite",
  "securite",
  "reseau",
  "informatique",
  "consommables",
  "accessoires",
];

const NEW_CATEGORY_DEFS = {
  securite: {
    name: "Sécurité",
    icon: "FaVideo",
    seoTitle: "Vidéosurveillance et sécurité à Dakar - Prix FCFA | Tekalis",
    seoDescription: "Caméras de surveillance, kits vidéo, NVR, DVR et contrôle d'accès à Dakar. Prix en FCFA, garantie et livraison 24-48h au Sénégal.",
  },
  consommables: {
    name: "Consommables",
    icon: "FaPrint",
    seoTitle: "Cartouches, toners et fournitures à Dakar - Prix FCFA | Tekalis",
    seoDescription: "Cartouches d'encre, toners, tambours et consommables de bureau à Dakar. Prix en FCFA et livraison rapide au Sénégal.",
  },
  "pc-bureau": {
    name: "PC de bureau",
    icon: "FaDesktop",
    seoTitle: "PC de bureau et unités centrales à Dakar - Prix FCFA | Tekalis",
    seoDescription: "Ordinateurs de bureau, unités centrales et PC tout-en-un à Dakar. Prix en FCFA, garantie et livraison 24-48h au Sénégal.",
  },
  archives: {
    name: "Archives (masqués)",
    icon: "FaBoxArchive",
    seoTitle: "Archives",
    seoDescription: "Produits archivés hors catalogue public.",
  },
};

const REFERENCE_SLUGS_BY_EXCEL_ROW = {
  1233: { slug: "imprimante-a-reservoir-epson-ecotank-l3250-wi-fi", note: "Modèle Epson L3250 déjà au catalogue (autre prix/libellé)." },
  1240: { slug: "epson-l18050-a3-et-a3", note: "Modèle Epson L18050 déjà au catalogue." },
  1257: { slug: "souris-sans-fil-logitech-m185", note: "Produit déjà en base depuis le 30/09 ; non dupliqué et prix DB conservé." },
  1782: { slug: "routeur-wi-fi-4g-lte-tp-link-archer-mr600-cat6", note: "Routeur Archer MR600 déjà au catalogue." },
  2247: { slug: "iphone-17-air-256go", note: "iPhone 17 Air déjà présent en occasion (256/512 Go) ; variante eSim LO à ce prix non importée." },
  2248: { slug: "iphone-17-pro-max-apple", note: "iPhone 17 Pro Max déjà importé en neuf (autre fiche) et présent en occasion ; variante eSim LO à ce prix non importée." },
  2295: { slug: "epson-l8050", note: "Modèle Epson L8050 déjà au catalogue à 300 000 FCFA (Excel 299 000)." },
  2343: { slug: "samsung-galaxy-s25-ultra-512go-12go", note: "Modèle S25 Ultra présent en occasion et en clone Scellé ; offre neuf LO à ce prix non importée." },
  2425: { slug: "routeur-dual-band-tp-link-archer-c6-wi-fi-ac1200", note: "Routeur TP-Link AC1200 (Archer C6) déjà au catalogue." },
  2558: { slug: "sac-a-dos-15-6-pouces", note: "Sac à dos PC 15,6 pouces équivalent déjà au catalogue à 18 000 FCFA." },
  2658: { slug: "boitier-tv-xiaomi-mi-box-s-4k-2e-generation", note: "Boîtier Xiaomi Mi Box S 4K 2e génération déjà au catalogue." },
  2706: { slug: "samsung-galaxy-a34-5g-128-go-8-go", note: "Samsung Galaxy A34 présent en occasion et en clone Scellé ; offre neuf LO non importée." },
  2707: { slug: "samsung-galaxy-a24-128-go-6-go", note: "Samsung Galaxy A24 présent en occasion et en clone Scellé ; offre neuf LO non importée." },
  2708: { slug: "samsung-galaxy-a14-128-go-4-go", note: "Samsung Galaxy A14 présent en occasion et en clone Scellé ; offre neuf LO non importée." },
  3138: { slug: "cable-usb-c-vers-lightning-tresse-1m", note: "Câble USB-C vers Lightning 1 m équivalent déjà au catalogue." },
  3192: { slug: "switch-gigabit-tp-link-16-ports-10-100-1000-mbps", note: "Switch TP-Link 16 ports Gigabit équivalent déjà au catalogue à 69 000 FCFA." },
  3200: { slug: "routeur-wi-fi-tp-link-tl-wr840n-300-mbps", note: "Modèle TL-WR840N déjà au catalogue à 19 500 FCFA (Excel 22 500). Non lié au répéteur TL-WA850RE." },
  3204: { slug: "cle-wi-fi-usb-tp-link-tl-wn725n-150-mbps", note: "Clé Wi-Fi TP-Link TL-WN725N déjà au catalogue." },
};

const META_PRICE_RE = /Prix catalogue\s*:\s*(\d[\d.,\u202f\u00a0]*\d|\d)/i;

function fixMetaDescription(meta, price) {
  if (typeof meta !== "string") return { value: meta, changed: false };
  const m = meta.match(META_PRICE_RE);
  if (!m) return { value: meta, changed: false };
  const parsed = Number(m[1].replace(/[^\d]/g, ""));
  if (!Number.isFinite(parsed) || parsed === price) return { value: meta, changed: false };
  const formatted = m[1].includes(",")
    ? price.toLocaleString("en-US")
    : price.toLocaleString("fr-FR");
  return { value: meta.replace(m[1], formatted), changed: true };
}

function computeTargetSlug(p, ctx) {
  const { cloneIds, dbToExcelRow, catSlugById } = ctx;
  const pid = String(p._id);
  if (cloneIds.has(pid)) return { target: "archives", reason: "clone_synthetique_archive" };

  const excelRow = dbToExcelRow.get(pid);
  if (excelRow) {
    const cat = excelRow.category;
    const sub = excelRow.subcategory || "";
    const t = String(p.name || "").toLowerCase();
    let target;
    if (cat === "Sécurité" || cat === "Camera de surveillance Securite") target = "securite";
    else if (cat === "Informatique") {
      if (sub === "Ordinateur portable") target = "laptops";
      else if (sub === "Ordinateur de bureau") target = "pc-bureau";
      else if (["Accessoire informatique", "Chargeur", "Clavier | Souris", "Docking | Connectique", "Sac", "Support", "Pointeur laser"].includes(sub)) target = "accessoires";
      else target = "informatique";
    } else if (cat === "Fourniture & Consommable" || cat === "Consommable Bureautique") target = "consommables";
    else if (cat === "Multimédia") {
      if (sub === "Power bank") target = "accessoires";
      else if (["Baffle", "Enceinte Bluetooth & casque", "Microphone"].includes(sub)) target = "audio";
      else target = "divertissement";
    } else if (cat === "TV audio") target = "tv";
    else if (cat === "Smartphone & Tablette" || cat === "Téléphonie") {
      if (sub === "Tablette") target = "tablettes-scelles";
      else if (["Téléphonie", "Téléphone Portable"].includes(sub)) {
        if (/fixe|fix |panasonic|grandstream|kx-|panaphone|gxp/i.test(t) && !/galaxy|iphone|a36|samsung a/i.test(t)) target = "accessoires";
        else target = "smartphones-scelles";
      } else if (sub === "Ecouteur Bluetooth") target = "audio";
      else target = "accessoires";
    } else if (cat === "Electroménager") {
      if (sub === "Split") target = "climatisation";
      else if (sub === "Télévision") target = "tv";
      else if (sub === "Ventilateur") target = "ventilation";
      else target = "electromenager";
    } else if (cat === "Réseaux" || cat === "Réseau Wifi") target = "reseau";
    else if (cat === "Consoles & Jeux") target = "gaming";
    else if (cat === "tronique") target = "accessoires";
    else target = "electromenager";
    return { target, reason: `excel:${cat}/${sub}` };
  }

  const slugs = (p.category || []).map((id) => catSlugById.get(String(id))).filter(Boolean);
  let target;
  if (slugs.includes("climatiseurs")) target = /ventilateur/i.test(p.name) ? "ventilation" : "climatisation";
  else {
    let cur = slugs[0];
    if (p.condition === "new" && cur === "ordinateurs") cur = "laptops";
    const t = String(p.name || "").toLowerCase();
    if (cur === "accessoires" && /cam[ée]ra.*(surveillance|ip |wifi|solaire|4g|ext[ée]rieur)|smart camera|hikvision|dahua/i.test(p.name)) target = "securite";
    else if (cur === "informatique" && /unit[ée] centrale|pc de bureau|ordinateur de bureau|all[- ]in[- ]one/i.test(t)) target = "pc-bureau";
    else if (cur === "informatique" && /cartouche|toner|tambour/i.test(t)) target = "consommables";
    else if (slugs.length > 1) target = /nitro|victus|gamer/i.test(p.name) && p.condition === "new" ? "laptops" : "gaming";
    else target = cur;
  }
  return { target, reason: `preimport:${slugs.join("+")}` };
}

function sameIdArray(a, b) {
  const aa = (a || []).map(String);
  const bb = (b || []).map(String);
  if (aa.length !== bb.length) return false;
  return aa.every((v, i) => v === bb[i]);
}

function csvEscape(v) {
  const s = v === null || v === undefined ? "" : String(v);
  return `"${s.replace(/"/g, '""').replace(/[\r\n]+/g, " ")}"`;
}

function buildExcelReport(ref, productsById, catById, catSlugById, targetByPid) {
  const isDec20 = (p) => new Date(p.createdAt) >= new Date("2026-12-20T00:00:00Z");
  const slugify = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  return ref.excelRows.map((r) => {
    const linked = r.productId ? productsById.get(r.productId) : null;
    let status;
    let mainProd = null;
    let refSlug = "";
    let note = "";

    if (linked && isDec20(linked)) {
      status = "importe_le_20_12";
      mainProd = linked;
    } else if (r.row === 1257 && linked) {
      status = "deja_en_base_avant_import_non_duplique";
      mainProd = linked;
      refSlug = linked.slug;
      note = REFERENCE_SLUGS_BY_EXCEL_ROW[1257].note;
    } else {
      const refInfo = REFERENCE_SLUGS_BY_EXCEL_ROW[r.row];
      if (refInfo && r.row !== 1257) {
        status = "non_importe_modele_ou_equivalent_deja_au_catalogue";
        refSlug = refInfo.slug;
        note = refInfo.note;
      } else if (r.availability !== "in_stock") {
        status = "non_importe_rupture_fournisseur";
        note = "En rupture chez le fournisseur : non importé.";
      } else if (r.duplicateFlag) {
        status = "non_importe_doublon_interne_excel";
        note = "Ligne marquée doublon dans l'Excel ; le jumeau est déjà importé.";
      } else if (!r.tekalisPrice || r.parseWarnings === "prix_absent") {
        status = "non_importe_prix_absent";
        note = "Pas de prix Tekalis exploitable.";
      } else if (Number(r.supplierPrice) === 1) {
        status = "non_importe_prix_fournisseur_bidon_1_fcfa";
        note = "Prix coût fournisseur = 1 FCFA (placeholder).";
      } else if (r.category === "Pack Spécial Tabaski") {
        status = "non_importe_pack_multi_produits_tabaski";
        note = "Pack promotionnel groupant plusieurs appareils (+), non importé comme fiche unique.";
      } else if (Number(r.supplierPrice) < 500) {
        status = "non_importe_cout_inferieur_500_fcfa";
        note = "Accessoire de très faible valeur unitaire (coût fournisseur < 500 FCFA).";
      } else {
        const tSlug = slugify(r.title);
        const preExact = [...productsById.values()].find((p) => !isDec20(p) && p.slug === tSlug);
        status = "non_importe_autre_cas_a_verifier";
        note = preExact ? `Slug déjà existant en base : ${preExact.slug}` : "Non lié par les règles déterministes.";
        if (preExact) refSlug = preExact.slug;
      }
    }

    const refProd = refSlug ? [...productsById.values()].find((p) => p.slug === refSlug) : null;
    const beforeSlugs = mainProd ? (mainProd.category || []).map((id) => catSlugById.get(String(id)) || String(id)).join("|") : "";
    const afterSlug = mainProd && targetByPid ? targetByPid.get(String(mainProd._id)) || "" : "";

    return {
      ligneExcel: r.row,
      sku: r.sku,
      titreExcel: r.title,
      categorieExcel: r.category,
      sousCategorieExcel: r.subcategory,
      prixFournisseurFCFA: r.supplierPrice,
      prixTekalisFCFA: r.tekalisPrice,
      disponibiliteFournisseur: r.availability,
      doublonExcel: r.duplicateFlag,
      statutReconciliation: status,
      idProduitImporteDB: mainProd ? String(mainProd._id) : "",
      slugProduitImporteDB: mainProd ? mainProd.slug : "",
      nomProduitImporteDB: mainProd ? mainProd.name : "",
      prixDBFCFA: mainProd ? mainProd.price : "",
      ecartPrixDBMoinsExcel: mainProd && r.tekalisPrice ? mainProd.price - r.tekalisPrice : "",
      categorieAvantDB: beforeSlugs,
      categorieApresDB: afterSlug,
      masqueDansArchives: afterSlug === "archives" ? "oui" : "non",
      slugProduitReferenceExistantDB: refProd ? refProd.slug : refSlug,
      prixProduitReferenceDB: refProd ? refProd.price : "",
      conditionProduitReferenceDB: refProd ? refProd.condition : "",
      urlFournisseur: r.sourceUrl,
      note,
    };
  });
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI manquante. Usage: node --env-file=.env scripts/etape3-4-taxonomie-reconciliation.js [--apply]");
    process.exit(1);
  }

  const outDir = path.join(__dirname, "..", "backups");
  fs.mkdirSync(outDir, { recursive: true });
  const ts = new Date().toISOString().replace(/[:.]/g, "-");

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  console.log(`Connecté à MongoDB (${mongoose.connection.name}). Mode: ${APPLY ? "APPLY (écriture)" : "DRY-RUN (aucune écriture)"}`);

  try {
    const db = mongoose.connection.db;
    const categories = await db.collection("categories").find({}).toArray();
    const products = await db.collection("products").find({}).toArray();
    const productsById = new Map(products.map((p) => [String(p._id), p]));
    const catById = new Map(categories.map((c) => [String(c._id), c]));
    const catBySlug = new Map(categories.map((c) => [c.slug, c]));
    const catSlugById = new Map(categories.map((c) => [String(c._id), c.slug]));

    const cloneIds = new Set(REF.clonePairs.map((c) => c.cloneId));
    if (REF.clonePairs.length !== 160 || cloneIds.size !== 160) {
      throw new Error(`Fixture clones invalide : ${REF.clonePairs.length} entrées, ${cloneIds.size} uniques`);
    }
    for (const pair of REF.clonePairs) {
      const clone = productsById.get(pair.cloneId);
      const base = productsById.get(pair.baseId);
      if (!clone || !base) throw new Error(`Paire clone introuvable en base : clone=${pair.cloneId} base=${pair.baseId}`);
      if (clone.slug !== `${base.slug}-scelle` && !/scell/i.test(clone.name)) {
        throw new Error(`Produit ${clone.slug} non reconnu comme clone de ${base.slug} — arrêt sécurité`);
      }
      if (clone.price === base.price) {
        throw new Error(`Clone ${clone.slug} au même prix que la base ${base.slug} — vérification manuelle requise`);
      }
    }

    const dbToExcelRow = new Map();
    for (const r of REF.excelRows) {
      if (r.productId && !dbToExcelRow.has(r.productId)) dbToExcelRow.set(r.productId, r);
    }
    const linkedDec20 = products.filter((p) => dbToExcelRow.has(String(p._id)) && new Date(p.createdAt) >= new Date("2026-12-20T00:00:00Z"));
    if (linkedDec20.length !== 3228) {
      throw new Error(`Attendu 3 228 produits du 20/12 liés à Excel, trouvé ${linkedDec20.length} — base modifiée depuis l'audit, arrêt sécurité`);
    }

    const ctx = { cloneIds, dbToExcelRow, catSlugById };
    const targetByPid = new Map();
    const reasonByPid = new Map();
    const targetCounts = {};
    for (const p of products) {
      const { target, reason } = computeTargetSlug(p, ctx);
      if (!MENU_ORDER.includes(target) && target !== "archives") {
        throw new Error(`Slug cible inconnu "${target}" pour le produit ${p.slug}`);
      }
      targetByPid.set(String(p._id), target);
      reasonByPid.set(String(p._id), reason);
      if (target !== "archives") targetCounts[target] = (targetCounts[target] || 0) + 1;
    }

    const expectedCounts = {
      accessoires: 1043, informatique: 441, reseau: 431, consommables: 283, audio: 262, divertissement: 231,
      securite: 214, electromenager: 185, smartphones: 78, laptops: 72, gaming: 64, ordinateurs: 57, climatisation: 43,
      "pc-bureau": 41, tv: 29, "tablettes-scelles": 23, "smartphones-scelles": 22, ventilation: 17, "energie-solaire": 14,
      tablettes: 12, mobilite: 10,
    };
    const diffsVsAudit = [];
    for (const [k, v] of Object.entries(expectedCounts)) {
      if ((targetCounts[k] || 0) !== v) diffsVsAudit.push(`${k}: audit=${v}, live=${targetCounts[k] || 0}`);
    }
    for (const k of Object.keys(targetCounts)) {
      if (expectedCounts[k] === undefined) diffsVsAudit.push(`${k}: non prévu à l'audit (${targetCounts[k]})`);
    }
    if (diffsVsAudit.length) {
      console.warn("ATTENTION — écart avec les comptes de l'audit (la base a peut-être été modifiée depuis l'audit):");
      for (const d of diffsVsAudit) console.warn(`  - ${d}`);
    }

    const catOps = [];
    const allCategoryDefs = new Map();
    for (const slug of MENU_ORDER) {
      const existing = catBySlug.get(slug);
      const count = targetCounts[slug] || 0;
      if (count === 0) throw new Error(`Catégorie active cible vide : ${slug}`);
      if (existing) {
        allCategoryDefs.set(slug, { _id: existing._id, isNew: false });
        catOps.push({
          slug,
          update: { $set: { order: MENU_ORDER.indexOf(slug) + 1, isActive: true, productCount: count } },
        });
      } else {
        const def = NEW_CATEGORY_DEFS[slug];
        if (!def) throw new Error(`Définition manquante pour la nouvelle catégorie ${slug}`);
        if (categories.some((c) => c.name === def.name)) throw new Error(`Le name "${def.name}" existe déjà sur une autre catégorie (conflit index unique)`);
        const _id = new mongoose.Types.ObjectId();
        allCategoryDefs.set(slug, { _id, isNew: true });
        const now = new Date();
        catOps.push({
          slug,
          insert: {
            _id,
            name: def.name,
            slug,
            icon: def.icon,
            order: MENU_ORDER.indexOf(slug) + 1,
            isActive: true,
            productCount: count,
            seoTitle: def.seoTitle,
            seoDescription: def.seoDescription,
            parent: null,
            createdAt: now,
            updatedAt: now,
          },
        });
      }
    }

    const climatiseursExisting = catBySlug.get("climatiseurs");
    if (climatiseursExisting) {
      catOps.push({ slug: "climatiseurs", update: { $set: { isActive: false, order: 98, productCount: 0 } } });
      allCategoryDefs.set("climatiseurs", { _id: climatiseursExisting._id, isNew: false });
    }

    const archivesExisting = catBySlug.get("archives");
    if (archivesExisting) {
      allCategoryDefs.set("archives", { _id: archivesExisting._id, isNew: false });
      catOps.push({ slug: "archives", update: { $set: { isActive: false, order: 99, productCount: cloneIds.size } } });
    } else {
      const def = NEW_CATEGORY_DEFS.archives;
      if (categories.some((c) => c.name === def.name)) throw new Error(`Le name "${def.name}" existe déjà sous un autre slug`);
      const _id = new mongoose.Types.ObjectId();
      const now = new Date();
      allCategoryDefs.set("archives", { _id, isNew: true });
      catOps.push({
        slug: "archives",
        insert: {
          _id,
          name: def.name,
          slug: "archives",
          icon: def.icon,
          order: 99,
          isActive: false,
          productCount: cloneIds.size,
          seoTitle: def.seoTitle,
          seoDescription: def.seoDescription,
          parent: null,
          createdAt: now,
          updatedAt: now,
        },
      });
    }

    const catIdBySlug = new Map([...allCategoryDefs.entries()].map(([slug, v]) => [slug, v._id]));

    const productOps = [];
    let catChangedCount = 0;
    let metaChangedCount = 0;
    const metaSamples = [];
    for (const p of products) {
      const pid = String(p._id);
      const targetSlug = targetByPid.get(pid);
      const targetCatId = catIdBySlug.get(targetSlug);
      const nextCategory = [targetCatId];
      const setFields = {};
      if (!sameIdArray(p.category, nextCategory)) {
        setFields.category = nextCategory;
        catChangedCount += 1;
      }
      const metaFix = fixMetaDescription(p.metaDescription, p.price);
      if (metaFix.changed) {
        setFields.metaDescription = metaFix.value;
        metaChangedCount += 1;
        if (metaSamples.length < 5) metaSamples.push({ slug: p.slug, price: p.price, before: p.metaDescription, after: metaFix.value });
      }
      if (Object.keys(setFields).length > 0) {
        productOps.push({ _id: p._id, setFields });
      }
    }

    const archivesCount = [...targetByPid.values()].filter((t) => t === "archives").length;
    if (archivesCount !== 160) throw new Error(`Nombre de produits dans archives inattendu : ${archivesCount} (attendu 160)`);
    const sumActiveTargets = Object.values(targetCounts).reduce((a, b) => a + b, 0);
    if (sumActiveTargets + archivesCount !== products.length) {
      throw new Error(`Somme des cibles (${sumActiveTargets} + ${archivesCount}) != total produits (${products.length})`);
    }
    for (const p of products) {
      const t = targetByPid.get(String(p._id));
      if (cloneIds.has(String(p._id)) && t !== "archives") throw new Error(`Clone non archivé : ${p.slug}`);
      if (!cloneIds.has(String(p._id)) && t === "archives") throw new Error(`Non-clone archivé : ${p.slug}`);
    }

    const beforeCountsBySlug = {};
    for (const p of products) {
      for (const cid of p.category || []) {
        const s = catSlugById.get(String(cid)) || String(cid);
        beforeCountsBySlug[s] = (beforeCountsBySlug[s] || 0) + 1;
      }
    }

    const excelReport = buildExcelReport(REF, productsById, catById, catSlugById, targetByPid);
    const statusCounts = {};
    for (const r of excelReport) statusCounts[r.statutReconciliation] = (statusCounts[r.statutReconciliation] || 0) + 1;

    console.log("\n=== COMPTAGES ACTUELS vs CIBLES (produits visibles par catégorie active) ===");
    for (const slug of MENU_ORDER) {
      console.log(`  ${slug.padEnd(22)} avant=${String(beforeCountsBySlug[slug] || 0).padStart(5)}  ->  après=${String(targetCounts[slug]).padStart(5)}`);
    }
    console.log(`  ${"climatiseurs (inactif)".padEnd(22)} avant=${String(beforeCountsBySlug.climatiseurs || 0).padStart(5)}  ->  après=    0 (catégorie désactivée, 301)`);
    console.log(`  ${"archives (inactif)".padEnd(22)} avant=${String(beforeCountsBySlug.archives || 0).padStart(5)}  ->  après=${String(archivesCount).padStart(5)} (160 clones masqués)`);
    console.log(`\nTotal produits DB : ${products.length}`);
    console.log(`Produits visibles sur le site : ${sumActiveTargets} (somme des 21 catégories actives)`);
    console.log(`Produits avec catégorie modifiée : ${catChangedCount}`);
    console.log(`metaDescription corrigées (prix texte aligné sur price, prix inchangé) : ${metaChangedCount}`);
    for (const s of metaSamples) {
      console.log(`  ex. [${s.price} FCFA] "${s.before}"  ->  "${s.after}"`);
    }

    console.log("\n=== RÉCONCILIATION EXCEL (3 399 lignes, statuts disjoints) ===");
    for (const [k, v] of Object.entries(statusCounts).sort((a, b) => b[1] - a[1])) console.log(`  ${k.padEnd(50)} ${v}`);
    console.log(`  ${"TOTAL".padEnd(50)} ${Object.values(statusCounts).reduce((a, b) => a + b, 0)}`);

    const csvHeaders = Object.keys(excelReport[0]);
    const csv = "\uFEFF" + [csvHeaders.map(csvEscape).join(";"), ...excelReport.map((row) => csvHeaders.map((h) => csvEscape(row[h])).join(";"))].join("\r\n");
    const csvPath = path.join(outDir, `etape3-4-reconciliation-excel-${ts}.csv`);
    const jsonPath = path.join(outDir, `etape3-4-reconciliation-excel-${ts}.json`);
    fs.writeFileSync(csvPath, csv, "utf8");
    fs.writeFileSync(jsonPath, JSON.stringify(excelReport, null, 2), "utf8");
    fs.writeFileSync(path.join(outDir, "etape3-4-reconciliation-excel-latest.csv"), csv, "utf8");
    fs.writeFileSync(path.join(outDir, "etape3-4-reconciliation-excel-latest.json"), JSON.stringify(excelReport, null, 2), "utf8");
    console.log(`\nRapports écrits :\n  ${csvPath}\n  ${jsonPath}`);

    if (!APPLY) {
      console.log("\nDRY-RUN terminé : AUCUNE écriture effectuée en base. Relancer avec --apply après validation.");
      return;
    }

    const backupPath = path.join(outDir, `avant-etape3-4-${ts}.json`);
    const backupPayload = {
      meta: { createdAt: new Date().toISOString(), db: mongoose.connection.name, productsCount: products.length, categoriesCount: categories.length },
      categories,
      products,
    };
    fs.writeFileSync(backupPath, EJSON.stringify(backupPayload, null, 1, { relaxed: false }), "utf8");
    console.log(`\nBackup complet EJSON écrit avant écriture : ${backupPath}`);
    console.log(`Rollback : node --env-file=.env scripts/rollback-etape3-4.js "${backupPath}" --apply`);

    for (const op of catOps) {
      if (op.insert) {
        await db.collection("categories").insertOne(op.insert);
        console.log(`  + Catégorie créée : ${op.slug} (${op.insert.name})`);
      } else {
        await db.collection("categories").updateOne({ _id: catIdBySlug.get(op.slug) }, op.update);
      }
    }

    const pBulk = productOps.map((op) => ({
      updateOne: { filter: { _id: op._id }, update: { $set: op.setFields } },
    }));
    for (let i = 0; i < pBulk.length; i += 500) {
      const chunk = pBulk.slice(i, i + 500);
      const res = await db.collection("products").bulkWrite(chunk, { ordered: false });
      console.log(`  Produits mis à jour : lot ${Math.floor(i / 500) + 1} (${res.modifiedCount} modifiés)`);
    }

    for (const slug of [...MENU_ORDER, "climatiseurs", "archives"]) {
      const cid = catIdBySlug.get(slug);
      if (!cid) continue;
      const realCount = await db.collection("products").countDocuments({ category: cid });
      await db.collection("categories").updateOne({ _id: cid }, { $set: { productCount: realCount } });
    }

    const afterProducts = await db.collection("products").find({}).toArray();
    const afterCategories = await db.collection("categories").find({}).toArray();
    const afterById = new Map(afterProducts.map((p) => [String(p._id), p]));

    if (afterProducts.length !== products.length) throw new Error("ERREUR POST-APPLY : le nombre de produits a changé !");
    let priceDiff = 0, slugDiff = 0, stockDiff = 0, statusDiff = 0, conditionDiff = 0, updatedAtDiff = 0;
    for (const before of products) {
      const after = afterById.get(String(before._id));
      if (!after) throw new Error(`Produit disparu après apply : ${before.slug}`);
      if (after.price !== before.price) priceDiff += 1;
      if (after.slug !== before.slug) slugDiff += 1;
      if (after.stock !== before.stock) stockDiff += 1;
      if (after.status !== before.status) statusDiff += 1;
      if (after.condition !== before.condition) conditionDiff += 1;
      if (new Date(after.updatedAt).getTime() !== new Date(before.updatedAt).getTime()) updatedAtDiff += 1;
    }
    if (priceDiff || slugDiff || stockDiff || statusDiff || conditionDiff || updatedAtDiff) {
      throw new Error(`ERREUR POST-APPLY : champs protégés modifiés : price=${priceDiff} slug=${slugDiff} stock=${stockDiff} status=${statusDiff} condition=${conditionDiff} updatedAt=${updatedAtDiff}`);
    }

    const afterSlugCounts = {};
    const multiCatActive = [];
    const activeCatIds = new Set(MENU_ORDER.map((s) => String(catIdBySlug.get(s))));
    let visibleProducts = 0;
    for (const p of afterProducts) {
      const inActive = (p.category || []).filter((cid) => activeCatIds.has(String(cid)));
      const onlyInArchives = (p.category || []).length === 1 && String(p.category[0]) === String(catIdBySlug.get("archives"));
      if (onlyInArchives) continue;
      visibleProducts += 1;
      if (inActive.length !== 1 || (p.category || []).length !== 1) multiCatActive.push(p.slug);
      for (const cid of inActive) {
        const s = afterCategories.find((c) => String(c._id) === String(cid))?.slug;
        afterSlugCounts[s] = (afterSlugCounts[s] || 0) + 1;
      }
    }
    if (visibleProducts !== sumActiveTargets) throw new Error(`Visibles post-apply (${visibleProducts}) != attendu (${sumActiveTargets})`);
    if (multiCatActive.length > 0) throw new Error(`Produits sans catégorie active unique après apply : ${multiCatActive.slice(0, 5).join(", ")}`);

    const activeCatsInDb = afterCategories.filter((c) => c.isActive !== false);
    if (activeCatsInDb.length !== 21) throw new Error(`Nombre de catégories actives post-apply = ${activeCatsInDb.length} (attendu 21)`);
    for (const c of activeCatsInDb) {
      const real = await db.collection("products").countDocuments({ category: c._id });
      if (c.productCount !== real) throw new Error(`productCount incohérent pour ${c.slug}: ${c.productCount} != ${real}`);
    }
    const metaStillBad = afterProducts.filter((p) => fixMetaDescription(p.metaDescription, p.price).changed).length;
    if (metaStillBad !== 0) throw new Error(`${metaStillBad} metaDescription ont encore un prix obsolète`);

    console.log("\n=== VÉRIFICATIONS POST-APPLY : TOUTES VERTES ===");
    console.log(`  Produits totaux inchangés : ${afterProducts.length}`);
    console.log(`  Produits visibles (non archives) : ${visibleProducts}`);
    console.log(`  Catégories actives : ${activeCatsInDb.length} (+ climatiseurs et archives inactives = ${afterCategories.length} documents)`);
    console.log(`  0 prix modifié, 0 slug modifié, 0 stock/status/condition/updatedAt modifié`);
    console.log(`  0 metaDescription avec prix obsolète, productCount exact sur les 21 catégories actives`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error("ERREUR :", err);
  process.exit(1);
});
