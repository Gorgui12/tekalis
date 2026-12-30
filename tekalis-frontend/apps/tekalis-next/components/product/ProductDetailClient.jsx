"use client";

import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import { useEffect, useState } from "react";
import { addToCart } from "@/store/slices/cartSlice";
import {
  addToWishlist,
  removeFromWishlist,
  addToWishlistLocal,
  removeFromWishlistLocal,
} from "@/store/slices/wishlistSlice";
import ProductCard from "@/components/product/ProductCard";
import ProductGallery from "@/components/product/ProductGallery";
import ProductSpecs from "@/components/product/ProductSpecs";
import ProductStickyBar from "@/components/product/ProductStickyBar";
import ReviewList from "@/components/review/ReviewList";
import {
  FaShieldAlt,
  FaTruck,
  FaCheckCircle,
  FaMinus,
  FaPlus,
  FaHeart,
  FaRegHeart,
  FaShoppingCart,
  FaWhatsapp,
  FaMoneyBillWave,
} from "react-icons/fa";
import { useToast } from "@/components/shared/ToastProvider";
import { trackViewContent, trackAddToCart } from "@/lib/analytics";
import { openAuthPrompt } from "@/lib/authPrompt";
import {
  SHIPPING,
  buildProductWhatsAppUrl,
} from "@/lib/utils/constants";
import { SITE_URL } from "@/lib/seo/config";

const CONDITION_INFO = {
  new: {
    label: "Neuf",
    detail: "Produit non utilisé, conforme à la référence indiquée.",
  },
  refurbished: {
    label: "Reconditionné",
    detail: "Appareil remis en état de fonctionnement avant mise en vente.",
  },
  used: {
    label: "Occasion",
    detail: "Appareil déjà utilisé ; l'état précis est confirmé avant commande.",
  },
};

function getConditionInfo(product) {
  return CONDITION_INFO[product?.condition] || CONDITION_INFO.new;
}

function getAvailability(product) {
  const status = product?.status;
  const stock = Number(product?.stock);
  if (status === "outofstock" || status === "discontinued" || stock <= 0) {
    return { inStock: false, label: "Rupture de stock" };
  }
  return { inStock: true, label: "Disponible, confirmé par téléphone" };
}

function getWarrantyText(product) {
  const warranty = product?.warranty;
  const duration = Number(warranty?.duration);
  const rawType = typeof warranty?.type === "string" ? warranty.type.trim() : "";
  const isPlaceholder = /^(available|true|false|null|none|n\/a|-)$/i.test(rawType);
  const type = rawType && !isPlaceholder ? rawType.toLowerCase() : "";

  if (Number.isFinite(duration) && duration > 0) {
    return `Garantie ${duration} mois${type ? ` (${type})` : ""}`;
  }
  return "Garantie : modalités communiquées avant commande";
}

const ProductDetails = ({ product: initialProduct, titleSlot = null }) => {
  const router = useRouter();
  const { id } = useParams();
  const dispatch = useDispatch();
  const { allProducts: items } = useSelector((state) => state.products);
  const { user } = useSelector((state) => state.auth);
  const wishlistItems = useSelector((state) => state.wishlist?.items || []);
  const toast = useToast();

  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (initialProduct?._id) trackViewContent(initialProduct);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialProduct?._id]);

  const product = initialProduct;

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold font-display text-surface-900 dark:text-white mb-4">Produit introuvable</h1>
          <p className="text-surface-500 dark:text-surface-400 mb-6">Ce produit n&apos;existe pas ou a été supprimé.</p>
          <Link href="/products" className="text-brand-600 dark:text-brand-400 hover:underline font-semibold">Voir tous les produits</Link>
        </div>
      </div>
    );
  }

  const productImages = product.images?.length
    ? product.images
    : [{ url: product.image, isPrimary: true }];

  const galleryImages = productImages.map((img, i) => ({
    ...img,
    alt: img.alt || (i === 0 ? product.name : `${product.name} - vue ${i + 1}`),
  }));

  const isInWishlist = wishlistItems.some((item) => item._id === product._id);
  const availability = getAvailability(product);
  const condition = getConditionInfo(product);
  const warrantyText = getWarrantyText(product);
  const isOutOfStock = !availability.inStock;
  const productPath = product.slug || product._id;
  const canonicalUrl = `${SITE_URL}/products/${productPath}`;
  const whatsappUrl = buildProductWhatsAppUrl({
    name: product.name,
    price: product.price,
    url: canonicalUrl,
    quantity,
  });

  const handleToggleWishlist = () => {
    if (isInWishlist) {
      dispatch(removeFromWishlistLocal(product._id));
      dispatch(removeFromWishlist(product._id));
      toast.info("Retiré des favoris");
    } else {
      dispatch(addToWishlistLocal(product));
      dispatch(addToWishlist(product._id));
      toast.success("Ajouté aux favoris");
      if (!user) {
        openAuthPrompt({ reason: "wishlist", source: "wishlist-add" });
      }
    }
  };

  const addQuantityToCart = () => {
    if (isOutOfStock) {
      toast.error("Produit en rupture de stock");
      return false;
    }
    for (let i = 0; i < quantity; i++) {
      dispatch(addToCart(product));
    }
    trackAddToCart(product, quantity);
    return true;
  };

  const handleAddToCart = () => {
    if (addQuantityToCart()) {
      toast.success(`${quantity} × ${product.name} ajouté${quantity > 1 ? "s" : ""} au panier !`);
    }
  };

  const handleBuyNow = () => {
    if (addQuantityToCart()) {
      router.push("/checkout");
    }
  };

  const getCatName = (cat) => {
    if (!cat) return null;
    if (typeof cat === "string") return cat;
    return cat.name || null;
  };
  const productCats = (
    Array.isArray(product.category) ? product.category : [product.category]
  ).map(getCatName).filter(Boolean);

  const similarProducts = items
    .filter((item) => {
      if (item._id === product._id) return false;
      const itemCats = (
        Array.isArray(item.category) ? item.category : [item.category]
      ).map(getCatName).filter(Boolean);
      return itemCats.some((c) => productCats.includes(c));
    })
    .slice(0, 4);

  return (
    <div className="container mx-auto px-4 pt-4 pb-28 md:pb-8 mt-2 md:mt-8">

      <div className="grid md:grid-cols-2 gap-6 md:gap-8 mb-10">
        <ProductGallery images={galleryImages} productName={product.name} />

        <div>
          {titleSlot}

          <div className="mb-4">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl md:text-4xl font-bold font-display text-brand-600 dark:text-brand-400">
                {(product.price || 0).toLocaleString("fr-FR")} FCFA
              </span>
            </div>
          </div>

          <div className="space-y-2 mb-4 text-sm">
            <div className="flex items-start gap-2 rounded-xl bg-surface-50 dark:bg-surface-800/60 px-3 py-2">
              <FaCheckCircle className="text-brand-500 mt-0.5 flex-shrink-0" />
              <div>
                <span className="font-semibold text-surface-900 dark:text-white">{condition.label}</span>
                <span className="text-surface-600 dark:text-surface-400"> — {condition.detail}</span>
              </div>
            </div>
            <div className={`flex items-center gap-2 rounded-xl px-3 py-2 font-medium ${
              isOutOfStock
                ? "bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-300"
                : "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300"
            }`}>
              <FaCheckCircle />
              {availability.label}
            </div>
          </div>

          {!isOutOfStock && (
            <div className="mb-4 flex items-center gap-4">
              <span className="text-sm font-semibold text-surface-700 dark:text-surface-300">Quantité :</span>
              <div className="flex items-center border border-surface-300 dark:border-surface-600 rounded-xl overflow-hidden bg-white dark:bg-surface-800">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-3 py-2.5 hover:bg-surface-100 dark:hover:bg-surface-700 transition text-surface-600 dark:text-surface-300"
                  aria-label="Diminuer la quantité"
                >
                  <FaMinus size={12} />
                </button>
                <span className="px-5 py-2 font-semibold border-x border-surface-300 dark:border-surface-600 text-surface-900 dark:text-white">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity(Math.min(10, quantity + 1))}
                  className="px-3 py-2.5 hover:bg-surface-100 dark:hover:bg-surface-700 transition text-surface-600 dark:text-surface-300"
                  aria-label="Augmenter la quantité"
                >
                  <FaPlus size={12} />
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2.5 mb-5">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isOutOfStock}
              className={`w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl font-semibold text-base transition active:scale-[0.98] ${
                isOutOfStock
                  ? "bg-surface-200 dark:bg-surface-700 text-surface-500 cursor-not-allowed"
                  : "bg-brand-500 hover:bg-brand-600 text-white shadow-sm hover:shadow-md"
              }`}
            >
              <FaShoppingCart />
              {isOutOfStock ? "Rupture de stock" : "Ajouter au panier"}
            </button>

            <button
              type="button"
              onClick={handleBuyNow}
              disabled={isOutOfStock}
              className={`w-full flex items-center justify-center gap-2 py-3 px-5 rounded-xl font-semibold text-sm transition active:scale-[0.98] ${
                isOutOfStock
                  ? "bg-surface-100 dark:bg-surface-800 text-surface-400 cursor-not-allowed"
                  : "border-2 border-brand-500 text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-900/20"
              }`}
            >
              Acheter maintenant
            </button>

            <div className="flex gap-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-product-id={product._id}
                data-value={product.price}
                aria-label="Commander sur WhatsApp"
                className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-sm transition active:scale-[0.98]"
              >
                <FaWhatsapp size={18} />
                Commander sur WhatsApp
              </a>
              <button
                type="button"
                onClick={handleToggleWishlist}
                aria-label={isInWishlist ? "Retirer des favoris" : "Ajouter aux favoris"}
                className={`px-4 py-3 rounded-xl border-2 transition ${
                  isInWishlist
                    ? "bg-rose-500 border-rose-500 text-white"
                    : "border-surface-300 dark:border-surface-600 text-surface-600 dark:text-surface-300 hover:border-rose-400 hover:text-rose-500"
                }`}
              >
                {isInWishlist ? <FaHeart /> : <FaRegHeart />}
              </button>
            </div>
          </div>

          <div className="border-t border-surface-200 dark:border-surface-700 pt-4 space-y-2.5 text-sm text-surface-700 dark:text-surface-300">
            <div className="flex items-start gap-3">
              <FaTruck className="text-brand-600 dark:text-brand-400 text-base mt-0.5 flex-shrink-0" />
              <p>
                <span className="font-semibold">Livraison :</span> Dakar {SHIPPING.DELIVERY_TIME.DAKAR}, régions {SHIPPING.DELIVERY_TIME.REGIONS}. Offerte dès {SHIPPING.FREE_SHIPPING_THRESHOLD.toLocaleString("fr-FR")} FCFA, sinon {SHIPPING.STANDARD_SHIPPING_COST.toLocaleString("fr-FR")} FCFA.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <FaMoneyBillWave className="text-brand-600 dark:text-brand-400 text-base mt-0.5 flex-shrink-0" />
              <p>
                <span className="font-semibold">Paiement :</span> en espèces à la livraison.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <FaShieldAlt className="text-brand-600 dark:text-brand-400 text-base mt-0.5 flex-shrink-0" />
              <p>
                <span className="font-semibold">{warrantyText}</span>
              </p>
            </div>
          </div>

          {product.description && (
            <details className="mt-4 rounded-xl border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/40 px-4 py-3">
              <summary className="cursor-pointer text-sm font-semibold text-surface-900 dark:text-white">
                Description complète
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-surface-700 dark:text-surface-300 whitespace-pre-line">
                {product.description}
              </p>
            </details>
          )}
        </div>
      </div>

      <div className="mb-10">
        <ProductSpecs product={product} />
      </div>

      <div className="mb-10">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
          Avis clients
        </h2>
        <ReviewList
          productId={product._id}
          rating={product.rating || {}}
          showForm={!!user}
        />
      </div>

      {similarProducts.length > 0 && (
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
            Produits similaires
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {similarProducts.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </div>
      )}

      <ProductStickyBar
        price={product.price}
        whatsappUrl={whatsappUrl}
        onBuyNow={handleBuyNow}
        disabled={isOutOfStock}
      />
    </div>
  );
};

export default ProductDetails;
