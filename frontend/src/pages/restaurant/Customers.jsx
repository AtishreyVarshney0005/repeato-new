import { useState } from 'react';
import { Download, Search, Users, Repeat, Moon, Crown } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Avatar, Badge, Button, Card, DataTable, Modal, PageHeader, StatCard, StatusBadge, cx } from '../../components/ui/index.jsx';
import { TierBadge } from '../../components/RestaurantBits.jsx';
import { inr, date, timeAgo } from '../../lib/format.js';
import { downloadCsv } from '../../lib/csv.js';
import { useMyRestaurant } from './useMyRestaurant.js';

export default function RCustomers() {
  const { db } = useStore();
  const { restaurant: r, customers, orders } = useMyRestaurant();
  const [q, setQ] = useState('');
  const [seg, setSeg] = useState('all');
  const [open, setOpen] = useState(null);
  const list = customers.filter((c) => (seg === 'all' || c.segment === seg) && `${c.user.name} ${c.user.email}`.toLowerCase().includes(q.toLowerCase()));

  // Contact details are masked – restaurants get loyalty data, not raw PII.
  const mask = (email) => email.replace(/^(.{2}).*(@.*)$/, '$1•••$2');
  const exportCsv = () => downloadCsv(`${r.name}-customers.csv`, [
    ['Customer', 'Email', 'Visits', 'Lifetime spend', 'Coins', 'Tier', 'Last visit'],
    ...list.map((c) => [c.user.name, mask(c.user.email), c.visits, c.lifetimeSpend.toFixed(2), c.coins, c.tier, date(c.lastVisit)]),
  ]);

  return (
    <div>
      <PageHeader title="Customers" subtitle="Manage your loyalty members" actions={<Button variant="secondary" icon={Download} onClick={exportCsv}>Export</Button>} />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Users} label="Members" value={customers.length} />
        <StatCard icon={Repeat} label="Regulars (3+ visits)" value={customers.filter((c) => c.segment === 'regular').length} tone="green" />
        <StatCard icon={Moon} label="Lapsed (21+ days)" value={customers.filter((c) => c.segment === 'lapsed').length} tone="red" sub="Target with a win-back campaign" />
        <StatCard icon={Crown} label="Gold members" value={customers.filter((c) => c.tier === 'Gold').length} tone="amber" />
      </div>
      <Card className="p-2 sm:p-4">
        <div className="mb-3 flex flex-col gap-3 px-2 sm:flex-row sm:items-center">
          <div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input className="input h-10 pl-9" placeholder="Search customers…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="flex gap-1.5">
            {['all', 'new', 'regular', 'lapsed'].map((s) => <button key={s} onClick={() => setSeg(s)} className={cx('rounded-full px-3 py-1.5 text-xs font-semibold capitalize', seg === s ? 'bg-brand-500 text-white' : 'bg-canvas text-gray-600')}>{s}</button>)}
          </div>
        </div>
        <DataTable rows={list} onRowClick={setOpen} columns={[
          { key: 'name', label: 'Customer', render: (c) => <div className="flex items-center gap-2.5"><Avatar name={c.user.name} size={32} /><div><div className="font-semibold">{c.user.name}</div><div className="text-xs text-muted">{mask(c.user.email)}</div></div></div> },
          { key: 'visits', label: 'Visits' },
          { key: 'spend', label: 'Spend', render: (c) => inr(c.lifetimeSpend, { decimals: 0 }) },
          { key: 'coins', label: 'Coins' },
          { key: 'tier', label: 'Tier', render: (c) => <TierBadge name={c.tier} /> },
          { key: 'last', label: 'Last visit', hideMobile: true, render: (c) => timeAgo(c.lastVisit) },
          { key: 'seg', label: 'Status', render: (c) => <Badge tone={c.segment === 'lapsed' ? 'red' : c.segment === 'regular' ? 'green' : 'blue'} className="capitalize">{c.segment}</Badge> },
        ]} />
      </Card>

      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.user.name}>
        {open && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2 text-center">
              {[['Visits', open.visits], ['Spend', inr(open.lifetimeSpend, { decimals: 0 })], ['Coins', open.coins]].map(([l, v]) => <div key={l} className="rounded-xl bg-canvas p-3"><div className="font-bold">{v}</div><div className="text-xs text-muted">{l}</div></div>)}
            </div>
            <div className="text-sm text-muted">Stamps: {open.stamps}/{r.settings.loyalty.stampTarget} · Tier: {open.tier} · Member since {date(db.users.find((u) => u.id === open.userId)?.joinedAt)}</div>
            <div>
              <h4 className="mb-2 text-sm font-bold">Recent orders</h4>
              <div className="space-y-1.5">
                {orders.filter((o) => o.userId === open.userId).slice(0, 6).map((o) => (
                  <div key={o.id} className="flex items-center justify-between rounded-lg bg-canvas px-3 py-2 text-sm"><span>#{o.id} · {date(o.createdAt)}</span><span className="flex items-center gap-2">{inr(o.bill.total)} <StatusBadge status={o.status} /></span></div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
