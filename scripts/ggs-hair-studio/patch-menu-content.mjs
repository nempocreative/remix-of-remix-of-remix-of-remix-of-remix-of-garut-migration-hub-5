// Owner request: the GGS menu pages that shipped empty (kelas, hair journal, events, karir,
// membership, voucher, cabang) get real, honest content instead of a bare "belum tersedia" panel:
// the two studios with their own WhatsApp and Instagram, a plain "sedang kami siapkan" note where
// the owner has not set the program yet, the points rule for membership, and today's promos on
// the voucher page. Runs after patch-order-form.mjs (needs order-message.ts) and patch-diskon.mjs
// (needs diskon.json + ggs-cms-live.ts).
// Usage: node patch-menu-content.mjs <ggs-visit app dir>
import fs from "node:fs";
import path from "node:path";
const app = process.argv[2];
const here = new URL(".", import.meta.url);
fs.copyFileSync(new URL("./ggs-menu-content.tsx", here), path.join(app, "src/ggs-menu-content.tsx"));

const file = path.join(app, "src/App.tsx");
let s = fs.readFileSync(file, "utf8");
const swap = (from, to, count = 1) => {
  const n = s.split(from).length - 1;
  if (n !== count) throw new Error(`patch-menu-content: expected ${count}× but found ${n}×: ${from.slice(0, 80)}`);
  s = s.split(from).join(to);
};

// One reusable set of panels for every page below.
swap("import { useQueryClient }", "import { GgsBranchPanel, GgsCareerPanel, GgsMembershipPanel, GgsPreparingPanel, GgsVoucherPromos } from './ggs-menu-content';\nimport { useQueryClient }");

// Kelas / Hair Journal / Events: the programs are not set yet, so say so and offer the real way to ask.
swap(`      <div className="unavailable-panel" data-testid="classes-empty-state">
        <span className="panel-index">KELAS GGS</span>
        <h2>Informasi kelas belum tersedia.</h2>
        <p>Detail jadwal dan materi kelas belum dicantumkan.</p>
        <Link href="/" className="clearer-text-link" data-testid="link-classes-home">
          Kembali ke beranda <ArrowRight size={16} />
        </Link>
      </div>`, `      <GgsPreparingPanel
        testId="panel-classes"
        kicker="KELAS GGS"
        title="Kelas GGS sedang kami siapkan."
        note="Jadwal, materi, dan biayanya belum kami tetapkan. Sampaikan minatmu lewat WhatsApp studio, kami kabari begitu kelasnya dibuka."
        ask="Halo GGS, saya ingin bertanya soal kelas GGS."
      />`);
swap('intro="Informasi kelas GGS belum tersedia."', 'intro="Kelas GGS sedang kami siapkan. Sampaikan minatmu lewat WhatsApp studio."');

swap(`      <div className="unavailable-panel" data-testid="hair-journal-empty-state">
        <span className="panel-index">HAIR JOURNAL</span>
        <h2>Artikel belum tersedia.</h2>
        <p>Konten untuk Hair Journal belum dicantumkan.</p>
        <Link href="/" className="clearer-text-link" data-testid="link-hair-journal-home">
          Kembali ke beranda <ArrowRight size={16} />
        </Link>
      </div>`, `      <GgsPreparingPanel
        testId="panel-hair-journal"
        kicker="HAIR JOURNAL"
        title="Artikel Hair Journal sedang kami tulis."
        note="Tips perawatan rambut dan cerita dari studio akan muncul di sini. Sampaikan topik yang ingin kamu baca lewat WhatsApp studio."
        ask="Halo GGS, saya ingin usul topik untuk Hair Journal GGS: "
      />`);
swap('intro="Artikel Hair Journal GGS belum tersedia."', 'intro="Artikel Hair Journal sedang kami tulis. Sampaikan topik yang ingin kamu baca."');

swap(`      <div className="unavailable-panel" data-testid="events-community-empty-state">
        <span className="panel-index">EVENTS &amp; COMMUNITY</span>
        <h2>Belum ada informasi acara.</h2>
        <p>Detail acara dan kegiatan komunitas GGS belum dicantumkan.</p>
        <Link href="/" className="clearer-text-link" data-testid="link-events-community-home">
          Kembali ke beranda <ArrowRight size={16} />
        </Link>
      </div>`, `      <GgsPreparingPanel
        testId="panel-events-community"
        kicker="EVENTS &amp; COMMUNITY"
        title="Acara komunitas sedang kami susun."
        note="Judul, tanggal, dan tempatnya belum kami tetapkan. Sampaikan minatmu lewat WhatsApp studio agar kami kabari saat pendaftarannya dibuka."
        ask="Halo GGS, saya ingin ikut acara dan kegiatan komunitas GGS."
      />`);
swap('intro="Informasi acara dan kegiatan komunitas GGS belum tersedia."', 'intro="Acara komunitas sedang kami susun. Sampaikan minatmu lewat WhatsApp studio."');

// Karir: applications go straight to the studio's WhatsApp.
swap(`      <div className="unavailable-panel" data-testid="careers-empty-state">
        <span className="panel-index">KARIR GGS</span>
        <h2>Belum ada informasi lowongan.</h2>
        <p>Detail posisi dan cara melamar belum dicantumkan.</p>
        <Link href="/" className="clearer-text-link" data-testid="link-careers-home">
          Kembali ke beranda <ArrowRight size={16} />
        </Link>
      </div>`, `      <GgsCareerPanel />`);
swap('intro="Informasi lowongan di GGS belum tersedia."', 'intro="Kirim lamaran lewat WhatsApp studio yang kamu tuju."');

// Membership: the points rule the studio actually runs.
swap(`      <div className="unavailable-panel" data-testid="membership-empty-state">
        <span className="panel-index">MEMBERSHIP GGS</span>
        <h2>Informasi Membership belum tersedia.</h2>
        <p>Manfaat, syarat, dan cara bergabung belum dicantumkan.</p>
        <Link href="/offers-membership" className="clearer-text-link" data-testid="link-membership-programs">
          Lihat pilihan program GGS <ArrowRight size={16} />
        </Link>
      </div>`, `      <GgsMembershipPanel />`);
swap('intro="Informasi Membership GGS belum tersedia."', 'intro="Setiap transaksi mengumpulkan poin: Rp1.000 = 1 poin. Poin terlihat di struk dan menentukan peringkatmu."');

// Cabang: the two studios with their real contacts.
const branchStart = s.indexOf('            <section className="unavailable-panel branch-empty"');
if (branchStart < 0) throw new Error("patch-menu-content: branch empty panel not found");
const branchEnd = s.indexOf("\n            </section>\n", branchStart);
if (branchEnd < 0) throw new Error("patch-menu-content: branch empty panel end not found");
s = s.slice(0, branchStart) + `            <GgsBranchPanel />` + s.slice(branchEnd + "\n            </section>\n".length);

// Voucher: today's running promos when the voucher API has none of its own.
swap('          <p className="voucher-list-state" role="status">Belum ada voucher aktif saat ini.</p>',
  `          <><p className="voucher-list-state" role="status">Belum ada voucher aktif saat ini.</p><GgsVoucherPromos /></>`);

fs.writeFileSync(file, s);

const css = path.join(app, "src/homepage.css");
const marker = "/* GGS menu page content: studio contact cards, prepared panels, membership and voucher promos. */";
const c = fs.readFileSync(css, "utf8");
if (!c.includes(marker)) fs.appendFileSync(css, "\n" + fs.readFileSync(new URL("./ggs-menu-content.css", here), "utf8"));
