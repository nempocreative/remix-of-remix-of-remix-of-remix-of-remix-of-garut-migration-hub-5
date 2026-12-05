// Dedicated home-visit prices; studio prices remain unchanged.
export const HOME_MASSAGE = [
  { name: 'Massage 60 menit', price: 90000 },
  { name: 'Massage 90 menit', price: 120000 },
  { name: 'Massage & reflexology', price: 140000 },
  { name: 'Massage, refleksi & totok wajah', price: 200000 },
  { name: 'Massage, refleksi & scrub', price: 200000 },
  { name: 'Massage, refleksi & kerok', price: 195000 },
  { name: 'Massage, scrub & masker badan', price: 180000 },
  { name: 'Refleksi 60 menit', price: 95000 },
  { name: 'Kerok', price: 50000 },
  { name: 'Bekam kering', price: 50000 },
  { name: 'Massage & bekam kering', price: 130000 },
  { name: 'Full bekam kering', price: 120000 },
];
export const ONGKOS_HOME_SERVICE = 'Ongkos kunjungan ditanggung pelanggan. Nominal menyesuaikan jarak dan dikonfirmasi admin.';
export type NailSection = { group?: string; title: string; items: string[][] };
export const homeNailServices = (list: NailSection[]) => list.filter((s) => s.group === 'Nail Art' || s.title === 'Nail Art & Design').flatMap((s) => s.items.flatMap(([name, price]) => name && price ? [{ name, price, category: s.title }] : []));
