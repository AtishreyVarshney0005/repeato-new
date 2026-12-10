import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Check, QrCode, ArrowRight, Star } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Modal, cx } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { Cover } from '../../components/RestaurantBits.jsx';

export default function SelectCafes() {
  const { currentUser, db, updateUser, setCart } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const [q, setQ] = useState('');
  const [type, setType] = useState('All');
  const [selected, setSelected] = useState(currentUser.myRestaurants || []);
  const [scan, setScan] = useState(params.get('scan') === '1');
  const [scanned, setScanned] = useState(false);

  useEffect(() => {
    if (!scan) return;
    const t = setTimeout(() => setScanned(true), 1800);
    return () => clearTimeout(t);
  }, [scan]);

  const list = db.restaurants.filter((r) => r.status === 'active')
    .filter((r) => type === 'All' || r.type === type)
    .filter((r) => `${r.name} ${r.cuisine} ${r.area}`.toLowerCase().includes(q.toLowerCase()));
  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const save = () => {
    updateUser(currentUser.id, { myRestaurants: selected, onboarded: true });
    toast(`${selected.length} place${selected.length === 1 ? '' : 's'} saved to your list`);
    nav('/app');
  };

  const openScanned = () => {
    updateUser(currentUser.id, { myRestaurants: Array.from(new Set([...(currentUser.myRestaurants || []), 'r1'])), onboarded: true });
    setCart({ restaurantId: null, items: {}, mode: 'dine-in', table: '7' });
    setScan(false);
    nav('/app/r/r1');
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="text-center">
        <span className="chip bg-brand-50 text-brand-700">Step 1 of 1</span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">Where have you been eating?</h1>
        <p className="mt-1 text-sm text-muted">Pick the cafes & restaurants you visit. We&apos;ll keep your coins, stamps and offers for each one.</p>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-10" placeholder="Search by name, cuisine or area" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Button variant="secondary" icon={QrCode} onClick={() => { setScanned(false); setScan(true); }}>Scan table QR</Button>
      </div>
      <div className="mt-3 flex gap-2">
        {['All', 'Cafe', 'Restaurant'].map((t) => (
          <button key={t} onClick={() => setType(t)} className={cx('rounded-full px-4 py-1.5 text-sm font-semibold', type === t ? 'bg-ink text-white' : 'bg-white text-gray-600 border')}>{t === 'All' ? 'All' : `${t}s`}</button>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {list.map((r) => {
          const on = selected.includes(r.id);
          return (
            <button key={r.id} onClick={() => toggle(r.id)} className={cx('card relative overflow-hidden text-left transition', on && 'ring-2 ring-brand-500')}>
              <Cover restaurant={r} className="h-24" />
              <span className={cx('absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full border-2', on ? 'border-brand-500 bg-brand-500 text-white' : 'border-white bg-white/70')}>{on && <Check size={16} />}</span>
              <div className="p-3">
                <div className="text-sm font-bold leading-tight">{r.name}</div>
                <div className="mt-0.5 truncate text-xs text-muted">{r.area} · <Star size={10} className="inline -mt-0.5" fill="currentColor" /> {r.rating}</div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="sticky bottom-0 -mx-4 mt-6 border-t bg-white/95 px-4 py-3 backdrop-blur safe-bottom">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <span className="text-sm"><b>{selected.length}</b> selected</span>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => { updateUser(currentUser.id, { onboarded: true }); nav('/app'); }}>Skip</Button>
            <Button onClick={save} disabled={!selected.length} iconRight={ArrowRight}>Continue</Button>
          </div>
        </div>
      </div>

      <Modal open={scan} onClose={() => setScan(false)} title="Scan table QR" size="sm">
        {!scanned ? (
          <div className="py-4 text-center">
            <div className="relative mx-auto h-52 w-52 overflow-hidden rounded-2xl bg-ink">
              <div className="absolute inset-6 rounded-xl border-2 border-brand-500" />
              <div className="absolute inset-x-6 top-6 h-0.5 animate-[scan_1.6s_ease-in-out_infinite] bg-brand-400 shadow-[0_0_12px_#FF7A00]" />
              <QrCode size={90} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white/20" />
            </div>
            <p className="mt-3 text-sm text-muted">Point your camera at the QR on your table…</p>
          </div>
        ) : (
          <div className="py-4 text-center">
            <div className="text-5xl">☕</div>
            <h3 className="mt-2 text-lg font-bold">The Brew House · Table 7</h3>
            <p className="text-sm text-muted">Dine-in menu ready. Order from your seat, pay your way.</p>
            <Button className="mt-4 w-full" onClick={openScanned}>Open menu</Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
