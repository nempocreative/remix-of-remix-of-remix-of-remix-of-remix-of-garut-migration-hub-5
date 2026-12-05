<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- The Tahun Baru proposal reads its dedicated contact and slide list from its browser-safe data module; why: visible phone numbers, booking links, and slide counts must stay consistent without changing other services' contacts.
- The Nempo Team shared password is a constant in a server-only module, stored in auth as a strong derived password; why: remixes must open with the same password without secrets and auth rejects the short code as weak.
- Migrated from github huiop62672/saduli-dance-showcase; schema lives in database/nempo-database.sql applied to Lovable Cloud; why: keep one schema source after migration.
- Raksa Bumi leaf routes and server functions verify the encrypted session, and its server-only password check delegates to the existing Pasar Seni proposal code; why: remixes retain access without a separate password secret or exposing the code to browsers.
- Derive the Raksa session signing key with a domain-separated SHA-256 hash of the runtime-managed LOVABLE_API_KEY inside handlers; why: remixes receive that credential automatically without a user-configured session secret, and it remains separate from the shared password.
- The shared download banner opens a confirmation dialog using the existing browser install hook, consumes each browser offer once, and falls back to platform-specific steps; why: support installation and cancellation on every Nempo page without inventing an APK download.
- Search metadata uses the browser-safe SEO naming helpers for client-rendered pages and Raksa pages, with equivalent names in leaf route heads; why: navigation must not restore stale brand metadata after SSR.
- Home search-preview copy and loading-screen identity share a browser-safe copy module; why: the first page and its loading screens must present the same positioning without hydration changing the search snippet.
- Loading-message rotation is shared by active Nempo/Raksa loaders, the splash and page loader through a browser-safe message list and a hydration-safe hook; why: messages vary between visits and while waiting without changing SEO copy or extending loading time.
- The Kala Muda homepage banner uses its existing bundled static poster instead of a video; why: the image survives remix without relying on the previous project's storage and avoids video downloads.
- After remix, restore only bundled defaults from database/restore-after-remix.sql (idempotent), never on page load; why: Cloud remixes copy schema but not rows, and accounts, private submissions and secrets must not become public seed content.
- Apply that file in three parts: plain data inserts run through psql, but the admin function/trigger and any insert reading auth.users need the database tool because the psql role cannot create functions, delete rows, or read the auth schema; why: one run otherwise fails on schema permissions and leaves the admin grant missing.
- Venue collaboration terms, support and consultation messages live in a browser-safe data module shown on their own page, with only an introduction and link near the top of the unchanged EO page; why: preserve the original EO experience and keep agreement choices consistent across WhatsApp and remix.
- Shared CMS admin (nempoadmin) is recreated on login after remix from a server-only fixed password constant, stored in auth as a strong derived password; why: remixes copy no accounts and auth rejects the short code as weak.
- Compatibility page matching uses the committed leaf match pathname rather than the pending URL; why: outgoing pages must not flash their 404 while another route loads.
- Homepage banner images prioritize the active slide and defer inactive slides and below-fold posters; why: initial image downloads should serve the visible screen first.
- Wedding hero uses a local SVG bride-and-groom scene with CSS-only motion and reduced-motion support; why: match the EO/Tour illustration style without downloading a video.
- The Penginapan traveler and homestay door share a CSS animation cycle with reduced-motion support; why: walking inside stays synchronized without video downloads or timers.
- GGS home-visit presentation is injected by the video patch and its CTA by the order-form patch before rebuilding the static subsite; why: displayed service scope and booking choices must remain aligned after rebuilds.
- GGS responsive gutters, section rhythm, and content width are centralized in the layout patch with selectors scoped to its page shell; why: upstream page styles must not introduce inconsistent spacing after static rebuilds.
- Mount the dismissible install banner once in the Nempo app router, outside page layouts; why: navigation and pages without bottom menus must share the same install offer and dismissal.
- Scroll deer observe content replacement as well as page size; protect forms rather than entire service-page bands so both deer retain usable anchors after navigation.
- GGS discount dates and optional redemption weekdays are shared by home tickets, the discount page, and WhatsApp order validation; why: displayed offers and booking dates must agree and expire while a page remains open.
- GGS admin "Status karyawan" changes only one employee's taken hours for one day through its own server function that re-reads the saved schedule, using the existing `busy` field; why: quick full/free taps must not overwrite other schedule edits, and the public GGS site shows them without a rebuild.
- GGS employee revenue share is stored on each sale beside the bill (rule typed by the admin plus the rupiah recomputed on the server from the total) and summed per employee by a tested helper in `ggs-kasir.ts`; why: the customer's total must never include it, and the cashier, the share menu and exports must agree.
- GGS admin deletes go through `src/components/ggs-konfirmasi-hapus.tsx`; transaction Excel/PDF exports live in browser-only `src/lib/ggs-ekspor.ts` (libraries loaded on click), backups in `src/lib/ggs-backup.ts` carry every admin-editable setting listed in `GGS_BACKUP_SETTINGS` and restore without overwriting existing sales; why: one consistent confirm step, small page bundle, safe restores.
- After a remix, enable email/password sign-in on the new Cloud instance before testing CMS or team logins; why: a fresh instance ships with it off, so the shared-password logins answer "Email logins are disabled".
- GGS receipts: one tested line list (`barisStruk`) for preview, print and PDF at `KERTAS_STRUK` sizes; BLE sends 32-column ESC/POS text (logo only as raster) with a 20-byte write fallback; why: outputs agree and full-page raster printed too slowly.
- GGS staff in sales: pick via `stafKasir`, typed names as `lain:<name>`, display via `namaStafGgs`; why: shared and unlisted staff read the same in every report.
- GGS public attendance uses the schedule-specific team subset and filtered summary, not the portrait team list; why: customer attendance totals match the visible schedule while CMS staff and public team photos remain intact.
- Remix recovery seeds only bundled GGS schedule and discount defaults with insert-if-missing; actual cashier sales and CMS edits travel through the private GGS backup, because remix copies schema but not data.
- GGS customer loyalty uses the optional normalized WhatsApp column on sales and a shared browser-safe ranking helper; why: receipts, rankings, edits and backups must agree without a separate mutable points balance.
- GGS bookings use one private `ggs_cms` row per booking, authenticated GGS server functions for admin operations, and a same-origin, validated public intake with atomic rate limiting; why: web and admin bookings share durable records without exposing customer details or overwriting other bookings.
- GGS Booking and Home Service share a tested booking schema and editor, separated by visit kind and studio, with insert-if-missing backup recovery; why: both queues stay consistent and survive private backup restores.

- GGS public pricelists and order suggestions use the same live CMS service lists as admin and cashier; team photos come from one shared team data module and are real files under `scripts/ggs-hair-studio/team/` referenced as `/team/<file>` (never storage pointers); why: changed prices and portraits must match everywhere, and portraits must ship with GitHub and any host.
- GGS booking clash, week calendar and new-web-booking detection live as tested helpers in `src/lib/ggs-booking.ts`; "Ke Kasir" only pre-fills the cashier (no sale saved until the admin pays); why: list, calendar and alerts agree and bookings never create sales on their own.

- GGS home-visit massage uses a dedicated tested service list, while nail art reads the live studio pricelist; why: visit bundles must not overwrite studio prices and nail prices must stay in sync.
- Home-visit orders keep the durable booking step before an explicit WhatsApp-detail action and filter specialist choices by service category; why: saved requests survive abandoned WhatsApp messages and customers select the appropriate provider.
- Home massage lists therapists across both teams and resolves the booking studio from the selected therapist through shared order helpers; why: the form, saved staff ID and WhatsApp destination must agree.
- GGS homepage Home Service uses a scoped compact tabbed presentation with bounded price-list expansion, while the dedicated page retains full lists; why: keep the homepage short without hiding services or changing booking rules.
- GGS customer gender is independent of studio selection and is included in WhatsApp data and the saved booking notes by both public forms; why: preserve customer details in existing admin and backup flows without changing service routing.
- GGS homepage discount styling is scoped to the home variant in a dedicated stylesheet appended by the discount patch; why: rebuilds preserve coupon presentation without changing CMS prices, expiry rules or the full discount grid.
- Homepage attendance and availability share a studio selection and the saved schedule; occupied slots come only from explicit busy entries, styled by the schedule patch's dedicated home stylesheet; why: elapsed hours must not appear booked and rebuilds retain the presentation.
- GGS banner motion is patched by `patch-banner-promo.mjs` with only active/adjacent slides visible and fixed card geometry; why: live promo counts must not stack slides or animate auto offsets.
