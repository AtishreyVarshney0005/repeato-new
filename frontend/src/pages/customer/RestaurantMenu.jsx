import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Star, Clock, MapPin, Search, ShoppingBag, ChevronRight, Info, ArrowLeft, Ticket, ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Modal, QtyStepper, Toggle, VegMark, cx, EmptyState } from '../../components/ui/index.jsx';
import { getRestaurantImage, LoyaltyCard } from '../../components/RestaurantBits.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { unitPrice, isOnline } from '../../lib/pricing.js';
import { inr } from '../../lib/format.js';
import cafeImage from '../../../assets/story-sandwich.webp';
import grillImage from '../../../assets/story-grill.webp';
import saladImage from '../../../assets/story-salad.webp';
import pizzaImage from '../../../assets/story-pizza.webp';
import burgerImage from '../../../assets/story-burger.webp';

const menuItemImages = {
  'r2-m1': grillImage,
  'r2-m2': grillImage,
  'r2-m3': burgerImage,
  'r2-m4': saladImage,
  'r2-m5': cafeImage,
};

export default function RestaurantMenu() {
  const { id } = useParams();
  const { db, cart, addToCart, clearCart, currentUser, refreshActiveRestaurants, refreshRestaurantMenu } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  const r = db.restaurants.find((x) => x.id === id);
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [pending, setPending] = useState(null); // item waiting for "replace cart?" confirmation
  const [info, setInfo] = useState(false);
  const [menuLoading, setMenuLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setMenuLoading(true);
      const restaurantResult = await refreshActiveRestaurants();
      if (restaurantResult.error) {
        if (active) {
          toast(restaurantResult.error, 'error');
          setMenuLoading(false);
        }
        return;
      }
      if (!restaurantResult.restaurants.some((restaurant) => restaurant.id === id)) {
        if (active) setMenuLoading(false);
        return;
      }
      const menuResult = await refreshRestaurantMenu(id);
      if (active) {
        if (menuResult.error) toast(menuResult.error, 'error');
        setMenuLoading(false);
      }
    })();
    return () => { active = false; };
  }, [id, refreshActiveRestaurants, refreshRestaurantMenu, toast]);

  const items = useMemo(() => db.menuItems.filter((m) => m.restaurantId === id), [db.menuItems, id]);
  if (!r || r.status !== 'active' || (currentUser?.apiManaged && !r.apiManaged)) {
    return <EmptyState title="Restaurant unavailable" body="This place isn't taking orders right now." action={<Link to="/app/explore"><Button>Explore restaurants</Button></Link>} />;
  }

  const s = r.settings;
  const mode = 'takeaway';
  const categories = ['All', ...Array.from(new Set(items.map((i) => i.category)))];
  const shown = items.filter((i) => (cat === 'All' || i.category === cat) && (!vegOnly || i.veg) && i.name.toLowerCase().includes(q.toLowerCase()));
  const grouped = shown.reduce((acc, i) => { (acc[i.category] = acc[i.category] || []).push(i); return acc; }, {});
  const sameRestaurant = cart.restaurantId === r.id;
  const count = sameRestaurant ? Object.values(cart.items).reduce((a, b) => a + b, 0) : 0;
  const subtotal = sameRestaurant ? Object.entries(cart.items).reduce((a, [iid, qty]) => { const it = items.find((m) => m.id === iid); return a + (it ? unitPrice(it, r, mode) * qty : 0); }, 0) : 0;
  const offers = db.coupons.filter((c) => {
    const restaurantIds = c.restaurantIds || [];
    const restaurantEligible = restaurantIds.length
      ? restaurantIds.includes(r.id)
      : (!c.restaurantId || c.restaurantId === r.id);
    return restaurantEligible && c.active && c.visibleToCustomers !== false
      && (!c.startsAt || c.startsAt <= Date.now()) && (c.expiresAt == null || c.expiresAt > Date.now())
      && (c.maxTotalUses == null || c.usageCount < c.maxTotalUses)
      && (c.maxUsesPerCustomer == null || c.usageCountForCustomer < c.maxUsesPerCustomer)
      && (!c.userId || c.userId === currentUser.id)
      && (c.targetAudience !== 'selected' || c.customerIds?.includes(currentUser.id) || c.userId === currentUser.id)
      && !c.usedBy?.includes(currentUser.id);
  });

  const change = (item, delta) => {
    if (cart.restaurantId && cart.restaurantId !== r.id && delta > 0) return setPending(item);
    addToCart(item, delta);
  };

  return (
    <div className="min-h-screen pb-20 md:pb-8">
      <div className="mx-auto w-full max-w-none pb-8 pt-5 sm:pt-6">
        <button onClick={() => nav(-1)} className="mb-3 flex items-center gap-1 text-sm font-semibold text-muted md:hidden"><ArrowLeft size={16} /> Back</button>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(300px,.85fr)]">
        <div className="min-w-0">
          <section className="relative isolate min-h-[220px] overflow-hidden rounded-[24px] border border-orange-100 bg-gradient-to-br from-[#fffaf6] via-[#fff3e5] to-[#ffd9b1] shadow-[0_12px_30px_rgba(154,79,24,0.12)] sm:min-h-[240px]">
            {getRestaurantImage(r) && <img src={getRestaurantImage(r)} alt="" className="pointer-events-none absolute inset-y-0 right-0 h-full w-[58%] object-cover object-center opacity-80 mix-blend-multiply sm:w-[55%]" />}
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#fff8f1] via-[#fff8f1]/90 to-[#fff3e5]/15" />
            <div className="relative z-10 flex min-h-[220px] items-center p-5 sm:min-h-[240px] sm:p-7">
              <div className="max-w-[72%] sm:max-w-[62%]">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200/80 bg-white/70 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-brand-700 backdrop-blur">
                  <ShoppingBag size={12} /> Restaurant menu
                </span>
                <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-[#171513] sm:text-4xl">
                  Your Delicious <span className="text-brand-500">{r.name}</span>
                </h1>
                <p className="mt-1 text-xs font-medium text-gray-700 sm:text-sm">Track and enjoy your food journey with Repeato</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-gray-700 sm:text-xs">
                  <span className="inline-flex items-center gap-1"><MapPin size={13} />{r.area}</span>
                  <span className="inline-flex items-center gap-1"><Clock size={13} />{r.eta}</span>
                  <span>{inr(r.costForTwo, { decimals: 0 })} for two</span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1 text-xs font-bold text-emerald-700 shadow-sm"><Star size={13} fill="currentColor" />{r.rating} <span className="font-medium text-gray-500">({r.ratingCount}+)</span></span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1 text-xs font-semibold text-brand-700 shadow-sm"><ShoppingBag size={13} /> Takeaway</span>
                  <button onClick={() => setInfo(true)} className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1 text-xs font-semibold text-brand-700 shadow-sm"><Info size={13} /> Charges</button>
                </div>
                {isOnline(mode) && s.online.priceMarkupPct > 0 && <p className="mt-2 text-[10px] text-gray-600">Takeaway prices include packaging &amp; handling.</p>}
              </div>
            </div>
          </section>

          {offers.length > 0 && (
            <div className="mt-4 flex gap-3 overflow-x-auto scrollbar-none">
              {offers.map((c) => (
                <div key={c.id} className="flex w-60 shrink-0 items-center gap-3 rounded-xl border border-brand-200 bg-white p-3">
                  <Ticket className="shrink-0 text-brand-500" size={22} />
                  <div className="min-w-0"><div className="truncate text-sm font-bold">{c.title}</div><div className="text-xs text-muted">Use <b>{c.code}</b>{c.minOrder ? ` · above ₹${c.minOrder}` : ''}</div></div>
                </div>
              ))}
            </div>
          )}

          <div className="sticky top-16 z-20 mt-4 bg-[#fff9f3]/95 pb-2 pt-2 backdrop-blur">
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input className="input h-11 rounded-full border-white bg-white/95 pl-9 shadow-sm" placeholder="Search menu, restaurant or dish..." value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <label className="flex shrink-0 items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold shadow-sm"><Toggle checked={vegOnly} onChange={setVegOnly} label="Veg only" /> Veg</label>
            </div>
            <div className="mt-2 flex gap-2 overflow-x-auto scrollbar-none">
              {categories.map((c) => (
                <button key={c} onClick={() => setCat(c)} className={cx('shrink-0 rounded-full px-4 py-2 text-xs font-semibold shadow-sm transition', cat === c ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white' : 'border border-white/80 bg-white/85 text-gray-700 hover:bg-white')}>{c}</button>
              ))}
            </div>
          </div>

          <div className="relative isolate mt-2 overflow-hidden rounded-[26px] border border-orange-100/80 shadow-[0_10px_30px_rgba(74,49,28,0.08)]">
            {getRestaurantImage(r) && <img src={getRestaurantImage(r)} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-40" />}
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-[#fffaf6]/75 via-[#fff8f1]/70 to-[#ffedd9]/75 backdrop-blur-[1px]" />
            <div className="relative z-10 space-y-6 p-3 sm:p-5">
              {menuLoading && !items.length ? (
                <div className="flex min-h-40 items-center justify-center gap-3 text-sm font-medium text-gray-600" role="status">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
                  Loading the latest menu…
                </div>
              ) : Object.entries(grouped).map(([category, list]) => (
                <section key={category}>
                  <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold text-[#171513]">
                    <span className="h-5 w-1 rounded-full bg-brand-500" />
                    {category} <span className="font-medium text-muted">({list.length})</span>
                  </h2>
                  <div className="space-y-3">
                    {list.map((it) => {
                      const qty = sameRestaurant ? cart.items[it.id] || 0 : 0;
                      const p = unitPrice(it, r, mode);
                      const itemImage = it.image || menuItemImages[it.id];
                      return (
                        <article key={it.id} className={cx('flex min-w-0 items-center gap-3 rounded-[20px] border border-orange-100/70 bg-white/95 p-3 shadow-[0_6px_20px_rgba(74,49,28,0.07)] backdrop-blur-sm sm:gap-4 sm:p-3.5', !it.available && 'opacity-50')}>
                          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-orange-50 to-amber-100 sm:h-28 sm:w-40">
                            {itemImage
                              ? <img src={itemImage} alt={it.name} className="h-full w-full object-cover" />
                              : <span className="grid h-full w-full place-items-center text-4xl">{it.emoji}</span>}
                            <span className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <VegMark veg={it.veg} />
                              {it.bestseller && <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-brand-700">Bestseller</span>}
                            </div>
                            <h3 className="mt-1 truncate text-sm font-extrabold text-[#171513] sm:text-base">{it.name}</h3>
                            <div className="text-sm font-bold">{inr(p)} {p !== it.price && <span className="ml-1 text-[10px] font-medium text-muted line-through sm:text-xs">{inr(it.price)} base</span>}</div>
                            <p className="mt-1 line-clamp-2 text-[11px] text-muted sm:text-xs">{it.desc}</p>
                          </div>
                          <div className="flex shrink-0 flex-col items-center gap-2">
                            {it.available ? <QtyStepper qty={qty} onChange={(d) => change(it, d)} size="sm" /> : <span className="text-[10px] font-semibold text-red-600">Sold out</span>}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
              {!menuLoading && !shown.length && (
                <EmptyState
                  icon={Search}
                  title={items.length ? 'Nothing found' : 'Menu not available yet'}
                  body={items.length ? 'Try another category or search.' : 'This restaurant has not added any menu items yet. Please check back soon.'}
                />
              )}
            </div>
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <LoyaltyCard restaurant={r} />
          <div className="rounded-2xl border border-orange-100/80 bg-white p-4 shadow-[0_8px_24px_rgba(74,49,28,0.07)]">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-orange-50 text-brand-500"><ShoppingBag size={21} /></span>
              <div>
                <h3 className="font-extrabold text-[#171513]">Your order</h3>
                <p className="text-xs text-muted">{count ? `${count} item${count === 1 ? '' : 's'} added` : 'Ready when you are'}</p>
              </div>
            </div>
            {count ? (
              <>
                <div className="mt-3 space-y-2 border-t border-orange-100 pt-3">
                  {Object.entries(cart.items).map(([iid, qty]) => {
                    const it = items.find((m) => m.id === iid);
                    if (!it) return null;
                    return <div key={iid} className="flex items-center justify-between gap-2 text-sm"><span className="truncate">{qty}× {it.name}</span><span className="font-semibold">{inr(unitPrice(it, r, mode) * qty)}</span></div>;
                  })}
                </div>
                <div className="mt-3 flex justify-between border-t border-orange-100 pt-3 font-bold"><span>Subtotal</span><span>{inr(subtotal)}</span></div>
                <Link to="/app/cart"><Button className="mt-3 w-full" iconRight={ChevronRight}>Review & pay</Button></Link>
              </>
            ) : (
              <p className="mt-3 border-t border-orange-100 pt-3 text-sm text-gray-600">Add items to get started. Every ₹100 earns <b className="text-brand-600">{s.loyalty.coinsPer100} coins</b> here.</p>
            )}
          </div>
          <Link to="/app/explore" className="group relative block min-h-[190px] overflow-hidden rounded-[22px] border border-orange-100 bg-gradient-to-br from-orange-100 to-amber-50 p-5 shadow-[0_8px_24px_rgba(74,49,28,0.08)]">
            <img src={cafeImage} alt="" className="absolute inset-y-0 right-0 h-full w-[58%] object-cover object-center opacity-75 mix-blend-multiply transition duration-300 group-hover:scale-105" />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#fff2df] via-[#fff2df]/90 to-transparent" />
            <div className="relative z-10 max-w-[72%]">
              <p className="font-serif text-2xl font-semibold italic leading-tight text-[#432518]">Good Food<br />Good Mood <span className="text-brand-500">♡</span></p>
              <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-2 text-xs font-bold text-white shadow-md shadow-orange-500/20">
                Explore More <ArrowRight size={15} />
              </span>
            </div>
          </Link>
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
            ['Takeaway price markup', `${s.online.priceMarkupPct}%`],
            ['Packaging', inr(s.online.packagingFee)],
            ['Minimum order', inr(s.online.minOrder)],
            ['Platform fee', inr(db.platform.platformFee)],
            ['GSTIN', s.gstin || '—'],
          ].map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}
        </dl>
      </Modal>
      </div>
    </div>
  );
}
