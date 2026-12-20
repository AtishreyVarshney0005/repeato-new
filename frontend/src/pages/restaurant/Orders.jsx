import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Armchair, ArrowRight, Banknote, BarChart3, Bike, CalendarDays, Check, ChevronRight,
  CircleCheck, Clock3, CookingPot, Gift, Megaphone, ShoppingBag, Store, Utensils, X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, DataTable, Modal, Select, StatusBadge, Tabs, VegMark, cx } from '../../components/ui/index.jsx';
import { Cover } from '../../components/RestaurantBits.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { inr, dateTime, timeAgo, MODE_LABEL, PAY_LABEL, ORDER_STATUS, nextStatus } from '../../lib/format.js';
import { useMyRestaurant } from './useMyRestaurant.js';
import BillSummary from '../customer/BillSummary.jsx';

const ModeIcon = { 'dine-in': Armchair, delivery: Bike, takeaway: ShoppingBag };
const metricStyles = [
  'border-orange-100 bg-gradient-to-br from-orange-50 via-white to-amber-50/80 text-orange-600',
  'border-amber-100 bg-gradient-to-br from-amber-50 via-white to-orange-50/80 text-amber-600',
  'border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-green-50/80 text-emerald-600',
  'border-orange-100 bg-gradient-to-br from-orange-50 via-white to-yellow-50/80 text-orange-500',
];
const metricIcons = [ShoppingBag, CookingPot, CircleCheck, Clock3];
const metricLabels = ['Total Orders', 'Live Orders', 'Completed', 'Preparing'];

function nextActionLabel(order) {
  const next = nextStatus(order);
  if (next === 'accepted') return 'Accept order';
  if (next === 'preparing') return 'Start preparing';
  if (next === 'ready') return 'Mark ready';
  if (next === 'out_for_delivery') return 'Dispatch order';
  if (next === 'completed') return order.mode === 'delivery' ? 'Complete delivery' : 'Complete order';
  return '';
}

export default function ROrders() {
  const { db, updateOrderStatus } = useStore();
  const { restaurant, orders } = useMyRestaurant();
  const toast = useToast();
  const [view, setView] = useState('live');
  const [open, setOpen] = useState(null);
  const [filter, setFilter] = useState('all');
  const [period, setPeriod] = useState('today');

  const periodOrders = useMemo(() => {
    if (period === 'all') return orders;
    const start = new Date();
    if (period === 'today') start.setHours(0, 0, 0, 0);
    else start.setDate(start.getDate() - Number(period) + 1);
    const startTime = start.getTime();
    return orders.filter((order) => order.createdAt >= startTime);
  }, [orders, period]);
  const live = orders
    .filter((order) => !['completed', 'cancelled'].includes(order.status))
    .sort((a, b) => b.createdAt - a.createdAt);
  const completedCount = periodOrders.filter((order) => order.status === 'completed').length;
  const preparingCount = periodOrders.filter((order) => order.status === 'preparing').length;
  const customer = (order) => db.users.find((user) => user.id === order.userId);
  const history = periodOrders.filter((order) => filter === 'all' || order.status === filter);

  const advance = async (order) => {
    const status = nextStatus(order);
    if (!status) return false;
    const result = await updateOrderStatus(order.id, status);
    if (result?.error) {
      toast(result.error, 'error');
      return false;
    }
    toast(`#${order.id} → ${ORDER_STATUS[status].label}`);
    return true;
  };

  const reject = async (order) => {
    const result = await updateOrderStatus(order.id, 'cancelled');
    if (result?.error) {
      toast(result.error, 'error');
      return false;
    }
    toast(`#${order.id} rejected`, 'info');
    return true;
  };

  const collectCash = async (order) => {
    const result = await updateOrderStatus(order.id, 'completed');
    if (result?.error) {
      toast(result.error, 'error');
      return;
    }
    setOpen(null);
    toast('Cash collected · order completed');
  };

  const OrderCard = ({ order }) => {
    const Icon = ModeIcon[order.mode] || ShoppingBag;
    const next = nextStatus(order);
    const itemCount = order.items.reduce((total, item) => total + item.qty, 0);
    return (
      <Card className="overflow-hidden border border-orange-100/80 bg-white/95 p-3 shadow-[0_12px_30px_rgba(74,49,28,0.07)] sm:p-4">
        <div className="grid gap-4 sm:grid-cols-[128px_minmax(0,1fr)] lg:grid-cols-[148px_minmax(0,1fr)_220px]">
          <div className="relative h-28 overflow-hidden rounded-2xl bg-orange-50 sm:h-32 lg:h-full lg:min-h-[136px]">
            {restaurant
              ? <Cover restaurant={restaurant} className="h-full w-full" />
              : <span className="grid h-full place-items-center text-4xl" aria-hidden="true">🍽️</span>}
          </div>

          <div className="flex min-w-0 flex-col justify-center">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setOpen(order)} className="max-w-full truncate text-left text-base font-extrabold tracking-tight text-[#171513] hover:text-brand-600">
                #{order.id}
              </button>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Live
              </span>
              <StatusBadge status={order.status} />
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-gray-600">
              <span className="inline-flex items-center gap-1.5"><Icon size={15} className="text-brand-500" />{MODE_LABEL[order.mode]}{order.table && ` · Table ${order.table}`}</span>
              {customer(order)?.name && <span>{customer(order).name}</span>}
            </div>

            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-gray-700">
              {order.items.slice(0, 3).map((item) => (
                <span key={item.itemId} className="inline-flex items-center gap-1.5">
                  <span className="font-bold text-gray-900">{item.qty}×</span>{item.name}
                </span>
              ))}
              {itemCount > 3 && <span className="text-xs text-gray-500">+{itemCount - 3} more</span>}
            </div>
            {order.note && <p className="mt-1 truncate text-xs italic text-amber-700">“{order.note}”</p>}

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-orange-100/80 pt-2.5 text-xs text-gray-500">
              <span className="inline-flex items-center gap-1.5"><Clock3 size={14} />Ordered {timeAgo(order.createdAt)}</span>
              <span className="inline-flex items-center gap-1.5"><Banknote size={14} />{PAY_LABEL[order.payment.method]}</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-orange-100/80 pt-3 sm:col-span-2 lg:col-span-1 lg:flex-col lg:items-stretch lg:justify-center lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
            <div>
              <div className="text-xl font-extrabold tracking-tight text-[#171513]">{inr(order.bill.total)}</div>
              <div className="mt-0.5 text-[11px] text-gray-500">{order.payment.status === 'paid' ? 'Paid' : PAY_LABEL[order.payment.method]}</div>
            </div>
            <div className="flex items-center gap-2 lg:flex-col">
              {order.status === 'placed' && (
                <Button size="sm" variant="outline" onClick={() => reject(order)} aria-label="Reject order" className="!h-10 !w-10 !px-0 text-red-600">
                  <X size={16} />
                </Button>
              )}
              {next && (
                <Button size="sm" onClick={() => advance(order)} icon={order.status === 'placed' ? Check : ChevronRight} className="!h-10 whitespace-nowrap !rounded-full !px-4 lg:w-full">
                  {nextActionLabel(order)}
                </Button>
              )}
            </div>
          </div>
        </div>
      </Card>
    );
  };

  const rangeLabel = { today: 'Today', 7: 'Last 7 days', 30: 'Last 30 days', all: 'All time' }[period];
  const metrics = [periodOrders.length, live.length, completedCount, preparingCount];

  return (
    <div className="space-y-5 pb-6">
      <section className="relative isolate overflow-hidden rounded-[26px] border border-orange-100/80 bg-gradient-to-br from-[#fffaf6] via-[#fff6ed] to-[#ffeddc] p-4 shadow-[0_12px_34px_rgba(154,79,24,0.08)] sm:p-6">
        {restaurant && (
          <Cover restaurant={restaurant} className="pointer-events-none absolute inset-y-0 right-0 h-full w-[55%] opacity-35 mix-blend-multiply sm:w-[42%]" />
        )}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#fffaf6] via-[#fff8f1]/90 to-[#fff3e5]/15" />
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#171513] sm:text-3xl">Orders</h1>
            <p className="mt-0.5 text-sm text-gray-600">{live.length} live · {periodOrders.length} total orders · {rangeLabel}</p>
          </div>
          <label className="flex items-center gap-2 self-start rounded-2xl border border-white/90 bg-white/90 px-3 py-2 shadow-sm backdrop-blur sm:self-auto">
            <CalendarDays size={17} className="text-brand-600" />
            <span className="sr-only">Filter order period</span>
            <Select className="!w-36 !border-0 !bg-transparent !px-1 !py-1 !text-sm !font-semibold shadow-none focus:!ring-0" value={period} onChange={(event) => setPeriod(event.target.value)}>
              <option value="today">Today</option>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="all">All time</option>
            </Select>
          </label>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map((value, index) => {
          const Icon = metricIcons[index];
          return (
            <Card key={metricLabels[index]} className={cx('relative isolate min-h-[112px] overflow-hidden border p-3.5 sm:min-h-[128px] sm:p-4', metricStyles[index])}>
              <span aria-hidden="true" className="pointer-events-none absolute -right-6 -top-7 h-20 w-20 rounded-full border-[10px] border-white/55" />
              <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-white/90 shadow-sm"><Icon size={18} /></span>
              <div className="relative mt-3 text-2xl font-extrabold leading-none text-[#171513]">{value}</div>
              <div className="relative mt-1 text-xs font-medium text-gray-600">{metricLabels[index]}</div>
            </Card>
          );
        })}
      </div>

      <div className="rounded-full border border-orange-100/80 bg-white/75 p-1.5 shadow-sm backdrop-blur sm:inline-flex">
        <Tabs
          value={view}
          onChange={setView}
          tabs={[
            { value: 'live', label: 'Live Orders', count: live.length },
            { value: 'all', label: 'All Orders', count: periodOrders.length },
          ]}
        />
      </div>

      {view === 'live' ? (
        <div className="space-y-3">
          {live.map((order) => <OrderCard key={order.id} order={order} />)}
          {!live.length && (
            <Card className="flex min-h-[210px] flex-col items-center justify-center bg-white/90 p-6 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-50 text-brand-500"><ShoppingBag size={23} /></span>
              <h2 className="mt-3 font-bold text-[#171513]">No live orders right now</h2>
              <p className="mt-1 max-w-sm text-sm text-gray-500">New customer orders will appear here as soon as they come in.</p>
            </Card>
          )}
        </div>
      ) : (
        <Card className="p-2 sm:p-4">
          <div className="mb-3 flex flex-wrap gap-2 px-2">
            {['all', 'completed', 'cancelled', 'placed', 'preparing'].map((status) => (
              <button key={status} onClick={() => setFilter(status)} className={cx('rounded-full px-3 py-1 text-xs font-semibold capitalize', filter === status ? 'bg-brand-500 text-white' : 'bg-canvas text-gray-600')}>{status}</button>
            ))}
          </div>
          <DataTable rows={history.slice(0, 80)} onRowClick={setOpen} columns={[
            { key: 'id', label: 'Order', render: (order) => <b>#{order.id}</b> },
            { key: 'customer', label: 'Customer', render: (order) => customer(order)?.name || '—' },
            { key: 'mode', label: 'Type', render: (order) => MODE_LABEL[order.mode] },
            { key: 'items', label: 'Items', hideMobile: true, render: (order) => order.items.reduce((total, item) => total + item.qty, 0) },
            { key: 'gst', label: 'GST', hideMobile: true, render: (order) => inr(order.bill.gst) },
            { key: 'total', label: 'Total', render: (order) => <b>{inr(order.bill.total)}</b> },
            { key: 'pay', label: 'Payment', hideMobile: true, render: (order) => PAY_LABEL[order.payment.method] },
            { key: 'status', label: 'Status', render: (order) => <StatusBadge status={order.status} /> },
            { key: 'at', label: 'Date', hideMobile: true, render: (order) => <span className="text-xs text-muted">{dateTime(order.createdAt)}</span> },
          ]} />
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-orange-100 text-orange-600"><Megaphone size={21} /></span>
              <div><h2 className="font-extrabold text-[#171513]">Quick actions</h2><p className="text-xs text-gray-500">Manage your restaurant quickly</p></div>
            </div>
            <Link to="/restaurant" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600">Dashboard <ArrowRight size={14} /></Link>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[
              { to: '/restaurant/menu', label: 'Update menu', icon: Utensils },
              { to: '/restaurant/campaigns', label: 'View rewards', icon: Gift },
              { to: '/restaurant', label: 'Check analytics', icon: BarChart3 },
            ].map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} className="inline-flex items-center justify-center gap-2 rounded-full border border-orange-100 bg-orange-50/70 px-3 py-2.5 text-xs font-bold text-gray-700 transition hover:border-orange-200 hover:bg-orange-100/70">
                <Icon size={15} className="text-brand-600" />{label}
              </Link>
            ))}
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4 sm:gap-4 sm:p-5">
          {restaurant
            ? <Cover restaurant={restaurant} className="h-[68px] w-[82px] shrink-0 rounded-xl" />
            : <span className="grid h-[68px] w-[82px] shrink-0 place-items-center rounded-xl bg-orange-100 text-3xl"><Store size={25} /></span>}
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-gray-500">Restaurant profile</div>
            <div className="truncate font-extrabold text-[#171513]">{restaurant?.name || 'Your restaurant'}</div>
            <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700"><span className="h-2 w-2 rounded-full bg-emerald-500" />{restaurant?.status === 'active' ? 'Live' : restaurant?.status || 'Profile'}</div>
          </div>
          <Link to="/restaurant/profile" className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-3 py-2 text-xs font-bold text-white shadow-sm sm:px-4">Update profile <ChevronRight size={15} /></Link>
        </Card>
      </div>

      <Modal open={!!open} onClose={() => setOpen(null)} title={open ? `Order #${open.id}` : ''}
        footer={open && !['completed', 'cancelled'].includes(open.status) && (
          <>
            {open.payment.method === 'cash' && open.payment.status !== 'paid' && <Button variant="outline" icon={Banknote} onClick={() => collectCash(open)}>Cash collected &amp; complete</Button>}
            {nextStatus(open) && <Button onClick={async () => { if (await advance(open)) setOpen(null); }}>Mark {ORDER_STATUS[nextStatus(open)].label}</Button>}
          </>
        )}>
        {open && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-sm"><StatusBadge status={open.status} /><span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-gray-700">{MODE_LABEL[open.mode]}{open.table && ` · T${open.table}`}</span><span className="text-muted">{dateTime(open.createdAt)}</span></div>
            <div className="rounded-xl bg-canvas p-3 text-sm"><b>{customer(open)?.name || 'Customer'}</b>{customer(open)?.phone && ` · ${customer(open).phone}`}{open.address && <div className="text-muted">{open.address}</div>}</div>
            <div className="space-y-1.5">{open.items.map((item) => <div key={item.itemId} className="flex items-center gap-2 text-sm"><VegMark veg={item.veg} /><span className="flex-1">{item.qty}× {item.name}</span><span>{inr(item.qty * item.price)}</span></div>)}</div>
            <div className="border-t pt-3"><BillSummary bill={open.bill} mode={open.mode} compact /></div>
            <div className="text-xs text-muted">Payment: {PAY_LABEL[open.payment.method]} · <span className="capitalize">{open.payment.status}</span>{open.payment.txnId && ` · ${open.payment.txnId}`}</div>
          </div>
        )}
      </Modal>
    </div>
  );
}
