const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const { EJSON } = require("bson");

const APPLY = process.argv.includes("--apply");
const fileArg = process.argv.slice(2).find((a) => !a.startsWith("--"));

async function main() {
  if (!fileArg) {
    console.error('Usage: node --env-file=.env scripts/rollback-etape3-4.js "<fichier-backup.json>" [--apply]');
    process.exit(1);
  }
  const backupFile = path.resolve(process.cwd(), fileArg);
  if (!fs.existsSync(backupFile)) {
    console.error(`Fichier backup introuvable : ${backupFile}`);
    process.exit(1);
  }
  const backup = EJSON.parse(fs.readFileSync(backupFile, "utf8"));
  if (!Array.isArray(backup.categories) || !Array.isArray(backup.products) || backup.products.length === 0) {
    console.error("Fichier backup invalide (categories/products manquants).");
    process.exit(1);
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI manquante. Utiliser --env-file=.env");
    process.exit(1);
  }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  console.log(`Rollback depuis ${backupFile}\nMode: ${APPLY ? "APPLY (écriture)" : "DRY-RUN (aucune écriture)"}`);

  try {
    const db = mongoose.connection.db;
    const curCats = await db.collection("categories").find({}).toArray();
    const curProds = await db.collection("products").find({}).toArray();
    const curCatById = new Map(curCats.map((c) => [String(c._id), c]));
    const curProdById = new Map(curProds.map((p) => [String(p._id), p]));

    const backupCatIds = new Set(backup.categories.map((c) => String(c._id)));
    const backupProdIds = new Set(backup.products.map((p) => String(p._id)));
    const createdCats = curCats.filter((c) => !backupCatIds.has(String(c._id)));
    const addedProds = curProds.filter((p) => !backupProdIds.has(String(p._id)));
    const prodToRestore = backup.products.filter((p) => {
      const cur = curProdById.get(String(p._id));
      return !cur || EJSON.stringify(cur) !== EJSON.stringify(p);
    });

    console.log(`Catégories dans le backup : ${backup.categories.length} | actuellement en base : ${curCats.length}`);
    console.log(`Catégories créées par la migration à retirer (si non référencées) : ${createdCats.map((c) => c.slug).join(", ") || "aucune"}`);
    console.log(`Produits à restaurer à l'identique (catégories, metaDescription, etc.) : ${prodToRestore.length}`);
    console.log(`Produits ajoutés en base APRÈS le backup (conservés intacts) : ${addedProds.length}`);
    for (const p of addedProds.slice(0, 10)) console.log(`  + conservé (créé après backup) : ${p.name}`);

    if (!APPLY) {
      console.log("\nDRY-RUN terminé : aucune modification en base.");
      return;
    }

    const prodOps = prodToRestore.map((p) => ({ replaceOne: { filter: { _id: p._id }, replacement: p, upsert: false } }));
    for (let i = 0; i < prodOps.length; i += 500) {
      await db.collection("products").bulkWrite(prodOps.slice(i, i + 500), { ordered: false });
    }

    for (const c of backup.categories) {
      await db.collection("categories").replaceOne({ _id: c._id }, c, { upsert: true });
    }

    for (const c of createdCats) {
      const refs = await db.collection("products").countDocuments({ category: c._id });
      if (refs === 0) {
        await db.collection("categories").deleteOne({ _id: c._id });
        console.log(`  Catégorie retirée : ${c.slug} (0 référence restante)`);
      } else {
        console.log(`  ATTENTION : catégorie ${c.slug} conservée car ${refs} produit(s) hors backup la référencent encore.`);
      }
    }

    const finalCats = await db.collection("categories").find({}).toArray();
    const finalProds = await db.collection("products").find({}).toArray();
    const finalProdById = new Map(finalProds.map((p) => [String(p._id), p]));
    let mismatch = 0;
    for (const p of backup.products) {
      const fp = finalProdById.get(String(p._id));
      if (!fp || EJSON.stringify(fp) !== EJSON.stringify(p)) mismatch += 1;
    }
    let catMismatch = 0;
    for (const c of backup.categories) {
      const fc = finalCats.find((x) => String(x._id) === String(c._id));
      if (!fc || EJSON.stringify(fc) !== EJSON.stringify(c)) catMismatch += 1;
    }
    console.log(`\nVérification post-rollback : écarts produits=${mismatch}, écarts catégories=${catMismatch}, total produits=${finalProds.length} (backup=${backup.products.length}), total catégories=${finalCats.length} (backup=${backup.categories.length})`);
    if (mismatch || catMismatch) process.exit(1);
    console.log("ROLLBACK OK : la base est revenue à l'état du backup.");
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error("ERREUR rollback :", err);
  process.exit(1);
});
