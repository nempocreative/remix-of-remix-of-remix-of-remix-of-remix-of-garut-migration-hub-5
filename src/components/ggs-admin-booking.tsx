import { useEffect, useRef, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Clock, House, MapPin, MessageCircle, Pencil, Plus, Search, Trash2, UserRound, Bell, AlertTriangle, ChevronLeft, ChevronRight, List, ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { KonfirmasiHapus } from "./ggs-konfirmasi-hapus";
import { muatBookingGgs, simpanBookingGgs, hapusBookingGgs } from "@/lib/ggs-admin.functions";
import { bookingBentrok, bookingWebBaru, mingguDari, bookingAktif, bookingTerpilih, ggsBookingSchema, LABEL_BOOKING, STATUS_BOOKING, pesanBooking, type GgsBooking } from "@/lib/ggs-booking";
import { daftarLayanan } from "@/lib/ggs-layanan";
import { TEAM_GROUPS } from "../../scripts/ggs-hair-studio/team-data";
import { jakartaToday } from "../../scripts/ggs-hair-studio/diskon";

function bunyi() {
  try { const c = new AudioContext(); [0, 0.18].forEach((t) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.15, c.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + t + 0.15); o.connect(g).connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + 0.16); }); } catch { /* sound unavailable */ }
}

export function BookingGgs({ studio, jenis, layananCms, onKeKasir }: { studio: "pria" | "wanita"; jenis: "studio" | "home"; layananCms: unknown; onKeKasir?: (b: GgsBooking) => void }) {
  const muat = useServerFn(muatBookingGgs), simpan = useServerFn(simpanBookingGgs), hapus = useServerFn(hapusBookingGgs);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["ggs-booking"], queryFn: () => muat(), refetchInterval: 30_000 });
  const [edit, setEdit] = useState<GgsBooking | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("aktif");
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");
  const today = jakartaToday();
  const [tampilan, setTampilan] = useState<"daftar" | "kalender">("daftar");
  const [minggu, setMinggu] = useState(today);
  const [notif, setNotif] = useState(0);
  const dilihat = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!q.data) return;
    if (!dilihat.current) { dilihat.current = new Set(q.data.map((b) => b.id)); return; }
    const baruMasuk = bookingWebBaru(q.data, dilihat.current);
    q.data.forEach((b) => dilihat.current?.add(b.id));
    if (baruMasuk.length) { setNotif((n) => n + baruMasuk.length); bunyi(); }
  }, [q.data]);
  const semua = q.data ?? [];
  const staff = TEAM_GROUPS.find((g) => g.id === studio)?.members ?? [];
  const layanan = daftarLayanan(layananCms).filter((s) => s.audience === studio);
  const rows = bookingTerpilih(q.data ?? [], studio, jenis);
  const shown = rows.filter((b) => (filter === "semua" || (filter === "aktif" ? bookingAktif(b) : filter === "hari" ? b.tanggal === today : b.status === filter)) && `${b.nama} ${b.wa} ${b.layanan} ${b.alamat}`.toLowerCase().includes(search.toLowerCase()));
  const m = useMutation({ mutationFn: (b: GgsBooking) => simpan({ data: b }), onSuccess: () => { setEdit(null); setPesan("Booking tersimpan."); void qc.invalidateQueries({ queryKey: ["ggs-booking"] }); }, onError: (e) => setError(e.message) });
  const d = useMutation({ mutationFn: (id: string) => hapus({ data: { id } }), onSuccess: () => { setPesan("Booking dihapus."); void qc.invalidateQueries({ queryKey: ["ggs-booking"] }); }, onError: (e) => setPesan(e.message) });
  function baru() { setError(""); setEdit({ id: crypto.randomUUID(), studio, jenis, sumber: "admin", nama: "", wa: "", tanggal: today, jam: "10:00", layanan: "", staffId: "", alamat: "", catatan: "", status: "baru" }); }
  function submit(e: FormEvent) { e.preventDefault(); if (!edit) return; const r = ggsBookingSchema.safeParse(edit); if (!r.success) { setError(r.error.issues[0]?.message ?? "Periksa isian."); return; } m.mutate(r.data); }
  function ubah<K extends keyof GgsBooking>(key: K, value: GgsBooking[K]) { setEdit((b) => b ? { ...b, [key]: value } : b); setError(""); }
  return <section className="space-y-5">
    <div className="grid grid-cols-3 gap-3 border-y border-border py-5">
      {[["Hari ini", rows.filter((b) => b.tanggal === today && bookingAktif(b)).length], ["Baru masuk", rows.filter((b) => b.status === "baru").length], ["Menunggu kunjungan", rows.filter(bookingAktif).length]].map(([label, count]) => <div key={label}><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-3xl font-semibold">{count}</p></div>)}
    </div>
    {notif > 0 && <div role="status" className="flex flex-wrap items-center gap-3 rounded-lg border border-(--ggs-aksen) bg-(--ggs-aksen-lembut) p-3 text-sm"><Bell className="size-5 shrink-0 text-(--ggs-aksen)" /><span className="min-w-0 flex-1 font-medium">{notif} booking baru masuk dari formulir web.</span><Button size="sm" variant="outline" onClick={() => { setNotif(0); setFilter("baru"); }}>Lihat</Button><Button size="sm" variant="ghost" onClick={() => setNotif(0)}>Tutup</Button></div>}
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex rounded-md border border-border bg-background p-0.5"><Button size="sm" variant={tampilan === "daftar" ? "secondary" : "ghost"} onClick={() => setTampilan("daftar")}><List size={15} />Daftar</Button><Button size="sm" variant={tampilan === "kalender" ? "secondary" : "ghost"} onClick={() => setTampilan("kalender")}><CalendarDays size={15} />Kalender</Button></div>
      <div className="relative min-w-48 flex-1"><Search className="absolute left-3 top-3 size-4 text-muted-foreground" /><Input aria-label="Cari booking" placeholder="Cari pelanggan atau layanan" value={search} onChange={(e) => setSearch(e.target.value)} className="h-10 bg-background pl-9" /></div>
      <Select value={filter} onValueChange={setFilter}><SelectTrigger className="w-44 bg-background" aria-label="Filter booking"><SelectValue /></SelectTrigger><SelectContent>{[["aktif", "Booking aktif"], ["hari", "Hari ini"], ["semua", "Semua booking"], ...STATUS_BOOKING.map((s) => [s, LABEL_BOOKING[s]])].map(([v, label]) => v ? <SelectItem key={v} value={v}>{label}</SelectItem> : null)}</SelectContent></Select>
      <Button onClick={baru} className="bg-(--ggs-aksen) text-primary-foreground hover:bg-(--ggs-aksen-tua)"><Plus size={16} />Tambah {jenis === "home" ? "Home Service" : "booking"}</Button>
    </div>
    {pesan && <p role="status" className="text-sm">{pesan}</p>}
    {error && !edit && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {q.isPending ? <p>Memuat booking…</p> : q.isError ? <div role="alert">Booking belum bisa dimuat. <Button variant="outline" onClick={() => void q.refetch()}>Coba lagi</Button></div> : !shown.length && tampilan === "daftar" ? <div className="py-14 text-center"><CalendarDays className="mx-auto mb-3 size-9 text-muted-foreground" /><h2 className="font-semibold">Belum ada {jenis === "home" ? "Home Service" : "booking"}</h2></div> : tampilan === "kalender" ? <Kalender rows={shown} minggu={minggu} setMinggu={setMinggu} today={today} staff={staff} onPilih={(b) => { setError(""); setEdit(b); }} /> : <div className="grid gap-3 xl:grid-cols-2">
      {shown.map((b) => <article key={b.id} className="min-w-0 rounded-lg border border-border bg-background p-5">
        <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs text-muted-foreground">{b.sumber === "web" ? "Formulir web" : b.sumber === "whatsapp" ? "WhatsApp" : "Dibuat admin"}</p><h2 className="mt-1 break-words text-lg font-semibold">{b.nama}</h2></div><span className="shrink-0 rounded-md bg-(--ggs-aksen-lembut) px-2 py-1 text-xs font-medium text-(--ggs-aksen)">{LABEL_BOOKING[b.status]}</span></div>
        <p className="mt-3 break-words font-medium">{b.layanan}</p>
        {bookingBentrok(semua, b).length > 0 && <p className="mt-2 flex items-center gap-2 text-sm font-medium text-destructive"><AlertTriangle size={15} />Bentrok: karyawan sudah dibooking di jam ini</p>}
        <div className="my-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground"><span className="inline-flex items-center gap-2"><CalendarDays size={15} />{new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(new Date(`${b.tanggal}T12:00:00+07:00`))}</span><span className="inline-flex items-center gap-2"><Clock size={15} />{b.jam} WIB</span></div>
        {b.staffId && <p className="mb-2 flex items-center gap-2 text-sm"><UserRound size={15} />{staff.find((s) => s.id === b.staffId)?.name ?? b.staffId}</p>}
        {b.alamat && <p className="mb-2 flex items-start gap-2 break-words text-sm"><MapPin className="mt-0.5 size-4 shrink-0" />{b.alamat}</p>}
        {b.catatan && <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{b.catatan}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <Select value={b.status} onValueChange={(v) => { const status = STATUS_BOOKING.find((s) => s === v); if (status) m.mutate({ ...b, status }); }}><SelectTrigger className="w-40" aria-label={`Status ${b.nama}`} disabled={m.isPending}><SelectValue /></SelectTrigger><SelectContent>{STATUS_BOOKING.map((s) => <SelectItem key={s} value={s}>{LABEL_BOOKING[s]}</SelectItem>)}</SelectContent></Select>
          {b.wa && <Button variant="outline" size="icon" title="Kirim WhatsApp" aria-label={`WhatsApp ${b.nama}`} asChild><a href={`https://wa.me/${b.wa}?text=${encodeURIComponent(pesanBooking(b, staff.find((s) => s.id === b.staffId)?.name ?? ""))}`} target="_blank" rel="noreferrer"><MessageCircle size={16} /></a></Button>}
          {onKeKasir && b.status !== "batal" && <Button variant="outline" size="sm" onClick={() => onKeKasir(b)}><ReceiptText size={15} />Ke Kasir</Button>}
          <Button variant="outline" size="icon" title="Edit booking" aria-label={`Edit ${b.nama}`} onClick={() => { setError(""); setEdit(b); }}><Pencil size={16} /></Button>
          <KonfirmasiHapus judul="Hapus booking?" keterangan={`Booking ${b.nama} akan dihapus.`} onHapus={() => d.mutate(b.id)}><Button variant="outline" size="icon" title="Hapus booking" aria-label={`Hapus ${b.nama}`} disabled={d.isPending}><Trash2 size={16} /></Button></KonfirmasiHapus>
        </div>
      </article>)}
    </div>}
    <Dialog open={!!edit} onOpenChange={(o) => { if (!o && !m.isPending) setEdit(null); }}><DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto"><DialogHeader><DialogTitle className="flex items-center gap-2">{jenis === "home" ? <House size={20} /> : <CalendarDays size={20} />}{jenis === "home" ? "Catatan Home Service" : "Catatan booking"}</DialogTitle><DialogDescription>{studio === "pria" ? "GGS Barber" : "GGS Beauty"}</DialogDescription></DialogHeader>
      {edit && <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="booking-nama">Nama pelanggan</Label><Input id="booking-nama" required maxLength={120} value={edit.nama} onChange={(e) => ubah("nama", e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="booking-wa">WhatsApp</Label><Input id="booking-wa" type="tel" placeholder="08…" maxLength={30} value={edit.wa} onChange={(e) => ubah("wa", e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="booking-tanggal">Tanggal</Label><Input id="booking-tanggal" type="date" required value={edit.tanggal} onChange={(e) => ubah("tanggal", e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="booking-jam">Jam (WIB)</Label><Input id="booking-jam" type="time" required value={edit.jam} onChange={(e) => ubah("jam", e.target.value)} /></div>
        <div className="space-y-2 sm:col-span-2"><Label htmlFor="booking-layanan">Layanan</Label><Input id="booking-layanan" list="booking-layanan-list" required maxLength={200} value={edit.layanan} onChange={(e) => ubah("layanan", e.target.value)} /><datalist id="booking-layanan-list">{layanan.map((s) => <option key={s.id} value={s.name} />)}</datalist></div>
        <div className="space-y-2"><Label>Karyawan</Label><Select value={edit.staffId || "bebas"} onValueChange={(v) => ubah("staffId", v === "bebas" ? "" : v)}><SelectTrigger aria-label="Karyawan booking"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="bebas">Belum ditentukan</SelectItem>{staff.map((s) => <SelectItem value={s.id} key={s.id}>{s.name ?? s.role}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-2"><Label>Asal booking</Label><Select value={edit.sumber} onValueChange={(v) => { if (v === "admin" || v === "whatsapp" || v === "web") ubah("sumber", v); }}><SelectTrigger aria-label="Asal booking"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="admin">Dibuat admin</SelectItem><SelectItem value="whatsapp">Masuk WhatsApp</SelectItem><SelectItem value="web">Formulir web</SelectItem></SelectContent></Select></div>
        {jenis === "home" && <div className="space-y-2 sm:col-span-2"><Label htmlFor="booking-alamat">Alamat kunjungan</Label><Textarea id="booking-alamat" required maxLength={1000} value={edit.alamat} onChange={(e) => ubah("alamat", e.target.value)} /></div>}
        <div className="space-y-2 sm:col-span-2"><Label htmlFor="booking-catatan">Catatan</Label><Textarea id="booking-catatan" maxLength={2000} value={edit.catatan} onChange={(e) => ubah("catatan", e.target.value)} /></div>
        {bookingBentrok(semua, edit).length > 0 && <p role="alert" className="flex items-center gap-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive sm:col-span-2"><AlertTriangle className="size-4 shrink-0" />Karyawan ini sudah punya booking aktif di tanggal dan jam yang sama.</p>}
        {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
        <div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="outline" disabled={m.isPending} onClick={() => setEdit(null)}>Batal</Button><Button disabled={m.isPending} type="submit">{m.isPending ? "Menyimpan…" : "Simpan booking"}</Button></div>
      </form>}
    </DialogContent></Dialog>
  </section>;
}
function Kalender({ rows, minggu, setMinggu, today, staff, onPilih }: { rows: GgsBooking[]; minggu: string; setMinggu: (v: string) => void; today: string; staff: { id: string; name?: string }[]; onPilih: (b: GgsBooking) => void }) {
  const hari = mingguDari(minggu);
  const geser = (n: number) => setMinggu(new Date(new Date(`${minggu}T00:00:00Z`).getTime() + n * 7 * 86_400_000).toISOString().slice(0, 10));
  const fmt = (t: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("id-ID", o).format(new Date(`${t}T12:00:00+07:00`));
  return <div className="space-y-3">
    <div className="flex items-center gap-2"><Button size="icon" variant="outline" aria-label="Minggu sebelumnya" onClick={() => geser(-1)}><ChevronLeft size={16} /></Button><Button size="sm" variant="outline" onClick={() => setMinggu(today)}>Minggu ini</Button><Button size="icon" variant="outline" aria-label="Minggu berikutnya" onClick={() => geser(1)}><ChevronRight size={16} /></Button><p className="min-w-0 truncate font-semibold">{fmt(hari[0]!, { day: "numeric", month: "short" })} – {fmt(hari[6]!, { day: "numeric", month: "short", year: "numeric" })}</p></div>
    <div className="grid gap-2 md:grid-cols-7">{hari.map((t) => { const isi = rows.filter((b) => b.tanggal === t); return <div key={t} className={`min-w-0 rounded-lg border bg-background p-2 md:min-h-40 ${t === today ? "border-(--ggs-aksen)" : "border-border"}`}>
      <p className={`mb-2 text-xs font-semibold ${t === today ? "text-(--ggs-aksen)" : "text-muted-foreground"}`}>{fmt(t, { weekday: "short", day: "numeric" })} · {isi.length}</p>
      <div className="space-y-1.5">{isi.map((b) => <button key={b.id} type="button" onClick={() => onPilih(b)} className={`block w-full min-w-0 rounded-md px-2 py-1.5 text-left text-xs hover:opacity-80 ${b.status === "batal" ? "bg-muted line-through opacity-60" : b.status === "selesai" ? "bg-muted" : "bg-(--ggs-aksen-lembut)"}`}><span className="font-semibold">{b.jam}</span> <span className="break-words">{b.nama}</span><span className="block truncate text-muted-foreground">{b.layanan}{b.staffId ? ` · ${staff.find((s) => s.id === b.staffId)?.name ?? ""}` : ""}</span></button>)}</div>
    </div>; })}</div>
  </div>;
}
