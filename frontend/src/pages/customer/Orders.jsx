import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, RotateCcw, ChevronRight, Coins, Clock3, PackageOpen, ArrowRight, Send } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, StatusBadge } from '../../components/ui/index.jsx';
import { Cover } from '../../components/RestaurantBits.jsx';
import { inr, dateTime, MODE_LABEL } from '../../lib/format.js';
import { useReorder } from './useReorder.js';
import burgerImage from '../../../assets/story-burger.webp';

export default function Orders() {
  const { db, currentUser } = useStore();
  const reorder = useReorder();
  const mine = db.orders.filter((o) => o.userId === currentUser.id);
  const active = mine.filter((o) => !['completed', 'cancelled'].includes(o.status));
  const past = mine.filter((o) => ['completed', 'cancelled'].includes(o.status));
  const [tab, setTab] = useState('active');
  const list = tab === 'active' ? active : past;

  return (
    <div className="min-h-screen">
      <section data-parallax-section className="relative isolate overflow-hidden bg-gradient-to-br from-[#fffaf6] via-[#fff5eb] to-[#ffeddc]">
        <div aria-hidden="true" className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-orange-200/35 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute right-0 top-0 h-full w-[42%] overflow-hidden rounded-bl-[45%]">
          <img data-food-parallax src={burgerImage} alt="" className="h-full w-full object-cover opacity-25 mix-blend-multiply sm:opacity-65" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#fff8f1] via-[#fff8f1]/35 to-transparent" />
        </div>

        <div className="relative mx-auto w-full max-w-none px-4 pb-5 pt-6 sm:pb-6 sm:pt-7">
          <div className="relative z-10 flex min-h-[76px] items-center justify-between gap-4 sm:min-h-[100px]">
            <div data-scroll-reveal className="min-w-0">
              <h1 className="text-4xl font-extrabold tracking-tight text-[#171513] sm:text-5xl">
                Your <span className="text-brand-500">Orders</span>
              </h1>
              <p className="mt-1 text-sm text-gray-700 sm:text-base">Track your orders and get delicious food delivered</p>
              <span aria-hidden="true" className="mt-2 block h-1 w-12 rounded-full bg-brand-500" />
            </div>
            <p className="hidden shrink-0 text-right font-serif text-2xl font-semibold italic leading-[1.05] text-[#171513] md:block lg:text-3xl">
              Good Food<br />Good Mood <span data-floating-food className="inline-block text-brand-500">♡</span>
            </p>
          </div>

          <div data-scroll-reveal className="relative z-10 mt-4 inline-flex rounded-full border border-white/80 bg-white/80 p-1 shadow-sm">
            {[
              ['active', 'Active', active.length, ShoppingBag],
              ['past', 'Past', past.length, Clock3],
            ].map(([value, label, count, Icon]) => {
              const selected = tab === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setTab(value)}
                  className={`inline-flex min-w-32 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition ${selected ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/20' : 'text-gray-700 hover:bg-white'}`}
                >
                  <Icon size={17} /> {label} <span>{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-none px-4 pb-8 pt-5 sm:pt-6">
        {list.length ? (
          <div className="space-y-3" data-stagger-cards>
            {list.map((order) => {
              const restaurant = db.restaurants.find((r) => r.id === order.restaurantId);
              return (
                <Card key={order.id} className="overflow-hidden border-orange-100/80 p-4 shadow-[0_8px_24px_rgba(74,49,28,0.07)] sm:p-5">
                  <Link to={`/app/orders/${order.id}`} className="flex min-w-0 items-start gap-3">
                    {restaurant
                      ? <Cover restaurant={restaurant} className="h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-orange-50" />
                      : <span className="grid h-14 w-16 shrink-0 place-items-center rounded-xl bg-orange-50 text-2xl">🍽️</span>}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate font-bold text-[#171513]">{restaurant?.name || order.restaurantName}</span>
                        <StatusBadge status={order.status} />
                      </span>
                      <span className="block truncate text-xs text-muted">#{order.id} · {MODE_LABEL[order.mode]} · {dateTime(order.createdAt)}</span>
                      <span className="mt-1 block truncate text-sm text-gray-600">{order.items.map((item) => `${item.qty}× ${item.name}`).join(', ')}</span>
                    </span>
                    <ChevronRight size={18} className="mt-3 shrink-0 text-gray-400" />
                  </Link>
                  <div className="mt-3 flex items-center justify-between gap-3 border-t border-orange-100/80 pt-3">
                    <div className="text-sm">
                      <b>{inr(order.bill.total)}</b>
                      {order.rewards?.coins > 0 && <span className="ml-2 text-xs font-semibold text-brand-600"><Coins size={12} className="inline -mt-0.5" /> +{order.rewards.coins}</span>}
                    </div>
                    {order.status === 'completed' && <Button size="sm" variant="soft" icon={RotateCcw} onClick={() => reorder(order)}>Reorder</Button>}
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="relative isolate flex min-h-[320px] flex-col items-center justify-center overflow-hidden rounded-[24px] border border-orange-200/80 bg-white/90 px-5 py-8 text-center shadow-[0_14px_32px_rgba(154,79,24,0.08)] sm:min-h-[355px]">
            <div aria-hidden="true" className="absolute -left-16 -top-12 h-56 w-56 rounded-full bg-orange-100/70" />
            <div aria-hidden="true" className="absolute -bottom-28 -right-12 h-64 w-64 rounded-full bg-orange-50" />
            <div aria-hidden="true" className="absolute bottom-0 right-0 hidden h-20 w-20 opacity-50 sm:block" style={{ backgroundImage: 'radial-gradient(circle, rgba(249, 115, 22, .55) 1.5px, transparent 1.5px)', backgroundSize: '13px 13px' }} />
            <div className="relative">
              <span className="relative mx-auto mb-2 grid h-28 w-36 place-items-center">
                <span aria-hidden="true" className="absolute inset-2 rounded-full bg-orange-100/70 blur-md" />
                <PackageOpen aria-hidden="true" className="relative h-20 w-20 fill-orange-100 text-brand-500 drop-shadow-md" strokeWidth={1.7} />
                <Send aria-hidden="true" className="absolute right-0 top-1 h-7 w-7 -rotate-12 text-amber-500" />
              </span>
              <h2 className="text-xl font-extrabold tracking-tight text-[#171513] sm:text-2xl">{tab === 'active' ? 'No active orders yet' : 'No past orders yet'}</h2>
              <p className="mx-auto mt-1 max-w-xl text-sm text-gray-600 sm:text-base">Your orders will show up here.</p>
              <Link to="/app/explore" className="mt-4 inline-flex">
                <Button className="rounded-full !px-6 shadow-lg shadow-orange-500/20" icon={ShoppingBag} iconRight={ArrowRight}>Order now</Button>
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
