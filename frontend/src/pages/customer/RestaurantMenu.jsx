import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Star, Clock, MapPin, Search, Armchair, Bike, ShoppingBag, ChevronRight, Info, Flame, ArrowLeft, Ticket } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Modal, QtyStepper, Segmented, Toggle, VegMark, cx, EmptyState } from '../../components/ui/index.jsx';
import { Cover, LoyaltyCard } from '../../components/RestaurantBits.jsx';
import { unitPrice, isOnline } from '../../lib/pricing.js';
import { inr } from '../../lib/format.js';

export default function RestaurantMenu() {
  const { id } = useParams();
  const { db, cart, addToCart, setCart, clearCart, currentUser } = useStore();
  const nav = useNavigate();
  const r = db.restaurants.find((x) => x.id === id);
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [pending, setPending] = useState(null); // item waiting for "replace cart?" confirmation
  const [info, setInfo] = useState(false);

  const items = useMemo(() => db.menuItems.filter((m) => m.restaurantId === id), [db.menuItems, id]);
  if (!r || r.status !== 'active') return <EmptyState title="Restaurant unavailable" body="This place isn't taking orders right now." action={<Link to="/app"><Button>Go home</Button></Link>} />;

  const s = r.settings;
  const modeOptions = [
    { value: 'dine-in', label: 'Dine-in', icon: Armchair, disabled: !s.modes.dineIn },
    { value: 'delivery', label: 'Delivery', icon: Bike, disabled: !s.modes.delivery },
    { value: 'takeaway', label: 'Takeaway', icon: ShoppingBag, disabled: !s.modes.takeaway },
  ];
  const mode = cart.mode || 'dine-in';
  const categories = ['All', ...Array.from(new Set(items.map((i) => i.category)))];
  const shown = items.filter((i) => (cat === 'All' || i.category === cat) && (!vegOnly || i.veg) && i.name.toLowerCase().includes(q.toLowerCase()));
  const grouped = shown.reduce((acc, i) => { (acc[i.category] = acc[i.category] || []).push(i); return acc; }, {});
  const sameRestaurant = cart.restaurantId === r.id;
  const count = sameRestaurant ? Object.values(cart.items).reduce((a, b) => a + b, 0) : 0;
  const subtotal = sameRestaurant ? Object.entries(cart.items).reduce((a, [iid, qty]) => { const it = items.find((m) => m.id === iid); return a + (it ? unitPrice(it, r, mode) * qty : 0); }, 0) : 0;
  const offers = db.coupons.filter((c) => c.restaurantId === r.id && c.active && c.expiresAt > Date.now() && (!c.userId || c.userId === currentUser.id) && !c.usedBy.includes(currentUser.id));

  const change = (item, delta) => {
    if (cart.restaurantId && cart.restaurantId !== r.id && delta > 0) return setPending(item);
    addToCart(item, delta);
  };

  return (
    <div className="pb-20 md:pb-0">
      <button onClick={() => nav(-1)} className="mb-3 flex items-center gap-1 text-sm font-semibold text-muted md:hidden"><ArrowLeft size={16} /> Back</button>
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <div className="card overflow-hidden">
            <Cover restaurant={r} className="h-36 sm:h-44" big />
            <div className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight">{r.name}</h1>
                  <p className="text-sm text-muted">{r.cuisine}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                    <span className="flex items-center gap-1"><MapPin size={13} />{r.area}</span>
                    <span className="flex items-center gap-1"><Clock size={13} />{r.eta}</span>
                    <span>{inr(r.costForTwo, { decimals: 0 })} for two</span>
                  </div>
                </div>
                <div className="text-center">
                  <span className="flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-sm font-bold text-white"><Star size={13} fill="currentColor" />{r.rating}</span>
                  <span className="text-[10px] text-muted">{r.ratingCount}+ ratings</span>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Segmented options={modeOptions} value={mode} onChange={(v) => setCart({ mode: v })} />
                {mode === 'dine-in' && (
                  <label className="flex items-center gap-2 text-sm">
                    <span className="text-muted">Table</span>
                    <select className="input h-9 w-20 py-1" value={cart.table || ''} onChange={(e) => setCart({ table: e.target.value })}>
                      <option value="">–</option>
                      {Array.from({ length: s.dineIn.tables }).map((_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
                    </select>
                  </label>
                )}
                <button onClick={() => setInfo(true)} className="flex items-center gap-1 text-xs font-semibold text-brand-600"><Info size={14} />Charges</button>
              </div>
              {isOnline(mode) && s.online.priceMarkupPct > 0 && <p className="mt-2 text-xs text-muted">Online menu prices include packaging & handling. Dine-in for the lowest prices.</p>}
            </div>
          </div>

          {offers.length > 0 && (
            <div className="-mx-4 mt-4 flex gap-3 overflow-x-auto px-4 scrollbar-none">
              {offers.map((c) => (
                <div key={c.id} className="flex w-60 shrink-0 items-center gap-3 rounded-xl border border-brand-200 bg-white p-3">
                  <Ticket className="shrink-0 text-brand-500" size={22} />
                  <div className="min-w-0"><div className="truncate text-sm font-bold">{c.title}</div><div className="text-xs text-muted">Use <b>{c.code}</b>{c.minOrder ? ` · above ₹${c.minOrder}` : ''}</div></div>
                </div>
              ))}
            </div>
          )}

          <div className="sticky top-16 z-20 -mx-4 mt-4 bg-canvas/95 px-4 pb-2 pt-2 backdrop-blur">
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input className="input h-10 pl-9" placeholder="Search menu" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold"><Toggle checked={vegOnly} onChange={setVegOnly} label="Veg only" /> Veg</label>
            </div>
            <div className="mt-2 flex gap-2 overflow-x-auto scrollbar-none">
              {categories.map((c) => (
                <button key={c} onClick={() => setCat(c)} className={cx('shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold', cat === c ? 'bg-brand-500 text-white' : 'border bg-white text-gray-600')}>{c}</button>
              ))}
            </div>
          </div>

          <div className="mt-2 space-y-6">
            {Object.entries(grouped).map(([category, list]) => (
              <section key={category}>
                <h2 className="mb-2 text-base font-bold">{category} <span className="text-muted font-medium">({list.length})</span></h2>
                <div className="card divide-y">
                  {list.map((it) => {
                    const qty = sameRestaurant ? cart.items[it.id] || 0 : 0;
                    const p = unitPrice(it, r, mode);
                    return (
                      <div key={it.id} className={cx('flex gap-3 p-4', !it.available && 'opacity-50')}>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2"><VegMark veg={it.veg} />{it.bestseller && <span className="chip bg-brand-50 px-1.5 py-0 text-[10px] text-brand-700"><Flame size={10} />Bestseller</span>}</div>
                          <h3 className="mt-1 font-semibold">{it.name}</h3>
                          <div className="text-sm font-bold">{inr(p)} {p !== it.price && <span className="ml-1 text-xs font-medium text-muted line-through">{inr(it.price)} dine-in</span>}</div>
                          <p className="mt-1 line-clamp-2 text-xs text-muted">{it.desc}</p>
                        </div>
                        <div className="flex flex-col items-center gap-2">
                          {it.image
                            ? <img src={it.image} alt={it.name} className="h-20 w-20 rounded-2xl object-cover" />
                            : <span className="grid h-20 w-20 place-items-center rounded-2xl bg-canvas text-4xl">{it.emoji}</span>}
                          {it.available ? <div className="-mt-6"><QtyStepper qty={qty} onChange={(d) => change(it, d)} /></div> : <span className="text-[11px] font-semibold text-red-600">Sold out</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
            {!shown.length && <EmptyState icon={Search} title="Nothing found" body="Try another category or search." />}
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <LoyaltyCard restaurant={r} />
          <div className="card hidden p-4 lg:block">
            <h3 className="font-bold">Your order</h3>
            {count ? (
              <>
                <div className="mt-3 space-y-2">
                  {Object.entries(cart.items).map(([iid, qty]) => {
                    const it = items.find((m) => m.id === iid);
                    if (!it) return null;
                    return <div key={iid} className="flex items-center justify-between gap-2 text-sm"><span className="truncate">{qty}× {it.name}</span><span className="font-semibold">{inr(unitPrice(it, r, mode) * qty)}</span></div>;
                  })}
                </div>
                <div className="mt-3 flex justify-between border-t pt-3 font-bold"><span>Subtotal</span><span>{inr(subtotal)}</span></div>
                <Link to="/app/cart"><Button className="mt-3 w-full" iconRight={ChevronRight}>Review & pay</Button></Link>
              </>
            ) : <p className="mt-2 text-sm text-muted">Add items to get started. Every ₹100 earns {s.loyalty.coinsPer100} coins here.</p>}
          </div>
        </aside>
      </div>

      {count > 0 && (
        <Link to="/app/cart" className="fixed inset-x-3 bottom-[76px] z-30 flex items-center justify-between rounded-2xl bg-brand-500 px-4 py-3 text-white shadow-xl shadow-brand-500/40 lg:hidden">
          <div><div className="text-xs opacity-90">{count} item{count > 1 ? 's' : ''} · {mode}</div><div className="font-extrabold">{inr(subtotal)}</div></div>
          <span className="flex items-center gap-1 font-bold">View cart <ChevronRight size={18} /></span>
        </Link>
      )}

      <Modal open={!!pending} onClose={() => setPending(null)} title="Start a new order?" size="sm"
        footer={<><Button variant="outline" onClick={() => setPending(null)}>Keep current</Button><Button onClick={() => { clearCart(); addToCart(pending, 1); setPending(null); }}>Start new</Button></>}>
        <p className="text-sm text-muted">Your cart has items from <b>{db.restaurants.find((x) => x.id === cart.restaurantId)?.name}</b>. Adding this will clear it.</p>
      </Modal>

      <Modal open={info} onClose={() => setInfo(false)} title={`Charges at ${r.name}`} size="sm">
        <dl className="space-y-2 text-sm">
          {[
            ['GST', `${s.gstRate}% (CGST ${s.gstRate / 2}% + SGST ${s.gstRate / 2}%)`],
            ['Dine-in service charge', `${s.dineIn.serviceChargePct}%`],
            ['Online price markup', `${s.online.priceMarkupPct}%`],
            ['Packaging (online)', inr(s.online.packagingFee)],
            ['Delivery fee', `${inr(s.online.deliveryFee)} · free above ${inr(s.online.freeDeliveryAbove)}`],
            ['Min. online order', inr(s.online.minOrder)],
            ['Platform fee (online)', inr(db.platform.platformFee)],
            ['GSTIN', s.gstin || '—'],
          ].map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}
        </dl>
      </Modal>
    </div>
  );
}
