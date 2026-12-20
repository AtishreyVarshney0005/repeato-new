import { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BadgePercent, Banknote, IndianRupee, Receipt, Repeat, ShoppingBag, Store, Users } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, DataTable, Avatar } from '../../components/ui/index.jsx';
import { inr, compact, timeAgo, PAY_LABEL } from '../../lib/format.js';
import { dailySeries } from '../restaurant/Dashboard.jsx';
import { useToast } from '../../components/ui/Toast.jsx';

const PIE = ['#FF7A00', '#FFA35C', '#D6D7DE', '#A78BFA', '#24C78A', '#35C5D2'];

export default function ADashboard() {
  const { db, currentUser, refreshAdminRestaurants, refreshAdminUsers, setRestaurantStatus } = useStore();
  const nav = useNavigate();
  const toast = useToast();

  useEffect(() => {
    let active = true;
    Promise.all([refreshAdminRestaurants(), refreshAdminUsers()]).then(([restaurantsResult, usersResult]) => {
      if (active && (restaurantsResult.error || usersResult.error)) {
        toast(restaurantsResult.error || usersResult.error, 'error');
      }
    });
    return () => { active = false; };
  }, [refreshAdminRestaurants, refreshAdminUsers, toast]);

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
  const totalPayments = s.pay.reduce((total, payment) => total + payment.value, 0);
  const paymentData = s.pay.length ? s.pay : [{ name: 'No payments', value: 1 }];
  const firstName = currentUser?.role === 'admin' ? 'Admin' : currentUser?.name?.split(' ')[0] || 'Admin';
  const metrics = [
    { icon: IndianRupee, label: 'GMV (all time)', value: `₹${compact(s.gmv)}`, tone: 'bg-orange-100 text-brand-600', foot: 'Gross merchandise value' },
    { icon: BadgePercent, label: 'Platform revenue', value: `₹${compact(s.platformRevenue)}`, tone: 'bg-orange-100 text-brand-600', foot: `${db.platform.commissionPct}% commission + fees` },
    { icon: Store, label: 'Live restaurants', value: db.restaurants.filter((r) => r.status === 'active').length, tone: 'bg-blue-100 text-blue-600', foot: `${pending.length} pending approval` },
    { icon: Users, label: 'Customers', value: s.customers, tone: 'bg-violet-100 text-violet-600', foot: 'Registered customers' },
    { icon: ShoppingBag, label: 'Orders', value: compact(s.orders), tone: 'bg-emerald-100 text-emerald-600', foot: 'All non-cancelled orders' },
    { icon: Repeat, label: 'Repeat rate', value: `${s.retention}%`, tone: 'bg-cyan-100 text-cyan-600', foot: 'Customers with repeat orders' },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-r from-[#fff8f1] via-[#fffaf6] to-[#ffe8d9] px-5 py-5 sm:px-8 sm:py-6">
        <div className="relative z-10">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">Platform overview</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Welcome back, {firstName}! <span aria-hidden="true">👋</span>
          </h1>
          <p className="mt-1 text-sm text-gray-600">Here&apos;s what&apos;s happening with Repeato today.</p>
        </div>
        <div aria-hidden="true" className="absolute -right-7 -top-20 h-52 w-52 rounded-full border-[22px] border-white/50" />
        <div aria-hidden="true" className="absolute right-8 top-10 h-24 w-24 rounded-full border-[12px] border-brand-200/50" />
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {metrics.map(({ icon: Icon, label, value, tone, foot }) => (
          <Card key={label} className="relative min-h-[142px] overflow-hidden border-white/80 bg-gradient-to-br from-white to-[#fffaf6] p-4 shadow-[0_6px_22px_rgba(25,25,25,0.05)] sm:p-4">
            <div className="flex items-start justify-between">
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}><Icon size={20} /></span>
            </div>
            <div className="relative z-10 mt-3 text-2xl font-extrabold tracking-tight text-ink">{value}</div>
            <div className="relative z-10 text-xs font-semibold text-gray-700">{label}</div>
            <div className="relative z-10 mt-1 truncate text-[11px] text-muted">{foot}</div>
            <div aria-hidden="true" className="absolute -bottom-9 -right-5 h-16 w-24 rounded-full bg-gradient-to-br from-brand-100/70 to-transparent" />
          </Card>
        ))}
      </div>

      {pending.length > 0 && (
        <Card className="border-amber-200/70 bg-amber-50/60 p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-amber-900">Restaurants awaiting approval</h3>
              <p className="mt-0.5 text-xs text-amber-800">{pending.length} application{pending.length === 1 ? '' : 's'} need review</p>
            </div>
            <Link to="/admin/restaurants" className="shrink-0 text-sm font-semibold text-amber-900 hover:underline">View all <ArrowRight className="ml-1 inline" size={14} /></Link>
          </div>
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

      <div className="grid gap-4 xl:grid-cols-5">
        <Card className="overflow-hidden p-4 sm:p-5 xl:col-span-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-orange-100 text-brand-600"><Receipt size={19} /></span>
              <div><h3 className="font-bold">GMV – last 60 days</h3><p className="text-xs text-muted">Daily order value across Repeato</p></div>
            </div>
            <Link to="/admin/transactions" className="inline-flex shrink-0 items-center gap-1 rounded-full bg-orange-50 px-3 py-2 text-xs font-semibold text-ink hover:bg-orange-100">
              View details <ArrowRight size={14} />
            </Link>
          </div>
          <div className="mt-4 h-56 sm:h-60">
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
        <Card className="p-4 sm:p-5 xl:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-orange-100 text-brand-600"><Banknote size={19} /></span>
              <div><h3 className="font-bold">Payment methods</h3><p className="text-xs text-muted">Order payment breakdown</p></div>
            </div>
            <Link to="/admin/transactions" className="shrink-0 rounded-full bg-gray-50 px-3 py-2 text-xs font-semibold text-ink hover:bg-gray-100">View all <ArrowRight className="ml-1 inline" size={13} /></Link>
          </div>
          <div className="mt-2 grid items-center gap-2 sm:grid-cols-[minmax(150px,1fr)_minmax(115px,0.9fr)]">
            <div className="relative mx-auto h-48 w-full max-w-[220px]">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={paymentData} dataKey="value" nameKey="name" innerRadius={61} outerRadius={86} paddingAngle={s.pay.length ? 2 : 0} stroke="none">
                    {paymentData.map((_, i) => <Cell key={i} fill={s.pay.length ? PIE[i % PIE.length] : '#E5E7EB'} />)}
                  </Pie>
                  {s.pay.length > 0 && <Tooltip />}
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-extrabold">{totalPayments ? '100%' : '0%'}</span>
                <span className="text-[11px] text-muted">Total payments</span>
              </div>
            </div>
            <div className="space-y-3">
              {s.pay.length ? s.pay.map((payment, i) => (
                <div key={payment.name} className="flex items-center gap-2 text-xs">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: PIE[i % PIE.length] }} />
                  <span className="min-w-0 flex-1 truncate text-gray-600">{payment.name}</span>
                  <span className="font-bold text-ink">{Math.round((payment.value / totalPayments) * 100)}%</span>
                </div>
              )) : <p className="text-xs leading-5 text-muted">Payment data will appear here as orders come in.</p>}
            </div>
          </div>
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
