import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { IndianRupee, ShoppingBag, Repeat, Coins, ChevronRight, TrendingUp, TrendingDown, CalendarDays, Store, Megaphone, Plus } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { Card, StatusBadge, Select } from '../../components/ui/index.jsx';
import { getRestaurantImage } from '../../components/RestaurantBits.jsx';
import { inr, compact, timeAgo, MODE_LABEL } from '../../lib/format.js';
import { useMyRestaurant } from './useMyRestaurant.js';
import campaignBackground from '../../../assets/For_restraunt_bg.webp';
import topItemFallback from '../../../assets/story-salad.webp';

const CHANNEL_COLORS = ['#fb923c', '#8b5cf6', '#f97316'];
const metricCardStyles = [
  'border-orange-100 bg-gradient-to-br from-orange-50 via-white to-amber-50/80',
  'border-violet-100 bg-gradient-to-br from-violet-50 via-white to-purple-50/80',
  'border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-green-50/80',
  'border-fuchsia-100 bg-gradient-to-br from-fuchsia-50 via-white to-purple-50/80',
];
const metricIconStyles = [
  'bg-orange-100 text-orange-600',
  'bg-violet-100 text-violet-600',
  'bg-emerald-100 text-emerald-600',
  'bg-fuchsia-100 text-fuchsia-600',
];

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
  const { restaurant: r, orders, customers, campaigns, menu } = useMyRestaurant();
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
  const metrics = [
    { icon: IndianRupee, label: 'Revenue', value: inr(stats.rev, { decimals: 0 }), delta: stats.revDelta, note: `AOV ${inr(stats.aov, { decimals: 0 })}` },
    { icon: ShoppingBag, label: 'Orders', value: stats.count, delta: stats.countDelta },
    { icon: Repeat, label: 'Repeat customer rate', value: `${stats.repeatRate}%`, note: `${customers.length} loyalty members` },
    { icon: Coins, label: 'Coins issued / redeemed', value: `${compact(stats.coinsIssued)} / ${compact(stats.coinsRedeemed)}` },
  ];
  const channelData = stats.byMode.some((channel) => channel.orders > 0)
    ? stats.byMode
    : [{ mode: 'No orders', orders: 1 }];
  const maxItemQty = Math.max(1, ...stats.topItems.map((item) => item.qty));
  const restaurantImage = getRestaurantImage(r);

  return (
    <div className="space-y-5 pb-6">
      <section className="relative isolate overflow-hidden rounded-[26px] border border-orange-100/80 bg-gradient-to-br from-[#fffaf6] via-[#fff6ed] to-[#ffeddc] p-4 shadow-[0_12px_34px_rgba(154,79,24,0.08)] sm:p-6">
        {restaurantImage && <img aria-hidden="true" src={restaurantImage} alt="" className="pointer-events-none absolute inset-y-0 right-0 h-full w-[58%] object-cover object-[center_44%] opacity-55 mix-blend-multiply sm:w-[48%] sm:opacity-70" />}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#fffaf6] via-[#fff8f1]/90 to-[#fff3e5]/20" />
        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-orange-100 text-orange-600 shadow-sm"><Store size={23} /></span>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#171513] sm:text-3xl">Dashboard</h1>
              <p className="mt-0.5 text-sm text-gray-600">Here&apos;s what&apos;s happening at {r.name}{r.city ? `, ${r.city}` : ''}.</p>
            </div>
          </div>
          <label className="flex items-center gap-2 self-start rounded-2xl border border-white/90 bg-white/90 px-3 py-2 shadow-sm backdrop-blur sm:self-auto">
            <CalendarDays size={17} className="text-brand-600" />
            <span className="sr-only">Dashboard date range</span>
            <Select className="!w-36 !border-0 !bg-transparent !px-1 !py-1 !text-sm !font-semibold shadow-none focus:!ring-0" value={range} onChange={(e) => setRange(Number(e.target.value))}>
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </Select>
          </label>
        </div>
      </section>

      {r.status !== 'active' && <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">Your restaurant is <b>{r.status}</b>. Customers can&apos;t see it until an admin approves it.</div>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map(({ icon: Icon, label, value, delta, note }, index) => (
          <Card key={label} className={`relative isolate min-h-[130px] overflow-hidden p-3.5 sm:min-h-[146px] sm:p-5 ${metricCardStyles[index]}`}>
            <span aria-hidden="true" className="pointer-events-none absolute -right-7 -top-8 h-24 w-24 rounded-full border-[12px] border-white/45" />
            <div className="relative flex items-start justify-between gap-2">
              <span className={`grid h-10 w-10 place-items-center rounded-2xl ${metricIconStyles[index]}`}><Icon size={20} /></span>
              {delta != null && (
                <span className={`inline-flex items-center gap-0.5 text-[11px] font-bold ${delta >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {delta >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                  {delta >= 0 ? '+' : ''}{delta}%
                </span>
              )}
            </div>
            <div className="relative mt-3 truncate text-xl font-extrabold tracking-tight text-[#171513] sm:text-2xl">{value}</div>
            <div className="relative truncate text-xs font-medium text-gray-600">{label}</div>
            {note && <div className="relative mt-1 truncate text-[11px] text-gray-500">{note}</div>}
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="overflow-hidden bg-white/95 p-4 sm:p-5 xl:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#171513] sm:text-lg">Revenue trend</h2>
              <p className="mt-0.5 text-xs text-gray-500">Sales performance over the selected period</p>
            </div>
            <span className="hidden rounded-full border border-orange-100 bg-orange-50/80 px-3 py-1.5 text-xs font-semibold text-gray-600 sm:inline-flex">{range} days</span>
          </div>
          <div className="mt-4 h-56 sm:h-64">
            <ResponsiveContainer>
              <AreaChart data={series} margin={{ left: -10, right: 8, top: 8 }}>
                <defs><linearGradient id="rv" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FF7A00" stopOpacity={0.35} /><stop offset="100%" stopColor="#FF7A00" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid vertical={false} stroke="#eee7df" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#6B7280' }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${compact(v)}`} />
                <Tooltip formatter={(v) => inr(v, { decimals: 0 })} contentStyle={{ borderRadius: 14, border: '1px solid #f1e7df', boxShadow: '0 10px 24px rgba(74,49,28,.1)' }} />
                <Area type="monotone" dataKey="revenue" stroke="#FF7A00" strokeWidth={2.5} fill="url(#rv)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="overflow-hidden bg-white/95 p-4 sm:p-5">
          <div>
            <h2 className="text-base font-extrabold text-[#171513] sm:text-lg">Orders by channel</h2>
            <p className="mt-0.5 text-xs text-gray-500">Order distribution by mode</p>
          </div>
          <div className="mt-2 flex min-h-[220px] items-center gap-1">
            <div className="relative h-52 min-w-0 flex-1">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={channelData} dataKey="orders" nameKey="mode" cx="50%" cy="50%" innerRadius="60%" outerRadius="83%" paddingAngle={3} stroke="none">
                    {channelData.map((entry, index) => <Cell key={entry.mode} fill={entry.mode === 'No orders' ? '#f3eee9' : CHANNEL_COLORS[index % CHANNEL_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(value, name) => [name === 'No orders' ? 0 : value, name]} contentStyle={{ borderRadius: 12, border: '1px solid #f1e7df' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-extrabold text-[#171513]">{stats.count}</span>
                <span className="text-[11px] text-gray-500">Total orders</span>
              </div>
            </div>
            <div className="w-[116px] shrink-0 space-y-3">
              {stats.byMode.map((channel, index) => (
                <div key={channel.mode} className="flex items-center gap-2 text-[11px]">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: CHANNEL_COLORS[index % CHANNEL_COLORS.length] }} />
                  <span className="min-w-0 flex-1 truncate text-gray-600">{channel.mode}</span>
                  <span className="font-bold text-gray-800">{channel.orders}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="relative isolate min-h-[210px] overflow-hidden bg-white/95 p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-[#171513]">Live orders</h2>
            <Link to="/restaurant/orders" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600">Open board <ChevronRight size={14} /></Link>
          </div>
          {live.length ? (
            <div className="space-y-2">
              {live.slice(0, 5).map((o) => (
                <div key={o.id} className="flex items-center justify-between gap-2 rounded-xl bg-orange-50/70 p-3 text-sm">
                  <div className="min-w-0"><b>#{o.id}</b> · {MODE_LABEL[o.mode]}{o.table && ` T${o.table}`}<div className="text-xs text-muted">{timeAgo(o.createdAt)}</div></div>
                  <StatusBadge status={o.status} />
                </div>
              ))}
            </div>
          ) : (
            <div className="relative mt-2 flex min-h-[120px] items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-orange-50 via-white to-amber-50 p-3">
              <div className="relative z-10 min-w-0">
                <span className="mb-2 grid h-9 w-9 place-items-center rounded-xl bg-orange-100 text-orange-600"><ShoppingBag size={18} /></span>
                <p className="text-sm font-bold text-[#171513]">No live orders right now</p>
                <p className="mt-0.5 text-xs text-gray-500">New orders will appear here in real time.</p>
              </div>
              {restaurantImage && <img src={restaurantImage} alt="" aria-hidden="true" className="absolute -right-2 bottom-0 h-full w-32 object-cover opacity-25 [mask-image:linear-gradient(to_right,transparent,black_45%)]" />}
            </div>
          )}
        </Card>
        <Card className="min-h-[210px] overflow-hidden bg-white/95 p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#171513]">Top items</h2>
            <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-semibold text-brand-700">By quantity</span>
          </div>
          {stats.topItems.length ? (
            <div className="space-y-3">
              {stats.topItems.slice(0, 4).map((item, index) => {
                const menuItem = menu.find((entry) => entry.name === item.name);
                return (
                  <div key={item.name} className="flex min-w-0 items-center gap-2.5">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-orange-50 text-xs font-bold text-orange-600">{index + 1}</span>
                    <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-orange-50 text-xl">
                      {menuItem?.image ? <img src={menuItem.image} alt="" className="h-full w-full object-cover" /> : <img src={topItemFallback} alt="" className="h-full w-full object-cover" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-bold text-gray-800">{item.name}</span>
                        <span className="shrink-0 text-gray-500">{item.qty} sold</span>
                      </span>
                      <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-orange-100">
                        <span className="block h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400" style={{ width: `${Math.max(12, (item.qty / maxItemQty) * 100)}%` }} />
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex min-h-[130px] flex-col items-center justify-center rounded-2xl bg-orange-50/65 px-3 text-center">
              <ShoppingBag size={21} className="text-orange-500" />
              <p className="mt-2 text-sm font-semibold text-gray-700">Top items will show here</p>
              <p className="mt-0.5 text-xs text-gray-500">Items appear after your first orders.</p>
            </div>
          )}
        </Card>
        <Card className="min-h-[210px] overflow-hidden bg-white/95 p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-[#171513]">Top campaigns</h2>
            <Link to="/restaurant/campaigns" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600">View all <ChevronRight size={14} /></Link>
          </div>
          {campaigns.length ? (
            <div className="space-y-2.5">
              {campaigns.slice(0, 3).map((campaign) => (
                <div key={campaign.id} className="flex items-center gap-3 overflow-hidden rounded-2xl border border-orange-100/70 bg-cover bg-center p-3" style={{ backgroundImage: `linear-gradient(rgba(255, 247, 235, 0.76), rgba(255, 247, 235, 0.76)), url(${campaignBackground})` }}>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/85 text-xl shadow-sm">{campaign.emoji || '🎁'}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-gray-800">{campaign.name}</div>
                    <div className="text-xs text-gray-600">{campaign.reach ? Math.round((campaign.redeemed / campaign.reach) * 100) : 0}% redemption</div>
                  </div>
                  <ChevronRight size={16} className="shrink-0 text-orange-500" />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex min-h-[130px] flex-col items-center justify-center overflow-hidden rounded-2xl bg-cover bg-center px-3 text-center" style={{ backgroundImage: `linear-gradient(rgba(255, 250, 243, 0.72), rgba(255, 250, 243, 0.72)), url(${campaignBackground})` }}>
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-orange-100 text-orange-600"><Megaphone size={18} /></span>
              <p className="mt-2 text-sm font-semibold text-gray-700">No campaigns yet</p>
              <Link to="/restaurant/campaigns/new" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand-600"><Plus size={14} /> Create a campaign</Link>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
