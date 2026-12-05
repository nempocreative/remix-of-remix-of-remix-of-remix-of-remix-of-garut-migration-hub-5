import { createFileRoute } from "@tanstack/react-router";
import { jawabanGgs } from "@/lib/ggs-hair-studio-api";

const balas = async (request: Request, splat: string | undefined) => {
  const jalur = (splat ?? "").replace(/^\/+|\/+$/g, "");
  let layanan: unknown;
  if (request.method === "GET" && jalur === "services") {
    // Services the owner saved in the GGS admin menu "Layanan"; the bundled list when none.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { daftarLayanan } = await import("@/lib/ggs-layanan");
    const { data } = await supabaseAdmin.from("ggs_cms").select("data").eq("key", "layanan").maybeSingle();
    layanan = daftarLayanan(data?.data);
  }
  const { status, body } = jawabanGgs(request.method, jalur, layanan);
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
};

// Read-only stand-in for the GGS Hair Studio server used by /ggs-hair-studio.
export const Route = createFileRoute("/api/ggs/$")({
  server: {
    handlers: {
      GET: async ({ request, params }) => balas(request, params._splat),
      POST: async ({ request, params }) => balas(request, params._splat),
      PATCH: async ({ request, params }) => balas(request, params._splat),
      DELETE: async ({ request, params }) => balas(request, params._splat),
    },
  },
});
