import { describe, expect, it } from "vitest";
import { bookingBentrok, bookingWebBaru, mingguDari, type GgsBooking } from "./ggs-booking";
const dasar: GgsBooking = { id: "00000000-0000-4000-8000-000000000001", studio: "wanita", jenis: "studio", sumber: "admin", nama: "A", wa: "", tanggal: "2026-12-08", jam: "10:00", layanan: "Cut", staffId: "eca", alamat: "", catatan: "", status: "baru" };
const lain = { ...dasar, id: "00000000-0000-4000-8000-000000000002" };
describe("booking fitur", () => {
  it("warns when the same employee is booked at the same date and hour", () => expect(bookingBentrok([dasar, lain], dasar)).toHaveLength(1));
  it("ignores cancelled bookings, other hours and unassigned employees", () => {
    expect(bookingBentrok([dasar, { ...lain, status: "batal" }], dasar)).toHaveLength(0);
    expect(bookingBentrok([dasar, { ...lain, jam: "11:00" }], dasar)).toHaveLength(0);
    expect(bookingBentrok([dasar, { ...lain, staffId: "" }], { ...dasar, staffId: "" })).toHaveLength(0);
  });
  it("builds a Monday-first week", () => expect(mingguDari("2026-12-10")).toEqual(["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"]));
  it("reports only unseen new web bookings", () => expect(bookingWebBaru([{ ...dasar, sumber: "web" }, { ...lain, sumber: "web" }], new Set([dasar.id]))).toEqual([lain.id]));
});
