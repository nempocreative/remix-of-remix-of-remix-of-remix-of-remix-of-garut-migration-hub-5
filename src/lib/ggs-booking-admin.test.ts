import { describe, expect, it } from "vitest";
import { bookingTerpilih, ggsBookingSchema, type GgsBooking } from "./ggs-booking";

const booking: GgsBooking = { id: "75f8fb0b-578b-4e50-a689-d112b4f803df", studio: "wanita", jenis: "studio", sumber: "admin", nama: "Pelanggan", wa: "", tanggal: "2026-12-05", jam: "11:00", layanan: "Haircut", staffId: "", alamat: "", catatan: "", status: "baru" };
describe("Catatan booking GGS", () => {
  it("booking buatan admin dapat disimpan", () => {
    expect(ggsBookingSchema.parse(booking).sumber).toBe("admin");
  });
  it("booking masuk WhatsApp dapat dicatat", () => {
    expect(ggsBookingSchema.parse({ ...booking, sumber: "whatsapp" }).sumber).toBe("whatsapp");
  });
  it("formulir web dicatat sebagai booking baru", () => {
    expect(ggsBookingSchema.parse({ ...booking, sumber: "web" })).toMatchObject({ sumber: "web", status: "baru" });
  });
  it("menu Home Service hanya berisi kunjungan rumah studio terpilih", () => {
    const home: GgsBooking = { ...booking, jenis: "home", alamat: "Jl. Garut 12" };
    expect(bookingTerpilih([booking, home, { ...home, studio: "pria" }], "wanita", "home")).toEqual([home]);
  });
  it("alamat diperlukan untuk kunjungan rumah", () => {
    expect(ggsBookingSchema.safeParse({ ...booking, jenis: "home" }).success).toBe(false);
  });
});