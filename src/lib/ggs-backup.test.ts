import { describe, expect, it } from "vitest";
import { bacaBackupGgs, GGS_BACKUP_FORMAT, isiPengaturanBackup } from "./ggs-backup";
import type { GgsBooking } from "./ggs-booking";

const sale = { id: "3f1c2b8e-9a7d-4c1e-8b2a-1d2e3f4a5b6c", studio: "pria", customer: "Budi", items: [], total: 50000, paid: 50000, payment: "tunai", note: "", staff_id: "sandi", discount_id: null, created_at: "2026-12-04T10:00:00+00:00", share_type: "persen", share_value: 40, share_amount: 20000 };

describe("backup GGS", () => {
  it("mempertahankan catatan booking Home Service", () => {
    const booking: GgsBooking = { id: "75f8fb0b-578b-4e50-a689-d112b4f803df", studio: "wanita", jenis: "home", sumber: "web", nama: "Pelanggan", wa: "6281234567890", tanggal: "2026-12-06", jam: "14:00", layanan: "Nail art", staffId: "", alamat: "Garut", catatan: "", status: "baru" };
    const r = bacaBackupGgs(JSON.stringify({ format: GGS_BACKUP_FORMAT, dibuat: "x", pengaturan: {}, transaksi: [], booking: [booking] }));
    expect(r.ok && r.backup.booking).toEqual([booking]);
  });
  it("membawa layanan dan harga yang diubah admin", () => {
    const layanan = { pria: [{ group: "Haircut", title: "Potong", items: [["Potong rambut", "45.000"]] }], wanita: [] };
    const r = bacaBackupGgs(JSON.stringify({ format: GGS_BACKUP_FORMAT, dibuat: "x", pengaturan: { layanan }, transaksi: [] }));
    expect(r.ok && r.backup.pengaturan.layanan).toEqual(layanan);
    expect(r.ok && isiPengaturanBackup(r.backup.pengaturan)).toEqual(["layanan & harga"]);
  });
  it("menolak backup yang layanannya rusak", () => {
    expect(bacaBackupGgs(JSON.stringify({ format: GGS_BACKUP_FORMAT, dibuat: "x", pengaturan: { layanan: { pria: "x" } }, transaksi: [] })).ok).toBe(false);
  });
  it("menerima file backup yang dibuat admin", () => {
    const r = bacaBackupGgs(JSON.stringify({ format: GGS_BACKUP_FORMAT, dibuat: "x", pengaturan: {}, transaksi: [sale] }));
    expect(r.ok && r.backup.transaksi[0]?.share_amount).toBe(20000);
  });
  it("menolak file yang bukan backup GGS", () => {
    expect(bacaBackupGgs("{}").ok).toBe(false);
    expect(bacaBackupGgs("bukan json").ok).toBe(false);
  });
  it("backup menyimpan nomor WA untuk memulihkan peringkat", () => {
    const r = bacaBackupGgs(JSON.stringify({ format: GGS_BACKUP_FORMAT, dibuat: "x", pengaturan: {}, transaksi: [{ ...sale, customer_wa: "6281234567890" }] }));
    expect(r.ok && r.backup.transaksi[0]?.customer_wa).toBe("6281234567890");
  });
  it("backup lama tanpa WA tetap diterima dengan nomor kosong", () => {
    const r = bacaBackupGgs(JSON.stringify({ format: GGS_BACKUP_FORMAT, dibuat: "x", pengaturan: {}, transaksi: [sale] }));
    expect(r.ok && r.backup.transaksi[0]?.customer_wa).toBe("");
  });
});

import { ringkasanTransaksi } from "./ggs-ekspor";
describe("ringkasan laporan transaksi", () => {
  it("bagi hasil dijumlah terpisah dan tidak menambah omzet", () => {
    const s = { id: "a", createdAt: "2026-12-04T10:00:00Z", studio: "pria", customer: "", items: [], total: 50000, paid: 50000, payment: "tunai", note: "", staffId: "x", discountId: null, share: { type: "persen", value: 40, amount: 20000 } } as never;
    const k = ringkasanTransaksi([s, { ...(s as object), studio: "wanita", payment: "qris" } as never]);
    expect(k).toMatchObject({ omzet: 100000, bagiHasil: 40000, cowok: 50000, cewek: 50000, tunai: 50000, qris: 50000 });
  });
});
