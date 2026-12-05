// Puts the real GGS logo into the visitor app before it is built (header, sign-in page, footer, tab icon).
// Usage: node patch-logo.mjs <ggs-visit app dir> <brand dir>
import fs from "node:fs";
import path from "node:path";
const [app, brand] = process.argv.slice(2);
for (const f of fs.readdirSync(brand)) fs.copyFileSync(path.join(brand, f), path.join(app, "public", f));

const swap = (file, pairs) => {
  const p = path.join(app, file);
  let s = fs.readFileSync(p, "utf8");
  for (const [from, to] of pairs) {
    if (s.includes(to)) continue;
    if (!s.includes(from)) throw new Error(`patch-logo: "${from.slice(0, 50)}" not found in ${file}`);
    s = s.replace(from, to);
  }
  fs.writeFileSync(p, s);
};
const img = (cls, file = "ggs-logo-192.png") =>
  `<img className="${cls}" src={\`\${import.meta.env.BASE_URL}${file}\`} alt="" width={96} height={96} />`;

// The static app has no server-rendered opening screen. Give the empty root a real GGS
// identity until React replaces it, so a slow connection never exposes a blank/Nempo screen.
const initialLoader = `<div id="root"><div id="ggs-initial-loader" role="status" aria-label="Memuat GGS Hair Studio"><div class="ggs-initial-loader__rings" aria-hidden="true"><span></span><span></span></div><img src="/ggs-hair-studio/ggs-logo-192.png?v=ggs-3" alt="GGS Hair Studio" width="112" height="112" /><p class="ggs-initial-loader__name">GGS <span>HAIR STUDIO</span></p><p class="ggs-initial-loader__tagline">Sebelum gunting, kita ngobrol.</p><div class="ggs-initial-loader__progress" aria-hidden="true"><span></span></div><p class="ggs-initial-loader__status">Menyiapkan halaman GGS…</p></div></div>`;
const initialLoaderCss = `<style>
#ggs-initial-loader{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;min-height:100dvh;padding:32px 24px;box-sizing:border-box;overflow:hidden;text-align:center;color:#2b2118;background:radial-gradient(circle at 50% 38%,#fff 0,#f8f3eb 34%,#eee5d8 100%);font-family:Arial,sans-serif}
#ggs-initial-loader img{position:relative;z-index:2;display:block;width:112px;height:112px;object-fit:contain;border-radius:50%;filter:drop-shadow(0 12px 24px rgba(43,33,24,.16));animation:ggs-initial-arrive .55s cubic-bezier(.2,.8,.2,1) both}
.ggs-initial-loader__rings{position:absolute;top:50%;left:50%;width:1px;height:1px;transform:translate(-50%,-62%)}
.ggs-initial-loader__rings span{position:absolute;top:50%;left:50%;width:160px;height:160px;border:1px solid rgba(184,20,91,.22);border-radius:50%;animation:ggs-initial-ring 2.2s ease-out infinite}
.ggs-initial-loader__rings span+span{animation-delay:1.1s}
.ggs-initial-loader__name{position:relative;z-index:2;margin:24px 0 0;font-size:25px;font-weight:800;letter-spacing:.08em}
.ggs-initial-loader__name span{color:#b8145b}
.ggs-initial-loader__tagline{position:relative;z-index:2;margin:9px 0 0;font-family:Georgia,serif;font-size:18px;font-style:italic;color:#6b5a4a}
.ggs-initial-loader__progress{position:relative;z-index:2;width:min(180px,60vw);height:3px;margin-top:28px;overflow:hidden;border-radius:99px;background:rgba(43,33,24,.1)}
.ggs-initial-loader__progress span{display:block;width:45%;height:100%;border-radius:inherit;background:#b8145b;animation:ggs-initial-progress 1.15s ease-in-out infinite}
.ggs-initial-loader__status{position:relative;z-index:2;margin:12px 0 0;font-size:11px;letter-spacing:.08em;color:#7a6a59}
@keyframes ggs-initial-arrive{from{opacity:0;transform:translateY(12px) scale(.94)}to{opacity:1;transform:none}}
@keyframes ggs-initial-ring{from{opacity:.6;transform:translate(-50%,-50%) scale(.7)}to{opacity:0;transform:translate(-50%,-50%) scale(1.65)}}
@keyframes ggs-initial-progress{from{transform:translateX(-110%)}to{transform:translateX(330%)}}
@media(prefers-reduced-motion:reduce){#ggs-initial-loader img,.ggs-initial-loader__rings span,.ggs-initial-loader__progress span{animation:none}.ggs-initial-loader__progress span{width:100%;transform:none}}
</style>`;

swap("src/App.tsx", [
  ['<span className="clearer-mark">G</span>', img("clearer-mark ggs-logo-img")],
  ['<span className="ggs-auth-page__mark" aria-hidden="true">G</span>', img("ggs-auth-page__mark ggs-logo-img")],
  [
    '<footer className="clearer-footer">\n        <p>',
    '<footer className="clearer-footer">\n        ' + img("ggs-footer-logo") + "\n        <p>",
  ],
]);
swap("index.html", [
  [
    '<link rel="icon" type="image/svg+xml" href="/favicon.svg" />',
    '<link rel="icon" type="image/png" sizes="32x32" href="/ggs-hair-studio/favicon-32.png?v=ggs-3" />\n    <link rel="icon" type="image/png" sizes="64x64" href="/ggs-hair-studio/favicon.png?v=ggs-3" />\n    <link rel="icon" type="image/png" sizes="192x192" href="/ggs-hair-studio/ggs-logo-192.png?v=ggs-3" />\n    <link rel="apple-touch-icon" sizes="180x180" href="/ggs-hair-studio/apple-touch-icon.png?v=ggs-3" />\n    ' + initialLoaderCss,
  ],
  ['<div id="root"></div>', initialLoader],
]);
const css = path.join(app, "src/homepage.css");
const extra = `
/* GGS logo (patch-logo.mjs) */
.ggs-logo-img.clearer-mark, .ggs-logo-img.ggs-auth-page__mark { display: block; flex: none; width: 56px; height: 56px; padding: 0; border: 0; border-radius: 50%; object-fit: contain; background: transparent; box-shadow: 0 4px 12px -6px rgba(26,20,18,.35); }
.ggs-logo-img.ggs-auth-page__mark { width: 46px; height: 46px; }
.ggs-footer-logo { display: block; width: 96px; height: 96px; margin: 0 0 14px; border-radius: 50%; object-fit: contain; }
@media (max-width: 640px) { .ggs-logo-img.clearer-mark { width: 48px; height: 48px; } .ggs-footer-logo { width: 84px; height: 84px; } }
`;
const c = fs.readFileSync(css, "utf8");
if (!c.includes("patch-logo.mjs")) fs.writeFileSync(css, c + extra);
console.log("GGS logo patched in");
