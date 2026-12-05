// A complete, responsive public footer for both GGS studios.
// Runs after patch-beranda.mjs so it replaces the original compact contact strip.
// Usage: node patch-footer.mjs <ggs-visit app dir>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = process.argv[2];
const appFile = path.join(app, 'src/App.tsx');
let source = fs.readFileSync(appFile, 'utf8');

// Icons the footer needs. The upstream file only imports what its own markup used,
// so anything new has to be added to that import or the build fails.
const ICONS = ['ArrowUpRight', 'Scissors', 'Flower2', 'MessageCircle', 'Instagram'];

function ensureIcons(code, names) {
  const match = code.match(/import\s*\{([^}]*)\}\s*from\s*['"]lucide-react['"]/);
  if (!match) throw new Error('patch-footer: lucide-react import not found');
  const present = match[1].split(',').map((part) => part.trim()).filter(Boolean);
  const missing = names.filter((name) => !present.includes(name));
  if (!missing.length) return code;
  return code.replace(match[0], `import { ${[...present, ...missing].join(', ')} } from 'lucide-react'`);
}

// The import rewrite changes the file's length, so the footer's own offsets are read afterwards.
source = ensureIcons(source, ICONS);
const start = source.indexOf('<footer className="clearer-footer">');
const end = source.indexOf('</footer>', start);
if (start < 0 || end < 0) throw new Error('patch-footer: public footer not found');

const footer = `<footer className="clearer-footer ggs-site-footer" aria-labelledby="ggs-footer-title">
        <div className="ggs-footer-shell">
          <section className="ggs-footer-brand" aria-label="Tentang GGS">
            <Link href="/" className="ggs-footer-brand-link" aria-label="GGS Hair Studio, kembali ke beranda">
              <img className="ggs-footer-logo" src={\`\${import.meta.env.BASE_URL}ggs-footer-logo-192.png\`.replace('ggs-footer-logo-192.png', 'ggs-logo-192.png')} alt="" width={96} height={96} />
              <span><strong id="ggs-footer-title">GGS Hair Studio</strong><small>BARBER &amp; BEAUTY</small></span>
            </Link>
            <p className="ggs-footer-intro">Dua studio, satu standar perawatan. Pilih layananmu dan booking langsung ke tim yang tepat.</p>
            <Link href="/book" className="ggs-footer-book" data-testid="link-footer-book">Booking kunjungan <ArrowUpRight size={16} aria-hidden="true" /></Link>
          </section>

          <nav className="ggs-footer-nav" aria-label="Navigasi footer">
            <p className="ggs-footer-label">Jelajahi GGS</p>
            <Link href="/services">Semua layanan</Link>
            <Link href="/pricelist-pria">Pricelist pria</Link>
            <Link href="/pricelist-wanita">Pricelist wanita</Link>
            <Link href="/home-service">Home Service</Link>
            <Link href="/jadwal">Jadwal hari ini</Link>
            <Link href="/diskon">Diskon aktif</Link>
          </nav>

          <section className="ggs-footer-contact" aria-label="Kontak studio">
            <p className="ggs-footer-label">Hubungi studio</p>
            <div className="ggs-footer-studios ggs-footer-studio-grid" data-testid="footer-studios">
              <article className="ggs-footer-studio">
                <div className="ggs-footer-studio-heading">
                  <span className="ggs-footer-studio-icon"><Scissors size={17} aria-hidden="true" /></span>
                  <div><strong>GGS Barber Studio</strong><span>Perawatan &amp; grooming pria</span></div>
                </div>
                <span className="ggs-footer-number">0813-3335-9200</span>
                <div className="ggs-footer-studio-actions">
                  <a href="https://wa.me/6281333359200" target="_blank" rel="noreferrer" data-testid="link-footer-wa-pria"><MessageCircle size={14} aria-hidden="true" /> WhatsApp</a>
                  <a href="https://instagram.com/hairstudio.ggs.grt" target="_blank" rel="noreferrer" aria-label="Instagram GGS Barber Studio"><Instagram size={14} aria-hidden="true" /> Instagram</a>
                </div>
                <span className="ggs-footer-handle">@hairstudio.ggs.grt</span>
              </article>
              <article className="ggs-footer-studio">
                <div className="ggs-footer-studio-heading">
                  <span className="ggs-footer-studio-icon"><Flower2 size={17} aria-hidden="true" /></span>
                  <div><strong>GGS Beauty</strong><span>Hair, beauty &amp; perawatan</span></div>
                </div>
                <span className="ggs-footer-number">0823-4277-7723</span>
                <div className="ggs-footer-studio-actions">
                  <a href="https://wa.me/6282342777723" target="_blank" rel="noreferrer" data-testid="link-footer-wa-wanita"><MessageCircle size={14} aria-hidden="true" /> WhatsApp</a>
                  <a href="https://instagram.com/ggsbeauty.hair.co" target="_blank" rel="noreferrer" aria-label="Instagram GGS Beauty"><Instagram size={14} aria-hidden="true" /> Instagram</a>
                </div>
                <span className="ggs-footer-handle">@ggsbeauty.hair.co</span>
              </article>
            </div>
          </section>
        </div>
        <div className="ggs-footer-bottom">
          <p>© {new Date().getFullYear()} {site?.brandName?.trim() || 'GGS Hair Studio'}. Studio rambut, dimulai dari percakapan.</p>
          <div className="ggs-footer-bottom-links"><span>Booking &amp; konfirmasi via WhatsApp</span><a href="/ggs-hair-studio/admin" data-testid="link-footer-admin">Admin</a></div>
        </div>
        <p className="ggs-footer-credit">
          <span className="ggs-footer-credit-line" aria-hidden="true" />
          <span>Dibuat oleh <a href="https://nempo.id" target="_blank" rel="noreferrer" data-testid="link-footer-credit">nempo.id</a></span>
          <span className="ggs-footer-credit-line" aria-hidden="true" />
        </p>
      </footer>`;

source = `${source.slice(0, start)}${footer}${source.slice(end + '</footer>'.length)}`;
fs.writeFileSync(appFile, source);

const here = path.dirname(fileURLToPath(import.meta.url));
const extra = fs.readFileSync(path.join(here, 'ggs-footer.css'), 'utf8');
const cssFile = path.join(app, 'src/homepage.css');
const css = fs.readFileSync(cssFile, 'utf8');
if (!css.includes('GGS visitor footer')) fs.writeFileSync(cssFile, `${css}\n${extra}`);
console.log('GGS responsive studio footer patched in');
