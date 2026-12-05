import { useSyncExternalStore } from "react";
import { Activity, Bluetooth, BluetoothConnected, Loader2, ReceiptText, Unplug } from "lucide-react";
import { Button } from "@/components/ui/button";
import { bluetoothApi, ggsPrinter, receiptBytes } from "@/lib/ggs-printer";
import { JUDUL_STRUK_UJI, strukUji } from "@/lib/ggs-struk";

export function KoneksiPrinterGgs({ studio = "pria" }: { studio?: "pria" | "wanita" }) {
  const state = useSyncExternalStore(ggsPrinter.subscribe, ggsPrinter.snapshot, ggsPrinter.serverSnapshot);
  return (
    <div className="space-y-2" data-testid="ggs-printer-connection">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:flex sm:flex-wrap">
        {state.name ? <>
          <span className="flex min-w-0 items-center gap-2 text-sm font-medium"><BluetoothConnected className="size-4 shrink-0" /><span className="break-all">{state.name}</span></span>
          <Button type="button" variant="outline" size="sm" disabled={state.printing} onClick={() => ggsPrinter.disconnect()}><Unplug />Putuskan</Button>
        </> : <Button type="button" variant="outline" disabled={state.connecting} onClick={() => void ggsPrinter.connect(bluetoothApi())}>
          {state.connecting ? <Loader2 className="animate-spin motion-reduce:animate-none" /> : <Bluetooth />}
          {state.connecting ? "Menghubungkan…" : "Hubungkan printer Bluetooth"}
        </Button>}
      </div>
      {state.name && (
        <div className="grid grid-cols-2 gap-2" data-testid="ggs-printer-uji">
          <Button type="button" variant="outline" size="sm" disabled={state.printing} onClick={() => void ggsPrinter.check()}><Activity />Cek koneksi</Button>
          <Button type="button" variant="outline" size="sm" disabled={state.printing}
            onClick={() => void ggsPrinter.print(() => receiptBytes(strukUji(studio), JUDUL_STRUK_UJI), "Struk uji terkirim. Jika tulisannya terbaca dan tidak terpotong, printer siap dipakai.")}><ReceiptText />Cetak struk uji</Button>
        </div>
      )}
      {!state.name && !state.message && <p className="text-xs text-muted-foreground">Hubungkan dulu, lalu cek koneksi dan cetak struk uji sebelum melayani transaksi.</p>}
      {state.message && <p role="status" className="text-sm text-muted-foreground">{state.message}</p>}
    </div>
  );
}