import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Wallet, Coins, Ticket, Crown, Copy, Gift, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Card, Tabs, EmptyState, cx } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { LoyaltyCard } from '../../components/RestaurantBits.jsx';
import { inr, date, timeAgo } from '../../lib/format.js';

export default function Rewards() {
  const { db, currentUser } = useStore();
  const toast = useToast();
  const [tab, setTab] = useState('loyalty');
  const entries = Object.values(db.loyalty).filter((l) => l.userId === currentUser.id).sort((a, b) => b.lastVisit - a.lastVisit);
  const totalCoins = entries.reduce((a, l) => a + l.coins, 0);
  const now = Date.now();
  const all = db.coupons.filter((c) => !c.userId || c.userId === currentUser.id);
  const available = all.filter((c) => c.active && c.expiresAt > now && !c.usedBy.includes(currentUser.id));
  const used = all.filter((c) => c.usedBy.includes(currentUser.id));
  const walletTx = db.orders.filter((o) => o.userId === currentUser.id && (o.bill.walletUsed > 0 || o.rewards?.cashback > 0)).slice(0, 15);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold tracking-tight">Rewards</h1>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-gradient-to-br from-brand-500 to-brand-600 p-5 text-white">
          <Wallet size={22} />
          <div className="mt-3 text-3xl font-extrabold">{inr(currentUser.wallet)}</div>
          <div className="text-sm opacity-90">Repeato wallet · use anywhere</div>
        </div>
        <div className="rounded-2xl bg-ink p-5 text-white">
          <Coins size={22} className="text-brand-400" />
          <div className="mt-3 text-3xl font-extrabold">{totalCoins}</div>
          <div className="text-sm text-gray-400">Coins across {entries.length} places</div>
        </div>
        <Card className="p-5">
          <Ticket size={22} className="text-brand-500" />
          <div className="mt-3 text-3xl font-extrabold">{available.length}</div>
          <div className="text-sm text-muted">Coupons ready to use</div>
        </Card>
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'loyalty', label: 'Loyalty cards' }, { value: 'coupons', label: 'Coupons', count: available.length }, { value: 'wallet', label: 'Wallet history' }, { value: 'how', label: 'How it works' }]} />

      {tab === 'loyalty' && (
        entries.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {entries.map((l) => {
              const r = db.restaurants.find((x) => x.id === l.restaurantId);
              return (
                <Link key={l.restaurantId} to={`/app/r/${r.id}`} className="block">
                  <LoyaltyCard restaurant={r} />
                  <div className="mt-1.5 flex justify-between px-1 text-xs text-muted"><span>{l.visits} visits · {inr(l.lifetimeSpend, { decimals: 0 })} spent</span><span>Last visit {timeAgo(l.lastVisit)}</span></div>
                </Link>
              );
            })}
          </div>
        ) : <Card><EmptyState icon={Gift} title="No loyalty cards yet" body="Place your first order to start collecting coins & stamps." /></Card>
      )}

      {tab === 'coupons' && (
        <div className="grid gap-3 md:grid-cols-2">
          {[...available.map((c) => ({ ...c, state: 'available' })), ...used.map((c) => ({ ...c, state: 'used' }))].map((c) => {
            const r = db.restaurants.find((x) => x.id === c.restaurantId);
            return (
              <div key={c.id} className={cx('relative flex overflow-hidden rounded-2xl border bg-white', c.state !== 'available' && 'opacity-50')}>
                <div className="grid w-20 shrink-0 place-items-center bg-brand-500 text-center text-white">
                  <div className="text-lg font-extrabold leading-none">{c.type === 'percent' ? `${c.value}%` : `₹${c.value}`}<div className="text-[10px] font-semibold">OFF</div></div>
                </div>
                <div className="flex-1 p-3.5">
                  <div className="text-xs font-semibold text-brand-700">{r ? r.name : 'All restaurants'}{c.userId && ' · Personal reward'}</div>
                  <div className="font-bold">{c.title}</div>
                  <div className="text-xs text-muted">{c.minOrder ? `Min order ${inr(c.minOrder)} · ` : ''}{c.state === 'used' ? 'Used' : `Valid till ${date(c.expiresAt)}`}</div>
                  {c.state === 'available' && (
                    <button onClick={() => { navigator.clipboard?.writeText(c.code); toast(`${c.code} copied`); }} className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-brand-400 px-2 py-1 text-xs font-bold text-brand-700"><Copy size={12} />{c.code}</button>
                  )}
                </div>
              </div>
            );
          })}
          {!available.length && !used.length && <Card className="md:col-span-2"><EmptyState icon={Ticket} title="No coupons yet" /></Card>}
        </div>
      )}

      {tab === 'wallet' && (
        <Card className="divide-y">
          <div className="flex items-center gap-3 p-4">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-50 text-emerald-600"><ArrowDownLeft size={16} /></span>
            <div className="flex-1 text-sm"><b>Welcome credit</b><div className="text-xs text-muted">{date(currentUser.joinedAt)}</div></div>
            <span className="text-sm font-bold text-emerald-600">+{inr(db.platform.welcomeWallet)}</span>
          </div>
          {walletTx.map((o) => (
            <div key={o.id} className="space-y-2 p-4">
              {o.rewards?.cashback > 0 && (
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-50 text-emerald-600"><ArrowDownLeft size={16} /></span>
                  <div className="flex-1 text-sm"><b>Cashback</b> · #{o.id}<div className="text-xs text-muted">{date(o.createdAt)}</div></div>
                  <span className="text-sm font-bold text-emerald-600">+{inr(o.rewards.cashback)}</span>
                </div>
              )}
              {o.bill.walletUsed > 0 && (
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-red-50 text-red-600"><ArrowUpRight size={16} /></span>
                  <div className="flex-1 text-sm"><b>Paid for order</b> · #{o.id}<div className="text-xs text-muted">{date(o.createdAt)}</div></div>
                  <span className="text-sm font-bold">−{inr(o.bill.walletUsed)}</span>
                </div>
              )}
            </div>
          ))}
        </Card>
      )}

      {tab === 'how' && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="p-5">
            <h3 className="font-bold">Ways to earn</h3>
            <ul className="mt-3 space-y-2 text-sm text-gray-700">
              <li>🪙 <b>Coins</b> on every order – each restaurant sets its own rate (e.g. 5 coins per ₹100). 1 coin = ₹{db.platform.coinValue} at that place.</li>
              <li>🎟️ <b>Stamp card</b> – one stamp per visit. Fill the card to unlock a free item.</li>
              <li>💸 <b>{db.platform.onlineCashbackPct}% cashback</b> to your wallet on prepaid online orders (up to ₹{db.platform.onlineCashbackCap}).</li>
              <li>🎰 <b>Scratch cards</b> with bonus coins after each order.</li>
              <li>💌 <b>Personal offers</b> when you haven&apos;t visited in a while, on birthdays & more.</li>
            </ul>
          </Card>
          <Card className="p-5">
            <h3 className="font-bold">Tiers (per restaurant)</h3>
            <div className="mt-3 space-y-2">
              {db.platform.tiers.map((t) => (
                <div key={t.name} className="flex items-center gap-3 rounded-xl bg-canvas p-3">
                  <Crown size={18} className={t.name === 'Gold' ? 'text-amber-500' : t.name === 'Silver' ? 'text-slate-400' : 'text-orange-700'} />
                  <div className="flex-1 text-sm"><b>{t.name}</b><div className="text-xs text-muted">{t.minVisits}+ visits</div></div>
                  <span className="text-sm font-bold">{t.multiplier}× coins</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
