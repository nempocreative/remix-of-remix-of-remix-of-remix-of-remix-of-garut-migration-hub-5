import { openGgsOrder } from './ggs-order-sheet';
import { HOME_MASSAGE, ONGKOS_HOME_SERVICE } from './ggs-home-massage-data';
import { rupiah } from './order-message';

export function GgsHomeMassage() {
  const pesan = (item?: string, price?: string) => openGgsOrder({ kind: 'home-service', studio: 'wanita', category: 'Home Service Massage', homeService: true, ...(item ? { item } : {}), ...(price ? { price } : {}) });
  return (
    <section className="ggs-hm" aria-labelledby="ggs-hm-title" data-testid="section-home-massage">
      <div className="ggs-hm__visual">
        <img src="/ggs-hair-studio/women-massage-service.jpg" alt="Terapis GGS memijat pelanggan di rumah" loading="lazy" width="800" height="1000" />
        <div className="ggs-hm__overlay">
          <p className="ggs-hm__kicker">HOME SERVICE · MASSAGE</p>
          <h2 id="ggs-hm-title">Rileks tanpa<br /><em>keluar rumah.</em></h2>
          <p className="ggs-hm__lead">Untuk cowok & cewek. Tim Terapis GGS datang ke rumahmu dengan perlengkapan lengkap.</p>
          <button type="button" className="ggs-hm__cta" onClick={() => pesan()} data-testid="button-home-massage-cta">Panggil Terapis <span aria-hidden="true">→</span></button>
        </div>
      </div>
      <div className="ggs-hm__body">
        <ul className="ggs-hm__facts">
          <li><span aria-hidden="true">✦</span><div><strong>Tim Terapis</strong><small>Terlatih & ramah</small></div></li>
          <li><span aria-hidden="true">✦</span><div><strong>Harga layanan</strong><small>Home Service Massage</small></div></li>
          <li><span aria-hidden="true">✦</span><div><strong>Ongkos kunjungan</strong><small>Ditanggung pelanggan</small></div></li>
        </ul>
        <div className="ggs-hm__list">
          {HOME_MASSAGE.map((s, i) => {
            const price = rupiah(s.price);
            return (
              <button key={s.name} type="button" className="ggs-hm__item" data-testid={`button-home-massage-${s.name}`} onClick={() => pesan(s.name, price)}>
                <span className="ggs-hm__no">{String(i + 1).padStart(2, '0')}</span>
                <span className="ggs-hm__text"><span className="ggs-hm__name">{s.name}</span></span>
                <span className="ggs-hm__price">{price}</span>
                <span className="ggs-hm__arrow" aria-hidden="true">→</span>
              </button>
            );
          })}
        </div>
        <p className="ggs-hm__note">{ONGKOS_HOME_SERVICE}</p>
      </div>
    </section>
  );
}
