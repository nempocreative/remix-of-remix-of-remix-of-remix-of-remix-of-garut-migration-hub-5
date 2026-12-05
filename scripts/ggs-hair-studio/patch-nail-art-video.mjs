// Home Service Nail Art uses a static service photo, balanced with Massage.
// Historical patch name is retained to preserve build order and CTA wiring.
// Runs after patch-tab-home-service.mjs.
// Usage: node patch-nail-art-video.mjs <ggs-visit app dir>
import fs from "node:fs";
import path from "node:path";
const app = process.argv[2];
fs.copyFileSync(new URL("./ggs-home-nail.tsx", import.meta.url), path.join(app, "src/ggs-home-nail.tsx"));
const file = path.join(app, "src/App.tsx");
let s = fs.readFileSync(file, "utf8");
const swap = (from, to) => {
  if (!s.includes(from)) throw new Error(`patch-nail-art-video: not found: ${from.slice(0, 70)}`);
  s = s.replace(from, to);
};

swap("import { GgsBookingForm } from './ggs-booking-page';\n",
  "import { GgsBookingForm } from './ggs-booking-page';\nimport { ggsWhatsAppUrl as nailArtWaUrl } from './ggs-whatsapp';\nimport { GgsHomeNail } from './ggs-home-nail';\n");

const component = `
const NAIL_ART_WA_TEXT = 'Halo GGS, saya ingin pesan *GGS Home Service*. Layanan dan alamat saya: ';

function GgsNailArtVideo({ page = false }: { page?: boolean }) {
  return (
    <section className={page ? 'ggs-nailart ggs-nailart--page' : 'ggs-nailart'} aria-labelledby={page ? 'nailart-title-page' : 'nailart-title'} data-testid={page ? 'section-nail-art-video-page' : 'section-nail-art-video'}>
      <div className="ggs-nailart__frame">
        <img src="/ggs-hair-studio/women-nail-service.jpg" alt="Nail Art dan perawatan kuku GGS Beauty" loading="lazy" width="800" height="1000" />
      </div>
      <div className="ggs-nailart__copy">
        <p className="clearer-kicker">HOME SERVICE · NAIL ART</p>
        <h2 id={page ? 'nailart-title-page' : 'nailart-title'}>Nail Art<br /><em>di rumahmu.</em></h2>
        <p>Untuk cowok & cewek. Nailist GGS Beauty datang membawa perlengkapan lengkap. Harga layanan mengikuti pricelist asli GGS Beauty.</p>
        <a href={nailArtWaUrl(NAIL_ART_WA_TEXT)} target="_blank" rel="noreferrer" className="clearer-primary-button" data-testid="link-nail-art-whatsapp">
          Panggil Nailist <ArrowRight size={17} aria-hidden="true" />
        </a>
        <GgsHomeNail />
      </div>
    </section>
  );
}

function HomeServicePage(`;
swap("\nfunction HomeServicePage(", component);

// Home: right after the quick menu and vouchers, before the discounts.
swap("      <HomeDiscounts />\n", "      <GgsNailArtVideo />\n\n      <HomeDiscounts />\n");
// Home Service page: above the how-to panel.
swap("      <div className=\"home-service-detail-panel\" data-testid=\"home-service-detail-panel\">",
  "      <GgsNailArtVideo page />\n      <div className=\"home-service-detail-panel\" data-testid=\"home-service-detail-panel\">");
fs.writeFileSync(file, s);

const css = path.join(app, "src/homepage.css");
const marker = "/* GGS nail art video (patch-nail-art-video.mjs) */";
const c = fs.readFileSync(css, "utf8");
if (!c.includes(marker)) fs.writeFileSync(css, c + `
${marker}
.ggs-nailart { display: grid; grid-template-columns: minmax(0, 260px) minmax(0, 650px); justify-content: center; align-items: center; gap: 40px; border-top: 1px solid var(--clearer-line); background: var(--clearer-paper-deep); }
.ggs-nailart--page { margin: 0 0 40px; border: 0; background: none; justify-content: start; }
.ggs-nailart__frame { position: relative; width: 100%; max-width: 210px; aspect-ratio: 9 / 16; overflow: hidden; border-radius: 8px; background: var(--clearer-ink); }
.ggs-nailart__frame img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: center; }
.ggs-nailart__copy .clearer-kicker { margin: 0 0 14px; color: var(--clearer-accent); }
.ggs-nailart__copy { min-width: 0; }
.ggs-nailart__copy h2 { margin: 0; font: 500 48px/1.06 'Cormorant Garamond', serif; letter-spacing: 0; }
.ggs-nailart__copy h2 em { color: var(--clearer-accent); font-weight: 400; }
.ggs-nailart__copy > p:not(.clearer-kicker) { margin: 18px 0 24px; color: var(--clearer-muted); font-size: 15px; line-height: 1.6; max-width: 420px; }
.ggs-hn { margin-top: 28px; text-align: left; }
.ggs-hn__heading { font-size: 14px; font-weight: 700; color: var(--clearer-accent); margin: 0 0 12px; }
.ggs-hn .ggs-hm__item { grid-template-columns: minmax(0, 1fr) auto auto; gap: 12px; }
.ggs-hn .ggs-hm__name { font-size: 20px; }
.ggs-hn .ggs-hm__note { margin-top: 16px; line-height: 1.6; }
@media (max-width: 699px) {
  .ggs-nailart { grid-template-columns: 1fr; justify-items: center; text-align: center; gap: 24px; }
  .ggs-nailart__frame { max-width: 160px; }
  .ggs-nailart__copy h2 { font-size: 40px; }
  .ggs-nailart__copy > p:not(.clearer-kicker) { margin-left: auto; margin-right: auto; }
}
`);
console.log("GGS nail art video on home and Home Service");
