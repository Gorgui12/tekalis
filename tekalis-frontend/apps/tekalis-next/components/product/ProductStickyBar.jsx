"use client";

import { FaWhatsapp, FaShoppingCart } from "react-icons/fa";

export default function ProductStickyBar({
  price,
  whatsappUrl,
  onBuyNow,
  disabled = false,
}) {
  const formattedPrice = Number(price || 0).toLocaleString("fr-FR");

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 md:hidden border-t border-surface-200 dark:border-surface-700 bg-white/95 dark:bg-surface-900/95 backdrop-blur shadow-[0_-4px_20px_rgba(0,0,0,0.08)] pb-[env(safe-area-inset-bottom)]">
      <div className="px-4 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wide text-surface-500 dark:text-surface-400">
              Prix
            </p>
            <p className="text-xl font-extrabold font-display text-brand-600 dark:text-brand-400 leading-tight">
              {formattedPrice} FCFA
            </p>
          </div>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold active:scale-[0.98] transition flex-shrink-0"
            aria-label="Commander sur WhatsApp"
          >
            <FaWhatsapp size={18} />
            WhatsApp
          </a>
        </div>
        <button
          type="button"
          onClick={onBuyNow}
          disabled={disabled}
          className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition active:scale-[0.99] ${
            disabled
              ? "bg-surface-200 dark:bg-surface-700 text-surface-500 cursor-not-allowed"
              : "bg-brand-500 hover:bg-brand-600 text-white"
          }`}
        >
          <FaShoppingCart size={15} />
          {disabled ? "Rupture de stock" : "Commander"}
        </button>
      </div>
    </div>
  );
}
