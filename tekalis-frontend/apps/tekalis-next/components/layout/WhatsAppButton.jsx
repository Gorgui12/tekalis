"use client";

import { usePathname } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa";
import { SOCIAL_LINKS } from "@/lib/utils/constants";

const WhatsAppButton = () => {
  const pathname = usePathname();
  if (pathname?.startsWith("/products/")) return null;

  return (
    <a
      href={SOCIAL_LINKS.whatsapp}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 right-6 bg-emerald-500 text-white p-4 rounded-full shadow-lg hover:bg-emerald-600 hover:shadow-xl transition duration-300 z-50 hover:scale-110"
      aria-label="Contacter via WhatsApp"
    >
      <FaWhatsapp size={28} />
    </a>
  );
};

export default WhatsAppButton;
