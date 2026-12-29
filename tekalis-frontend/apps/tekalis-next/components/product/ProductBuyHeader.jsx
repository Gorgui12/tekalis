import { availabilityLabel } from '@/lib/seo/jsonld';
import { formatFcfa } from '@/lib/seo/format';
import { buildProductIntro } from '@/lib/seo/productContent';

export default function ProductBuyHeader({ product }) {
  if (!product) return null;

  const price = formatFcfa(product.price);
  const availability = availabilityLabel(product);
  const intro = buildProductIntro(product, { price, availability });

  return (
    <div className="mb-4">
      <h1 className="text-2xl md:text-3xl font-extrabold font-display text-surface-900 dark:text-white leading-tight">
        {product.name}
      </h1>
      <p className="mt-2 text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
        {intro}
      </p>
    </div>
  );
}
