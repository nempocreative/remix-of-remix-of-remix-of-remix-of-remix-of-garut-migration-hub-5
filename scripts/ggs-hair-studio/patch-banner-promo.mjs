// Owner request: the home banner shows the promos that are actually running. The identity slide
// (with the studio's own hero photo from the admin) stays first, today's active discounts take the
// slides after it, and the two upstream call-to-action slides follow. Values come from the same
// live diskon source as the home discount row (ggs-cms-live + diskon.json), so the banner and the
// promo cards never disagree, and expired promos leave the banner by themselves.
// Runs after patch-diskon.mjs (needs ggs-diskon.ts, ggs-diskon.json, ggs-cms-live.ts).
// Usage: node patch-banner-promo.mjs <ggs-visit app dir>
import fs from "node:fs";
import path from "node:path";
const app = process.argv[2];
const file = path.join(app, "src/App.tsx");
let s = fs.readFileSync(file, "utf8");

const start = s.indexOf("  const slides = [\n");
if (start < 0) throw new Error("patch-banner-promo: slides array not found");
const end = s.indexOf("\n  ];\n", start);
if (end < 0) throw new Error("patch-banner-promo: slides array end not found");
const original = s.slice(start, end + "\n  ];\n".length);
if (!original.includes("Sebelum gunting") || !original.includes("Mulai dari<br />")) {
  throw new Error("patch-banner-promo: unexpected slides content");
}

const first = original.indexOf("    {\n      eyebrow: 'LAYANAN GGS'");
if (first < 0) throw new Error("patch-banner-promo: services slide not found");
const consultation = original.slice("  const slides = [\n".length, first);

const replacement = `  const liveBannerDiscounts = useGgsLive('diskon', ggsDiscounts as GgsDiscount[]);
  const bannerDeals = activeDiscounts(liveBannerDiscounts, jakartaToday()).slice(0, 3);
  // The photo follows the service itself, and every path carries the app's base so it loads on the subsite.
  const bannerPhoto = (deal: GgsDiscount) => {
    const t = deal.title.toLowerCase();
    const pick = (list: [string, string][], fallback: string) => list.find(([k]) => t.includes(k))?.[1] ?? fallback;
    const file = deal.audience === 'pria'
      ? pick([['creambath', 'men-creambath-service.jpg'], ['facial', 'men-facial-service.jpg'], ['cukur', 'men-shave-service.jpg'], ['botak', 'men-shave-service.jpg']], 'men-cut-service.jpg')
      : pick([['massage', 'women-massage-service.jpg'], ['reflexy', 'women-massage-service.jpg'], ['totok', 'women-massage-service.jpg'], ['cat eye', 'women-nail-service.jpg'], ['kuku', 'women-nail-service.jpg'], ['nail', 'women-nail-service.jpg'], ['pedicure', 'women-menipedi-service.jpg'], ['manicure', 'women-menipedi-service.jpg'], ['creambath', 'women-creambath-service.jpg'], ['lulur', 'women-body-service.jpg'], ['scrub', 'women-body-service.jpg'], ['badan', 'women-body-service.jpg']], 'women-keratin-service.jpg');
    return \`\${import.meta.env.BASE_URL}\${file}\`;
  };
  const bannerClip = (v: string) => (v.length > 110 ? \`\${v.slice(0, 110).trimEnd()}…\` : v);
  const slides = [
${consultation}    ...bannerDeals.map((deal) => ({
      eyebrow: \`\${deal.label} · \${discountStudio(deal)}\`,
      headline: <>{deal.title}<br /><em>{discountOfferPrice(deal)}</em></>,
      detail: bannerClip(\`\${deal.terms} · berlaku s/d \${discountEndLabel(deal.end)}\`),
      cta: 'Lihat promo',
      path: '/diskon',
      image: bannerPhoto(deal),
      imageAlt: \`\${deal.title} di \${discountStudio(deal)}\`,
    })),
${original.slice(first, original.length - "\n  ];\n".length)}
  ];
`;
s = s.slice(0, start) + replacement + s.slice(end + "\n  ];\n".length);

// Slide keys must survive repeated eyebrows now that several promos can share one label.
const keyFrom = "key={item.eyebrow}";
const keyCount = s.split(keyFrom).length - 1;
if (keyCount !== 2) throw new Error(`patch-banner-promo: expected 2× slide key but found ${keyCount}×`);
s = s.split(keyFrom).join("key={`${index}-${item.eyebrow}`}");

// The upstream carousel assumed exactly three slides, placing every other slide
// in the previous slot. Live promos require a separate, genuinely hidden state.
const positionFrom = "const position = offset === 0 ? 'active' : offset === 1 ? 'next' : 'previous';";
if (!s.includes(positionFrom)) throw new Error('patch-banner-promo: carousel positions not found');
s = s.replace(positionFrom, "const position = offset === 0 ? 'active' : offset === 1 ? 'next' : offset === slides.length - 1 ? 'previous' : 'hidden';");
s = s.replace("onClick={() => setActive((active + slides.length - 1) % slides.length)}", "onClick={() => setActive((index) => (index + slides.length - 1) % slides.length)}");
s = s.replace("onClick={() => setActive((active + 1) % slides.length)}", "onClick={() => setActive((index) => (index + 1) % slides.length)}");
// A manual change starts a fresh reading interval; a shrinking CMS list cannot
// leave the carousel with an out-of-range active slide.
const timerDeps = '}, [paused, reducedMotion, pageVisible, slides.length]);';
if (!s.includes(timerDeps)) throw new Error('patch-banner-promo: carousel timer not found');
s = s.replace(timerDeps, `}, [paused, reducedMotion, pageVisible, slides.length, active]);

  useEffect(() => {
    setActive((index) => Math.min(index, slides.length - 1));
  }, [slides.length]);`);

fs.writeFileSync(file, s);

const css = path.join(app, "src/homepage.css");
const marker = "/* GGS home banner promo slides (patch-banner-promo.mjs) */";
const c = fs.readFileSync(css, "utf8");
if (!c.includes(marker)) fs.appendFileSync(css, `
${marker}
.ggs-carousel-copy h1 { overflow-wrap: anywhere; }
.ggs-carousel-eyebrow { letter-spacing: 0; }
/* Fixed geometry: only transform/opacity animate, never left:auto or card size. */
.ggs-carousel-track .ggs-carousel-slide {
  left: 50%; right: auto; width: 78%; height: 92%;
  transform-origin: center; pointer-events: none;
  transition: transform .5s cubic-bezier(.2,.75,.25,1), opacity .4s ease;
}
.ggs-carousel-track .ggs-carousel-slide-active {
  transform: translate(-50%, -50%); pointer-events: auto; z-index: 3;
}
.ggs-carousel-track .ggs-carousel-slide-previous {
  transform: translate(-64%, -50%) scale(.9); z-index: 1;
}
.ggs-carousel-track .ggs-carousel-slide-next {
  transform: translate(-36%, -50%) scale(.9); z-index: 1;
}
.ggs-carousel-track .ggs-carousel-slide-hidden {
  opacity: 0; visibility: hidden; z-index: 0;
  transform: translate(-50%, -50%) scale(.9); transition: none;
}
.ggs-carousel-slide:not(.ggs-carousel-slide-active) .ggs-carousel-copy { visibility: hidden; }
@media (max-width: 1180px) {
  .ggs-carousel-track .ggs-carousel-slide { width: 84%; }
}
@media (max-width: 680px), (max-width: 1180px) and (orientation: portrait) {
  .ggs-carousel-track .ggs-carousel-slide { width: 88%; }
}
@media (prefers-reduced-motion: reduce) {
  .ggs-carousel-track .ggs-carousel-slide { transition: none; }
}
`);
