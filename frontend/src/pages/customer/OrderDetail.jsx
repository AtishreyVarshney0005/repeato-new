import { useEffect } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Armchair, BadgeCheck, CalendarDays, Check, ChefHat, CircleCheck, Coins, Flag, Gift, MapPin, Phone, Printer, RotateCcw, ShoppingBag, Store, Truck, Wallet, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, StatusBadge, VegMark, cx } from '../../components/ui/index.jsx';
import { Cover, getRestaurantImage } from '../../components/RestaurantBits.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { inr, dateTime, MODE_LABEL, PAY_LABEL, ORDER_STATUS } from '../../lib/format.js';
import { useReorder } from './useReorder.js';
import BillSummary from './BillSummary.jsx';
import OrderReviewForm from './OrderReviewForm.jsx';

export default function OrderDetail() {
  const { id } = useParams();
  const { db, refreshOrder, submitOrderReview, updateOrderStatus } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  const reorder = useReorder();
  const o = db.orders.find((x) => x.id === id);

  useEffect(() => {
    if (!o?.apiManaged) return undefined;
    let active = true;
    refreshOrder(id).then((result) => {
      if (active && result.error) toast(result.error, 'error');
    });
    return () => { active = false; };
  }, [id, o?.apiManaged, refreshOrder, toast]);

  const handleReviewSubmit = async (review) => {
    const result = await submitOrderReview(id, review);
    if (result.error) return result;
    toast('Thanks for reviewing your restaurant, Repeato, and food!');
    return result;
  };

  if (!o) return <Navigate to="/app/orders" replace />;
  const r = db.restaurants.find((x) => x.id === o.restaurantId);
  const flow = o.mode === 'delivery' ? ['placed', 'accepted', 'preparing', 'ready', 'out_for_delivery', 'completed'] : ['placed', 'accepted', 'preparing', 'ready', 'completed'];
  const idx = flow.indexOf(o.status);
  const ModeIcon = o.mode === 'dine-in' ? Armchair : o.mode === 'delivery' ? MapPin : ShoppingBag;
  const stepIcons = { placed: CircleCheck, accepted: Store, preparing: ChefHat, ready: Check, out_for_delivery: Truck, completed: Flag };
  const heroImage = getRestaurantImage(r);

  return (
    <div className="mx-auto w-full max-w-none space-y-4 pb-8">
      <section className="relative isolate overflow-hidden rounded-[26px] border border-orange-100 bg-gradient-to-br from-[#fffaf6] via-[#fff3e5] to-[#ffd9b1] shadow-[0_12px_30px_rgba(154,79,24,0.10)]">
        {heroImage && <img src={heroImage} alt="" className="pointer-events-none absolute inset-y-0 right-0 h-full w-[62%] object-cover object-center opacity-75 mix-blend-multiply sm:w-[55%]" />}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#fff8f1] via-[#fff8f1]/90 to-[#fff3e5]/15" />
        <div className="relative z-10 p-4 sm:p-6">
          <button onClick={() => nav(-1)} className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-white/80 px-3 py-1.5 text-sm font-semibold text-ink shadow-sm transition hover:bg-white print:hidden">
            <ArrowLeft size={16} /> Back
          </button>
          <div className="mt-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#171513] sm:text-3xl">Order #{o.id}</h1>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-gray-700"><CalendarDays size={15} className="text-brand-600" />{dateTime(o.createdAt)}</p>
          </div>
        </div>
      </section>

      {o.status === 'completed' && o.apiManaged && (
        o.reviewSubmitted ? (
          <Card className="flex items-center gap-3 rounded-[24px] border border-emerald-100 bg-emerald-50/80 p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-emerald-600"><Check size={20} /></span>
            <div>
              <h2 className="font-extrabold text-emerald-900">Thanks for your review</h2>
              <p className="mt-0.5 text-sm text-emerald-800">Your restaurant, Repeato, and food ratings have been saved.</p>
            </div>
          </Card>
        ) : <OrderReviewForm key={o.id} order={o} onSubmit={handleReviewSubmit} />
      )}

      {o.status !== 'cancelled' ? (
        <Card className="overflow-hidden rounded-[24px] border border-orange-100/80 bg-white/95 p-4 shadow-[0_10px_28px_rgba(74,49,28,0.07)] sm:p-6">
          <div className="overflow-x-auto">
            <div className="flex min-w-[560px] items-start" aria-label="Order progress">
              {flow.map((step, i) => {
                const StepIcon = stepIcons[step];
                const complete = i < idx || o.status === 'completed';
                const current = i === idx && o.status !== 'completed';
                return (
                  <div key={step} className="flex flex-1 flex-col items-center text-center">
                    <div className="flex w-full items-center">
                      <span className={cx('h-1 flex-1 rounded-full', i === 0 ? 'opacity-0' : i <= idx ? 'bg-orange-500' : 'bg-gray-200')} />
                      <span className={cx(
                        'grid h-11 w-11 shrink-0 place-items-center rounded-full transition',
                        complete || current ? 'bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25' : 'bg-gray-100 text-gray-400',
                        current && 'ring-4 ring-orange-100',
                      )}>
                        {complete && o.status !== 'completed' ? <Check size={19} /> : <StepIcon size={19} />}
                      </span>
                      <span className={cx('h-1 flex-1 rounded-full', i === flow.length - 1 ? 'opacity-0' : i < idx ? 'bg-orange-500' : 'bg-gray-200')} />
                    </div>
                    <span className={cx('mt-2 text-xs font-bold sm:text-sm', complete || current ? 'text-brand-700' : 'text-gray-500')}>
                      {ORDER_STATUS[step].label}
                    </span>
                    {i === 0 && <span className="mt-0.5 text-[10px] text-gray-500 sm:text-xs">{dateTime(o.createdAt)}</span>}
                  </div>
                );
              })}
            </div>
          </div>
          {o.status === 'placed' && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-orange-50/70 p-3 text-sm print:hidden">
              <span className="text-gray-600">Waiting for {r?.name || 'the restaurant'} to accept…</span>
              <Button size="sm" variant="outline" icon={X} onClick={async () => {
                const result = await updateOrderStatus(o.id, 'cancelled');
                if (result.error) return toast(result.error, 'error');
                toast(o.bill.walletUsed > 0
                  ? `Order cancelled. ${inr(o.bill.walletUsed)} wallet refund pending; it will be credited within 10 minutes.`
                  : 'Order cancelled. Any payment will be refunded in 3–5 days.', 'info');
              }}>Cancel</Button>
            </div>
          )}
        </Card>
      ) : (
        <Card className="flex items-center gap-3 rounded-[24px] border border-red-100 bg-red-50/80 p-4">
          <StatusBadge status={o.status} />
          <span className="text-sm text-red-800">This order was cancelled.</span>
          {o.walletRefund && (
            <span className={`ml-auto text-sm font-bold ${o.walletRefund.status === 'successful' ? 'text-emerald-700' : 'text-amber-700'}`}>
              {o.walletRefund.status === 'successful' ? 'Refund Successful.' : 'Refund Pending'} · {inr(o.walletRefund.amount)}
            </span>
          )}
        </Card>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,.9fr)]">
        <Card className="rounded-[24px] border border-orange-100/80 bg-white/95 p-4 shadow-[0_10px_28px_rgba(74,49,28,0.07)] sm:p-5">
          <div className="flex items-center gap-3 border-b border-orange-100 pb-4">
            <span className="h-[68px] w-[76px] shrink-0 overflow-hidden rounded-2xl bg-orange-50">
              {r ? <Cover restaurant={r} className="h-full w-full" /> : <span className="grid h-full place-items-center text-3xl">🍽️</span>}
            </span>
            <div className="min-w-0 flex-1">
              {r ? <Link to={`/app/r/${r.id}`} className="inline-flex items-center gap-1.5 truncate font-extrabold text-[#171513] hover:text-brand-600">{r.name}<BadgeCheck size={17} className="shrink-0 fill-emerald-500 text-white" /></Link> : <div className="font-extrabold">{o.restaurantName}</div>}
              <div className="mt-1 flex items-center gap-1 text-xs text-gray-600"><MapPin size={13} className="shrink-0 text-brand-500" />{r?.area || r?.address || 'Restaurant'}</div>
              <div className="mt-1 truncate text-[11px] text-gray-500">GSTIN {r?.settings?.gstin || '—'} · FSSAI {r?.settings?.fssai || '—'}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 py-3 text-sm text-gray-600">
            <ModeIcon size={16} className="shrink-0 text-brand-500" />
            {MODE_LABEL[o.mode]}{o.table && ` · Table ${o.table}`}{o.address && ` · ${o.address}`}
          </div>

          <div className="divide-y divide-orange-100 border-y border-orange-100">
            {o.items.map((item) => {
              const menuItem = db.menuItems.find((entry) => entry.id === item.itemId);
              return (
                <div key={item.itemId} className="flex items-center gap-3 py-3">
                  <span className="grid h-[58px] w-[76px] shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-orange-50 to-amber-100">
                    {menuItem?.image
                      ? <img src={menuItem.image} alt="" className="h-full w-full object-cover" />
                      : <span className="text-2xl">{item.emoji || menuItem?.emoji || '🍽️'}</span>}
                  </span>
                  <span className="flex min-w-0 flex-1 items-center gap-2 text-sm">
                    <VegMark veg={item.veg} />
                    <span className="truncate font-semibold">{item.qty} × {item.name}</span>
                  </span>
                  <span className="shrink-0 text-sm font-bold">{inr(item.qty * item.price)}</span>
                </div>
              );
            })}
          </div>
          {o.note && <p className="mt-3 rounded-xl bg-orange-50/70 p-3 text-xs italic text-gray-600">Note: {o.note}</p>}

          <div className="mt-4 rounded-2xl bg-[#fffaf6] p-3.5 sm:p-4">
            <BillSummary bill={o.bill} mode={o.mode} gstin={r?.settings?.gstin} />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-orange-100 bg-white p-3 text-xs">
            <span>Paid via <b>{PAY_LABEL[o.payment.method]}</b>{o.payment.txnId && ` · ${o.payment.txnId}`}</span>
            <span className={cx('font-bold capitalize', o.payment.status === 'paid' ? 'text-emerald-600' : 'text-amber-600')}>{o.payment.status}</span>
          </div>
        </Card>

        <aside className="space-y-4">
          {o.rewards && o.status !== 'cancelled' && (
            <Card className="relative isolate overflow-hidden rounded-[24px] border border-orange-100 bg-gradient-to-br from-[#fff8eb] via-white to-[#ffeddc] p-4 shadow-[0_10px_28px_rgba(74,49,28,0.07)] sm:p-5">
              <div aria-hidden="true" className="absolute -right-7 -top-8 h-28 w-28 rounded-full bg-amber-200/50 blur-2xl" />
              <div className="relative flex items-center gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber-100 text-amber-600"><Gift size={25} /></span>
                <div className="min-w-0">
                  <h2 className="font-extrabold text-[#171513]">Rewards Earned</h2>
                  <p className="mt-1 text-xl font-extrabold text-[#171513]">+{o.rewards.coins || 0} coins</p>
                  <p className="text-xs text-gray-600">with this order</p>
                </div>
                <Coins size={42} className="ml-auto shrink-0 text-amber-500" />
              </div>
              {o.rewards.cashback > 0 && <div className="mt-3 flex items-center gap-2 text-sm text-emerald-700"><Wallet size={16} />{inr(o.rewards.cashback)} cashback</div>}
              {o.rewards.stamp && <div className="mt-2 flex items-center gap-2 text-sm text-violet-700"><Gift size={16} />1 stamp {o.rewards.coupon && `· unlocked ${o.rewards.coupon}`}</div>}
            </Card>
          )}

          {o.status !== 'completed' && (
            <Card className="rounded-[24px] border border-orange-100/80 bg-white/95 p-4 shadow-[0_8px_24px_rgba(74,49,28,0.06)] sm:p-5 print:hidden">
              <h2 className="font-extrabold text-[#171513]">Need Help?</h2>
              <div className="mt-2 flex items-center justify-between gap-3">
                <span className="text-xs text-gray-600">Questions about your order?</span>
                {r?.phone && <a href={`tel:${r.phone}`} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-orange-300 px-3 text-xs font-bold text-brand-600 transition hover:bg-orange-50"><Phone size={14} />Call restaurant</a>}
              </div>
            </Card>
          )}

          <div className="grid gap-2 print:hidden">
            {o.status === 'completed' && <Button icon={RotateCcw} onClick={() => reorder(o)}>Reorder</Button>}
            <Button variant="outline" icon={Printer} onClick={() => window.print()}>Download invoice</Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
