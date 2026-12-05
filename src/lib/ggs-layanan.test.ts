import { describe, expect, it } from "vitest";
import { daftarLayanan, BAWAAN_LAYANAN } from "./ggs-layanan";

describe("GGS services from admin menu Layanan", () => {
  it("shows a service the admin added, with its price", () => {
    const saved = { pria: [{ group: "Hair Cut", title: "Hair Cut", items: [["Potong baru", "45.000"]] }], wanita: [] };
    const list = daftarLayanan(saved);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ name: "Potong baru", price: 45000, audience: "pria", category: "Hair Cut" });
  });
  it("keeps the bundled price lists when nothing valid is saved", () => {
    const bawaan = daftarLayanan(BAWAAN_LAYANAN).length;
    expect(daftarLayanan(undefined)).toHaveLength(bawaan);
    expect(daftarLayanan({ pria: "rusak" })).toHaveLength(bawaan);
  });
});
