"use client";

import { FaMapMarkerAlt } from "react-icons/fa";
import { SHIPPING, REGEX } from "@/lib/utils/constants";

const EMPTY_ADDRESS = {
  fullName: "",
  phone: "",
  address: "",
  email: "",
  city: "Dakar",
  region: "Dakar",
};

export { EMPTY_ADDRESS };

const DeliveryForm = ({ address = EMPTY_ADDRESS, onChange, errors = {} }) => {
  const inputBaseClasses =
    "w-full border rounded-xl px-4 py-3.5 text-base focus:outline-none focus:ring-2 transition bg-white dark:bg-surface-800";
  const inputClasses = (field) =>
    `${inputBaseClasses} ${
      errors[field]
        ? "border-red-500 focus:ring-red-500 bg-red-50"
        : "border-surface-300 dark:border-surface-600 focus:ring-brand-500"
    }`;

  const handleChange = (field, value) => {
    onChange({ ...address, [field]: value });
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-surface-900 dark:text-white flex items-center gap-2">
        <FaMapMarkerAlt className="text-brand-500" />
        Vos coordonnées de livraison
      </h2>

      <div>
        <label htmlFor="checkout-name" className="block text-sm font-semibold text-surface-900 dark:text-white mb-1.5">
          Nom complet <span className="text-rose-500">*</span>
        </label>
        <input
          id="checkout-name"
          type="text"
          autoComplete="name"
          value={address.fullName || ""}
          onChange={(e) => handleChange("fullName", e.target.value)}
          placeholder="Ex: Ousmane Diallo"
          className={inputClasses("fullName")}
          aria-invalid={!!errors.fullName}
          aria-describedby={errors.fullName ? "checkout-name-error" : undefined}
        />
        {errors.fullName && (
          <p id="checkout-name-error" className="mt-1 text-sm text-red-600" role="alert">
            {errors.fullName}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="checkout-phone" className="block text-sm font-semibold text-surface-900 dark:text-white mb-1.5">
          Téléphone <span className="text-rose-500">*</span>
        </label>
        <input
          id="checkout-phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={address.phone || ""}
          onChange={(e) => handleChange("phone", e.target.value)}
          placeholder="77 123 45 67"
          pattern={REGEX.PHONE_SN.source}
          className={inputClasses("phone")}
          aria-invalid={!!errors.phone}
          aria-describedby={errors.phone ? "checkout-phone-error" : "checkout-phone-hint"}
        />
        {errors.phone ? (
          <p id="checkout-phone-error" className="mt-1 text-sm text-red-600" role="alert">
            {errors.phone}
          </p>
        ) : (
          <p id="checkout-phone-hint" className="mt-1 text-xs text-surface-500 dark:text-surface-400">
            Format sénégalais : 9 chiffres, ex. 77 123 45 67 ou +221 77 123 45 67
          </p>
        )}
      </div>

      <div>
        <label htmlFor="checkout-address" className="block text-sm font-semibold text-surface-900 dark:text-white mb-1.5">
          Quartier / adresse <span className="text-rose-500">*</span>
        </label>
        <textarea
          id="checkout-address"
          rows={2}
          autoComplete="street-address"
          value={address.address || ""}
          onChange={(e) => handleChange("address", e.target.value)}
          placeholder="Ex: Fann Rue 14, près de la pharmacie"
          className={inputClasses("address")}
          aria-invalid={!!errors.address}
          aria-describedby={errors.address ? "checkout-address-error" : undefined}
        />
        {errors.address && (
          <p id="checkout-address-error" className="mt-1 text-sm text-red-600" role="alert">
            {errors.address}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="checkout-email" className="block text-sm font-semibold text-surface-900 dark:text-white mb-1.5">
          Email <span className="text-surface-400 font-normal">(facultatif)</span>
        </label>
        <input
          id="checkout-email"
          type="email"
          autoComplete="email"
          value={address.email || ""}
          onChange={(e) => handleChange("email", e.target.value)}
          placeholder="vous@exemple.com"
          className={inputClasses("email")}
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "checkout-email-error" : undefined}
        />
        {errors.email && (
          <p id="checkout-email-error" className="mt-1 text-sm text-red-600" role="alert">
            {errors.email}
          </p>
        )}
      </div>
      <p className="mt-3 text-sm text-surface-600 dark:text-surface-400">
        {SHIPPING.DELIVERY_TIME.DAKAR} à Dakar, {SHIPPING.DELIVERY_TIME.REGIONS} dans les régions.{' '}
        {SHIPPING.FREE_SHIPPING_THRESHOLD.toLocaleString('fr-FR')} FCFA offerts, sinon {SHIPPING.STANDARD_SHIPPING_COST.toLocaleString('fr-FR')} FCFA standard
      </p>
    </div>
  );
};

export default DeliveryForm;
