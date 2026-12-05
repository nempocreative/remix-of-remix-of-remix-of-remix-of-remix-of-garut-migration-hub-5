// Browser-safe: the GGS service list from what the admin saved in menu "Layanan",
// or the bundled price lists when nothing valid is saved.
import { servicesFromPricelists, type PricelistSection } from "../../scripts/ggs-hair-studio/pricelist-services";
import pria from "../../scripts/ggs-hair-studio/pricelist-pria.json";
import wanita from "../../scripts/ggs-hair-studio/pricelist-wanita.json";
import { ggsLayananSchema, type GgsLayanan } from "./ggs-cms";

export const BAWAAN_LAYANAN = { pria, wanita } as unknown as GgsLayanan;

export function layananTersimpan(data: unknown): GgsLayanan {
  const r = ggsLayananSchema.safeParse(data);
  return r.success ? (r.data as GgsLayanan) : BAWAAN_LAYANAN;
}

export const daftarLayanan = (data: unknown) => {
  const l = layananTersimpan(data);
  return servicesFromPricelists(l.pria as PricelistSection[], l.wanita as PricelistSection[]);
};
