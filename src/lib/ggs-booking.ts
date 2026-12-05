import { z } from "zod";
import { ggsWaSchema } from "./ggs-wa";

export const STATUS_BOOKING = ["baru", "konfirmasi", "proses", "selesai", "batal"] as const;
export const LABEL_BOOKING: Record<(typeof STATUS_BOOKING)[number], string> = {
  baru: "Baru masuk", konfirmasi: "Dikonfirmasi", proses: "Dikerjakan", selesai: "Selesai", batal: "Dibatalkan",
};
export const ggsBookingSchema = z.object({
  id: z.string().uuid(),
  studio: z.enum(["pria", "wanita"]),
  jenis: z.enum(["studio", "home"]),
  sumber: z.enum(["whatsapp", "admin", "web"]),
  nama: z.string().trim().min(1, "Isi nama pelanggan.").max(120),
  wa: ggsWaSchema,
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((v) => {
    const d = new Date(`${v}T00:00:00Z`);
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }, "Tanggal tidak valid."),
  jam: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  layanan: z.string().trim().min(1, "Isi layanan.").max(200),
  staffId: z.string().max(60),
  alamat: z.string().trim().max(1000),
  catatan: z.string().trim().max(2000),
  status: z.enum(STATUS_BOOKING),
}).refine((v) => v.jenis !== "home" || v.alamat.length > 0, { path: ["alamat"], message: "Isi alamat Home Service." });
export type GgsBooking = z.infer<typeof ggsBookingSchema>;

export function bookingTerpilih(rows: GgsBooking[], studio: GgsBooking["studio"], jenis: GgsBooking["jenis"]) {
  return rows.filter((b) => b.studio === studio && b.jenis === jenis)
    .sort((a, b) => `${a.tanggal} ${a.jam}`.localeCompare(`${b.tanggal} ${b.jam}`));
}
export function bookingAktif(b: GgsBooking) { return b.status !== "batal" && b.status !== "selesai"; }
export function pesanBooking(b: GgsBooking, staff: string) {
  return `Halo ${b.nama}, berikut booking ${b.studio === "pria" ? "GGS Barber" : "GGS Beauty"}:\n\n${b.jenis === "home" ? "Home Service" : "Datang ke studio"}\nTanggal: ${b.tanggal}\nJam: ${b.jam} WIB\nLayanan: ${b.layanan}${staff ? `\nKaryawan: ${staff}` : ""}${b.alamat ? `\nAlamat: ${b.alamat}` : ""}\nStatus: ${LABEL_BOOKING[b.status]}${b.catatan ? `\nCatatan: ${b.catatan}` : ""}\n\nTerima kasih.`;
}
/** Active bookings of the same studio, employee, date and hour as `b` (other than `b` itself). */
export function bookingBentrok(rows: GgsBooking[], b: GgsBooking) {
  if (!b.staffId || !bookingAktif(b)) return [];
  return rows.filter((o) => o.id !== b.id && o.studio === b.studio && o.staffId === b.staffId && o.tanggal === b.tanggal && o.jam === b.jam && bookingAktif(o));
}
/** The seven dates (Monday first) of the week containing `tanggal` (YYYY-MM-DD). */
export function mingguDari(tanggal: string) {
  const d = new Date(`${tanggal}T00:00:00Z`);
  const senin = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 86_400_000);
  return Array.from({ length: 7 }, (_, i) => new Date(senin.getTime() + i * 86_400_000).toISOString().slice(0, 10));
}
/** IDs of new web bookings that were not in the previously seen set. */
export function bookingWebBaru(rows: GgsBooking[], dilihat: Set<string>) {
  return rows.filter((b) => b.sumber === "web" && b.status === "baru" && !dilihat.has(b.id)).map((b) => b.id);
}
