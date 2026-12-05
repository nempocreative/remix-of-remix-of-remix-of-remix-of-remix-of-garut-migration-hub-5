// Receipt preview and print for a GGS sale, sized for 58 mm Bluetooth thermal printers.
// Printing goes through the phone/PC print dialog (e.g. RawBT or the printer's print service on Android).
import { FileDown, Printer, Send } from "lucide-react";
import { useSyncExternalStore } from "react";
import { KoneksiPrinterGgs } from "@/components/ggs-printer";
import { ggsPrinter, receiptBytes } from "@/lib/ggs-printer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { rupiah } from "@/lib/ggs-kasir";
import { GGS_KONTAK, KERTAS_STRUK, barisStruk, type Struk } from "@/lib/ggs-struk";

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
const { lebarMm: KERTAS, cetakMm: CETAK } = KERTAS_STRUK;
const TEPI = (KERTAS - CETAK) / 2;

// The page is the paper (58 mm) and the content stays inside the 48 mm the print head reaches.
function htmlStruk(s: Struk, logo: string) {
  const isi = barisStruk(s).map((b) => b.jenis === "garis" ? "<hr>"
    : b.jenis === "kolom" ? `<div class="r${b.gaya === "besar" ? " b big" : ""}"><span>${esc(b.kiri)}</span><span>${esc(b.kanan)}</span></div>`
    : b.jenis === "kiri" ? `<div class="b">${esc(b.teks)}</div>`
    : `<div class="c${b.gaya === "besar" ? " b big" : b.gaya === "tebal" ? " b" : b.gaya === "kecil" ? " s" : ""}">${esc(b.teks)}</div>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Struk ${esc(s.no)}</title><style>
*{box-sizing:border-box}html,body{margin:0;padding:0}body{width:${KERTAS}mm;padding:2mm ${TEPI}mm 4mm;font:11px/1.35 ui-monospace,Menlo,Consolas,monospace;color:#000}
.c{text-align:center}.b{font-weight:700}.r{display:flex;justify-content:space-between;gap:6px}.r span:first-child{min-width:0;overflow-wrap:anywhere}.r span:last-child{text-align:right;white-space:nowrap}
div{overflow-wrap:anywhere}hr{border:0;border-top:1px dashed #000;margin:6px 0}img{display:block;margin:0 auto 2px;width:20mm;height:20mm;object-fit:contain;filter:grayscale(1)}.big{font-size:14px}.s{font-size:10px}
</style></head><body><img src="${logo}" alt="">${isi}</body></html>`;
}

function cetak(s: Struk) {
  const f = document.createElement("iframe");
  f.style.cssText = "position:fixed;width:0;height:0;border:0;right:0;bottom:0";
  f.setAttribute("data-testid", "struk-cetak");
  document.body.appendChild(f);
  const d = f.contentDocument;
  if (!d) { f.remove(); return; }
  d.open(); d.write(htmlStruk(s, `${location.origin}/ggs-hair-studio/ggs-logo-192.png`)); d.close();
  const go = () => {
    // A roll has no page length: make the page exactly as long as this receipt, so nothing is cut or left blank.
    const tinggi = Math.ceil((d.body.scrollHeight * 25.4) / 96) + 1;
    const gaya = d.createElement("style");
    gaya.textContent = `@page{size:${KERTAS}mm ${tinggi}mm;margin:0}`;
    d.head.appendChild(gaya);
    f.contentWindow?.focus(); f.contentWindow?.print(); setTimeout(() => f.remove(), 1500);
  };
  const img = d.querySelector("img");
  if (img && !img.complete) { img.onload = go; img.onerror = go; } else go();
}

async function pdfStruk(s: Struk) {
  const { jsPDF } = await import("jspdf");
  const x0 = TEPI, x1 = KERTAS - TEPI;
  let logo = "";
  try {
    logo = await fetch("/ggs-hair-studio/ggs-logo-192.png").then((r) => r.blob()).then((b) => new Promise<string>((ok) => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.readAsDataURL(b); }));
  } catch { /* logo optional */ }
  // Drawn twice: once to measure the length, then on a page exactly that long, as on a paper roll.
  const gambar = (tinggi: number) => {
    const d = new jsPDF({ unit: "mm", format: [KERTAS, tinggi] });
    let y = 4;
    if (logo) { d.addImage(logo, "PNG", KERTAS / 2 - 9, y, 18, 18); y += 22; } else y += 3;
    const atur = (size: number, bold: boolean) => { d.setFont("courier", bold ? "bold" : "normal"); d.setFontSize(size); return size * 0.45; };
    for (const b of barisStruk(s)) {
      if (b.jenis === "garis") { d.setLineDashPattern([0.8, 0.8], 0); d.line(x0, y - 1.2, x1, y - 1.2); y += 2.6; continue; }
      if (b.jenis === "kolom") {
        const maju = atur(b.gaya === "besar" ? 10 : 7.5, b.gaya === "besar");
        if (d.getTextWidth(b.kiri) + d.getTextWidth(b.kanan) + 1.5 <= x1 - x0) { d.text(b.kiri, x0, y); d.text(b.kanan, x1, y, { align: "right" }); y += maju; }
        else {
          for (const row of d.splitTextToSize(b.kiri, x1 - x0) as string[]) { d.text(row, x0, y); y += maju; }
          for (const row of d.splitTextToSize(b.kanan, x1 - x0) as string[]) { d.text(row, x1, y, { align: "right" }); y += maju; }
        }
        continue;
      }
      const tengah = b.jenis === "tengah";
      const maju = atur(tengah && b.gaya === "besar" ? 11 : tengah && b.gaya === "kecil" ? 6.5 : 7.5, !tengah || b.gaya === "besar" || b.gaya === "tebal");
      for (const row of d.splitTextToSize(b.teks, x1 - x0) as string[]) { d.text(row, tengah ? KERTAS / 2 : x0, y, tengah ? { align: "center" } : {}); y += maju; }
    }
    return { d, y };
  };
  return gambar(gambar(400).y + 3).d;
}

const namaPdf = (s: Struk) => `struk-ggs-${s.no}.pdf`;
export async function unduhPdfStruk(s: Struk) { (await pdfStruk(s)).save(namaPdf(s)); }
/** Share the PDF straight to WhatsApp when the phone allows it; otherwise download it and open WhatsApp. */
export async function kirimWaStruk(s: Struk) {
  const d = await pdfStruk(s);
  const file = new File([d.output("blob")], namaPdf(s), { type: "application/pdf" });
  const teks = `Struk ${GGS_KONTAK[s.studio].nama} · ${rupiah(s.total)}. Terima kasih!`;
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: teks }); return; } catch { return; } }
  d.save(namaPdf(s));
  window.open(`https://wa.me/${s.customerWa ?? ""}?text=${encodeURIComponent(teks + " (PDF struk terlampir)")}`, "_blank", "noopener");
}

export function KertasStruk({ struk }: { struk: Struk }) {
  return (
    <div className="mx-auto w-[240px] rounded-sm bg-white p-3 font-mono text-[11px] leading-snug text-black shadow-[0_8px_24px_-8px_rgba(0,0,0,.35)] ring-1 ring-black/10" data-testid="struk-preview">
      <img src="/ggs-hair-studio/ggs-logo-192.png" alt="" className="mx-auto size-16 object-contain grayscale" />
      {barisStruk(struk).map((b, n) => b.jenis === "garis" ? <hr key={n} className="my-2 border-dashed border-black" />
        : b.jenis === "kolom" ? <div key={n} className={`flex justify-between gap-2 ${b.gaya === "besar" ? "text-sm font-bold" : ""}`}><span className="min-w-0 break-words">{b.kiri}</span><span className="whitespace-nowrap text-right">{b.kanan}</span></div>
        : b.jenis === "kiri" ? <p key={n} className="break-words font-bold">{b.teks}</p>
        : <p key={n} {...(b.teks.startsWith("Poin didapat") ? { "data-testid": "struk-poin" } : {})}
            className={`break-words text-center ${b.gaya === "besar" ? "text-sm font-bold" : b.gaya === "tebal" ? "font-bold" : b.gaya === "kecil" ? "text-[10px]" : ""} ${b.teks === "Belum ada layanan" ? "opacity-60" : ""}`}>{b.teks}</p>)}
    </div>
  );
}

export function TombolStruk({ struk, disabled }: { struk: Struk; disabled?: boolean }) {
  const printer = useSyncExternalStore(ggsPrinter.subscribe, ggsPrinter.snapshot, ggsPrinter.serverSnapshot);
  return (
    <div className="space-y-3" data-studio={struk.studio}>
      <KoneksiPrinterGgs studio={struk.studio} />
      <div className="grid grid-cols-3 gap-2">
      <Button type="button" disabled={disabled || printer.printing} onClick={() => printer.name ? void ggsPrinter.print(() => receiptBytes(struk)) : cetak(struk)}><Printer />{printer.printing ? "Mencetak…" : "Cetak"}</Button>
      <Button type="button" variant="outline" disabled={disabled} onClick={() => void unduhPdfStruk(struk)}><FileDown />PDF</Button>
      <Button type="button" variant="outline" disabled={disabled} onClick={() => void kirimWaStruk(struk)}><Send />WA</Button>
      </div>
      {printer.name && <Button type="button" variant="ghost" size="sm" disabled={disabled || printer.printing} onClick={() => cetak(struk)}><Printer />Cetak biasa</Button>}
    </div>
  );
}

export function StrukDialog({ struk, onClose }: { struk: Struk | null; onClose: () => void }) {
  return (
    <Dialog open={!!struk} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] max-w-sm overflow-y-auto">
        <DialogHeader><DialogTitle>Struk</DialogTitle></DialogHeader>
        {struk && <>
          <KertasStruk struk={struk} />
          <TombolStruk struk={struk} />
          <p className="text-center text-xs text-muted-foreground">Struk 58 mm. Koneksi langsung untuk printer BLE ESC/POS; printer Bluetooth biasa menggunakan jendela cetak perangkat.</p>
        </>}
      </DialogContent>
    </Dialog>
  );
}
