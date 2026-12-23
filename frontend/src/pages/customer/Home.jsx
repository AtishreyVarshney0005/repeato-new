import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Wallet, Coins, Ticket, ChevronRight, ShoppingBag, Plus, RotateCcw, Search, MapPin, Gift, ArrowRight, History, Clock3 } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, SectionTitle, StatusBadge } from '../../components/ui/index.jsx';
import { Cover, RestaurantCard } from '../../components/RestaurantBits.jsx';
import { inr, timeAgo, MODE_LABEL } from '../../lib/format.js';
import { useReorder } from './useReorder.js';
import { useToast } from '../../components/ui/Toast.jsx';
import homeHeroImage from '../../../assets/story-salad.webp';
import activeOrdersBackground from '../../../assets/story-grill.webp';
import restaurantsBackground from '../../../assets/story-burger.webp';
import exploreBackground from '../../../assets/For_restraunt_bg.webp';
import rewardsBackground from '../../../assets/story-pizza.webp';
import reorderBackground from '../../../assets/story-sandwich.webp';

const foodSectionStyle = (image) => ({
  backgroundImage: `linear-gradient(rgba(255, 251, 246, 0.86), rgba(255, 251, 246, 0.86)), url(${image})`,
  backgroundPosition: 'center',
  backgroundSize: 'cover',
});

export default function CustomerHome() {
  const { currentUser, db, refreshActiveRestaurants } = useStore();
  const toast = useToast();
  const reorder = useReorder();

  useEffect(() => {
    let active = true;
    refreshActiveRestaurants().then((result) => {
      if (active && result.error) toast(result.error, 'error');
    });
    return () => { active = false; };
  }, [refreshActiveRestaurants, toast]);

  const mine = db.restaurants.filter((r) => currentUser.myRestaurants?.includes(r.id) && r.status === 'active');
  const activeRestaurantCount = db.restaurants.filter((r) => (
    r.status === 'active' && (!currentUser?.apiManaged || r.apiManaged)
  )).length;
  const myOrders = db.orders.filter((o) => o.userId === currentUser.id);
  const active = myOrders
    .filter((o) => !['completed', 'cancelled'].includes(o.status))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const recent = myOrders
    .filter((o) => o.status === 'completed')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 3);
  const totalCoins = Object.values(db.loyalty).filter((l) => l.userId === currentUser.id).reduce((a, l) => a + l.coins, 0);
  const myCoupons = db.coupons.filter((c) => c.active
    && c.visibleToCustomers !== false
    && (!c.startsAt || c.startsAt <= Date.now())
    && (c.expiresAt == null || c.expiresAt > Date.now())
    && (c.maxTotalUses == null || c.usageCount < c.maxTotalUses)
    && (c.maxUsesPerCustomer == null || c.usageCountForCustomer < c.maxUsesPerCustomer)
    && !c.usedBy?.includes(currentUser.id)
    && (!c.userId || c.userId === currentUser.id)
    && (c.targetAudience !== 'selected' || c.customerIds?.includes(currentUser.id) || c.userId === currentUser.id));
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="relative isolate min-h-screen overflow-hidden pb-8">
      <section data-parallax-section className="relative isolate overflow-hidden bg-gradient-to-br from-[#fffaf6] via-[#fff6ed] to-[#ffeddc]">
        <img aria-hidden="true" data-food-parallax src={homeHeroImage} alt="" className="pointer-events-none absolute inset-y-0 right-0 h-full w-[52%] object-cover object-center opacity-40 mix-blend-multiply md:w-[44%] md:opacity-65" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#fff9f3] via-[#fff8f1]/90 to-[#fff3e5]/65 md:via-[#fff8f1]/70 md:to-[#fff3e5]/15" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-32 h-72 w-72 rounded-full bg-orange-300/30 blur-3xl" />
        <span aria-hidden="true" data-floating-food className="pointer-events-none absolute right-[37%] top-12 hidden text-3xl opacity-30 sm:block">🍊</span>
        <span aria-hidden="true" data-floating-food className="pointer-events-none absolute bottom-12 right-[18%] hidden text-2xl opacity-35 md:block">🥐</span>

        <div className="relative z-10 mx-auto w-full max-w-none px-4 pb-6 pt-6 sm:pb-7 sm:pt-8">
          <div className="flex min-h-[100px] items-center justify-between gap-4 sm:min-h-[110px]">
            <div data-scroll-reveal className="relative z-10 min-w-0">
              <p className="text-sm font-medium text-gray-700 sm:text-base">{greet},</p>
              <h1 className="mt-0.5 text-3xl font-extrabold tracking-tight text-[#171513] sm:text-4xl">{currentUser.name.split(' ')[0]} <span aria-hidden="true">👋</span></h1>
              <p className="mt-1 text-sm text-gray-600 sm:text-base">Craving something from your favourite spots?</p>
            </div>
            <div className="hidden shrink-0 text-right md:block">
              <p className="font-serif text-3xl font-semibold italic leading-[1.05] text-[#171513] lg:text-4xl">Good Food<br />Good Mood <span className="text-brand-500">♡</span></p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 min-[520px]:grid-cols-3 sm:gap-4" data-stagger-cards>
            {[
              [Wallet, 'Wallet', inr(currentUser.wallet), '/app/rewards'],
              [Coins, 'Coins', totalCoins, '/app/rewards'],
              [Ticket, 'Coupons', myCoupons.length, '/app/rewards'],
            ].map(([Icon, label, value, to]) => (
              <Link
                key={label}
                to={to}
                className="group grid min-w-0 grid-cols-[2rem_minmax(0,1fr)] items-center gap-2 rounded-2xl border border-orange-100/80 bg-white/90 p-2.5 shadow-[0_8px_24px_rgba(114,65,28,0.08)] backdrop-blur transition hover:-translate-y-0.5 hover:shadow-md last:col-span-2 min-[520px]:grid-cols-[2.25rem_minmax(0,1fr)_1.5rem] min-[520px]:last:col-span-1 sm:gap-3 sm:p-3.5"
              >
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-orange-50 text-brand-500 sm:h-10 sm:w-10"><Icon size={19} /></span>
                <span className="min-w-0">
                  <span data-count-up={label === 'Coins' ? value : undefined} className="block truncate text-base font-extrabold leading-tight text-[#171513] sm:text-lg">{value}</span>
                  <span className="block truncate text-xs text-gray-500">{label}</span>
                </span>
                <span className="hidden h-6 w-6 place-items-center rounded-full bg-orange-50 text-brand-500 transition group-hover:translate-x-0.5 min-[520px]:grid"><ChevronRight size={17} /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="relative mx-auto w-full max-w-none space-y-6 px-4 pb-8 pt-6 sm:space-y-7 sm:pt-7">
        <section
          className="rounded-3xl border border-orange-100/80 p-3 sm:p-4"
          style={foodSectionStyle(activeOrdersBackground)}
        >
          <div data-scroll-reveal className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold tracking-tight">Your recent orders</h2>
              <p className="text-xs text-gray-500">Track your latest orders at a glance</p>
            </div>
            <Link to="/app/orders" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600">
              View all <ArrowRight size={16} />
            </Link>
          </div>
          {active.length ? (
            <div className="space-y-3" data-stagger-cards>
              {active.slice(0, 3).map((order) => {
                const restaurant = db.restaurants.find((item) => item.id === order.restaurantId);
                return (
                  <Card key={order.id} className="grid min-w-0 grid-cols-[76px_minmax(0,1fr)] items-center gap-3 rounded-3xl border border-orange-100/80 bg-white/95 p-3 shadow-[0_8px_24px_rgba(74,49,28,0.07)] transition hover:-translate-y-0.5 hover:shadow-md sm:grid-cols-[160px_minmax(0,1fr)_auto_auto] sm:gap-4 sm:p-4">
                    <span className="relative h-[76px] w-[76px] overflow-hidden rounded-2xl bg-orange-50 sm:h-[88px] sm:w-40">
                      {restaurant
                        ? <Cover restaurant={restaurant} className="h-full w-full" />
                        : <span className="absolute inset-0 grid place-items-center text-4xl" aria-hidden="true">🍽️</span>}
                    </span>
                    <span className="min-w-0">
                      <span className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-extrabold text-[#171513] sm:text-base">
                          {restaurant?.name || order.restaurantName} - {MODE_LABEL[order.mode]}
                        </span>
                        <StatusBadge status={order.status} />
                      </span>
                      <span className="mt-1 block truncate text-xs text-gray-500">#{order.id} · {timeAgo(order.createdAt)}</span>
                      <span className="mt-1 block truncate text-xs text-gray-600 sm:text-sm">
                        {order.items.slice(0, 3).map((item) => `${item.emoji || '🍽️'} ${item.qty}× ${item.name}`).join(', ')}
                      </span>
                    </span>
                    <span className="col-start-2 flex min-w-0 items-center justify-between gap-3 border-t border-orange-100 pt-2 sm:col-start-auto sm:flex-col sm:items-center sm:justify-center sm:border-y-0 sm:border-l sm:px-4 sm:py-1">
                      <span className="shrink-0 text-sm font-extrabold text-[#171513]">{inr(order.bill.total)}</span>
                      <span className="shrink-0 text-[11px] text-gray-600 sm:text-xs">Cash on Pickup</span>
                    </span>
                    <Link
                      to={`/app/orders/${order.id}`}
                      className="col-start-2 inline-flex h-9 items-center justify-center gap-2 justify-self-end rounded-full border border-orange-300 bg-white px-3 text-xs font-bold text-brand-600 transition hover:bg-orange-50 sm:col-start-auto sm:h-11 sm:px-4 sm:text-sm"
                    >
                      View Details <ArrowRight size={16} />
                    </Link>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-4 rounded-3xl border border-orange-100/80 bg-white/90 p-4 shadow-[0_8px_24px_rgba(74,49,28,0.06)]">
              <span className="flex min-w-0 items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-orange-50 text-brand-500"><ShoppingBag size={21} /></span>
                <span className="min-w-0">
                  <span className="block font-bold text-[#171513]">No active orders yet</span>
                  <span className="block truncate text-xs text-gray-500">Your latest orders will appear here.</span>
                </span>
              </span>
              <Link to="/app/explore" className="shrink-0 text-sm font-semibold text-brand-600">Explore</Link>
            </div>
          )}
        </section>

        <section
          className="rounded-3xl border border-orange-100/80 p-3 sm:p-4"
          style={foodSectionStyle(restaurantsBackground)}
        >
          <div data-scroll-reveal className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold tracking-tight">Your cafes &amp; restaurants</h2>
            <Link to="/app/select-cafes" className="flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold text-brand-600"><Plus size={16} /> Add cafes</Link>
          </div>
          {mine.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" data-stagger-cards>{mine.map((r) => <RestaurantCard key={r.id} restaurant={r} />)}</div>
          ) : (
            <div className="relative isolate flex min-h-[220px] flex-col items-center justify-center overflow-hidden rounded-[24px] border border-orange-200/80 bg-white/90 px-5 py-7 text-center shadow-[0_12px_30px_rgba(154,79,24,0.08)] sm:min-h-[230px]">
              <div aria-hidden="true" className="absolute -left-12 -top-10 h-40 w-40 rounded-full bg-orange-100/70" />
              <div aria-hidden="true" className="absolute -bottom-24 -right-10 h-56 w-56 rounded-full bg-orange-50" />
              <div className="relative">
                <span className="mb-2 inline-flex items-center gap-1 text-5xl" aria-hidden="true">🏪<MapPin className="-ml-2 -mt-8 h-7 w-7 fill-brand-500 text-white" /></span>
                <h3 className="text-lg font-extrabold tracking-tight text-[#171513]">Pick the places you visit</h3>
                <p className="mx-auto mt-1 max-w-md text-sm leading-5 text-gray-600">Select cafes &amp; restaurants you&apos;ve been to and start earning rewards there.</p>
                <Link to="/app/select-cafes" className="mt-3 inline-flex">
                  <Button className="rounded-full !px-5 shadow-lg shadow-orange-500/20" icon={Search}>Select cafes</Button>
                </Link>
              </div>
            </div>
          )}
        </section>

        <Link
          to="/app/explore"
          className="group relative flex min-h-[92px] flex-col items-start justify-between gap-4 overflow-hidden rounded-2xl p-4 text-white shadow-[0_12px_30px_rgba(234,88,12,0.2)] sm:min-h-[86px] sm:flex-row sm:items-center sm:px-6"
          style={{ backgroundImage: `linear-gradient(90deg, rgba(234, 88, 12, 0.96), rgba(249, 115, 22, 0.88), rgba(245, 158, 11, 0.78)), url(${exploreBackground})`, backgroundPosition: 'center', backgroundSize: 'cover' }}
        >
          <span aria-hidden="true" className="pointer-events-none absolute -right-5 -top-12 h-36 w-60 rounded-full border-[18px] border-white/10" />
          <span className="relative flex min-w-0 items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/20 text-3xl shadow-inner"><Gift size={28} /></span>
            <span className="min-w-0">
              <span className="block text-base font-extrabold sm:text-lg">Discover new places nearby</span>
              <span className="block truncate text-xs text-white/90 sm:text-sm">{activeRestaurantCount} cafes &amp; restaurants on Repeato</span>
            </span>
          </span>
          <span className="relative inline-flex shrink-0 items-center gap-2 self-end rounded-full bg-white px-4 py-2 text-sm font-bold text-brand-600 shadow-sm transition group-hover:translate-x-0.5 sm:self-auto">
            Explore nearby <ArrowRight size={17} />
          </span>
        </Link>

        {myCoupons.length > 0 && (
          <section
            className="rounded-3xl border border-orange-100/80 p-3 sm:p-4"
            style={foodSectionStyle(rewardsBackground)}
          >
            <div data-scroll-reveal><SectionTitle action={<Link to="/app/rewards" className="text-sm font-semibold text-brand-600">View all</Link>}>Rewards waiting for you</SectionTitle></div>
            <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 scrollbar-none" data-stagger-cards>
              {myCoupons.slice(0, 6).map((c) => {
                const r = db.restaurants.find((x) => x.id === c.restaurantId);
                return (
                  <div key={c.id} className="relative w-64 shrink-0 overflow-hidden rounded-2xl border border-brand-200 bg-gradient-to-br from-brand-50 to-white p-4">
                    <div className="text-xs font-semibold text-brand-700">{r ? r.name : 'All restaurants'}{c.userId && ' · Just for you'}</div>
                    <div className="mt-1 font-bold">{c.title}</div>
                    <div className="mt-3 flex items-center justify-between">
                      <code className="rounded-md border border-dashed border-brand-400 px-2 py-0.5 text-xs font-bold text-brand-700">{c.code}</code>
                      {r && <Link to={`/app/r/${r.id}`} className="text-xs font-semibold text-brand-600">Use →</Link>}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {recent.length > 0 && (
          <section
            className="rounded-3xl border border-orange-100/80 p-3 sm:p-4"
            style={foodSectionStyle(reorderBackground)}
          >
            <div data-scroll-reveal className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-[#171513]">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-orange-50 text-brand-500"><History size={20} /></span>
                Order Again
              </h2>
              <Link to="/app/orders" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600">
                View Order History <ArrowRight size={16} />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" data-stagger-cards>
              {recent.map((o) => {
                const r = db.restaurants.find((x) => x.id === o.restaurantId);
                const firstItem = o.items[0];
                const itemCount = o.items.reduce((count, item) => count + item.qty, 0);
                return (
                  <Card key={o.id} className="flex min-w-0 items-center gap-3 rounded-2xl border border-orange-100/80 bg-white/95 p-3 shadow-[0_8px_24px_rgba(74,49,28,0.07)] transition hover:-translate-y-0.5 hover:shadow-md sm:gap-3.5 sm:p-3.5">
                    <span className="relative grid h-[76px] w-[82px] shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-orange-100 to-amber-100 sm:h-[84px] sm:w-[92px]">
                      {r
                        ? <Cover restaurant={r} className="h-full w-full" />
                        : <span className="absolute inset-0 grid place-items-center text-4xl" aria-hidden="true">🍽️</span>}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col self-stretch">
                      <span className="flex min-w-0 items-start justify-between gap-2">
                        <span className="truncate text-sm font-extrabold text-[#171513] sm:text-base">{r?.name || o.restaurantName}</span>
                        <span className="shrink-0 text-sm font-extrabold text-[#171513]">{inr(o.bill.total)}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-gray-600">
                        {itemCount} {itemCount === 1 ? 'item' : 'items'}{firstItem ? ` · ${firstItem.name}` : ''}
                      </span>
                      <span className="mt-auto flex items-center justify-between gap-2 pt-2">
                        <span className="inline-flex min-w-0 items-center gap-1 text-xs text-gray-500"><Clock3 size={13} />{timeAgo(o.createdAt)}</span>
                        <Button
                          size="sm"
                          className="shrink-0 !rounded-full !px-3.5 shadow-md shadow-orange-500/20"
                          icon={RotateCcw}
                          onClick={() => reorder(o)}
                        >
                          Reorder
                        </Button>
                      </span>
                    </span>
                  </Card>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
