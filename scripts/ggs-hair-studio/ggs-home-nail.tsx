import pricelistWanita from './pricelist-wanita.json';
import { useGgsLive } from './ggs-cms-live';
import { openGgsOrder } from './ggs-order-sheet';
import { homeNailServices, ONGKOS_HOME_SERVICE } from './ggs-home-massage-data';

export function GgsHomeNail() {
  const list = useGgsLive('layanan', { pria: [], wanita: pricelistWanita }).wanita;
  return <div className="ggs-hn" data-testid="home-nail-pricelist">
    <p className="ggs-hn__heading">Harga pricelist asli GGS Beauty</p>
    <div className="ggs-hm__list">{homeNailServices(list).map((s) => <button type="button" key={s.name} className="ggs-hm__item" onClick={() => openGgsOrder({ kind: 'home-service', studio: 'wanita', item: s.name, category: 'Home Service Nail Art', price: `Rp${s.price}`, homeService: true })}>
      <span className="ggs-hm__text"><span className="ggs-hm__name">{s.name}</span></span><span className="ggs-hm__price">Rp{s.price}</span><span className="ggs-hm__arrow" aria-hidden="true">→</span>
    </button>)}</div>
    <p className="ggs-hm__note">Harga layanan belum termasuk ongkos kunjungan. {ONGKOS_HOME_SERVICE}</p>
  </div>;
}
