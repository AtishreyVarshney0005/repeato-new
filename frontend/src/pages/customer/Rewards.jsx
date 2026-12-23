import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Wallet, Coins, Ticket, Crown, Copy, Gift, ArrowDownLeft, ArrowUpRight, ArrowRight, ShoppingCart, Tag, History, Info } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, EmptyState, cx } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { LoyaltyCard } from '../../components/RestaurantBits.jsx';
import { inr, date, timeAgo } from '../../lib/format.js';
import rewardsHeroImage from '../../../assets/story-pizza.webp';

export default function Rewards() {
  const { db, currentUser } = useStore();
  const toast = useToast();
  const [tab, setTab] = useState('loyalty');
  const entries = Object.values(db.loyalty).filter((l) => l.userId === currentUser.id).sort((a, b) => b.lastVisit - a.lastVisit);
  const totalCoins = entries.reduce((a, l) => a + l.coins, 0);
  const now = Date.now();
  const all = db.coupons.filter((c) => c.visibleToCustomers !== false
    && (!c.userId || c.userId === currentUser.id)
    && (c.targetAudience !== 'selected' || c.customerIds?.includes(currentUser.id) || c.userId === currentUser.id));
  const available = all.filter((c) => c.active
    && (!c.startsAt || c.startsAt <= now)
    && (c.expiresAt == null || c.expiresAt > now)
    && (c.maxTotalUses == null || c.usageCount < c.maxTotalUses)
    && (c.maxUsesPerCustomer == null || c.usageCountForCustomer < c.maxUsesPerCustomer)
    && !c.usedBy?.includes(currentUser.id));
  const used = all.filter((c) => c.usedBy?.includes(currentUser.id));
  const walletTx = db.orders.filter((o) => o.userId === currentUser.id && (o.bill.walletUsed > 0 || o.rewards?.cashback > 0 || o.walletRefund)).slice(0, 15);

  return (
    <div className="relative min-h-screen overflow-hidden">
      <section data-parallax-section className="relative isolate overflow-hidden bg-gradient-to-br from-[#fffaf6] via-[#fff5eb] to-[#ffeddc]">
        <img aria-hidden="true" data-food-parallax src={rewardsHeroImage} alt="" className="pointer-events-none absolute inset-y-0 right-0 h-full w-[52%] object-cover object-center opacity-25 mix-blend-multiply md:w-[42%] md:opacity-60" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#fff9f3] via-[#fff8f1]/90 to-[#fff3e5]/60 md:via-[#fff8f1]/70 md:to-[#fff3e5]/15" />
        <div aria-hidden="true" className="absolute -right-12 -top-20 h-72 w-72 rounded-full bg-orange-300/35 blur-3xl" />
        <div aria-hidden="true" className="absolute -left-20 bottom-[-8rem] h-64 w-64 rounded-full bg-amber-200/30 blur-3xl" />
        <div className="relative z-10 mx-auto w-full max-w-none px-4 pb-6 pt-6 sm:pb-7 sm:pt-7">
          <div className="relative flex min-h-[76px] items-center justify-between gap-4 sm:min-h-[92px]">
            <div data-scroll-reveal className="relative z-10">
              <h1 className="text-4xl font-extrabold italic tracking-tight text-[#171513] sm:text-5xl">Rewards</h1>
              <span aria-hidden="true" className="mt-1 block h-1 w-12 rounded-full bg-brand-500" />
              <p className="mt-1 text-sm text-gray-700 sm:text-base">Collect coins, enjoy exciting offers and get the best value!</p>
            </div>
            <div className="relative z-10 hidden shrink-0 text-right font-serif text-2xl font-semibold italic leading-[1.05] text-[#542817] md:block lg:text-3xl">
              Eat More<br />Earn More <span className="text-brand-500">♥</span>
            </div>
            <div aria-hidden="true" className="pointer-events-none absolute right-0 top-0 hidden items-center gap-2 text-brand-500/80 md:flex">
              <Coins className="h-8 w-8 -rotate-12" />
              <Gift className="h-20 w-20 text-orange-400/40" />
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3" data-stagger-cards>
            <button type="button" onClick={() => setTab('wallet')} className="group flex min-w-0 items-center gap-4 rounded-[22px] bg-gradient-to-br from-orange-500 to-amber-500 p-4 text-left text-white shadow-[0_12px_28px_rgba(234,88,12,0.22)] transition hover:-translate-y-0.5 sm:p-5">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/20"><Wallet size={30} /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-3xl font-extrabold leading-tight">{inr(currentUser.wallet)}</span>
                <span className="block truncate text-xs text-white/90 sm:text-sm">Repeato wallet · use anywhere</span>
              </span>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/20"><ArrowRight size={19} /></span>
            </button>
            <button type="button" onClick={() => setTab('loyalty')} className="group flex min-w-0 items-center gap-4 rounded-[22px] bg-gradient-to-br from-[#202a3a] to-[#111827] p-4 text-left text-white shadow-[0_12px_28px_rgba(17,24,39,0.18)] transition hover:-translate-y-0.5 sm:p-5">
              <span data-floating-food className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/10 text-amber-400"><Coins size={30} /></span>
              <span className="min-w-0 flex-1">
                <span data-count-up={totalCoins} className="block truncate text-3xl font-extrabold leading-tight">{totalCoins}</span>
                <span className="block truncate text-xs text-gray-300 sm:text-sm">Coins across {entries.length} places</span>
              </span>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10"><ArrowRight size={19} /></span>
            </button>
            <button type="button" onClick={() => setTab('coupons')} className="group flex min-w-0 items-center gap-4 rounded-[22px] border border-orange-100 bg-white/90 p-4 text-left text-[#171513] shadow-[0_10px_26px_rgba(74,49,28,0.08)] transition hover:-translate-y-0.5 sm:p-5">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-orange-50 text-brand-500"><Ticket size={30} /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-3xl font-extrabold leading-tight">{available.length}</span>
                <span className="block truncate text-xs text-gray-500 sm:text-sm">Coupons ready to use</span>
              </span>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-orange-200 text-gray-800"><ArrowRight size={19} /></span>
            </button>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-none px-4 pb-8 pt-5 sm:pt-6">
        <div data-scroll-reveal className="mb-4 flex gap-2 overflow-x-auto scrollbar-none">
          {[
            ['loyalty', 'Loyalty cards', Gift],
            ['coupons', 'Coupons', Tag],
            ['wallet', 'Wallet history', History],
            ['how', 'How it works', Info],
          ].map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              aria-pressed={tab === value}
              onClick={() => setTab(value)}
              className={cx(
                'inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition',
                tab === value
                  ? 'border border-orange-200 bg-white text-brand-600 shadow-[0_4px_14px_rgba(234,88,12,0.12)]'
                  : 'bg-white/70 text-gray-700 hover:bg-white',
              )}
            >
              <Icon size={17} />
              {label}
              {value === 'coupons' && <span className="rounded-full bg-black/5 px-1.5 py-0.5 text-xs">{available.length}</span>}
            </button>
          ))}
        </div>

      {tab === 'loyalty' && (
        entries.length ? (
          <div className="grid gap-4 md:grid-cols-2" data-stagger-cards>
            {entries.map((l) => {
              const r = db.restaurants.find((x) => x.id === l.restaurantId);
              const stampTarget = r.settings.loyalty.stampTarget;
              const stampProgress = stampTarget ? Math.min(100, (l.stamps / stampTarget) * 100) : 0;
              return (
                <Link key={l.restaurantId} to={`/app/r/${r.id}`} className="block">
                  <LoyaltyCard restaurant={r} />
                  <div className="mt-2 px-1">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-gray-600">
                      <span>Stamp card progress</span><span>{l.stamps}/{stampTarget}</span>
                    </div>
                    <div role="progressbar" aria-label={`${r.name} stamp card progress`} aria-valuemin={0} aria-valuemax={stampTarget || 1} aria-valuenow={Math.min(l.stamps, stampTarget)} className="h-2 overflow-hidden rounded-full bg-orange-100/80">
                      <span data-reward-progress className="block h-full origin-left rounded-full bg-gradient-to-r from-orange-500 via-orange-400 to-amber-300" style={{ width: `${stampProgress}%` }} />
                    </div>
                  </div>
                  <div className="mt-1.5 flex justify-between px-1 text-xs text-muted"><span>{l.visits} visits · {inr(l.lifetimeSpend, { decimals: 0 })} spent</span><span>Last visit {timeAgo(l.lastVisit)}</span></div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="relative isolate flex min-h-[300px] flex-col items-center justify-center overflow-hidden rounded-[24px] border border-orange-200/80 bg-white/90 px-5 py-8 text-center shadow-[0_14px_32px_rgba(154,79,24,0.08)] sm:min-h-[312px]">
            <div aria-hidden="true" className="absolute -left-16 -top-12 h-56 w-56 rounded-full bg-orange-100/70" />
            <div aria-hidden="true" className="absolute -bottom-28 -right-12 h-64 w-64 rounded-full bg-orange-50" />
            <div aria-hidden="true" className="absolute left-0 top-1/3 hidden h-20 w-16 opacity-50 sm:block" style={{ backgroundImage: 'radial-gradient(circle, rgba(249, 115, 22, .55) 1.5px, transparent 1.5px)', backgroundSize: '13px 13px' }} />
            <div className="relative">
              <span className="relative mx-auto mb-2 grid h-28 w-36 place-items-center">
                <span aria-hidden="true" className="absolute inset-2 rounded-full bg-orange-100/70 blur-md" />
                <Coins aria-hidden="true" className="absolute bottom-3 left-1 h-8 w-8 text-amber-500" />
                <Gift aria-hidden="true" className="relative h-20 w-20 fill-orange-100 text-brand-500 drop-shadow-md" strokeWidth={1.8} />
                <Coins aria-hidden="true" className="absolute bottom-2 right-1 h-8 w-8 text-amber-500" />
              </span>
              <h2 className="text-xl font-extrabold tracking-tight text-[#171513] sm:text-2xl">No loyalty cards yet</h2>
              <p className="mx-auto mt-1 max-w-xl text-sm text-gray-600 sm:text-base">Place your first order to start collecting coins &amp; stamps.</p>
              <Link to="/app/explore" className="mt-4 inline-flex">
                <Button className="rounded-full !px-6 shadow-lg shadow-orange-500/20" icon={ShoppingCart}>Start Ordering</Button>
              </Link>
            </div>
          </div>
        )
      )}

      {tab === 'coupons' && (
        <div className="grid gap-3 md:grid-cols-2" data-stagger-cards>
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
              {o.walletRefund && (
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-50 text-emerald-600"><ArrowDownLeft size={16} /></span>
                  <div className="flex-1 text-sm">
                    <b>Wallet refund</b> · #{o.id}
                    <div className="text-xs text-muted">{date(o.walletRefund.creditedAt || o.walletRefund.createdAt)}</div>
                    <div className={`text-xs font-semibold ${o.walletRefund.status === 'successful' ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {o.walletRefund.status === 'successful' ? 'Refund Successful.' : 'Refund Pending'}
                    </div>
                  </div>
                  <span className={`text-sm font-bold ${o.walletRefund.status === 'successful' ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {o.walletRefund.status === 'successful' ? '+' : ''}{inr(o.walletRefund.amount)}
                  </span>
                </div>
              )}
            </div>
          ))}
          {!walletTx.length && <p className="p-4 text-sm text-muted">No wallet activity yet.</p>}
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
      </main>
    </div>
  );
}
