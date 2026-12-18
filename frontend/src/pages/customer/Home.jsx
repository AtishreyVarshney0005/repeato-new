import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Wallet, Coins, Ticket, ChevronRight, ShoppingBag, Plus, RotateCcw, Sparkles } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, SectionTitle, StatusBadge, EmptyState } from '../../components/ui/index.jsx';
import { RestaurantCard } from '../../components/RestaurantBits.jsx';
import { inr, timeAgo, MODE_LABEL } from '../../lib/format.js';
import { useReorder } from './useReorder.js';
import { useToast } from '../../components/ui/Toast.jsx';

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
  const myOrders = db.orders.filter((o) => o.userId === currentUser.id);
  const active = myOrders.filter((o) => !['completed', 'cancelled'].includes(o.status));
  const recent = myOrders.filter((o) => o.status === 'completed').slice(0, 4);
  const totalCoins = Object.values(db.loyalty).filter((l) => l.userId === currentUser.id).reduce((a, l) => a + l.coins, 0);
  const myCoupons = db.coupons.filter((c) => c.active && c.expiresAt > Date.now() && !c.usedBy.includes(currentUser.id) && (!c.userId || c.userId === currentUser.id));
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm text-muted">{greet},</p>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{currentUser.name.split(' ')[0]} 👋</h1>
          <p className="mt-1 text-sm text-muted">Craving something from your favourite spots?</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          [Wallet, 'Wallet', inr(currentUser.wallet), '/app/rewards'],
          [Coins, 'Coins', totalCoins, '/app/rewards'],
          [Ticket, 'Coupons', myCoupons.length, '/app/rewards'],
        ].map(([I, l, v, to]) => (
          <Link key={l} to={to} className="card flex flex-col gap-1 p-3 sm:flex-row sm:items-center sm:gap-3 sm:p-4">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-500"><I size={18} /></span>
            <div><div className="text-lg font-extrabold leading-tight">{v}</div><div className="text-xs text-muted">{l}</div></div>
          </Link>
        ))}
      </div>

      {active.map((o) => {
        const r = db.restaurants.find((x) => x.id === o.restaurantId);
        return (
          <Link key={o.id} to={`/app/orders/${o.id}`} className="flex items-center gap-3 rounded-2xl bg-ink p-4 text-white">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-500"><ShoppingBag size={22} /></span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold">{r.name} · {MODE_LABEL[o.mode]}</div>
              <div className="text-xs text-gray-400">#{o.id} · {timeAgo(o.createdAt)}</div>
            </div>
            <StatusBadge status={o.status} />
            <ChevronRight size={18} />
          </Link>
        );
      })}

      <section>
        <SectionTitle action={<Link to="/app/select-cafes" className="flex items-center gap-1 text-sm font-semibold text-brand-600"><Plus size={16} /> Add cafes</Link>}>Your cafes & restaurants</SectionTitle>
        {mine.length ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{mine.map((r) => <RestaurantCard key={r.id} restaurant={r} />)}</div>
        ) : (
          <Card><EmptyState icon={Sparkles} title="Pick the places you visit" body="Select cafes & restaurants you've been to and start earning rewards there." action={<Link to="/app/select-cafes"><Button>Select cafes</Button></Link>} /></Card>
        )}
      </section>

      {myCoupons.length > 0 && (
        <section>
          <SectionTitle action={<Link to="/app/rewards" className="text-sm font-semibold text-brand-600">View all</Link>}>Rewards waiting for you</SectionTitle>
          <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 scrollbar-none">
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
        <section>
          <SectionTitle action={<Link to="/app/orders" className="text-sm font-semibold text-brand-600">History</Link>}>Order again</SectionTitle>
          <div className="grid gap-3 sm:grid-cols-2">
            {recent.map((o) => {
              const r = db.restaurants.find((x) => x.id === o.restaurantId);
              return (
                <Card key={o.id} className="flex items-center gap-3 p-3.5">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-canvas text-2xl">{r.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold">{r.name}</div>
                    <div className="truncate text-xs text-muted">{o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</div>
                    <div className="text-xs text-muted">{inr(o.bill.total)} · {timeAgo(o.createdAt)}</div>
                  </div>
                  <Button size="sm" variant="soft" icon={RotateCcw} onClick={() => reorder(o)}>Reorder</Button>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      <Link to="/app/explore" className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-brand-500 to-brand-600 p-5 text-white">
        <div><div className="font-bold">Discover new places nearby</div><div className="text-sm opacity-90">{db.restaurants.filter((r) => r.status === 'active').length} cafes & restaurants on Repeato</div></div>
        <ChevronRight />
      </Link>
    </div>
  );
}
