/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: __dirname,

  // ── Images autorisées (Unsplash + votre API) ──────────────────────────────
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'tekalis.onrender.com',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
    deviceSizes: [360, 480, 720, 1080],
    imageSizes: [360, 480],
    minimumCacheTTL: 86400,
  },

  // ── Proxy API → évite CORS en dev ────────────────────────────────────────
  async rewrites() {
    const isDev = process.env.NODE_ENV === 'development';
    // NEXT_PUBLIC_API_BASE peut contenir "/api/v1" (env local) ou pas
    // (dashboard Vercel). On normalise pour TOUJOURS terminer par "/api/v1"
    // avant de construire le rewrite → aucune requête 404 quel que soit le format.
    const raw = isDev
      ? 'http://localhost:5000/api/v1'
      : (process.env.NEXT_PUBLIC_API_BASE || 'https://tekalis.onrender.com/api/v1');
    const apiBase = raw.replace(/\/+$/, '').replace(/\/api\/v1$/, '') + '/api/v1';
    return [
      {
        source: '/api/v1/:path*',
        destination: `${apiBase}/:path*`,
      },
    ];
  },

  // ── Headers SEO + sécurité ────────────────────────────────────────────────
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
          },
          // CSP pragmatique : les scripts/analytics tiers (Google, Meta, Vercel)
          // et les scripts inline Next nécessitent 'unsafe-inline' + https:.
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https:",
              "style-src 'self' 'unsafe-inline' https:",
              "img-src 'self' data: blob: https:",
              "font-src 'self' data: https:",
              "connect-src 'self' https: wss:",
              "media-src 'self' https:",
              "frame-src 'self' https:",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self' https:",
              "frame-ancestors 'self'",
              "upgrade-insecure-requests",
            ].join('; '),
          },
        ],
      },
      {
        source: '/assets/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },

  // ── Redirections ancienne URLs ─────────────────────────────────────────────
  async redirects() {
    return [
      // Ancien schéma /produit/:slug (sitemap backend) → /products/:slug
      {
        source: '/produit/:slug',
        destination: '/products/:slug',
        permanent: true,
      },
      {
        source: '/produit/:slug/',
        destination: '/products/:slug',
        permanent: true,
      },
      // Anciennes URLs produits avec query params → version canonique
      {
        source: '/products/:id/slug',
        destination: '/products/:id',
        permanent: true,
      },
      // Ancienne URL du configurateur solaire (constatée en analytics)
      {
        source: '/configurator',
        destination: '/configurateur-solaire',
        permanent: true,
      },
      {
        source: '/configurator/',
        destination: '/configurateur-solaire',
        permanent: true,
      },
      {
        source: '/category/climatiseurs',
        destination: '/category/climatisation',
        permanent: true,
      },
      {
        source: '/category/climatiseurs/',
        destination: '/category/climatisation',
        permanent: true,
      },
      {
        source: '/category/multimedia',
        destination: '/category/divertissement',
        permanent: true,
      },
      {
        source: '/category/multimedia/',
        destination: '/category/divertissement',
        permanent: true,
      },

      // Anciens slugs d'iPhone renommés ou supprimés lors de la sync de l'affiche
      ...[
        ['iphone-xr-64-go-venant', 'iphone-xr-64go'],
        ['iphone-xr-128-go-venant', 'iphone-xr-128go'],
        ['iphone-11-64-go-venant', 'iphone-11-64go'],
        ['iphone-11-128-go-venant', 'iphone-11-128go'],
        ['iphone-12-64-go-venant', 'iphone-12-64go'],
        ['iphone-14-pro-max-256gb-esim', 'iphone-14-pro-max-256go-sim'],
        ['iphone-15-plus-128gb-esim', 'iphone-15-plus-128go-sim'],
        ['iphone-17-pro-pro-max-256gb-esim', 'iphone-17-pro-max-256go'],
        ['iphone-14-pro-128go', 'iphone-14-pro-128go-sim'],
        ['iphone-15-pro-max-256go', 'iphone-15-pro-max-256go-sim'],
        ['iphone-16-128go', 'iphone-16-128go-sim'],
        ['iphone-16-256go', 'iphone-16-256go-sim'],
        ['iphone-11-64go-128go', 'iphone-11-64go'],
        ['iphone-11-pro', 'iphone-11-pro-64go'],
        ['iphone-11-pro-max', 'iphone-11-pro-max-64go'],
        ['iphone-12', 'iphone-12-64go'],
        ['iphone-12-pro', 'iphone-12-pro-128go'],
        ['iphone-12-pro-max', 'iphone-12-pro-max-128go'],
        ['iphone-13', 'iphone-13-128go'],
        ['iphone-13-pro', 'iphone-13-pro-128go'],
        ['iphone-13-pro-max', 'iphone-13-pro-max-128go'],
        ['iphone-14', 'iphone-14-128go-sim'],
        ['iphone-14-plus', 'iphone-14-plus-128go'],
        ['iphone-14-pro', 'iphone-14-pro-128go-sim'],
        ['iphone-14-pro-max', 'iphone-14-pro-max-128go-sim'],
        ['iphone-15', 'iphone-15-128go-sim'],
        ['iphone-15-plus', 'iphone-15-plus-128go-sim'],
        ['iphone-15-pro', 'iphone-15-pro-128go-sim'],
        ['iphone-15-pro-max', 'iphone-15-pro-max-256go-sim'],
        ['iphone-15-simple-128gb-256gb', 'iphone-15-128go-sim'],
      ].map(([source, destination]) => ({
        source: `/products/${source}`,
        destination: `/products/${destination}`,
        permanent: true,
      })),
    ];
  },

  // ── Perf ─────────────────────────────────────────────────────────────────
  compress: true,
  poweredByHeader: false,
  reactStrictMode: true,
};

module.exports = nextConfig;