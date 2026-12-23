import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BadgePercent, Banknote, IndianRupee, MessageSquare, Receipt, Repeat, ShoppingBag, Star, Store, Users } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, DataTable, Avatar } from '../../components/ui/index.jsx';
import { Cover } from '../../components/RestaurantBits.jsx';
import { inr, compact, timeAgo, PAY_LABEL } from '../../lib/format.js';
import { dailySeries } from '../restaurant/Dashboard.jsx';
import { useToast } from '../../components/ui/Toast.jsx';

const PIE = ['#FF7A00', '#FFA35C', '#D6D7DE', '#A78BFA', '#24C78A', '#35C5D2'];

export default function ADashboard() {
  const { db, currentUser, getAdminDashboard, getAdminReviews, refreshAdminRestaurants, refreshAdminUsers, setRestaurantStatus } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  const [reviewData, setReviewData] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      getAdminDashboard(),
      refreshAdminRestaurants(),
      refreshAdminUsers(),
      getAdminReviews(1, 5, '', false),
    ]).then(([dashboardResult, restaurantsResult, usersResult, reviewsResult]) => {
      if (!active) return;
      if (dashboardResult.error || restaurantsResult.error || usersResult.error || reviewsResult.error) {
        toast(dashboardResult.error || restaurantsResult.error || usersResult.error || reviewsResult.error, 'error');
      }
      if (!dashboardResult.error) setDashboardData(dashboardResult);
      if (!reviewsResult.error) setReviewData(reviewsResult);
    });
    return () => { active = false; };
  }, [getAdminDashboard, getAdminReviews, refreshAdminRestaurants, refreshAdminUsers, toast]);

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
    const top = db.restaurants.map((r) => {
      const ro = valid.filter((o) => o.restaurantId === r.id);
      return { ...r, gmv: ro.reduce((a, o) => a + o.bill.total, 0), orders: ro.length, members: Object.values(db.loyalty).filter((l) => l.restaurantId === r.id).length };
    }).sort((a, b) => b.gmv - a.gmv);
    return { gmv, platformRevenue, customers: customers.length, orders: valid.length, retention: buyers.size ? Math.round((repeat / buyers.size) * 100) : 0, top };
  }, [db]);
  const series = useMemo(() => {
    const dailyGmv = new Map((dashboardData?.gmvLast60Days || []).map((entry) => [entry.date, entry]));
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - 59);
    return Array.from({ length: 60 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      const entry = dailyGmv.get(dateKey);
      return {
        date: dateKey,
        day: date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        revenue: Number(entry?.gmv || 0),
        orders: Number(entry?.orders || 0),
      };
    });
  }, [dashboardData?.gmvLast60Days]);
  const pending = db.restaurants.filter((r) => r.status === 'pending');
  const paymentData = (dashboardData?.paymentMethods || []).map(({ method, orderCount }) => ({
    name: PAY_LABEL[method] || method,
    value: Number(orderCount),
  }));
  const totalMethodOrders = paymentData.reduce((total, payment) => total + payment.value, 0);
  const hasGmv = series.some((entry) => entry.orders > 0);
  const reviewSummary = reviewData?.summary;
  const reviewMetrics = [
    { icon: Store, label: 'Restaurant average', value: reviewSummary?.restaurantReviewCount ? `${Number(reviewSummary.averageRestaurantRating).toFixed(2)} / 5` : '— / 5', tone: 'bg-orange-100 text-brand-600', foot: `${reviewSummary?.restaurantReviewCount || 0} ratings` },
    { icon: Star, label: 'Repeato average', value: reviewSummary?.platformReviewCount ? `${Number(reviewSummary.averagePlatformRating).toFixed(2)} / 5` : '— / 5', tone: 'bg-violet-100 text-violet-600', foot: `${reviewSummary?.platformReviewCount || 0} ratings` },
    { icon: Star, label: 'Food average', value: reviewSummary?.foodReviewCount ? `${Number(reviewSummary.averageFoodRating).toFixed(2)} / 5` : '— / 5', tone: 'bg-emerald-100 text-emerald-600', foot: `${reviewSummary?.foodReviewCount || 0} item ratings` },
    { icon: MessageSquare, label: 'Total reviews', value: reviewSummary?.totalReviews ?? '—', tone: 'bg-blue-100 text-blue-600', foot: 'Across all categories' },
  ];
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

      <section aria-label="Customer ratings" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {reviewMetrics.map(({ icon: Icon, label, value, tone, foot }) => (
          <Card key={label} className="flex min-w-0 items-center gap-3 border-orange-100/70 bg-white/90 p-3 sm:p-4">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}><Icon size={19} /></span>
            <div className="min-w-0">
              <p className="truncate text-lg font-extrabold tracking-tight text-ink sm:text-xl">{value}</p>
              <p className="truncate text-xs font-semibold text-gray-700">{label}</p>
              <p className="truncate text-[11px] text-muted">{foot}</p>
            </div>
          </Card>
        ))}
      </section>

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
              <div><h3 className="font-bold">GMV – last 60 days</h3><p className="text-xs text-muted">Completed, paid orders · daily gross order value</p></div>
            </div>
            <Link to="/admin/transactions" className="inline-flex shrink-0 items-center gap-1 rounded-full bg-orange-50 px-3 py-2 text-xs font-semibold text-ink hover:bg-orange-100">
              View details <ArrowRight size={14} />
            </Link>
          </div>
          <div className="mt-4 grid h-56 place-items-center sm:h-60">
            {!dashboardData ? <p className="text-sm text-muted" role="status">Loading 60-day GMV…</p> : hasGmv ? (
              <ResponsiveContainer>
                <AreaChart data={series} margin={{ left: -10, right: 8 }}>
                  <defs><linearGradient id="gmv" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FF7A00" stopOpacity={0.35} /><stop offset="100%" stopColor="#FF7A00" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid vertical={false} stroke="#eee" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#6B7280' }} tickLine={false} axisLine={false} minTickGap={30} />
                  <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${compact(v)}`} />
                  <Tooltip
                    labelFormatter={(_label, payload) => payload?.[0]?.payload?.date
                      ? new Date(`${payload[0].payload.date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                      : _label}
                    formatter={(value) => inr(value, { decimals: 0 })}
                    contentStyle={{ borderRadius: 12, border: '1px solid #eee' }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#FF7A00" strokeWidth={2.5} fill="url(#gmv)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-muted">No completed, paid orders in the last 60 days.</p>}
          </div>
        </Card>
        <Card className="p-4 sm:p-5 xl:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-orange-100 text-brand-600"><Banknote size={19} /></span>
              <div><h3 className="font-bold">Payment methods</h3><p className="text-xs text-muted">Non-cancelled orders · last 60 days</p></div>
            </div>
            <Link to="/admin/transactions" className="shrink-0 rounded-full bg-gray-50 px-3 py-2 text-xs font-semibold text-ink hover:bg-gray-100">View all <ArrowRight className="ml-1 inline" size={13} /></Link>
          </div>
          <div className="mt-2 grid items-center gap-2 sm:grid-cols-[minmax(150px,1fr)_minmax(115px,0.9fr)]">
            <div className="relative mx-auto h-48 w-full max-w-[220px]">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={paymentData.length ? paymentData : [{ name: 'No orders', value: 1 }]} dataKey="value" nameKey="name" innerRadius={61} outerRadius={86} paddingAngle={paymentData.length ? 2 : 0} stroke="none">
                    {(paymentData.length ? paymentData : [{ name: 'No orders', value: 1 }]).map((_, i) => <Cell key={i} fill={paymentData.length ? PIE[i % PIE.length] : '#E5E7EB'} />)}
                  </Pie>
                  {paymentData.length > 0 && <Tooltip />}
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-extrabold">{totalMethodOrders}</span>
                <span className="text-[11px] text-muted">orders</span>
              </div>
            </div>
            <div className="space-y-3">
              {!dashboardData ? <p className="text-xs leading-5 text-muted" role="status">Loading payment data…</p> : paymentData.length ? paymentData.map((payment, i) => (
                <div key={payment.name} className="flex items-center gap-2 text-xs">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: PIE[i % PIE.length] }} />
                  <span className="min-w-0 flex-1 truncate text-gray-600">{payment.name}</span>
                  <span className="font-bold text-ink">{Math.round((payment.value / totalMethodOrders) * 100)}% · {payment.value}</span>
                </div>
              )) : <p className="text-xs leading-5 text-muted">No non-cancelled orders in the last 60 days.</p>}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="p-2 sm:p-4 xl:col-span-2">
          <h3 className="px-2 pb-2 font-bold">Top restaurants</h3>
          <DataTable rows={s.top} onRowClick={(r) => nav(`/admin/restaurants/${r.id}`)} columns={[
            { key: 'name', label: 'Restaurant', render: (r) => <span className="flex items-center gap-2.5"><Cover restaurant={r} className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-gray-100" /><span className="font-semibold">{r.name}</span></span> },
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

      <Card className="p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-bold">Recent customer feedback</h3>
            <p className="text-xs text-muted">Latest ratings across Repeato</p>
          </div>
          <Link to="/admin/reviews" className="shrink-0 text-sm font-semibold text-brand-600">View all reviews <ArrowRight className="ml-1 inline" size={14} /></Link>
        </div>
        {reviewData?.reviews?.length ? (
          <div className="divide-y divide-orange-100">
            {reviewData.reviews.map((review) => (
              <div key={`${review.category}-${review.id}`} className="flex flex-wrap items-start gap-2.5 py-3 first:pt-1 last:pb-1">
                <Avatar name={review.customerName} size={30} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                    <b>{review.customerName}</b>
                    <span className="capitalize text-brand-700">{review.category === 'platform' ? 'Repeato' : review.category}</span>
                    {review.itemName && <span className="text-gray-500">· {review.itemName}</span>}
                    <span className="font-bold text-amber-600">★ {review.rating}/5</span>
                  </div>
                  <p className="mt-0.5 break-words text-xs leading-5 text-gray-600">{review.feedback || 'No written feedback provided.'}</p>
                </div>
                <span className="shrink-0 text-[11px] text-muted">{timeAgo(review.createdAt)}</span>
              </div>
            ))}
          </div>
        ) : <p className="py-5 text-center text-sm text-muted">Customer reviews will appear here as they come in.</p>}
      </Card>
    </div>
  );
}
