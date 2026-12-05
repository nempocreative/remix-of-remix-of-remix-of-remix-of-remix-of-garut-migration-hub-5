import { describe, expect, it, vi } from "vitest";
import { GgsPrinter, PRINTER_SERVICES, rasterEscPos, strukEscPos, type BluetoothApi } from "./ggs-printer";
import { JUDUL_STRUK_UJI, barisStruk, strukUji } from "./ggs-struk";

function fixture() {
  const write = vi.fn(async (_data: Uint8Array) => {});
  const device = {
    name: "GGS Thermal", gatt: { connected: true, connect: vi.fn(async () => ({
      getPrimaryService: vi.fn(async () => ({ getCharacteristics: async () => [{ properties: { write: true, writeWithoutResponse: false }, writeValueWithResponse: write, writeValueWithoutResponse: write }] })),
    })), disconnect: vi.fn() }, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  };
  const api: BluetoothApi = { requestDevice: vi.fn(async () => device) };
  return { api, device, write };
}
describe("GGS BLE printer", () => {
  it("connects a writable printer and clears state on disconnect", async () => {
    const { api, device } = fixture(); const printer = new GgsPrinter();
    await printer.connect(api);
    expect(api.requestDevice).toHaveBeenCalledWith({ acceptAllDevices: true, optionalServices: PRINTER_SERVICES });
    expect(printer.snapshot().name).toBe("GGS Thermal");
    printer.disconnect(); expect(device.gatt.disconnect).toHaveBeenCalled(); expect(printer.snapshot().name).toBe("");
  });
  it("sends every byte once, in order, in large writes when the printer accepts them", async () => {
    const { api, write } = fixture(); const printer = new GgsPrinter(); await printer.connect(api);
    const data = Uint8Array.from({ length: 400 }, (_, i) => i % 251);
    await printer.print(async () => data);
    expect(write.mock.calls.map(([chunk]) => chunk.length)).toEqual([180, 180, 40]);
    expect(write.mock.calls.flatMap(([chunk]) => Array.from(chunk))).toEqual(Array.from(data));
    expect(printer.snapshot().printing).toBe(false);
  });
  it("falls back to 20-byte writes without losing or repeating bytes when a large write is refused", async () => {
    const { api, write } = fixture(); const printer = new GgsPrinter(); await printer.connect(api);
    const accepted: number[] = [];
    write.mockImplementation(async (chunk: Uint8Array) => { if (chunk.length > 20) throw new Error("too long"); accepted.push(...chunk); });
    const data = Uint8Array.from({ length: 45 }, (_, i) => i);
    await printer.print(async () => data);
    expect(accepted).toEqual(Array.from(data));
    expect(printer.snapshot().message).toMatch(/^Struk sudah dikirim ke printer\. \(.+ detik\)$/);
  });
  it("does not send a receipt without a connection", async () => {
    const printer = new GgsPrinter(); const makeData = vi.fn(async () => new Uint8Array());
    await printer.print(makeData); expect(makeData).not.toHaveBeenCalled();
  });
  it("handles cancellation and missing browser support without throwing", async () => {
    const printer = new GgsPrinter(); await printer.connect(undefined); expect(printer.snapshot().name).toBe("");
    await printer.connect({ requestDevice: async () => { throw new DOMException("Cancelled", "NotFoundError"); } });
    expect(printer.snapshot().connecting).toBe(false); expect(printer.snapshot().name).toBe("");
  });
  it("encodes black pixels, leaving white and transparent pixels unprinted", () => {
    const pixels = new Uint8ClampedArray([0,0,0,255, 255,255,255,255, 0,0,0,0, 0,0,0,255]);
    const data = rasterEscPos(pixels, 4, 1);
    expect(Array.from(data)).toEqual([27,64, 29,118,48,0,1,0,1,0, 144, 27,100,4,10,10]);
  });
  it("splits a tall image into bands and feeds paper for blank bands", () => {
    // 8 px wide, 5 rows, bands of 2: rows 0-1 black, rows 2-3 white, row 4 black.
    const row = (v: number) => Array.from({ length: 8 }, () => [v, v, v, 255]).flat();
    const pixels = new Uint8ClampedArray([...row(0), ...row(0), ...row(255), ...row(255), ...row(0)]);
    expect(Array.from(rasterEscPos(pixels, 8, 5, 2))).toEqual([
      27,64, 29,118,48,0,1,0,2,0, 255,255, 27,74,2, 29,118,48,0,1,0,1,0, 255, 27,100,4,10,10,
    ]);
  });
  it("connection check sends only a printer reset and reports the printer answered", async () => {
    const { api, write } = fixture(); const printer = new GgsPrinter(); await printer.connect(api);
    await printer.check();
    expect(write.mock.calls.map(([chunk]) => Array.from(chunk))).toEqual([[27, 64]]);
    expect(printer.snapshot().message).toContain("Printer tersambung dan menerima data");
    expect(printer.snapshot().printing).toBe(false);
  });
  it("connection check reports a printer that refuses data, and does nothing when not connected", async () => {
    const { api, write } = fixture(); const printer = new GgsPrinter();
    await printer.check(); expect(write).not.toHaveBeenCalled();
    await printer.connect(api); write.mockRejectedValueOnce(new Error("gatt"));
    await printer.check();
    expect(printer.snapshot().message).toContain("menolak data");
  });
});

describe("GGS receipt as printer text", () => {
  it("test receipt is small, at most 32 characters a line, with amounts on the right edge", () => {
    const bytes = strukEscPos([{ jenis: "tengah", teks: JUDUL_STRUK_UJI, gaya: "tebal" }, ...barisStruk(strukUji("pria", new Date("2026-12-05T08:00:00Z")))]);
    expect(bytes.length).toBeLessThan(1500);
    expect(Array.from(bytes.slice(0, 2))).toEqual([27, 64]);
    expect(Array.from(bytes.slice(-3))).toEqual([27, 100, 4]);
    const lines = new TextDecoder().decode(bytes).split("\n");
    const isi = lines.map((l) => l.slice(l.search(/[\x20-\x7e]{3,}/) < 0 ? l.length : l.search(/[\x20-\x7e]{3,}/)));
    expect(Math.max(...isi.map((l) => l.length))).toBeLessThanOrEqual(32);
    expect(isi).toContain("TOTAL" + " ".repeat(19) + "Rp95.000");
    expect(isi).toContain("2 x Rp35.000" + " ".repeat(12) + "Rp70.000");
    expect(isi).toContain("Kembali" + " ".repeat(18) + "Rp5.000");
    expect(isi).toContain(JUDUL_STRUK_UJI);
  });
  it("wraps long names and replaces letters the printer cannot print", () => {
    const bytes = strukEscPos([{ jenis: "kiri", teks: "Perawatan rambut lengkap dengan vitamin · José" }, { jenis: "kolom", kiri: "Pelanggan", kanan: "Nama pelanggan yang sangat panjang sekali" }]);
    expect(Array.from(bytes).every((b) => b < 127)).toBe(true);
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain("Perawatan rambut lengkap dengan\n"); expect(text).toContain("vitamin - Jose\n");
    expect(text).toContain("Pelanggan\n");
  });
});
