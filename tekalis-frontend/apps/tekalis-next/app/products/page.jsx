import { serverFetch } from "@/lib/serverFetch";
import Link from "next/link";
import ProductsClient from '@/components/product/ProductsClient';
import { PRIX_GUIDES } from '@/lib/utils/prixGuides';
import { CATEGORY_CONTENT } from '@/lib/seo/categoryContent';

export const metadata = {
  // Deja suffixe par la marque : `absolute` evite le doublon du template du layout.
  title: {
    absolute: 'Tous les Produits — Électronique Dakar Fann | Tekalis Sénégal',
  },
  description:
    'Nos produits électroniques à Dakar Fann : smartphones, ordinateurs portables, TV 4K, électroménager. Livraison dans la région de Dakar, garantie incluse.',
  alternates: { canonical: 'https://tekalis.com/products' },
  openGraph: {
    title: 'Tous les Produits — Électronique Dakar Fann | Tekalis',
    description: 'Catalogue complet électronique à Dakar Fann. Smartphones, laptops, TV, électroménager. Livraison rapide.',
    url: 'https://tekalis.com/products',
    siteName: 'Tekalis Sénégal',
    locale: 'fr_SN',
  },
};

export const revalidate = 3600;

const PAGE_SIZE = 24;
const ALLOWED_SORTS = ['newest', 'price-asc', 'price-desc', 'rating', 'popular', 'name-asc'];

const firstParam = (value) => {
  const raw = Array.isArray(value) ? value[0] : value;
  return typeof raw === 'string' ? raw : '';
};

function parseProductFilters(searchParams) {
  const pageRaw = Number.parseInt(firstParam(searchParams?.page), 10);
  const page = Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1;
  const sortParam = firstParam(searchParams?.sort);
  const sort = ALLOWED_SORTS.includes(sortParam) ? sortParam : 'newest';
  const search = firstParam(searchParams?.search).trim();
  const category = firstParam(searchParams?.category).trim();

  return { page, sort, search, category };
}

async function getProducts(filters) {
  const empty = {
    products: [],
    pagination: { total: 0, page: filters.page, limit: PAGE_SIZE, totalPages: 1 },
  };

  try {
    const params = new URLSearchParams({
      page: String(filters.page),
      limit: String(PAGE_SIZE),
      sort: filters.sort,
    });
    if (filters.search) params.set('search', filters.search);
    if (filters.category) params.set('category', filters.category);

    const data = await serverFetch(`/products?${params.toString()}`, {
      revalidate: 300,
    });

    const products = Array.isArray(data?.data)
      ? data.data
      : Array.isArray(data?.products)
      ? data.products
      : Array.isArray(data)
      ? data
      : [];

    return {
      products,
      pagination: data?.pagination || {
        total: products.length,
        page: filters.page,
        limit: PAGE_SIZE,
        totalPages: Math.max(1, Math.ceil(products.length / PAGE_SIZE)),
      },
    };
  } catch {
    // API injoignable : on rend la page (pas de 500) ; la prochaine requête
    // réessaiera l'appel côté serveur.
    return empty;
  }
}

async function getCategories() {
  try {
    const data = await serverFetch('/categories', { revalidate: 3600 });
    const raw = data?.categories || [];
    const flat = raw.reduce((acc, cat) => {
      if (cat && cat.isActive !== false) acc.push(cat);
      if (Array.isArray(cat?.children)) {
        cat.children.forEach((child) => {
          if (child && child.isActive !== false) acc.push(child);
        });
      }
      return acc;
    }, []);

    const seen = new Set();
    return flat
      .filter((cat) => {
        if (!cat?.slug || seen.has(cat.slug)) return false;
        seen.add(cat.slug);
        return true;
      })
      .map((cat) => ({
        _id: cat._id,
        name: CATEGORY_CONTENT[cat.slug]?.h1 || cat.name,
        slug: cat.slug,
      }))
      .sort((a, b) => String(a.name).localeCompare(String(b.name), 'fr'));
  } catch {
    return [];
  }
}

export default async function ProductsPage({ searchParams }) {
  const sp = await searchParams;
  const filters = parseProductFilters(sp);
  const [{ products, pagination }, categories] = await Promise.all([
    getProducts(filters),
    getCategories(),
  ]);

  const total = Number(pagination?.total) || products.length;

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Tous les produits Tekalis',
    description: 'Catalogue complet de produits électroniques à Dakar, Sénégal',
    url: 'https://tekalis.com/products',
    numberOfItems: total,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      {/* H1 server-rendered : visible par les crawlers dans le HTML brut. */}
      <h1 className="sr-only">
        Tous les Produits — Électronique high-tech à Dakar Fann, livraison partout au Sénégal
      </h1>
      {/* Bandeau "Guides de prix" — cible les requêtes "prix ... fcfa" */}
      <div className="bg-white dark:bg-surface-800 border-b border-surface-100 dark:border-surface-700">
        <div className="container mx-auto px-4 py-4 flex flex-wrap items-center gap-3">
          <span className="text-sm font-bold text-surface-900 dark:text-white">
            Guides des prix&nbsp;:
          </span>
          {PRIX_GUIDES.map((guide) => (
            <Link
              key={guide.slug}
              href={`/prix/${guide.slug}`}
              className="text-xs text-brand-600 dark:text-brand-400 hover:underline font-semibold"
            >
              {guide.h1}
            </Link>
          ))}
          <Link
            href="/prix"
            className="text-xs text-surface-600 dark:text-surface-300 hover:text-brand-600 font-semibold"
          >
            Voir tout →
          </Link>
        </div>
      </div>
      <ProductsClient
        initialProducts={products}
        pagination={pagination}
        categories={categories}
        filters={{
          search: filters.search,
          category: filters.category || 'all',
          sort: filters.sort,
        }}
      />
    </>
  );
}
