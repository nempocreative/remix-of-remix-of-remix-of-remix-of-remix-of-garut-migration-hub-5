import { KERTAS_STRUK, barisStruk, type BarisStruk, type Struk } from "@/lib/ggs-struk";

// Web Bluetooth supports BLE/GATT, not classic Bluetooth serial printers.
export const PRINTER_SERVICES = [
  "0000ffe0-0000-1000-8000-00805f9b34fb",
  "0000ff00-0000-1000-8000-00805f9b34fb",
  "000018f0-0000-1000-8000-00805f9b34fb",
  "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
  "49535343-fe7d-4ae5-8fa9-9fafd205e455",
];
/** Bytes per write: large first for speed, and the size every BLE link accepts as the fallback. */
const TULIS_BESAR = 180, TULIS_KECIL = 20;
type Characteristic = {
  properties: { write: boolean; writeWithoutResponse: boolean };
  writeValueWithResponse(data: Uint8Array): Promise<void>;
  writeValueWithoutResponse(data: Uint8Array): Promise<void>;
};
type Device = {
  name?: string;
  gatt?: { connected: boolean; connect(): Promise<{ getPrimaryService(uuid: string): Promise<{ getCharacteristics(): Promise<Characteristic[]> }> }>; disconnect(): void };
  addEventListener(event: string, listener: () => void): void;
  removeEventListener(event: string, listener: () => void): void;
};
export type BluetoothApi = { requestDevice(options: { acceptAllDevices: boolean; optionalServices: string[] }): Promise<Device> };
export function bluetoothApi(): BluetoothApi | undefined {
  return (navigator as Navigator & { bluetooth?: BluetoothApi }).bluetooth;
}
type PrinterState = { name: string; connecting: boolean; printing: boolean; message: string };
const INITIAL: PrinterState = { name: "", connecting: false, printing: false, message: "" };

export class GgsPrinter {
  private device: Device | null = null;
  private characteristic: Characteristic | null = null;
  private listeners = new Set<() => void>();
  private state = INITIAL;
  snapshot = () => this.state;
  serverSnapshot = () => INITIAL;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  private update(patch: Partial<PrinterState>) { this.state = { ...this.state, ...patch }; this.listeners.forEach((fn) => fn()); }
  private disconnected = () => {
    this.characteristic = null;
    this.update({ name: "", message: "Printer terputus. Hubungkan kembali sebelum mencetak." });
  };
  async connect(api: BluetoothApi | undefined) {
    if (this.state.connecting || this.state.printing) return;
    if (!api) {
      this.update({ message: "Browser ini tidak mendukung Bluetooth langsung. Gunakan Chrome Android dengan printer BLE, atau sambungkan printer lewat pengaturan perangkat lalu gunakan Cetak biasa." });
      return;
    }
    this.update({ connecting: true, message: "" });
    try {
      const device = await api.requestDevice({ acceptAllDevices: true, optionalServices: PRINTER_SERVICES });
      if (!device.gatt) throw new Error("BLE tidak tersedia");
      this.disconnect();
      this.device = device;
      device.addEventListener("gattserverdisconnected", this.disconnected);
      const server = await device.gatt.connect();
      for (const uuid of PRINTER_SERVICES) {
        try {
          const service = await server.getPrimaryService(uuid);
          const chars = await service.getCharacteristics();
          this.characteristic = chars.find((c) => c.properties.write || c.properties.writeWithoutResponse) ?? null;
          if (this.characteristic) break;
        } catch { /* Try the next supported thermal-printer service. */ }
      }
      if (!this.characteristic) throw new Error("Layanan cetak tidak cocok");
      this.update({ name: device.name || "Printer Bluetooth", message: "" });
    } catch (error) {
      this.disconnect();
      this.update({ message: error instanceof Error && error.name === "NotFoundError"
        ? "Pemilihan printer dibatalkan atau printer tidak ditemukan."
        : "Printer belum bisa dihubungkan. Pastikan printer menyala dan mendukung BLE ESC/POS; untuk printer Bluetooth biasa gunakan Cetak biasa." });
    } finally { this.update({ connecting: false }); }
  }
  disconnect() {
    this.device?.removeEventListener("gattserverdisconnected", this.disconnected);
    this.device?.gatt?.disconnect();
    this.device = null; this.characteristic = null;
    this.update({ name: "", message: "" });
  }
  /** Sends a harmless printer reset to prove the link really accepts data, and reports how long it took. */
  async check() {
    if (this.state.printing) return;
    const char = this.characteristic;
    if (!char || !this.device?.gatt?.connected) { this.disconnected(); return; }
    this.update({ printing: true, message: "Memeriksa sambungan printer…" });
    const mulai = Date.now();
    try {
      const reset = Uint8Array.from([27, 64]);
      if (char.properties.write) await char.writeValueWithResponse(reset); else await char.writeValueWithoutResponse(reset);
      this.update({ message: `Printer tersambung dan menerima data (${Date.now() - mulai} ms). Cetak struk uji untuk melihat hasilnya di kertas.` });
    } catch {
      this.update({ message: "Printer tersambung tetapi menolak data. Matikan lalu nyalakan printer, kemudian hubungkan kembali." });
    } finally { this.update({ printing: false }); }
  }
  async print(makeData: () => Promise<Uint8Array>, selesai = "Struk sudah dikirim ke printer.") {
    if (this.state.printing) return;
    const char = this.characteristic;
    if (!char || !this.device?.gatt?.connected) { this.disconnected(); return; }
    this.update({ printing: true, message: "Mengirim struk ke printer…" });
    const mulai = Date.now();
    try {
      const data = await makeData();
      // Serial writes prevent interleaving receipts. A printer that refuses a large write gets the
      // same bytes again in 20-byte pieces (the default BLE packet), so nothing is skipped or doubled.
      let size = char.properties.write ? TULIS_BESAR : TULIS_KECIL;
      for (let offset = 0; offset < data.length;) {
        if (!this.device?.gatt?.connected) throw new Error("Disconnected");
        const chunk = data.slice(offset, offset + size);
        try {
          if (char.properties.write) await char.writeValueWithResponse(chunk);
          else {
            await char.writeValueWithoutResponse(chunk);
            await new Promise((resolve) => setTimeout(resolve, 15));
          }
        } catch (error) {
          if (size === TULIS_KECIL) throw error;
          size = TULIS_KECIL;
          continue;
        }
        offset += chunk.length;
      }
      this.update({ message: `${selesai} (${((Date.now() - mulai) / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} detik)` });
    } catch {
      this.update({ message: "Pengiriman struk gagal atau terputus. Periksa hasil cetak sebelum mencoba lagi agar tidak tercetak dua kali." });
    } finally { this.update({ printing: false }); }
  }
}
export const ggsPrinter = new GgsPrinter();

/** Monochrome raster (GS v 0) in short bands so a small printer buffer is never overrun; a band without ink is a paper feed (ESC J). */
function pitaRaster(rgba: Uint8ClampedArray, width: number, height: number, band: number) {
  const stride = Math.ceil(width / 8);
  const out: number[] = [];
  for (let top = 0; top < height; top += band) {
    const rows = Math.min(band, height - top);
    const bits = new Uint8Array(stride * rows);
    let ink = false;
    for (let y = 0; y < rows; y++) for (let x = 0; x < width; x++) {
      const p = ((top + y) * width + x) * 4;
      const brightness = ((rgba[p] ?? 255) + (rgba[p + 1] ?? 255) + (rgba[p + 2] ?? 255)) / 3;
      if ((rgba[p + 3] ?? 0) > 128 && brightness < 160) {
        const index = y * stride + (x >> 3);
        bits[index] = (bits[index] ?? 0) | (128 >> (x % 8));
        ink = true;
      }
    }
    if (!ink) { out.push(27, 74, rows); continue; }
    out.push(29, 118, 48, 0, stride & 255, stride >> 8, rows & 255, rows >> 8);
    for (const b of bits) out.push(b);
  }
  return out;
}
/** A whole image as one print job: reset, raster bands, tear-off feed. */
export const rasterEscPos = (rgba: Uint8ClampedArray, width: number, height: number, band = 24) =>
  Uint8Array.from([27, 64, ...pitaRaster(rgba, width, height, band), 27, 100, 4, 10, 10]);

const KOLOM = KERTAS_STRUK.kolom;
/** Thermal printers only know plain letters: accents are dropped and other symbols become "-" or "?". */
const polos = (teks: string) => teks.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[·•–—]/g, "-").replace(/[^\x20-\x7e]/g, "?").replace(/\s+/g, " ").trim();
const bungkus = (teks: string) => {
  const rows: string[] = [];
  let row = "";
  for (const word of teks.split(" ")) {
    let w = word;
    while (w.length > KOLOM) { if (row) { rows.push(row); row = ""; } rows.push(w.slice(0, KOLOM)); w = w.slice(KOLOM); }
    if (row && row.length + 1 + w.length > KOLOM) { rows.push(row); row = w; } else row = row ? `${row} ${w}` : w;
  }
  if (row) rows.push(row);
  return rows;
};

/**
 * The receipt as printer text (ESC/POS), 32 characters a line: a few hundred bytes instead of a
 * full-page picture, so it comes out at the printer's normal speed. Only the logo is a picture.
 */
export function strukEscPos(lines: BarisStruk[], logo: number[] = []) {
  const out: number[] = [27, 64, ...(logo.length ? [27, 97, 0, ...logo] : [])];
  const gaya = (tengah: boolean, tebal: boolean, tinggi: boolean) => out.push(27, 97, tengah ? 1 : 0, 27, 69, tebal ? 1 : 0, 29, 33, tinggi ? 1 : 0);
  const tulis = (teks: string) => { for (let i = 0; i < teks.length; i++) out.push(teks.charCodeAt(i)); out.push(10); };
  for (const b of lines) {
    if (b.jenis === "garis") { gaya(false, false, false); tulis("-".repeat(KOLOM)); continue; }
    if (b.jenis === "kolom") {
      const besar = b.gaya === "besar", kiri = polos(b.kiri), kanan = polos(b.kanan);
      gaya(false, besar, besar);
      if (kiri.length + kanan.length + 1 <= KOLOM) tulis(kiri + " ".repeat(KOLOM - kiri.length - kanan.length) + kanan);
      else { for (const row of bungkus(kiri)) tulis(row); for (const row of bungkus(kanan)) tulis(row.padStart(KOLOM)); }
      continue;
    }
    const tengah = b.jenis === "tengah";
    gaya(tengah, !tengah || b.gaya === "besar" || b.gaya === "tebal", tengah && b.gaya === "besar");
    for (const row of bungkus(polos(b.teks))) tulis(row);
  }
  out.push(27, 97, 0, 27, 69, 0, 29, 33, 0, 27, 100, 4);
  return Uint8Array.from(out);
}

/** Logo as a small picture: 96 dots, centered by blank dots on its left so every printer places it the same. */
async function logoStruk() {
  try {
    const img = new Image(); img.src = "/ggs-hair-studio/ggs-logo-192.png";
    await img.decode();
    const sisi = 96, kiri = (KERTAS_STRUK.titik - sisi) / 2, lebar = kiri + sisi;
    const canvas = document.createElement("canvas");
    canvas.width = lebar; canvas.height = sisi;
    const ctx = canvas.getContext("2d");
    if (!ctx) return [];
    ctx.fillStyle = "white"; ctx.fillRect(0, 0, lebar, sisi);
    ctx.drawImage(img, kiri, 0, sisi, sisi);
    return [...pitaRaster(ctx.getImageData(0, 0, lebar, sisi).data, lebar, sisi, 24), 27, 74, 8];
  } catch { return []; /* Keep printing even if the logo could not load. */ }
}

/** Bytes for the Bluetooth printer. `judul` adds a heading line, used by the test receipt. */
export async function receiptBytes(s: Struk, judul?: string): Promise<Uint8Array> {
  const lines = barisStruk(s);
  return strukEscPos(judul ? [{ jenis: "tengah", teks: judul, gaya: "tebal" }, { jenis: "garis" }, ...lines] : lines, await logoStruk());
}
