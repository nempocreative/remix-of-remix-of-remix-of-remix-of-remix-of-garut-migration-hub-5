// Owner request: "Home Service Massage" (Tim Terapis, harga normal, ongkos menyesuaikan) placed high
// on the GGS home page, right after the hero/quick menu, above the Home Service video.
// Massage uses dedicated home-visit prices; nail art follows the live pricelist. Runs after patch-jadwal.mjs.
import fs from "node:fs";
import path from "node:path";
const app = process.argv[2];
for (const f of ["ggs-home-massage.tsx", "ggs-home-massage-data.ts", "ggs-home-services.tsx", "ggs-home-services.css"]) fs.copyFileSync(new URL(`./${f}`, import.meta.url), path.join(app, "src", f));
const file = path.join(app, "src/App.tsx");
let s = fs.readFileSync(file, "utf8");
const swap = (a, b) => { if (!s.includes(a)) throw new Error(`patch-home-massage: not found: ${a.slice(0, 60)}`); s = s.replace(a, b); };
swap("import { GgsOrderSheet, openGgsOrder } from './ggs-order-sheet';\n", "import { GgsOrderSheet, openGgsOrder } from './ggs-order-sheet';\nimport { GgsHomeMassage } from './ggs-home-massage';\nimport { GgsHomeServices } from './ggs-home-services';\nimport './ggs-home-services.css';\n");
swap("      <GgsNailArtVideo page />\n", "      <GgsHomeMassage />\n      <GgsNailArtVideo page />\n");
swap("      <GgsNailArtVideo />\n", "      <GgsHomeServices />\n");
fs.writeFileSync(file, s);
const css = path.join(app, "src/homepage.css");
const marker = "/* GGS home massage (patch-home-massage.mjs) */";
const c = fs.readFileSync(css, "utf8");
if (!c.includes(marker)) fs.writeFileSync(css, c + `
${marker}
.ggs-hm { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 40px; align-items: stretch; border-top: 1px solid var(--clearer-line); }
.ggs-hm__visual { position: relative; min-height: 460px; overflow: hidden; border-radius: 16px; background: var(--clearer-ink); }
.ggs-hm__visual img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.ggs-hm__overlay { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: flex-end; padding: 32px; color: #fff; background: linear-gradient(180deg, rgba(20,12,10,0) 30%, rgba(20,12,10,.85) 100%); }
.ggs-hm__kicker { margin: 0 0 12px; font-size: 11px; font-weight: 700; letter-spacing: .18em; opacity: .85; }
.ggs-hm__overlay h2 { margin: 0; font: 500 46px/1.02 'Cormorant Garamond', serif; color: #fff; }
.ggs-hm__overlay h2 em { color: #f6b9cf; font-weight: 400; }
.ggs-hm__lead { margin: 14px 0 20px; max-width: 320px; font-size: 14px; line-height: 1.55; opacity: .9; }
.ggs-hm__cta { align-self: flex-start; display: inline-flex; gap: 8px; align-items: center; border: 0; border-radius: 999px; background: var(--clearer-accent); color: #fff; padding: 12px 22px; font-weight: 700; font-size: 14px; cursor: pointer; transition: transform .2s; }
.ggs-hm__cta:hover { transform: translateY(-2px); }
.ggs-hm__body { display: flex; flex-direction: column; gap: 18px; min-width: 0; }
.ggs-hm__facts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin: 0; padding: 0; list-style: none; }
.ggs-hm__facts li { display: flex; gap: 10px; align-items: flex-start; border-radius: 12px; background: var(--clearer-paper-deep); padding: 14px; min-width: 0; }
.ggs-hm__facts li > span { color: var(--clearer-accent); font-size: 14px; line-height: 1.3; }
.ggs-hm__facts strong { display: block; font-size: 14px; color: var(--clearer-ink); }
.ggs-hm__facts small { display: block; margin-top: 2px; font-size: 12px; color: var(--clearer-muted); }
.ggs-hm__list { display: grid; border-top: 1px solid var(--clearer-line); }
.ggs-hm__item { display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto; gap: 14px; align-items: center; width: 100%; border: 0; border-bottom: 1px solid var(--clearer-line); background: none; padding: 14px 6px; text-align: left; color: var(--clearer-ink); cursor: pointer; transition: background .2s, padding .2s; }
.ggs-hm__item:hover { background: var(--clearer-paper-deep); padding-left: 12px; }
.ggs-hm__no { font: 500 13px/1 'Cormorant Garamond', serif; color: var(--clearer-accent); width: 22px; }
.ggs-hm__text { display: grid; min-width: 0; }
.ggs-hm__name { overflow-wrap: anywhere; font: 500 22px/1.15 'Cormorant Garamond', serif; }
.ggs-hm__desc { font-size: 12px; color: var(--clearer-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ggs-hm__price { font-size: 14px; font-weight: 700; color: var(--clearer-accent); white-space: nowrap; }
.ggs-hm__arrow { color: var(--clearer-muted); transition: transform .2s; }
.ggs-hm__item:hover .ggs-hm__arrow { transform: translateX(4px); color: var(--clearer-accent); }
.ggs-hm__note { margin: 0; font-size: 12px; color: var(--clearer-muted); }
@media (max-width: 899px) {
  .ggs-hm { grid-template-columns: 1fr; gap: 22px; }
  .ggs-hm__visual { min-height: 380px; }
  .ggs-hm__overlay { padding: 24px; }
  .ggs-hm__overlay h2 { font-size: 38px; }
}
@media (max-width: 520px) {
  .ggs-hm__facts { gap: 6px; }
  .ggs-hm__facts li { flex-direction: column; gap: 4px; padding: 10px; }
  .ggs-hm__facts small { font-size: 11px; }
  .ggs-hm__item { gap: 10px; }
  .ggs-hm__arrow { display: none; }
}
`);
console.log("GGS home massage section");
