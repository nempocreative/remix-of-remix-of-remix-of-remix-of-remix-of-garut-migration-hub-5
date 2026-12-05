import { createFileRoute } from "@tanstack/react-router";
import { ggsHairStudioPage } from "@/lib/ggs-hair-studio-page";

// GGS Hair Studio is a separate static web app built into public/ggs-hair-studio/.
export const Route = createFileRoute("/ggs-hair-studio")({
  head: () => ({ meta: [
    { title: "GGS Hair Studio — Massage & Nail Art Home Service" },
    { name: "description", content: "Harga massage panggilan dan pricelist asli Nail Art GGS Beauty. Pilih terapis, jadwal, dan alamat; ongkos kunjungan ditanggung pelanggan." },
    { property: "og:title", content: "GGS Hair Studio — Massage & Nail Art Home Service" },
    { property: "og:description", content: "Massage dan Nail Art di rumah bersama tim GGS. Lihat harga, pilih jadwal, dan konfirmasi melalui WhatsApp admin." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  server: { handlers: { GET: async ({ request }) => ggsHairStudioPage(request) } },
});
