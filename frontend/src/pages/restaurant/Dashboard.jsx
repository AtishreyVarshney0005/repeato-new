import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { IndianRupee, ShoppingBag, Repeat, Coins, ChevronRight } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar } from 'recharts';
import { useStore } from '../../context/StoreContext.jsx';
import { Card, PageHeader, StatCard, StatusBadge, Select } from '../../components/ui/index.jsx';
import { inr, compact, timeAgo, MODE_LABEL } from '../../lib/format.js';
import { useMyRestaurant } from './useMyRestaurant.js';

export function dailySeries(orders, days) {
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
    const next = d.getTime() + 86400000;
    const dayOrders = orders.filter((o) => o.createdAt >= d.getTime() && o.createdAt < next && o.status !== 'cancelled');
    out.push({ day: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), revenue: Math.round(dayOrders.reduce((a, o) => a + o.bill.total, 0)), orders: dayOrders.length });
  }
  return out;
}

export default function RDashboard() {
  const { currentUser } = useStore();
  const { restaurant: r, orders, customers, campaigns } = useMyRestaurant();
  const [range, setRange] = useState(30);

  const stats = useMemo(() => {
    const since = Date.now() - range * 86400000;
    const prevSince = since - range * 86400000;
    const cur = orders.filter((o) => o.createdAt >= since && o.status !== 'cancelled');
    const prev = orders.filter((o) => o.createdAt >= prevSince && o.createdAt < since && o.status !== 'cancelled');
    const rev = cur.reduce((a, o) => a + o.bill.total, 0);
    const prevRev = prev.reduce((a, o) => a + o.bill.total, 0) || 1;
    const buyers = new Set(cur.map((o) => o.userId));
    const repeaters = [...buyers].filter((u) => orders.filter((o) => o.userId === u && o.status !== 'cancelled').length > 1).length;
    const coinsIssued = cur.reduce((a, o) => a + (o.rewards?.coins || 0), 0);
    const coinsRedeemed = cur.reduce((a, o) => a + (o.bill.coinsRedeemed || 0), 0);
    const byMode = ['dine-in', 'delivery', 'takeaway'].map((m) => ({ mode: MODE_LABEL[m], orders: cur.filter((o) => o.mode === m).length, revenue: Math.round(cur.filter((o) => o.mode === m).reduce((a, o) => a + o.bill.total, 0)) }));
    const itemMap = {};
    cur.forEach((o) => o.items.forEach((i) => { itemMap[i.name] = itemMap[i.name] || { name: i.name, emoji: i.emoji, qty: 0, revenue: 0 }; itemMap[i.name].qty += i.qty; itemMap[i.name].revenue += i.qty * i.price; }));
    return {
      rev, revDelta: Math.round(((rev - prevRev) / prevRev) * 100), count: cur.length, countDelta: prev.length ? Math.round(((cur.length - prev.length) / prev.length) * 100) : 100,
      repeatRate: buyers.size ? Math.round((repeaters / buyers.size) * 100) : 0, coinsIssued, coinsRedeemed, byMode,
      topItems: Object.values(itemMap).sort((a, b) => b.qty - a.qty).slice(0, 5), aov: cur.length ? rev / cur.length : 0,
    };
  }, [orders, range]);

  const series = useMemo(() => dailySeries(orders, range), [orders, range]);
  const live = orders.filter((o) => !['completed', 'cancelled'].includes(o.status));

  return (
    <div className="space-y-5">
      <PageHeader title="Dashboard" subtitle={`Here's what's happening at ${r.name}, ${currentUser.name.split(' ')[0]}.`}
        actions={<Select className="w-40" value={range} onChange={(e) => setRange(Number(e.target.value))}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option></Select>} />

      {r.status !== 'active' && <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">Your restaurant is <b>{r.status}</b>. Customers can&apos;t see it until an admin approves it.</div>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={IndianRupee} label="Revenue" value={inr(stats.rev, { decimals: 0 })} delta={stats.revDelta} sub={`AOV ${inr(stats.aov, { decimals: 0 })}`} />
        <StatCard icon={ShoppingBag} label="Orders" value={stats.count} delta={stats.countDelta} tone="blue" />
        <StatCard icon={Repeat} label="Repeat customer rate" value={`${stats.repeatRate}%`} tone="green" sub={`${customers.length} loyalty members`} />
        <StatCard icon={Coins} label="Coins issued / redeemed" value={`${compact(stats.coinsIssued)} / ${compact(stats.coinsRedeemed)}`} tone="violet" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="p-5 xl:col-span-2">
          <h3 className="font-bold">Revenue trend</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer>
              <AreaChart data={series} margin={{ left: -10, right: 8 }}>
                <defs><linearGradient id="rv" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FF7A00" stopOpacity={0.35} /><stop offset="100%" stopColor="#FF7A00" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid vertical={false} stroke="#eee" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#6B7280' }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${compact(v)}`} />
                <Tooltip formatter={(v) => inr(v, { decimals: 0 })} contentStyle={{ borderRadius: 12, border: '1px solid #eee' }} />
                <Area type="monotone" dataKey="revenue" stroke="#FF7A00" strokeWidth={2.5} fill="url(#rv)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="font-bold">Orders by channel</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer>
              <BarChart data={stats.byMode} margin={{ left: -20 }}>
                <CartesianGrid vertical={false} stroke="#eee" />
                <XAxis dataKey="mode" tick={{ fontSize: 12, fill: '#6B7280' }} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6B7280' }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #eee' }} />
                <Bar dataKey="orders" fill="#0F0F0F" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between"><h3 className="font-bold">Live orders</h3><Link to="/restaurant/orders" className="text-sm font-semibold text-brand-600">Open board</Link></div>
          <div className="space-y-2">
            {live.slice(0, 5).map((o) => (
              <div key={o.id} className="flex items-center justify-between rounded-xl bg-canvas p-3 text-sm">
                <div><b>#{o.id}</b> · {MODE_LABEL[o.mode]}{o.table && ` T${o.table}`}<div className="text-xs text-muted">{timeAgo(o.createdAt)}</div></div>
                <StatusBadge status={o.status} />
              </div>
            ))}
            {!live.length && <p className="text-sm text-muted">No live orders right now.</p>}
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="mb-3 font-bold">Top items</h3>
          <div className="space-y-3">
            {stats.topItems.map((i, idx) => (
              <div key={i.name} className="flex items-center gap-3 text-sm">
                <span className="w-4 text-xs font-bold text-muted">{idx + 1}</span><span className="text-xl">{i.emoji}</span>
                <span className="flex-1 truncate font-medium">{i.name}</span><span className="text-xs text-muted">{i.qty} sold</span>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between"><h3 className="font-bold">Top campaigns</h3><Link to="/restaurant/campaigns" className="text-sm font-semibold text-brand-600">View all</Link></div>
          <div className="space-y-3">
            {campaigns.slice(0, 4).map((c) => (
              <div key={c.id} className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-xl">{c.emoji}</span>
                <div className="flex-1"><div className="text-sm font-semibold">{c.name}</div><div className="text-xs text-muted">{c.reach ? Math.round((c.redeemed / c.reach) * 100) : 0}% redemption</div></div>
                <ChevronRight size={16} className="text-gray-300" />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
