import { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Flower2, Hand, MapPin } from 'lucide-react';
import { Button } from './components/ui/button';
import pricelistWanita from './pricelist-wanita.json';
import { useGgsLive } from './ggs-cms-live';
import { HOME_MASSAGE, homeNailServices } from './ggs-home-massage-data';
import { openGgsOrder } from './ggs-order-sheet';
import { rupiah } from './order-message';

export function GgsHomeServices() {
  const [active, setActive] = useState<'massage' | 'nail'>('massage');
  const [expanded, setExpanded] = useState(false);
  const list = useGgsLive('layanan', { pria: [], wanita: pricelistWanita }).wanita;
  const massage = active === 'massage';
  const services = massage
    ? HOME_MASSAGE.map(s => ({ name: s.name, price: rupiah(s.price) }))
    : homeNailServices(list).map(s => ({ name: s.name, price: `Rp${s.price}` }));
  const book = (item?: string, price?: string) => openGgsOrder({
    kind: 'home-service', studio: 'wanita', category: massage ? 'Home Service Massage' : 'Home Service Nail Art', homeService: true,
    ...(item ? { item } : {}), ...(price ? { price } : {}),
  });
  const choose = (value: 'massage' | 'nail') => { setActive(value); setExpanded(false); };
  return (
    <section className="ggs-home-services" aria-labelledby="ggs-home-services-title" data-testid="home-services-compact">
      <header className="ggs-hs__heading">
        <div><p className="ggs-hs__eyebrow">GGS BEAUTY · PANGGILAN</p><h2 id="ggs-home-services-title">Home Service</h2><p className="ggs-hs__audience">Untuk cowok & cewek</p></div>
        <div className="ggs-hs__tabs" role="tablist" aria-label="Layanan Home Service">
          {(['massage', 'nail'] as const).map((value) => (
            <Button key={value} variant="ghost" className="ggs-hs__tab" role="tab" id={`ggs-hs-tab-${value}`} aria-selected={active === value} aria-controls="ggs-hs-panel" tabIndex={active === value ? 0 : -1}
              onClick={() => choose(value)} onKeyDown={event => {
                if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
                  event.preventDefault();
                  const next = event.key === 'Home' ? 'massage' : event.key === 'End' ? 'nail' : active === 'massage' ? 'nail' : 'massage';
                  choose(next); document.getElementById(`ggs-hs-tab-${next}`)?.focus();
                }
              }}>
              {value === 'massage' ? <Hand size={16} /> : <Flower2 size={16} />}{value === 'massage' ? 'Massage' : 'Nail Art'}
            </Button>
          ))}
        </div>
      </header>
      <div key={active} id="ggs-hs-panel" role="tabpanel" aria-labelledby={`ggs-hs-tab-${active}`} className="ggs-hs__panel">
        <div className="ggs-hs__media">
          <img src={massage ? '/ggs-hair-studio/women-massage-service.jpg' : '/ggs-hair-studio/women-nail-service.jpg'} alt={massage ? 'Layanan massage bersama terapis GGS' : 'Perawatan dan Nail Art bersama nailist GGS'} loading="lazy" width="800" height="1000" />
        </div>
        <div className="ggs-hs__body">
          <div className="ggs-hs__intro">
            <div><h3>{massage ? 'Rileks di rumah.' : 'Kuku cantik di rumah.'}</h3><p>{massage ? 'Terapis GGS · Perlengkapan lengkap' : 'Nailist GGS · Harga pricelist asli'}</p></div>
            <Button className="ggs-hs__book" onClick={() => book()}>Pesan <ArrowRight size={16} /></Button>
          </div>
          <div className={`ggs-hs__list${expanded ? ' ggs-hs__list--expanded' : ''}`} id="ggs-hs-prices" tabIndex={expanded ? 0 : -1} aria-label={`Harga ${massage ? 'Massage' : 'Nail Art'}`}>
            {(expanded ? services : services.slice(0, 3)).map(s => <Button key={s.name} variant="ghost" className="ggs-hs__service" onClick={() => book(s.name, s.price)}>
              <span className="ggs-hs__name">{s.name}</span><span className="ggs-hs__price">{s.price}</span>
            </Button>)}
          </div>
          {services.length > 3 && <Button variant="ghost" className="ggs-hs__more" aria-expanded={expanded} aria-controls="ggs-hs-prices" onClick={() => setExpanded(value => !value)}>
            {expanded ? 'Ringkas' : `Lihat ${services.length} layanan`}{expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </Button>}
          <p className="ggs-hs__footer"><MapPin size={14} /><span><strong>Ongkos kunjungan ditanggung pelanggan.</strong> Nominal sesuai jarak, dikonfirmasi admin.</span></p>
        </div>
      </div>
    </section>
  );
}