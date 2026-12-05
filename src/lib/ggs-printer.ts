import { KERTAS_STRUK, barisStruk, type Struk } from "@/lib/ggs-struk";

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
  async print(makeData: () => Promise<Uint8Array>) {
    if (this.state.printing) return;
    const char = this.characteristic;
    if (!char || !this.device?.gatt?.connected) { this.disconnected(); return; }
    this.update({ printing: true, message: "Mengirim struk ke printer…" });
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
      this.update({ message: "Struk sudah dikirim ke printer." });
    } catch {
      this.update({ message: "Pengiriman struk gagal atau terputus. Periksa hasil cetak sebelum mencoba lagi agar tidak tercetak dua kali." });
    } finally { this.update({ printing: false }); }
  }
}
export const ggsPrinter = new GgsPrinter();

/**
 * ESC/POS monochrome raster (GS v 0) sent in short bands, so printers with a small buffer never
 * receive one huge image; a band without ink is a plain paper feed (ESC J). Ends with a tear-off feed.
 */
export function rasterEscPos(rgba: Uint8ClampedArray, width: number, height: number, band = 24) {
  const stride = Math.ceil(width / 8);
  const out: number[] = [27, 64];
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
  out.push(27, 100, 4, 10, 10);
  return Uint8Array.from(out);
}

/** The receipt drawn at the paper's printable width (384 dots for 58 mm), ready for the printer. */
export async function receiptBytes(s: Struk): Promise<Uint8Array> {
  const W = KERTAS_STRUK.titik;
  const ukur = document.createElement("canvas").getContext("2d");
  if (!ukur) throw new Error("Struk tidak bisa dibuat");
  const ops: ((c: CanvasRenderingContext2D) => void)[] = [];
  let y = 8;
  const font = (px: number, bold = false) => `${bold ? "bold " : ""}${px}px monospace`;
  const lebar = (teks: string, f: string) => { ukur.font = f; return ukur.measureText(teks).width; };
  const pecah = (teks: string, f: string) => {
    const rows: string[] = [];
    let row = "";
    for (const word of teks.replace(/\s+/g, " ").trim().split(" ")) {
      let w = word;
      while (lebar(w, f) > W) { // one word wider than the paper
        let n = w.length - 1;
        while (n > 1 && lebar(w.slice(0, n), f) > W) n--;
        if (row) { rows.push(row); row = ""; }
        rows.push(w.slice(0, n)); w = w.slice(n);
      }
      const coba = row ? `${row} ${w}` : w;
      if (row && lebar(coba, f) > W) { rows.push(row); row = w; } else row = coba;
    }
    if (row) rows.push(row);
    return rows;
  };
  const tulis = (teks: string, px: number, bold: boolean, align: "left" | "center" | "right", maju = true) => {
    const f = font(px, bold), base = y + px;
    ops.push((c) => { c.font = f; c.textAlign = align; c.fillText(teks, align === "left" ? 0 : align === "center" ? W / 2 : W, base); });
    if (maju) y += Math.round(px * 1.3);
  };
  let logo: HTMLImageElement | null = null;
  try {
    const img = new Image(); img.src = "/ggs-hair-studio/ggs-logo-192.png";
    await img.decode(); logo = img;
  } catch { /* Keep printing even if the logo could not load. */ }
  if (logo) { const img = logo, top = y; ops.push((c) => c.drawImage(img, (W - 120) / 2, top, 120, 120)); y += 132; }
  for (const b of barisStruk(s)) {
    if (b.jenis === "garis") {
      const top = y + 8;
      ops.push((c) => { for (let x = 0; x < W; x += 8) c.fillRect(x, top, 5, 2); });
      y += 20;
    } else if (b.jenis === "kolom") {
      const px = b.gaya === "besar" ? 28 : 22, bold = b.gaya === "besar", f = font(px, bold);
      if (lebar(b.kiri, f) + lebar(b.kanan, f) + 12 <= W) { tulis(b.kiri, px, bold, "left", false); tulis(b.kanan, px, bold, "right"); }
      else { for (const row of pecah(b.kiri, f)) tulis(row, px, bold, "left"); for (const row of pecah(b.kanan, f)) tulis(row, px, bold, "right"); }
    } else {
      const px = b.jenis === "tengah" && b.gaya === "besar" ? 28 : b.jenis === "tengah" && b.gaya === "kecil" ? 19 : 22;
      const bold = b.jenis === "kiri" || b.gaya === "besar" || b.gaya === "tebal";
      for (const row of pecah(b.teks, font(px, bold))) tulis(row, px, bold, b.jenis === "kiri" ? "left" : "center");
    }
  }
  const tinggi = y + 8;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = tinggi;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Struk tidak bisa dibuat");
  ctx.fillStyle = "white"; ctx.fillRect(0, 0, W, tinggi);
  ctx.fillStyle = "black";
  for (const op of ops) op(ctx);
  return rasterEscPos(ctx.getImageData(0, 0, W, tinggi).data, W, tinggi);
}
