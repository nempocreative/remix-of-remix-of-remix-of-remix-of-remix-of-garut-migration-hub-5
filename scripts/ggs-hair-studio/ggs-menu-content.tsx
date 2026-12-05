// Content for the GGS menu pages that shipped without data of their own (kelas, hair journal,
// events, karir, membership, voucher, cabang). Copied into the app by patch-menu-content.mjs.
// Nothing here invents a schedule, price, or address: each panel either says plainly what is
// still being prepared or points at the two real studios with their own WhatsApp and Instagram.
import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { ArrowRight, CalendarDays, Coins, Flower2, Info, Instagram, MessageCircle, Phone, Scissors, TicketPercent } from 'lucide-react';
import { STUDIO, type GgsStudio } from './order-message';
import { useGgsLive } from './ggs-cms-live';
import {
  activeDiscounts, discountEndLabel, discountOfferPrice, discountPrice,
  discountStudio, discountWaText, jakartaToday, type GgsDiscount,
} from './diskon';
import ggsDiscounts from './ggs-diskon.json';

const INSTAGRAM: Record<GgsStudio, string> = {
  pria: 'hairstudio.ggs.grt',
  wanita: 'ggsbeauty.hair.co',
};
const STUDIO_DESC: Record<GgsStudio, string> = {
  pria: 'Perawatan & grooming pria',
  wanita: 'Hair, beauty & perawatan',
};

const waLink = (studio: GgsStudio, text: string) =>
  `https://wa.me/${STUDIO[studio].number}?text=${encodeURIComponent(text)}`;

/** The two studios, each with its own WhatsApp and Instagram. */
export function GgsStudioContact({ text, testId }: { text: string; testId: string }) {
  return (
    <div className="ggs-menu-contact" data-testid={testId}>
      {(['pria', 'wanita'] as GgsStudio[]).map((id) => (
        <article className="ggs-menu-contact__card" key={id}>
          <p className="ggs-menu-contact__icon">{id === 'pria' ? <Scissors size={17} aria-hidden="true" /> : <Flower2 size={17} aria-hidden="true" />}</p>
          <h3>{STUDIO[id].name}</h3>
          <p className="ggs-menu-contact__desc">{STUDIO_DESC[id]}</p>
          <p className="ggs-menu-contact__number"><Phone size={13} aria-hidden="true" />{STUDIO[id].phone}</p>
          <div className="ggs-menu-contact__actions">
            <a className="ggs-menu-contact__wa" href={waLink(id, text)} target="_blank" rel="noreferrer" data-testid={`${testId}-wa-${id}`}>
              <MessageCircle size={14} aria-hidden="true" />WhatsApp
            </a>
            <a className="ggs-menu-contact__ig" href={`https://instagram.com/${INSTAGRAM[id]}`} target="_blank" rel="noreferrer">
              <Instagram size={14} aria-hidden="true" />@{INSTAGRAM[id]}
            </a>
          </div>
        </article>
      ))}
    </div>
  );
}

/** A page whose program is still being prepared: say so plainly, then offer the real way to ask. */
export function GgsPreparingPanel({ kicker, title, note, ask, testId }: {
  kicker: string; title: string; note: string; ask: string; testId: string;
}) {
  return (
    <div className="ggs-preparing" data-testid={testId}>
      <p className="clearer-kicker">{kicker}</p>
      <h2 className="ggs-preparing__title">{title}</h2>
      <p className="ggs-preparing__note"><Info size={15} aria-hidden="true" />{note}</p>
      <GgsStudioContact text={ask} testId={`${testId}-contact`} />
    </div>
  );
}

/** Karir: applications go straight to the studio's WhatsApp. */
export function GgsCareerPanel() {
  return (
    <div className="ggs-preparing" data-testid="panel-careers">
      <p className="clearer-kicker">KARIR GGS</p>
      <h2 className="ggs-preparing__title">Gabung ke tim GGS.</h2>
      <p className="ggs-preparing__note"><Info size={15} aria-hidden="true" />Kami menerima lamaran untuk barberman, hairstylist, terapis, dan admin. Kirim nama, pengalaman, dan portofolio lewat WhatsApp studio yang kamu tuju, lalu ceritakan posisi yang kamu minati.</p>
      <GgsStudioContact testId="contact-careers" text="Halo GGS, saya ingin melamar kerja di GGS. Posisi dan pengalaman saya: " />
    </div>
  );
}

/** Membership: the points rule the studio actually runs (Rp1.000 = 1 poin, printed on the receipt). */
export function GgsMembershipPanel() {
  return (
    <div className="ggs-member" data-testid="section-membership-program">
      <div className="ggs-member__lead">
        <p className="clearer-kicker">PROGRAM PELANGGAN</p>
        <h2 className="ggs-member__title">Poin dari setiap kunjungan.</h2>
        <p className="ggs-member__note"><Info size={15} aria-hidden="true" />Setiap transaksi di studio mengumpulkan poin: Rp1.000 = 1 poin. Poin tercetak di struk dan menentukan peringkat pelangganmu.</p>
      </div>
      <ul className="ggs-member__list">
        <li><Coins size={17} aria-hidden="true" /><div><strong>Tanpa formulir</strong><span>Poin mengikuti transaksi yang dicatat kasir studio.</span></div></li>
        <li><TicketPercent size={17} aria-hidden="true" /><div><strong>Tercetak di struk</strong><span>Setiap struk menunjukkan poin yang kamu dapatkan hari itu.</span></div></li>
        <li><Flower2 size={17} aria-hidden="true" /><div><strong>Peringkat pelanggan</strong><span>Tim studio menyimpan peringkatmu dan menyapanya lagi saat kamu datang.</span></div></li>
      </ul>
      <GgsStudioContact testId="contact-membership" text="Halo GGS, saya ingin tanya soal program poin dan membership GGS." />
      <Link href="/voucher" className="clearer-text-link" data-testid="link-membership-voucher">Lihat voucher yang berlaku <ArrowRight size={16} /></Link>
    </div>
  );
}

/** Cabang: the two studios with their real contacts, and the honest way to get an address. */
export function GgsBranchPanel() {
  return (
    <div className="ggs-preparing" data-testid="section-branch-studios">
      <p className="clearer-kicker">DUA STUDIO GGS</p>
      <h2 className="ggs-preparing__title">Pilih studio yang kamu tuju.</h2>
      <p className="ggs-preparing__note"><Info size={15} aria-hidden="true" />Alamat lengkap dan jam operasional kami sampaikan lewat WhatsApp saat kamu mengajukan janji, supaya tidak ada yang salah datang.</p>
      <GgsStudioContact testId="contact-branches" text="Halo GGS, saya ingin bertanya alamat dan jam operasional studio." />
      <Link href="/book" className="clearer-primary-button" data-testid="link-branch-book">Ajukan janji <ArrowRight size={16} /></Link>
    </div>
  );
}

/** Voucher: today's running promos when the voucher API has none of its own. */
export function GgsVoucherPromos() {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    const sync = () => setToday(jakartaToday());
    sync();
    const timer = window.setInterval(sync, 60000);
    window.addEventListener('focus', sync);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', sync); };
  }, []);
  const liveDiscounts = useGgsLive('diskon', ggsDiscounts as GgsDiscount[]);
  const list = today ? activeDiscounts(liveDiscounts, today) : [];
  if (!list.length) return null;
  return (
    <section className="ggs-voucher-promos" aria-labelledby="voucher-promos-title" data-testid="section-voucher-promos">
      <div className="ggs-voucher-promos__head">
        <p className="clearer-kicker">PROMO YANG SEDANG BERLAKU</p>
        <h2 id="voucher-promos-title">Pakai salah satu ini.</h2>
      </div>
      <div className="ggs-voucher-promos__grid" role="list" aria-label="Promo aktif">
        {list.map((deal) => (
          <a
            className={`ggs-voucher-promo ggs-voucher-promo--${deal.audience}`}
            role="listitem"
            key={deal.id}
            href={waLink(deal.audience, discountWaText(deal))}
            target="_blank"
            rel="noreferrer"
            data-testid={`voucher-promo-${deal.id}`}
          >
            <span className="ggs-voucher-promo__studio">{discountStudio(deal).toUpperCase()}</span>
            <strong className="ggs-voucher-promo__title">{deal.title}</strong>
            <span className="ggs-voucher-promo__price">{deal.normalPrice ? <s>{discountPrice(deal.normalPrice)}</s> : <small>Harga promo</small>} <b>{discountOfferPrice(deal)}</b></span>
            <span className="ggs-voucher-promo__terms">{deal.terms}</span>
            <span className="ggs-voucher-promo__until"><CalendarDays size={13} aria-hidden="true" />Berlaku s/d {discountEndLabel(deal.end)}</span>
          </a>
        ))}
      </div>
      <Link href="/diskon" className="clearer-text-link" data-testid="link-voucher-diskon">Semua promo di halaman diskon <ArrowRight size={16} /></Link>
    </section>
  );
}
