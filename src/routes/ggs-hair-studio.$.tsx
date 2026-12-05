import { createFileRoute } from "@tanstack/react-router";
import { ggsHairStudioPage } from "@/lib/ggs-hair-studio-page";

// Deep links like /ggs-hair-studio/book load the same page so a refresh never 404s.
export const Route = createFileRoute("/ggs-hair-studio/$")({
  head: ({ params }) => {
    const page = params._splat === "home-service" ? "Home Service Massage & Nail Art" : params._splat === "pricelist-wanita" ? "Pricelist GGS Beauty" : params._splat === "pricelist-pria" ? "Pricelist GGS Barber" : `Layanan ${params._splat ?? "GGS"}`;
    const title = `${page} — GGS Hair Studio`;
    const description = "Lihat layanan dan harga GGS, pilih staf serta jadwal, lalu konfirmasi pesanan dengan admin. Ongkos Home Service ditanggung pelanggan.";
    return { meta: [
      { title }, { name: "description", content: description },
      { property: "og:title", content: title }, { property: "og:description", content: description },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ] };
  },
  server: { handlers: { GET: async ({ request }) => ggsHairStudioPage(request) } },
});
