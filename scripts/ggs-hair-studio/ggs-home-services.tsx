import { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Droplets, Flower2, Hand, MapPin, Scissors } from 'lucide-react';
import { Button } from './components/ui/button';
import pricelistWanita from './pricelist-wanita.json';
import { useGgsLive } from './ggs-cms-live';
import { HOME_MASSAGE, homeNailServices } from './ggs-home-massage-data';
import { HOME_TREATMENT, HOME_BARBER, HARGA_DARI_ADMIN } from './ggs-home-treatment-data';
import { openGgsOrder } from './ggs-order-sheet';
import { rupiah } from './order-message';

// Home Service is one compact block with four choices. Massage keeps its own visit prices,
// nail art reads the live pricelist, and hair treatment plus the barber visit carry no price:
// the admin sends the offer on WhatsApp after the booking details arrive.
const TABS = [
  { id: 'massage', label: 'Massage', icon: Hand },
  { id: 'nail', label: 'Nail Art', icon: Flower2 },
  { id: 'treatment', label: 'Hair Treatment', icon: Droplets },
  { id: 'barber', label: 'Barber Cowok', icon: Scissors },
] as const;

type Tab = (typeof TABS)[number]['id'];

export function GgsHomeServices() {
  const [active, setActive] = useState<Tab>('massage');
  const [expanded, setExpanded] = useState(false);
  const list = useGgsLive('layanan', { pria: [], wanita: pricelistWanita }).wanita;
  const massage = active === 'massage';
  const nail = active === 'nail';
  const treatment = active === 'treatment';
  const barber = active === 'barber';
  const priceless = treatment || barber;
  const studio = barber ? 'pria' : 'wanita';
  const category = massage ? 'Home Service Massage' : nail ? 'Home Service Nail Art' : treatment ? 'Home Service Hair Treatment' : 'Home Service Barber';
  const services: { name: string; price?: string }[] = massage
    ? HOME_MASSAGE.map((s) => ({ name: s.name, price: rupiah(s.price) }))
    : nail ? homeNailServices(list).map((s) => ({ name: s.name, price: `Rp${s.price}` }))
    : treatment ? HOME_TREATMENT.map((name) => ({ name }))
    : HOME_BARBER.map((name) => ({ name }));
  const book = (item?: string, price?: string) => openGgsOrder({
    kind: 'home-service', studio, category, homeService: true,
    ...(priceless ? { priceOnRequest: true } : {}),
    ...(item ? { item } : {}), ...(price ? { price } : {}),
  });
  const choose = (value: Tab) => { setActive(value); setExpanded(false); };
  const onTabKey = (event: React.KeyboardEvent, index: number) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0
      : event.key === 'End' ? TABS.length - 1
      : event.key === 'ArrowLeft' ? (index + TABS.length - 1) % TABS.length
      : (index + 1) % TABS.length;
    const target = TABS[next];
    if (!target) return;
    choose(target.id);
    document.getElementById(`ggs-hs-tab-${target.id}`)?.focus();
  };
  const image = massage ? 'women-massage-service' : nail ? 'women-nail-service' : treatment ? 'women-keratin-service' : 'men-cut-service';
  const alt = massage ? 'Layanan massage bersama terapis GGS' : nail ? 'Perawatan dan Nail Art bersama nailist GGS' : treatment ? 'Perawatan rambut bersama hairstylist GGS' : 'Potong rambut dan grooming bersama barber GGS';
  const lead = massage ? 'Rileks di rumah.' : nail ? 'Kuku cantik di rumah.' : treatment ? 'Rambut sehat di rumah.' : 'Grooming cowok di rumah.';
  const sub = massage ? 'Terapis GGS · Perlengkapan lengkap' : nail ? 'Nailist GGS · Harga pricelist asli' : treatment ? 'Hairstylist GGS · Harga dikirim admin' : 'Barber GGS · Harga dikirim admin';
  return (
    <section className="ggs-home-services" aria-labelledby="ggs-home-services-title" data-testid="home-services-compact">
      <header className="ggs-hs__heading">
        <div>
          <p className="ggs-hs__eyebrow">{barber ? 'GGS BARBER STUDIO · PANGGILAN' : 'GGS BEAUTY · PANGGILAN'}</p>
          <h2 id="ggs-home-services-title">Home Service</h2>
          <p className="ggs-hs__audience">Untuk cowok & cewek · kunjungan ke alamatmu</p>
        </div>
        <div className="ggs-hs__tabs" role="tablist" aria-label="Layanan Home Service">
          {TABS.map((tab, index) => (
            <Button key={tab.id} variant="ghost" className="ggs-hs__tab" role="tab" id={`ggs-hs-tab-${tab.id}`} aria-selected={active === tab.id} aria-controls="ggs-hs-panel" tabIndex={active === tab.id ? 0 : -1}
              onClick={() => choose(tab.id)} onKeyDown={(event) => onTabKey(event, index)}>
              <tab.icon size={15} />{tab.label}
            </Button>
          ))}
        </div>
      </header>
      <div key={active} id="ggs-hs-panel" role="tabpanel" aria-labelledby={`ggs-hs-tab-${active}`} className="ggs-hs__panel">
        <div className="ggs-hs__media">
          <img src={`/ggs-hair-studio/${image}.jpg`} alt={alt} loading="lazy" width="800" height="1000" />
        </div>
        <div className="ggs-hs__body">
          <div className="ggs-hs__intro">
            <div><h3>{lead}</h3><p>{sub}</p></div>
            <Button className="ggs-hs__book" onClick={() => book()}>Pesan <ArrowRight size={16} /></Button>
          </div>
          <div className={`ggs-hs__list${expanded ? ' ggs-hs__list--expanded' : ''}`} id="ggs-hs-prices" tabIndex={expanded ? 0 : -1} aria-label={priceless ? `Layanan ${barber ? 'barber' : 'hair treatment'}` : `Harga ${massage ? 'Massage' : 'Nail Art'}`}>
            {(expanded ? services : services.slice(0, 3)).map((s) => <Button key={s.name} variant="ghost" className="ggs-hs__service" onClick={() => book(s.name, s.price)}>
              <span className="ggs-hs__name">{s.name}</span>
              {s.price ? <span className="ggs-hs__price">{s.price}</span> : <span className="ggs-hs__price ggs-hs__price--ask">Ditawarkan admin</span>}
            </Button>)}
          </div>
          {services.length > 3 && <Button variant="ghost" className="ggs-hs__more" aria-expanded={expanded} aria-controls="ggs-hs-prices" onClick={() => setExpanded((value) => !value)}>
            {expanded ? 'Ringkas' : `Lihat ${services.length} layanan`}{expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </Button>}
          {priceless && <p className="ggs-hs__ask">{HARGA_DARI_ADMIN}</p>}
          <p className="ggs-hs__footer"><MapPin size={14} /><span><strong>Ongkos kunjungan ditanggung pelanggan.</strong> Nominal sesuai jarak, dikonfirmasi admin.</span></p>
        </div>
      </div>
    </section>
  );
}
