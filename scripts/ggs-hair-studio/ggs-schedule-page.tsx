// The GGS "Jadwal" page: which employee is on duty, who is off, and which hours are still free
// (jadwal.json). Tapping a free hour opens the shared order form with the employee, day and hour
// already filled in. Copied into the app by patch-jadwal.mjs.
import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { ArrowRight, CalendarDays, Clock, MessageCircle, Check, LockKeyhole } from 'lucide-react';
import { Button } from './components/ui/button';
import { SCHEDULE_TEAM_GROUPS } from './team-data';
import { openGgsOrder } from './ggs-order-sheet';
import { jakartaToday } from './diskon';
import scheduleJson from './jadwal.json';
import { useGgsLive } from './ggs-cms-live';
import {
  scheduleDateLabel,
  scheduleDayNumber,
  scheduleForDay,
  scheduleNextDays,
  scheduleSummary,
  scheduleOccupiedTimes,
  publicSchedule,
  type GgsSchedule,
} from './jadwal';

const bundledSchedule = scheduleJson as GgsSchedule;
const teamImage = (image: string) => image.startsWith('/__l5e/') || image.startsWith('https://') ? image : `${import.meta.env.BASE_URL}${image.replace(/^\//, '')}`;
const clock = (time: string) => time.replace(':', '.');

/** One honest line about the day: hours left, hours gone, or nobody on duty. */
const summaryLine = (s: { working: number; free: number }, suffix = '') =>
  s.free > 0
    ? `${s.working} karyawan masuk, ${s.free} jam masih kosong.${suffix}`
    : s.working > 0
      ? `Jam kosong hari ini sudah habis. Cek besok, ya.${suffix}`
      : `Semua karyawan libur hari ini. Cek besok, ya.${suffix}`;

export function GgsSchedulePage() {
  const schedule = useGgsLive('jadwal', bundledSchedule);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const today = jakartaToday(now);
  const days = scheduleNextDays(today, 7);
  const [picked, setPicked] = useState<string | null>(null);
  const day = picked && days.includes(picked) ? picked : today;
  const summary = scheduleSummary(publicSchedule(schedule), day, now);

  return (
    <section className="ggs-schedule" aria-labelledby="ggs-schedule-title" data-testid="section-schedule-page">
      <div className="ggs-schedule__head">
        <p className="clearer-kicker">JADWAL KARYAWAN</p>
        <h1 id="ggs-schedule-title">
          Jam kosong
          <br />
          <em>karyawan GGS.</em>
        </h1>
        <p>Pilih hari, lalu tekan jam yang kosong. WhatsApp studionya terbuka dengan nama karyawan, hari, dan jam sudah terisi.</p>
        <p className="ggs-schedule__summary" data-testid="schedule-summary">
          <CalendarDays size={15} aria-hidden="true" />
          {summaryLine(summary)}
        </p>
        <ul className="ggs-schedule__legend">
          <li>
            <span className="ggs-schedule__tag ggs-schedule__tag--masuk">Masuk</span> sedang jaga
          </li>
          <li>
            <span className="ggs-schedule__tag ggs-schedule__tag--penuh">Penuh</span> jam jaganya sudah terisi
          </li>
          <li>
            <span className="ggs-schedule__tag ggs-schedule__tag--libur">Libur</span> tidak masuk hari itu
          </li>
        </ul>
      </div>

      <div className="ggs-schedule__days" role="tablist" aria-label="Pilih hari">
        {days.map((d) => (
          <button
            key={d}
            type="button"
            role="tab"
            aria-selected={d === day}
            className={`ggs-schedule__day${d === day ? ' ggs-schedule__day--on' : ''}`}
            onClick={() => setPicked(d)}
            data-testid={`schedule-day-${d}`}
          >
            <small>{scheduleDateLabel(d, today)}</small>
            <strong>{scheduleDayNumber(d)}</strong>
          </button>
        ))}
      </div>

      {SCHEDULE_TEAM_GROUPS.map((group) => (
        <div className="ggs-schedule__group" key={group.id} data-testid={`schedule-group-${group.id}`}>
          <h2>{group.studio}</h2>
          {group.members.map((member) => {
            const state = scheduleForDay(schedule, member.id, day, now);
            return (
              <article
                className={`ggs-schedule__staff ggs-schedule__staff--${state.status}`}
                key={member.id}
                data-testid={`schedule-staff-${member.id}`}
              >
                <img className="ggs-schedule__photo" src={teamImage(member.image)} alt="" loading="lazy" />
                <div className="ggs-schedule__who">
                  <strong>{member.name ?? member.role}</strong>
                  <span>{member.role}</span>
                  <span className={`ggs-schedule__status ggs-schedule__status--${state.status}`}>
                    {state.status === 'masuk' ? `Masuk · ${clock(state.from)}–${clock(state.to)}` : 'Libur'}
                  </span>
                </div>
                <div className="ggs-schedule__hours">
                  {state.status === 'libur' ? (
                    <p className="ggs-schedule__off">Libur — tidak ada jam kosong hari ini.</p>
                  ) : state.slots.length ? (
                    state.slots.map((time) => (
                      <button
                        key={time}
                        type="button"
                        className="ggs-schedule__slot"
                        onClick={() =>
                          openGgsOrder({
                            kind: 'layanan',
                            studio: group.id,
                            staffId: member.id,
                            date: day,
                            time,
                            source: 'Jadwal Karyawan',
                          })
                        }
                        data-testid={`schedule-slot-${member.id}-${time}`}
                      >
                        <Clock size={13} aria-hidden="true" /> {clock(time)}
                      </button>
                    ))
                  ) : (
                    <p className="ggs-schedule__off">Penuh — jam jaganya sudah terisi semua.</p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ))}

      <p className="ggs-schedule__note">
        <MessageCircle size={14} aria-hidden="true" /> Jam dalam WIB. Jadwal bisa berubah, jadi studio akan
        mengonfirmasi lewat WhatsApp sebelum kamu datang.
      </p>
    </section>
  );
}

/** Home attendance and separate live availability board share the saved staff schedule. */
export function GgsScheduleHome() {
  const schedule = useGgsLive('jadwal', bundledSchedule);
  const [now, setNow] = useState(() => new Date());
  const [studio, setStudio] = useState<'pria' | 'wanita'>('pria');
  const [view, setView] = useState<'free' | 'busy'>('free');
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const today = jakartaToday(now);
  const group = SCHEDULE_TEAM_GROUPS.find(g => g.id === studio);
  const rows = (group?.members ?? []).map(member => ({ member, state: scheduleForDay(schedule, member.id, today, now), busy: scheduleOccupiedTimes(schedule, member.id, today, now) }));
  const working = rows.filter(r => r.state.status === 'masuk').length;
  const free = rows.reduce((n, r) => n + r.state.slots.length, 0);
  const busy = rows.reduce((n, r) => n + r.busy.length, 0);
  const book = (id: string, time: string) => openGgsOrder({ kind: 'layanan', studio, staffId: id, date: today, time, source: 'Beranda · Jadwal Karyawan' });
  const date = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'long' }).format(now);
  return <>
    <section className="ggs-today" aria-labelledby="home-schedule-title" data-testid="section-home-schedule">
      <header className="ggs-today__head">
        <div><p className="ggs-today__eyebrow"><CalendarDays size={16} />{date} · WIB</p><h2 id="home-schedule-title">Jadwal hari ini<span>Tim yang siap merawatmu.</span></h2></div>
        <Link href="/jadwal" className="ggs-today__link" data-testid="link-home-schedule-all">Jadwal 7 hari <ArrowRight size={17} /></Link>
      </header>
      <div className="ggs-today__toolbar">
        <div className="ggs-today__tabs" role="tablist" aria-label="Studio jadwal hari ini">{SCHEDULE_TEAM_GROUPS.map(g => <Button key={g.id} variant="ghost" role="tab" aria-selected={studio === g.id} onClick={() => setStudio(g.id)}>{g.id === 'pria' ? 'Cowok · Barber' : 'Cewek · Beauty'}</Button>)}</div>
        <p className="ggs-today__live"><span />{working} masuk · {rows.length - working} libur</p>
      </div>
      <div className="ggs-today__people" role="list" aria-label="Karyawan hari ini">{rows.map(({member, state}) => <article key={member.id} role="listitem" className="ggs-today__person" data-testid={`home-schedule-${member.id}`}>
        <img src={teamImage(member.image)} alt={member.name ?? member.role} loading="lazy" width="80" height="96" />
        <div><h3>{member.name ?? member.role}</h3><p>{member.role}</p><span className="ggs-today__badge" data-status={state.status}>{state.status === 'masuk' ? <Check size={12} /> : <Clock size={12} />}{state.status === 'masuk' ? 'Masuk' : 'Libur'}</span></div>
        <p className="ggs-today__shift">{state.status === 'masuk' ? `${clock(state.from)}–${clock(state.to)} WIB` : 'Tidak bertugas hari ini'}</p>
      </article>)}</div>
    </section>
    <section className="ggs-hours" aria-labelledby="home-hours-title" data-testid="section-home-availability">
      <header className="ggs-today__head"><div><p className="ggs-today__eyebrow">{group?.studio} · {date}</p><h2 id="home-hours-title">Jam kosong & terisi</h2></div><p className="ggs-hours__count"><strong>{free}</strong> slot tersedia</p></header>
      <div className="ggs-hours__tabs" role="tablist" aria-label="Status jam karyawan"><Button role="tab" variant="ghost" aria-selected={view === 'free'} onClick={() => setView('free')}><Clock size={16} />Jam kosong <span>{free}</span></Button><Button role="tab" variant="ghost" aria-selected={view === 'busy'} onClick={() => setView('busy')}><LockKeyhole size={16} />Jam terisi <span>{busy}</span></Button></div>
      <div className="ggs-hours__board">{rows.map(({member,state,busy}) => {
        const times = view === 'free' ? state.slots : busy;
        return <div className="ggs-hours__staff" key={member.id} data-testid={`availability-${member.id}`}><div className="ggs-hours__who"><img src={teamImage(member.image)} alt="" loading="lazy" width="44" height="44" /><div><strong>{member.name ?? member.role}</strong><span>{member.role}</span></div></div><div className="ggs-hours__slots">{times.length ? times.map(time => view === 'free' ? <Button key={time} variant="outline" onClick={() => book(member.id,time)} data-testid={`home-schedule-slot-${member.id}-${time}`}><Clock size={12} />{clock(time)}</Button> : <span key={time} className="ggs-hours__taken"><LockKeyhole size={12} />{clock(time)}</span>) : <p>{state.status === 'libur' ? 'Libur hari ini' : view === 'busy' ? 'Belum ada jam yang ditandai terisi' : 'Tidak ada jam kosong tersisa hari ini'}</p>}</div></div>;
      })}</div>
      <p className="ggs-hours__note">Jam terisi mengikuti status karyawan di admin. Booking menunggu konfirmasi studio.</p>
    </section>
  </>;
}
