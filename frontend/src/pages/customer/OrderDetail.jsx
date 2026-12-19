import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Star, RotateCcw, Printer, Coins, Wallet, Gift, MapPin, Armchair, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, StatusBadge, VegMark, cx } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { inr, dateTime, MODE_LABEL, PAY_LABEL, ORDER_STATUS } from '../../lib/format.js';
import { useReorder } from './useReorder.js';
import BillSummary from './BillSummary.jsx';

export default function OrderDetail() {
  const { id } = useParams();
  const { db, rateOrder, updateOrderStatus } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  const reorder = useReorder();
  const o = db.orders.find((x) => x.id === id);
  if (!o) return <Navigate to="/app/orders" replace />;
  const r = db.restaurants.find((x) => x.id === o.restaurantId);
  const flow = o.mode === 'delivery' ? ['placed', 'accepted', 'preparing', 'ready', 'out_for_delivery', 'completed'] : ['placed', 'accepted', 'preparing', 'ready', 'completed'];
  const idx = flow.indexOf(o.status);
  const ModeIcon = o.mode === 'dine-in' ? Armchair : o.mode === 'delivery' ? MapPin : ShoppingBag;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <button onClick={() => nav(-1)} className="flex items-center gap-1 text-sm font-semibold text-muted print:hidden"><ArrowLeft size={16} /> Back</button>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Order #{o.id}</h1>
          <p className="text-sm text-muted">{dateTime(o.createdAt)}</p>
        </div>
        <StatusBadge status={o.status} />
      </div>

      {o.status !== 'cancelled' && (
        <Card className="p-4 sm:p-5">
          <div className="flex items-start">
            {flow.map((s, i) => (
              <div key={s} className="flex flex-1 flex-col items-center text-center">
                <div className="flex w-full items-center">
                  <span className={cx('h-0.5 flex-1', i === 0 ? 'opacity-0' : i <= idx ? 'bg-brand-500' : 'bg-gray-200')} />
                  <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold', i <= idx ? 'bg-brand-500 text-white' : 'bg-gray-100 text-gray-400', i === idx && o.status !== 'completed' && 'ring-4 ring-brand-100')}>
                    {i < idx || o.status === 'completed' ? <Check size={15} /> : i + 1}
                  </span>
                  <span className={cx('h-0.5 flex-1', i === flow.length - 1 ? 'opacity-0' : i < idx ? 'bg-brand-500' : 'bg-gray-200')} />
                </div>
                <span className={cx('mt-1.5 text-[10px] font-semibold sm:text-xs', i <= idx ? 'text-ink' : 'text-muted')}>{ORDER_STATUS[s].label}</span>
              </div>
            ))}
          </div>
          {o.status === 'placed' && (
            <div className="mt-4 flex items-center justify-between rounded-xl bg-canvas p-3 text-sm print:hidden">
              <span className="text-muted">Waiting for {r.name} to accept…</span>
              <Button size="sm" variant="outline" icon={X} onClick={async () => {
                const result = await updateOrderStatus(o.id, 'cancelled');
                if (result.error) return toast(result.error, 'error');
                toast('Order cancelled. Any payment will be refunded in 3–5 days.', 'info');
              }}>Cancel</Button>
            </div>
          )}
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-[1fr_300px]">
        <Card className="p-4 sm:p-5">
          <div className="flex items-center gap-3 border-b pb-4">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-canvas text-2xl">{r.emoji}</span>
            <div className="flex-1">
              <Link to={`/app/r/${r.id}`} className="font-bold hover:text-brand-600">{r.name}</Link>
              <div className="text-xs text-muted">{r.address}</div>
              <div className="text-[11px] text-muted">GSTIN {r.settings.gstin || '—'} · FSSAI {r.settings.fssai || '—'}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 py-3 text-sm"><ModeIcon size={16} className="text-brand-500" />{MODE_LABEL[o.mode]}{o.table && ` · Table ${o.table}`}{o.address && ` · ${o.address}`}</div>
          <div className="space-y-2 border-y py-3">
            {o.items.map((it) => (
              <div key={it.itemId} className="flex items-center gap-2 text-sm"><VegMark veg={it.veg} /><span className="flex-1">{it.qty}× {it.name}</span><span>{inr(it.qty * it.price)}</span></div>
            ))}
            {o.note && <p className="text-xs italic text-muted">Note: {o.note}</p>}
          </div>
          <div className="pt-3"><BillSummary bill={o.bill} mode={o.mode} gstin={r.settings.gstin} /></div>
          <div className="mt-3 flex items-center justify-between rounded-xl bg-canvas p-3 text-xs">
            <span>Paid via <b>{PAY_LABEL[o.payment.method]}</b>{o.payment.txnId && ` · ${o.payment.txnId}`}</span>
            <span className={cx('font-bold capitalize', o.payment.status === 'paid' ? 'text-emerald-600' : 'text-amber-600')}>{o.payment.status}</span>
          </div>
        </Card>

        <div className="space-y-4">
          {o.rewards && o.status !== 'cancelled' && (
            <Card className="p-4">
              <h3 className="mb-3 font-bold">Rewards earned</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2"><Coins size={16} className="text-brand-500" /> +{o.rewards.coins} coins</div>
                {o.rewards.cashback > 0 && <div className="flex items-center gap-2"><Wallet size={16} className="text-emerald-600" /> {inr(o.rewards.cashback)} cashback</div>}
                {o.rewards.stamp && <div className="flex items-center gap-2"><Gift size={16} className="text-violet-600" /> 1 stamp {o.rewards.coupon && `· unlocked ${o.rewards.coupon}`}</div>}
              </div>
            </Card>
          )}
          {o.status === 'completed' && (
            <Card className="p-4 print:hidden">
              <h3 className="font-bold">{o.rating ? 'Your rating' : 'Rate your experience'}</h3>
              <div className="mt-2 flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} onClick={async () => {
                    const result = await rateOrder(o.id, n);
                    if (result.error) return toast(result.error, 'error');
                    toast('Thanks for the feedback!');
                  }} aria-label={`${n} stars`}>
                    <Star size={28} className={n <= (o.rating || 0) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'} />
                  </button>
                ))}
              </div>
            </Card>
          )}
          <div className="grid gap-2 print:hidden">
            {o.status === 'completed' && <Button icon={RotateCcw} onClick={() => reorder(o)}>Reorder</Button>}
            <Button variant="outline" icon={Printer} onClick={() => window.print()}>Download invoice</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
