import { describe, expect, it } from 'vitest';
import { HOME_TREATMENT, HOME_BARBER, HARGA_DARI_ADMIN } from '../../scripts/ggs-hair-studio/ggs-home-treatment-data';
import { emptyOrderFields, orderStaff, prepareOrder, type GgsOrder } from '../../scripts/ggs-hair-studio/order-message';

const treatment: GgsOrder = { kind: 'home-service', studio: 'wanita', homeService: true, priceOnRequest: true, category: 'Home Service Hair Treatment' };
const barber: GgsOrder = { kind: 'home-service', studio: 'pria', homeService: true, priceOnRequest: true, category: 'Home Service Barber' };
const fill = (order: GgsOrder, extra: Record<string, unknown> = {}) => ({
  ...emptyOrderFields(order), gender: 'wanita' as const, name: 'Nana', phone: '081234567890',
  date: '2026-12-08', time: '14:00', address: 'Jl. Ciledug No. 12 Garut', ...extra,
});

describe('Home Service tanpa harga pasti', () => {
  it('daftar hair treatment dan barber hanya berisi nama layanan, tanpa harga', () => {
    expect(HOME_TREATMENT.length).toBeGreaterThan(3);
    expect(HOME_BARBER.length).toBeGreaterThan(3);
    for (const name of [...HOME_TREATMENT, ...HOME_BARBER]) expect(typeof name).toBe('string');
    expect(HARGA_DARI_ADMIN).toMatch(/whatsapp/i);
  });

  it('hair treatment wajib memilih hairstylist dan tidak membawa harga', () => {
    expect(orderStaff(treatment, 'wanita').map((m) => m.id)).toContain('terapis');
    expect(prepareOrder(treatment, fill(treatment, { item: 'Hair spa', staffId: 'any' }), '2026-12-05').ok).toBe(false);
    expect(prepareOrder(treatment, fill(treatment, { item: 'Hair spa', staffId: 'hair-styling' }), '2026-12-05').ok).toBe(false);
    const r = prepareOrder(treatment, fill(treatment, { item: 'Hair spa', staffId: 'terapis' }), '2026-12-05');
    if (!r.ok) throw new Error(r.error);
    expect(r.number).toBe('6282342777723');
    expect(r.text).toContain('• Layanan: Hair spa');
    expect(r.text).toContain('Harga: Dikirim admin lewat WhatsApp');
    expect(r.text).toContain('Hairstylist pilihan');
    expect(r.text).toContain('Mohon info harga layanannya lewat WhatsApp ya');
    expect(r.text).not.toContain('Rp');
  });

  it('barber cowok masuk ke nomor barber dan wajib memilih barber', () => {
    expect(orderStaff(barber, 'pria').map((m) => m.id)).toContain('barber-1');
    expect(prepareOrder(barber, fill(barber, { gender: 'pria' as const, item: 'Potong rambut', staffId: 'any' }), '2026-12-05').ok).toBe(false);
    const r = prepareOrder(barber, fill(barber, { gender: 'pria' as const, item: 'Potong rambut', staffId: 'barber-1' }), '2026-12-05');
    if (!r.ok) throw new Error(r.error);
    expect(r.number).toBe('6281333359200');
    expect(r.text).toContain('• Layanan: Potong rambut');
    expect(r.text).toContain('Barber pilihan');
    expect(r.text).toContain('Home Service (datang ke rumah)');
    expect(r.text).not.toContain('Rp');
  });

  it('keduanya tetap butuh alamat, tanggal, dan jam', () => {
    for (const incomplete of [{ address: '' }, { date: '' }, { time: '' }, { place: 'studio' as const }]) {
      expect(prepareOrder(treatment, fill(treatment, { item: 'Hair spa', staffId: 'terapis', ...incomplete }), '2026-12-05').ok).toBe(false);
      expect(prepareOrder(barber, fill(barber, { gender: 'pria' as const, item: 'Potong rambut', staffId: 'barber-1', ...incomplete }), '2026-12-05').ok).toBe(false);
    }
  });
});
