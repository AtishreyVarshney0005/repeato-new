import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Search, Users, Repeat, Moon, Crown, TrendingUp, HeartHandshake } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Avatar, Badge, Button, Card, DataTable, Modal, StatusBadge, cx } from '../../components/ui/index.jsx';
import { TierBadge, getRestaurantImage } from '../../components/RestaurantBits.jsx';
import { inr, date, timeAgo } from '../../lib/format.js';
import { downloadCsv } from '../../lib/csv.js';
import { useMyRestaurant } from './useMyRestaurant.js';

export default function RCustomers() {
  const { db } = useStore();
  const { restaurant: r, customers, orders } = useMyRestaurant();
  const [q, setQ] = useState('');
  const [seg, setSeg] = useState('all');
  const [open, setOpen] = useState(null);
  const memberSince = open?.joinedAt || db.users.find((user) => user.id === open?.userId)?.joinedAt;
  const restaurantImage = getRestaurantImage(r);
  const list = customers.filter((c) => (seg === 'all' || c.segment === seg) && `${c.user.name} ${c.user.email}`.toLowerCase().includes(q.toLowerCase()));

  // Contact details are masked – restaurants get loyalty data, not raw PII.
  const mask = (email) => email.replace(/^(.{2}).*(@.*)$/, '$1•••$2');
  const exportCsv = () => downloadCsv(`${r.name}-customers.csv`, [
    ['Customer', 'Email', 'Visits', 'Lifetime spend', 'Coins', 'Tier', 'Last visit'],
    ...list.map((c) => [c.user.name, mask(c.user.email), c.visits, c.lifetimeSpend.toFixed(2), c.coins, c.tier, date(c.lastVisit)]),
  ]);

  const memberStats = [
    { label: 'Customers', value: customers.length, icon: Users, tone: 'from-orange-50 to-white text-orange-600' },
    { label: 'Regulars · 3+ visits', value: customers.filter((customer) => customer.segment === 'regular').length, icon: Repeat, tone: 'from-emerald-50 to-white text-emerald-600' },
    { label: 'Need a win-back', value: customers.filter((customer) => customer.segment === 'lapsed').length, icon: Moon, tone: 'from-rose-50 to-white text-rose-600' },
    { label: 'Gold members', value: customers.filter((customer) => customer.tier === 'Gold').length, icon: Crown, tone: 'from-amber-50 to-white text-amber-600' },
  ];

  return (
    <div className="space-y-5 pb-6">
      <section
        className="relative isolate min-h-[170px] overflow-hidden rounded-[26px] border border-orange-100/80 bg-gradient-to-br from-[#fffaf6] via-[#fff0dc] to-[#ffd79f] px-5 py-5 shadow-[0_12px_34px_rgba(154,79,24,0.08)] sm:min-h-[190px] sm:px-7 sm:py-6"
        style={restaurantImage ? {
          backgroundImage: `linear-gradient(90deg, rgba(255,250,246,0.99) 0%, rgba(255,246,234,0.92) 42%, rgba(255,240,220,0.3) 100%), url("${restaurantImage}")`,
          backgroundPosition: 'center, right 38%',
          backgroundSize: 'cover, cover',
        } : undefined}
      >
        <div aria-hidden="true" className="pointer-events-none absolute -right-7 -top-20 h-56 w-56 rounded-full border-[22px] border-white/35" />
        <div className="relative z-10 flex min-h-[126px] flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-700/80">{r.name}</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#171513] sm:text-3xl">Customers &amp; Loyalty</h1>
            <p className="mt-1 text-sm text-gray-700">Know your regulars and reward every return visit.</p>
          </div>
          <Button variant="outline" icon={Download} onClick={exportCsv} className="self-start !h-11 !rounded-full !border-white/80 !bg-white/85 !px-5 sm:self-center">Export customers</Button>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {memberStats.map(({ label, value, icon: Icon, tone }) => (
          <Card key={label} className={cx('relative isolate min-h-[112px] overflow-hidden border border-orange-100/70 bg-gradient-to-br p-4 sm:min-h-[124px]', tone)}>
            <span aria-hidden="true" className="pointer-events-none absolute -right-5 -top-6 h-16 w-16 rounded-full border-[9px] border-white/60" />
            <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-white/90 shadow-sm"><Icon size={18} /></span>
            <div className="relative mt-3 text-2xl font-extrabold text-[#171513]">{value}</div>
            <div className="relative text-xs font-medium text-gray-600">{label}</div>
          </Card>
        ))}
      </div>

      {customers.some((customer) => customer.segment === 'lapsed') && (
        <div className="flex flex-col gap-3 rounded-[20px] border border-orange-200/80 bg-gradient-to-r from-orange-100/90 via-amber-50 to-orange-50 px-4 py-3.5 sm:flex-row sm:items-center">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/85 text-orange-600 shadow-sm"><HeartHandshake size={20} /></span>
          <div className="flex-1">
            <div className="text-sm font-bold text-[#171513]">Bring your regulars back</div>
            <p className="text-xs text-gray-600">{customers.filter((customer) => customer.segment === 'lapsed').length} members haven’t visited in 21+ days. A win-back reward can help reconnect.</p>
          </div>
          <Link to="/restaurant/campaigns/new" className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-white px-4 py-2 text-xs font-bold text-orange-700 shadow-sm transition hover:bg-orange-50 sm:self-auto">
            <TrendingUp size={15} /> Create a win-back offer
          </Link>
        </div>
      )}

      <section className="overflow-hidden rounded-[24px] border border-orange-100/80 bg-white/95 shadow-[0_10px_28px_rgba(74,49,28,0.06)]">
        <div className="border-b border-orange-100/70 p-4 sm:p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-[#171513]">Your customers</h2>
              <p className="mt-0.5 text-xs text-gray-500">{list.length} of {customers.length} members · contact details are privacy-protected</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative sm:w-64">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input className="input h-11 rounded-full border-transparent bg-orange-50/60 pl-9" placeholder="Search customers..." aria-label="Search customers" value={q} onChange={(event) => setQ(event.target.value)} />
              </div>
              <div className="flex gap-1.5 overflow-x-auto scrollbar-none">
                {['all', 'new', 'regular', 'lapsed'].map((segment) => (
                  <button key={segment} type="button" onClick={() => setSeg(segment)} className={cx('shrink-0 rounded-full px-3.5 py-2 text-xs font-bold capitalize transition', seg === segment ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm' : 'bg-orange-50/80 text-gray-600 hover:bg-orange-100')}>{segment}</button>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="p-2 sm:p-4">
          <DataTable rows={list} onRowClick={setOpen} empty="No members match this search or segment." columns={[
            { key: 'name', label: 'Customer', render: (c) => <div className="flex items-center gap-2.5"><Avatar name={c.user.name} size={36} /><div><div className="font-semibold text-[#171513]">{c.user.name}</div><div className="text-xs text-muted">{mask(c.user.email)}</div></div></div> },
            { key: 'visits', label: 'Visits', render: (c) => <span className="font-semibold">{c.visits}</span> },
            { key: 'spend', label: 'Lifetime spend', render: (c) => <span className="font-semibold">{inr(c.lifetimeSpend, { decimals: 0 })}</span> },
            { key: 'coins', label: 'Coins', render: (c) => <Badge tone="orange">{c.coins}</Badge> },
            { key: 'tier', label: 'Tier', render: (c) => <TierBadge name={c.tier} /> },
            { key: 'last', label: 'Last visit', hideMobile: true, render: (c) => timeAgo(c.lastVisit) },
            { key: 'seg', label: 'Segment', render: (c) => <Badge tone={c.segment === 'lapsed' ? 'red' : c.segment === 'regular' ? 'green' : 'blue'} className="capitalize">{c.segment}</Badge> },
          ]} />
        </div>
      </section>

      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.user.name}>
        {open && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-orange-50 to-amber-50 p-3">
              <Avatar name={open.user.name} size={44} />
              <div className="min-w-0 flex-1"><div className="truncate font-bold">{open.user.name}</div><div className="truncate text-xs text-muted">{mask(open.user.email)}</div></div>
              <TierBadge name={open.tier} />
            </div>
            <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
              {[['Orders', open.orders], ['Visits', open.visits], ['Spend', inr(open.lifetimeSpend, { decimals: 0 })], ['Coins', open.coins]].map(([label, value]) => <div key={label} className="rounded-xl bg-canvas p-3"><div className="font-bold">{value}</div><div className="text-xs text-muted">{label}</div></div>)}
            </div>
            <div className="rounded-xl bg-canvas p-3 text-sm text-muted">Stamps: {open.stamps}/{r.settings.loyalty.stampTarget} · Tier: {open.tier} · Member since {memberSince ? date(memberSince) : '—'}</div>
            <div>
              <h4 className="mb-2 text-sm font-bold">Recent orders</h4>
              <div className="space-y-1.5">
                {orders.filter((order) => order.userId === open.userId).slice(0, 6).map((order) => (
                  <div key={order.id} className="flex items-center justify-between gap-2 rounded-lg bg-canvas px-3 py-2 text-sm"><span>#{order.id} · {date(order.createdAt)}</span><span className="flex items-center gap-2">{inr(order.bill.total)} <StatusBadge status={order.status} /></span></div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
