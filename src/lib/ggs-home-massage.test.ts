import { describe, expect, it } from 'vitest';
import { HOME_MASSAGE, homeNailServices } from '../../scripts/ggs-hair-studio/ggs-home-massage-data';
import wanita from '../../scripts/ggs-hair-studio/pricelist-wanita.json';
import { emptyOrderFields, orderStaff, orderStudio, prepareOrder, type GgsOrder } from '../../scripts/ggs-hair-studio/order-message';

describe('Harga Home Service Massage', () => {
  it.each([
    ['Massage 60 menit', 120000], ['Massage & reflexology', 140000],
    ['Massage, refleksi & totok wajah', 200000], ['Massage, refleksi & scrub', 200000],
    ['Massage, refleksi & kerok', 195000], ['Massage, scrub & masker badan', 180000],
    ['Refleksi 60 menit', 95000], ['Kerok', 50000], ['Bekam kering', 50000],
    ['Massage & bekam kering', 130000], ['Full bekam kering', 120000],
  ])('%s berharga Rp%s', (name, price) => {
    expect(HOME_MASSAGE.find((s) => s.name === name)?.price).toBe(price);
  });
  it('Nail Art memakai harga pricelist asli termasuk rentang harga', () => {
    const list = homeNailServices(wanita);
    expect(list.find((s) => s.name === 'Kuku asli motif')?.price).toBe('60.000');
    expect(list.find((s) => s.name === 'Press On Nail')?.price).toBe('50.000 – 100.000');
    expect(homeNailServices([{ group: 'Nail Art', title: 'Nail Art & Design', items: [['Kuku asli motif', '75.000']] }])[0]?.price).toBe('75.000');
  });
});
const order: GgsOrder = { kind: 'home-service', studio: 'wanita', item: 'Massage 60 menit', price: 'Rp120.000', category: 'Home Service Massage', homeService: true };
const fields = { ...emptyOrderFields(order), gender: 'wanita' as const, name: 'Nana', phone: '081234567890', date: '2026-12-08', time: '14:00', address: 'Jl. Ciledug No. 12 Garut', staffId: 'massage-wanita', notes: 'Patokan gerbang hijau' };
it('Deni adalah terapis cowok yang tersedia di booking Home Service Massage', () => {
  expect(orderStaff(order, 'wanita').find((m) => m.id === 'barber-5')).toMatchObject({ name: 'Deni', role: 'Terapis' });
  const deni = { ...fields, staffId: 'barber-5' };
  expect(orderStudio(order, deni)).toBe('pria');
  const result = prepareOrder(order, deni, '2026-12-05');
  if (!result.ok) throw new Error(result.error);
  expect(result.number).toBe('6281333359200');
  expect(result.text).toContain('Deni (Terapis)');
  expect(prepareOrder(order, { ...fields, staffId: 'barber-1' }, '2026-12-05').ok).toBe(false);
});
it('massage wajib memilih terapis, bukan hairstylist atau siapa saja', () => {
  expect(prepareOrder(order, { ...fields, staffId: 'any' }, '2026-12-05').ok).toBe(false);
  expect(prepareOrder(order, { ...fields, staffId: 'eca' }, '2026-12-05').ok).toBe(false);
  expect(prepareOrder(order, fields, '2026-12-05').ok).toBe(true);
});
it('Nail Art wajib memilih nailist', () => {
  const nail = { ...order, category: 'Home Service Nail Art', item: 'Kuku asli motif' };
  expect(prepareOrder(nail, fields, '2026-12-05').ok).toBe(false);
  expect(prepareOrder(nail, { ...fields, staffId: 'hair-styling' }, '2026-12-05').ok).toBe(true);
});
it('Home Service wajib alamat serta tanggal dan jam', () => {
  for (const incomplete of [{ address: '' }, { date: '' }, { time: '' }, { place: 'studio' as const }]) {
    expect(prepareOrder(order, { ...fields, ...incomplete }, '2026-12-05').ok).toBe(false);
  }
});
it('detail lengkap dan ongkos ditanggung pelanggan masuk ke WhatsApp admin Beauty', () => {
  const r = prepareOrder(order, fields, '2026-12-05');
  if (!r.ok) throw new Error(r.error);
  expect(r.number).toBe('6282342777723');
  for (const value of ['Nana', '081234567890', 'Massage 60 menit', 'Rp120.000', 'Siti (Terapis)', '8 Desember 2026', '14.00 WIB', fields.address, fields.notes]) expect(r.text).toContain(value);
  expect(r.text).toContain('Ongkos kunjungan ditanggung pelanggan.');
});
