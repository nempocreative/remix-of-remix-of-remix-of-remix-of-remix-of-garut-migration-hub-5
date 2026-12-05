import { describe, expect, it, vi } from "vitest";
import { GgsPrinter, PRINTER_SERVICES, rasterEscPos, type BluetoothApi } from "./ggs-printer";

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
    expect(printer.snapshot().message).toBe("Struk sudah dikirim ke printer.");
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
});