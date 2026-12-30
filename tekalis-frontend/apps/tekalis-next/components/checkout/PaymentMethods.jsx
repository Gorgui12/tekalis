"use client";

import { FaMoneyBillWave, FaLock, FaWhatsapp } from "react-icons/fa";
import Button from "../shared/Button";

const PaymentMethods = ({
  onPay,
  totalAmount = 0,
  loading = false,
  error = "",
  whatsappUrl = "",
}) => {
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-xl border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/60 p-4">
        <FaMoneyBillWave className="text-green-600 text-xl mt-0.5 flex-shrink-0" />
        <div>
          <h3 className="font-bold text-surface-900 dark:text-white text-sm">
            Paiement en espèces à la livraison
          </h3>
          <p className="text-xs text-surface-600 dark:text-surface-400 mt-0.5">
            Vous réglez le montant au livreur lors de la réception. Aucun paiement en ligne n&apos;est demandé.
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700 p-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wide mb-0.5">
            Total à payer à la réception
          </p>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">
            {totalAmount.toLocaleString("fr-FR")} FCFA
          </p>
        </div>
        <FaLock className="text-green-600 text-xl" />
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-xl text-sm space-y-3">
          <p className="flex items-start gap-2">
            <span aria-hidden="true">⚠️</span>
            <span>{error}</span>
          </p>
          {whatsappUrl && (
            <div className="border-t border-red-200 dark:border-red-800 pt-3">
              <p className="mb-2 text-xs text-surface-700 dark:text-surface-300">
                Votre panier est conservé. Vous pouvez aussi envoyer votre commande directement sur WhatsApp :
              </p>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-sm transition"
              >
                <FaWhatsapp size={17} />
                Envoyer la commande sur WhatsApp
              </a>
            </div>
          )}
        </div>
      )}

      <Button
        onClick={onPay}
        variant="primary"
        fullWidth
        size="lg"
        isLoading={loading}
        icon={<FaLock />}
      >
        {loading
          ? "Validation en cours..."
          : `Confirmer la commande — ${totalAmount.toLocaleString("fr-FR")} FCFA`}
      </Button>
    </div>
  );
};

export default PaymentMethods;
