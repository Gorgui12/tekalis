"use client";

import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { clearCart } from "@/store/slices/cartSlice";
import { computePromoDiscount } from "@/lib/utils/promo";
import { useToast } from "@/components/shared/ToastProvider";
import api from "@/lib/api";
import {
  trackInitiateCheckout,
  trackAddPaymentInfo,
  trackPurchase,
} from "@/lib/analytics";
import {
  REGEX,
  SHIPPING,
  buildWhatsAppUrl,
} from "@/lib/utils/constants";
import { normalizeSenegalPhone, validatePhone } from "@/lib/utils/validators";
import { SITE_URL } from "@/lib/seo/config";
import DeliveryForm, { EMPTY_ADDRESS } from "./DeliveryForm";
import PaymentMethods from "./PaymentMethods";
import OrderSummary from "./OrderSummary";

const DRAFT_KEY = "tekalis_checkout_draft";

function buildOrderWhatsAppUrl({ items, total, address }) {
  const lines = items.map(
    (item) => `- ${item.name || item.product?.name} × ${item.quantity || 1} — ${(item.price * (item.quantity || 1)).toLocaleString("fr-FR")} FCFA`
  );
  const message = [
    "Bonjour Tekalis, je souhaite confirmer ma commande :",
    ...lines,
    `Total estimé : ${total.toLocaleString("fr-FR")} FCFA`,
    `Nom : ${address.fullName}`,
    `Téléphone : ${address.phone}`,
    `Adresse : ${address.address}`,
    `Panier : ${SITE_URL}/cart`,
  ].join("\n");
  return buildWhatsAppUrl(message);
}

const CheckoutForm = () => {
  const dispatch = useDispatch();
  const router = useRouter();
  const toast = useToast();

  const { items, totalAmount, promo } = useSelector((state) => state.cart);
  const { user } = useSelector((state) => state.auth);

  const [address, setAddress] = useState(EMPTY_ADDRESS);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");

  useEffect(() => {
    if (!items || items.length === 0) {
      router.replace("/cart");
    }
  }, [items, router]);

  useEffect(() => {
    let restored = { ...EMPTY_ADDRESS };
    if (user) {
      const savedAddress = user.addresses?.find((a) => a.isDefault) || user.addresses?.[0];
      restored = {
        ...restored,
        fullName: user.name || "",
        phone: user.phone || "",
        address: savedAddress?.address || "",
        city: savedAddress?.city || "Dakar",
        region: savedAddress?.region || "Dakar",
      };
    }
    try {
      const saved = window.localStorage.getItem(DRAFT_KEY);
      if (saved) {
        restored = { ...restored, ...JSON.parse(saved) };
      }
    } catch {
      /* brouillon illisible : on garde les données du compte */
    }
    setAddress(restored);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (items && items.length > 0) {
      trackInitiateCheckout({ items, value: totalAmount });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddressChange = (next) => {
    setAddress(next);
    setErrors({});
    setOrderError("");
    setWhatsappUrl("");
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
    } catch {
      /* stockage local indisponible */
    }
  };

  const estimatedShipping =
    totalAmount >= SHIPPING.FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING.STANDARD_SHIPPING_COST;
  const promoDiscountAmount = computePromoDiscount(promo, totalAmount);
  const estimatedTotal = Math.max(0, totalAmount + estimatedShipping - promoDiscountAmount);

  const handleSubmit = async () => {
    const nextErrors = {};
    if (!address.fullName?.trim() || address.fullName.trim().length < 2) {
      nextErrors.fullName = "Indiquez votre nom complet";
    }
    const phoneCheck = validatePhone(address.phone);
    if (!phoneCheck.isValid) {
      nextErrors.phone = phoneCheck.errors[0];
    }
    if (!address.address?.trim() || address.address.trim().length < 5) {
      nextErrors.address = "Indiquez votre quartier ou votre adresse";
    }
    if (address.email?.trim() && !REGEX.EMAIL.test(address.email.trim())) {
      nextErrors.email = "Adresse email invalide";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setOrderError("");
    setWhatsappUrl("");

    try {
      trackAddPaymentInfo({ items, value: estimatedTotal });

      const products = items.map((item) => ({
        product: item._id,
        quantity: item.quantity || 1,
        price: item.price,
        name: item.name,
      }));

      const orderPayload = {
        products,
        deliveryName: address.fullName.trim(),
        deliveryPhone: normalizeSenegalPhone(address.phone),
        ...(address.email?.trim() ? { deliveryEmail: address.email.trim() } : {}),
        deliveryAddress: address.address.trim(),
        deliveryCity: address.city || "Dakar",
        deliveryRegion: address.region || "Dakar",
        ...(promo?.code ? { promoCode: promo.code } : {}),
        paymentMethod: "cash",
        paymentStatus: "pending",
      };

      const response = await api.post("/orders", orderPayload);

      dispatch(clearCart());
      try {
        window.localStorage.removeItem(DRAFT_KEY);
      } catch {
        /* no-op */
      }
      toast.success("Commande passée avec succès !");

      const orderId =
        response.data?.order?._id ||
        response.data?._id ||
        response.data?.orderId;
      const guestToken = response.data?.guestAccessToken;

      trackPurchase({
        orderId,
        value: response.data?.order?.totalPrice ?? estimatedTotal,
        items,
        currency: "XOF",
      });

      if (orderId && guestToken) {
        router.replace(`/commande/${orderId}?token=${encodeURIComponent(guestToken)}`);
      } else {
        router.replace(orderId ? `/dashboard/orders/${orderId}` : "/dashboard/orders");
      }
    } catch (error) {
      const message =
        error.response?.data?.message ||
        "La commande n'a pas pu être enregistrée (service momentanément indisponible).";
      setOrderError(message);
      setWhatsappUrl(buildOrderWhatsAppUrl({ items, total: estimatedTotal, address }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6 items-start">
      <div className="lg:col-span-2 space-y-6 bg-white dark:bg-surface-800 rounded-2xl shadow-card p-5 sm:p-6">
        <p className="text-sm text-surface-600 dark:text-surface-400">
          Aucun compte requis. Renseignez vos coordonnées, puis confirmez votre commande.
        </p>

        <DeliveryForm address={address} onChange={handleAddressChange} errors={errors} />

        <div className="border-t border-surface-200 dark:border-surface-700 pt-5">
          <PaymentMethods
            onPay={handleSubmit}
            totalAmount={estimatedTotal}
            loading={submitting}
            error={orderError}
            whatsappUrl={whatsappUrl}
          />
        </div>
      </div>

      <div className="lg:col-span-1">
        <OrderSummary deliveryFee={estimatedShipping} promo={promo} />
      </div>
    </div>
  );
};

export default CheckoutForm;
