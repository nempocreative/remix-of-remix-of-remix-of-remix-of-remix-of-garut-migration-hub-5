// Data for the printed GGS receipt. Browser-safe. The employee share is never part of a receipt.
import { rupiah, type GgsSale } from "@/lib/ggs-kasir";
import { normalisasiWa } from "@/lib/ggs-wa";

export const GGS_KONTAK = {
  pria: { nama: "GGS Barber Studio", wa: "0813-3335-9200", ig: "@hairstudio.ggs.grt" },
  wanita: { nama: "GGS Beauty", wa: "0823-4277-7723", ig: "@ggsbeauty.hair.co" },
} as const;

/** Rupiah spent for one loyalty point. */
export const RUPIAH_PER_POIN = 1_000;
export const KETERANGAN_POIN = `1 poin tiap Rp${RUPIAH_PER_POIN.toLocaleString("id-ID")}`;
export const poinStruk = (total: number) => Math.max(0, total / RUPIAH_PER_POIN);
export const poinPelanggan = (total: number, wa?: string) => normalisasiWa(wa ?? "") ? poinStruk(total) : 0;

export type Struk = {
  no: string; waktu: string; studio: GgsSale["studio"]; pelanggan: string; karyawan: string;
  customerWa?: string;
  items: { name: string; qty: number; price: number; subtotal: number }[];
  total: number; bayar: GgsSale["payment"]; diterima: number; kembali: number; poin: number;
};

export function buatStruk(s: GgsSale, karyawan: string): Struk {
  return {
    no: s.id.slice(0, 8).toUpperCase(),
    waktu: new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" }).format(new Date(s.createdAt)),
    studio: s.studio, pelanggan: s.customer, karyawan, customerWa: normalisasiWa(s.customerWa ?? ""),
    items: s.items.map((i) => ({ name: i.name, qty: i.qty, price: i.price, subtotal: i.price * i.qty })),
    total: s.total, bayar: s.payment, diterima: s.paid, kembali: Math.max(0, s.paid - s.total), poin: poinPelanggan(s.total, s.customerWa),
  };
}


/** Printable width of 58 mm thermal paper: 48 mm, which is 384 dots at 203 dpi. */
export const KERTAS_STRUK = { lebarMm: 58, cetakMm: 48, titik: 384 } as const;
const BAYAR_STRUK = { tunai: "Tunai", qris: "QRIS", transfer: "Transfer" } as const;

export type BarisStruk =
  | { jenis: "tengah"; teks: string; gaya?: "tebal" | "besar" | "kecil" }
  | { jenis: "kiri"; teks: string }
  | { jenis: "kolom"; kiri: string; kanan: string; gaya?: "besar" }
  | { jenis: "garis" };

/** The receipt, line by line. The preview, the print dialog, the PDF and the Bluetooth printer all draw these same lines. */
export function barisStruk(s: Struk): BarisStruk[] {
  const k = GGS_KONTAK[s.studio];
  const kolom = (kiri: string, kanan: string): BarisStruk => ({ jenis: "kolom", kiri, kanan });
  const garis: BarisStruk = { jenis: "garis" };
  return [
    { jenis: "tengah", teks: k.nama, gaya: "besar" },
    { jenis: "tengah", teks: `WA ${k.wa}`, gaya: "kecil" },
    { jenis: "tengah", teks: `IG ${k.ig}`, gaya: "kecil" },
    garis,
    kolom("No", s.no), kolom("Waktu", s.waktu),
    ...(s.pelanggan ? [kolom("Pelanggan", s.pelanggan)] : []),
    ...(s.customerWa ? [kolom("WA pelanggan", s.customerWa)] : []),
    ...(s.karyawan ? [kolom("Dilayani", s.karyawan)] : []),
    garis,
    ...(s.items.length ? s.items.flatMap((i): BarisStruk[] => [{ jenis: "kiri", teks: i.name }, kolom(`${i.qty} x ${rupiah(i.price)}`, rupiah(i.subtotal))])
      : [{ jenis: "tengah", teks: "Belum ada layanan" } as const]),
    garis,
    { jenis: "kolom", kiri: "TOTAL", kanan: rupiah(s.total), gaya: "besar" },
    kolom("Bayar", BAYAR_STRUK[s.bayar]),
    ...(s.bayar === "tunai" ? [kolom("Diterima", rupiah(s.diterima)), kolom("Kembali", rupiah(s.kembali))] : []),
    garis,
    { jenis: "tengah", teks: `Poin didapat: ${s.poin.toLocaleString("id-ID")}`, gaya: "tebal" },
    { jenis: "tengah", teks: s.customerWa ? KETERANGAN_POIN : "Tanpa nomor WA · 0 poin", gaya: "kecil" },
    garis,
    { jenis: "tengah", teks: "Terima kasih sudah datang!" },
    { jenis: "tengah", teks: "Sampai jumpa lagi di GGS." },
    { jenis: "tengah", teks: `Booking: WA ${k.wa}`, gaya: "kecil" },
  ];
}
