export default function ProductBuyHeader({ product }) {
  if (!product) return null;

  return (
    <div className="mb-3">
      {product.brand && (
        <p className="text-xs text-surface-500 dark:text-surface-400 uppercase font-semibold mb-1 tracking-wide">
          {product.brand}
        </p>
      )}
      <h1 className="text-2xl md:text-3xl font-extrabold font-display text-surface-900 dark:text-white leading-tight">
        {product.name}
      </h1>
      {product.rating?.average > 0 && product.rating?.count > 0 && (
        <div className="flex items-center gap-2 mt-2">
          <div className="flex" aria-hidden="true">
            {[...Array(5)].map((_, i) => (
              <span
                key={i}
                className={i < Math.floor(product.rating.average) ? "text-amber-400" : "text-surface-200 dark:text-surface-600"}
              >
                ★
              </span>
            ))}
          </div>
          <span className="text-xs text-surface-600 dark:text-surface-400">
            {product.rating.average.toFixed(1)} ({product.rating.count} avis)
          </span>
        </div>
      )}
    </div>
  );
}
