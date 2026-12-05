// Home-visit services with no fixed price: the customer only books, and the admin
// sends the offer on WhatsApp after the details arrive. Kept separate from the
// priced home-visit lists (HOME_MASSAGE, nail art) so those keep their own prices.
export const HOME_TREATMENT = [
  'Hair spa',
  'Creambath & hair mask',
  'Hair vitamin & serum',
  'Hair botox',
  'Keratin treatment',
  'Hair fall control treatment',
  'Scalp detox & totok kepala',
  'Color protection treatment',
];

export const HOME_BARBER = [
  'Potong rambut',
  'Potong rambut + creambath',
  'Potong rambut + facials',
  'Rapihin jenggot & kumis',
  'Pijat + refleksi',
  'Totok kepala',
  'Hair spa pria',
];

/** Shown in the form wherever a price would normally sit. */
export const HARGA_DARI_ADMIN =
  'Layanan ini tidak punya harga tetap. Admin mengirim penawarannya lewat WhatsApp setelah detail kamu masuk.';
