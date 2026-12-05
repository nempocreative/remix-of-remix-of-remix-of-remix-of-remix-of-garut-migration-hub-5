import { createFileRoute } from "@tanstack/react-router";
import { ggsBookingSchema } from "@/lib/ggs-booking";
import { TEAM_GROUPS } from "../../../../scripts/ggs-hair-studio/team-data";
import { jakartaToday } from "../../../../scripts/ggs-hair-studio/diskon";

export const Route = createFileRoute("/api/public/ggs-booking")({
  server: { handlers: {
    GET: () => Response.json({ error: "Gunakan formulir booking." }, { status: 405, headers: { Allow: "POST" } }),
    POST: async ({ request }) => {
    const origin = request.headers.get("origin");
    if (!origin || origin !== new URL(request.url).origin) return Response.json({ error: "Permintaan tidak valid." }, { status: 403 });
    const text = await request.text();
    if (text.length > 12_000) return Response.json({ error: "Isian terlalu panjang." }, { status: 413 });
    let input: unknown;
    try { input = JSON.parse(text); } catch { return Response.json({ error: "Isian tidak valid." }, { status: 400 }); }
    const r = ggsBookingSchema.safeParse(input);
    if (!r.success || r.data.sumber !== "web" || r.data.status !== "baru" || !r.data.wa || r.data.tanggal < jakartaToday())
      return Response.json({ error: "Periksa nama, WhatsApp, layanan, tanggal, jam, dan alamat." }, { status: 400 });
    const b = r.data;
    if (b.staffId && !TEAM_GROUPS.find((g) => g.id === b.studio)?.members.some((m) => m.id === b.staffId))
      return Response.json({ error: "Karyawan tidak sesuai studio." }, { status: 400 });
    try {
      const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
      const secret = process.env["LOVABLE_API_KEY"];
      if (!secret) throw new Error("Missing runtime key");
      const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`ggs-booking:${secret}:${ip}`));
      const ipHash = Array.from(new Uint8Array(hash), (v) => v.toString(16).padStart(2, "0")).join("");
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data, error } = await supabaseAdmin.rpc("ggs_receive_booking", { payload: b, ip_hash: ipHash });
      if (error) throw error;
      if (!data) return Response.json({ error: "Terlalu banyak kiriman. Coba lagi dalam 15 menit atau hubungi WhatsApp studio." }, { status: 429 });
      return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
    } catch { return Response.json({ error: "Booking belum tersimpan. Coba lagi sebentar." }, { status: 503 }); }
  } } },
});