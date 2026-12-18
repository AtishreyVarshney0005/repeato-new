import { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { IndianRupee, Store, Users, ShoppingBag, Percent, Repeat } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, PageHeader, StatCard, DataTable, Avatar } from '../../components/ui/index.jsx';
import { inr, compact, timeAgo, PAY_LABEL } from '../../lib/format.js';
import { dailySeries } from '../restaurant/Dashboard.jsx';
import { useToast } from '../../components/ui/Toast.jsx';

const PIE = ['#FF7A00', '#0F0F0F', '#FFB066', '#6B7280', '#10B981', '#6366F1'];

export default function ADashboard() {
  const { db, refreshAdminRestaurants, setRestaurantStatus } = useStore();
  const nav = useNavigate();
  const toast = useToast();

  useEffect(() => {
    let active = true;
    refreshAdminRestaurants().then((result) => {
      if (active && result.error) toast(result.error, 'error');
    });
    return () => { active = false; };
  }, [refreshAdminRestaurants, toast]);

  const updateStatus = async (restaurantId, status) => {
    const result = await setRestaurantStatus(restaurantId, status);
    if (result.error) toast(result.error, 'error');
  };

  const s = useMemo(() => {
    const valid = db.orders.filter((o) => o.status !== 'cancelled');
    const gmv = valid.reduce((a, o) => a + o.bill.total, 0);
    const platformRevenue = valid.reduce((a, o) => a + o.bill.platformFee + (o.bill.itemTotal * db.platform.commissionPct) / 100, 0);
    const customers = db.users.filter((u) => u.role === 'customer');
    const buyers = new Set(valid.map((o) => o.userId));
    const repeat = [...buyers].filter((u) => valid.filter((o) => o.userId === u).length > 1).length;
    const pay = Object.entries(valid.reduce((acc, o) => ({ ...acc, [o.payment.method]: (acc[o.payment.method] || 0) + 1 }), {})).map(([k, v]) => ({ name: PAY_LABEL[k], value: v }));
    const top = db.restaurants.map((r) => {
      const ro = valid.filter((o) => o.restaurantId === r.id);
      return { ...r, gmv: ro.reduce((a, o) => a + o.bill.total, 0), orders: ro.length, members: Object.values(db.loyalty).filter((l) => l.restaurantId === r.id).length };
    }).sort((a, b) => b.gmv - a.gmv);
    return { gmv, platformRevenue, customers: customers.length, orders: valid.length, retention: buyers.size ? Math.round((repeat / buyers.size) * 100) : 0, pay, top };
  }, [db]);
  const series = useMemo(() => dailySeries(db.orders, 60), [db.orders]);
  const pending = db.restaurants.filter((r) => r.status === 'pending');

  return (
    <div className="space-y-5">
      <PageHeader title="Platform overview" subtitle="Everything happening across Repeato" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard icon={IndianRupee} label="GMV (all time)" value={`₹${compact(s.gmv)}`} delta={12} />
        <StatCard icon={Percent} label="Platform revenue" value={`₹${compact(s.platformRevenue)}`} tone="green" sub={`${db.platform.commissionPct}% + fees`} />
        <StatCard icon={Store} label="Live restaurants" value={db.restaurants.filter((r) => r.status === 'active').length} tone="blue" sub={`${pending.length} pending`} />
        <StatCard icon={Users} label="Customers" value={s.customers} tone="violet" delta={15} />
        <StatCard icon={ShoppingBag} label="Orders" value={compact(s.orders)} tone="amber" delta={8} />
        <StatCard icon={Repeat} label="Repeat rate" value={`${s.retention}%`} tone="green" />
      </div>

      {pending.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/60 p-4">
          <h3 className="font-bold text-amber-900">Restaurants awaiting approval</h3>
          <div className="mt-3 space-y-2">
            {pending.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-white p-3">
                <span className="text-2xl">{r.emoji}</span>
                <div className="flex-1"><Link to={`/admin/restaurants/${r.id}`} className="font-semibold hover:text-brand-600">{r.name}</Link><div className="text-xs text-muted">{r.area} · GSTIN {r.settings.gstin} · applied {timeAgo(r.joinedAt)}</div></div>
                <Button size="sm" variant="outline" onClick={() => updateStatus(r.id, 'suspended')}>Reject</Button>
                <Button size="sm" onClick={() => updateStatus(r.id, 'active')}>Approve</Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="p-5 xl:col-span-2">
          <h3 className="font-bold">GMV – last 60 days</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer>
              <AreaChart data={series} margin={{ left: -10, right: 8 }}>
                <defs><linearGradient id="gmv" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FF7A00" stopOpacity={0.35} /><stop offset="100%" stopColor="#FF7A00" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid vertical={false} stroke="#eee" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#6B7280' }} tickLine={false} axisLine={false} minTickGap={30} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${compact(v)}`} />
                <Tooltip formatter={(v) => inr(v, { decimals: 0 })} contentStyle={{ borderRadius: 12, border: '1px solid #eee' }} />
                <Area type="monotone" dataKey="revenue" stroke="#FF7A00" strokeWidth={2.5} fill="url(#gmv)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="font-bold">Payment methods</h3>
          <div className="h-48">
            <ResponsiveContainer>
              <PieChart><Pie data={s.pay} dataKey="value" nameKey="name" innerRadius={50} outerRadius={78} paddingAngle={2}>{s.pay.map((_, i) => <Cell key={i} fill={PIE[i % PIE.length]} />)}</Pie><Tooltip /></PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-xs">{s.pay.map((p, i) => <span key={p.name} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: PIE[i % PIE.length] }} />{p.name} · {p.value}</span>)}</div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="p-2 sm:p-4 xl:col-span-2">
          <h3 className="px-2 pb-2 font-bold">Top restaurants</h3>
          <DataTable rows={s.top} onRowClick={(r) => nav(`/admin/restaurants/${r.id}`)} columns={[
            { key: 'name', label: 'Restaurant', render: (r) => <span className="font-semibold">{r.emoji} {r.name}</span> },
            { key: 'orders', label: 'Orders' },
            { key: 'gmv', label: 'GMV', render: (r) => inr(r.gmv, { decimals: 0 }) },
            { key: 'members', label: 'Loyalty members', hideMobile: true },
            { key: 'rating', label: 'Rating', hideMobile: true, render: (r) => `★ ${r.rating}` },
          ]} />
        </Card>
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between"><h3 className="font-bold">Recent activity</h3><Link to="/admin/audit" className="text-sm font-semibold text-brand-600">Audit log</Link></div>
          <div className="space-y-3">
            {db.auditLogs.slice(0, 7).map((a) => (
              <div key={a.id} className="flex items-start gap-2.5 text-sm">
                <Avatar name={a.actorName} size={28} />
                <div className="min-w-0 flex-1"><div className="truncate"><b>{a.actorName}</b> <code className="text-xs text-brand-700">{a.action}</code></div><div className="truncate text-xs text-muted">{a.target} · {timeAgo(a.at)}</div></div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
