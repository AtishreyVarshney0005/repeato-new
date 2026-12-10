import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Ticket, Coins, Wallet, ChevronRight, Armchair, Bike, ShoppingBag, MapPin, X, Check, Sparkles, AlertTriangle } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, EmptyState, Input, Modal, QtyStepper, Segmented, Toggle, VegMark } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { evaluateCoupon } from '../../lib/pricing.js';
import { inr } from '../../lib/format.js';
import { useCheckout } from './useCheckout.js';
import BillSummary from './BillSummary.jsx';

export default function Cart() {
  const { db, cart, setCart, addToCart, currentUser } = useStore();
  const { restaurant: r, lines, bill, loyalty: L, coupon, coupons } = useCheckout();
  const nav = useNavigate();
  const toast = useToast();
  const [couponModal, setCouponModal] = useState(false);
  const [code, setCode] = useState('');
  const [codeErr, setCodeErr] = useState('');

  if (!r || !lines.length) {
    return <Card><EmptyState icon={ShoppingCart} title="Your cart is empty" body="Pick one of your cafes and add something tasty." action={<Link to="/app"><Button>Browse cafes</Button></Link>} /></Card>;
  }
  const s = r.settings;
  const mode = cart.mode;

  const applyCoupon = (c) => {
    const res = evaluateCoupon(c, { itemTotal: bill.itemTotal, restaurantId: r.id, userId: currentUser.id });
    if (!res.ok) { setCodeErr(res.reason); return false; }
    setCart({ couponId: c.id }); setCouponModal(false); setCodeErr(''); setCode('');
    toast(`${c.code} applied – you save ${inr(res.discount)}`);
    return true;
  };
  const applyCode = () => {
    const c = db.coupons.find((x) => x.code.toUpperCase() === code.trim().toUpperCase());
    if (!c) return setCodeErr('Invalid coupon code');
    applyCoupon(c);
  };

  const blocked = (mode === 'dine-in' && !cart.table) || (mode === 'delivery' && !cart.addressId && !currentUser.addresses?.length) || bill.minOrderShortfall > 0;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <h1 className="text-2xl font-extrabold tracking-tight">Checkout</h1>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-canvas text-2xl">{r.emoji}</span>
            <div className="flex-1"><Link to={`/app/r/${r.id}`} className="font-bold hover:text-brand-600">{r.name}</Link><div className="text-xs text-muted">{r.area}</div></div>
          </div>
          <div className="mt-4">
            <Segmented value={mode} onChange={(v) => setCart({ mode: v })} options={[
              { value: 'dine-in', label: 'Dine-in', icon: Armchair, disabled: !s.modes.dineIn },
              { value: 'delivery', label: 'Delivery', icon: Bike, disabled: !s.modes.delivery },
              { value: 'takeaway', label: 'Takeaway', icon: ShoppingBag, disabled: !s.modes.takeaway },
            ]} />
          </div>
          {mode === 'dine-in' && (
            <div className="mt-3 flex items-center gap-3 rounded-xl bg-canvas p-3 text-sm">
              <Armchair size={18} className="text-brand-500" /> Table number
              <select className="input ml-auto h-9 w-24 py-1" value={cart.table || ''} onChange={(e) => setCart({ table: e.target.value })}>
                <option value="">Select</option>
                {Array.from({ length: s.dineIn.tables }).map((_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
              </select>
            </div>
          )}
          {mode === 'delivery' && (
            <div className="mt-3 space-y-2">
              {(currentUser.addresses || []).map((a, i) => (
                <label key={a.id} className="flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50/50">
                  <input type="radio" name="addr" className="mt-1 accent-brand-500" checked={(cart.addressId || currentUser.addresses[0]?.id) === a.id} onChange={() => setCart({ addressId: a.id })} />
                  <MapPin size={16} className="mt-0.5 text-brand-500" />
                  <div><b>{a.label}</b><div className="text-muted">{a.line}</div></div>
                  {i === 0 && <span className="ml-auto text-[11px] text-muted">Default</span>}
                </label>
              ))}
              {!currentUser.addresses?.length && <Link to="/app/profile" className="text-sm font-semibold text-brand-600">+ Add a delivery address</Link>}
            </div>
          )}
          {mode === 'takeaway' && <p className="mt-3 rounded-xl bg-canvas p-3 text-sm text-muted">Pick up at the counter in ~15 min. We&apos;ll notify you when it&apos;s ready.</p>}
        </Card>

        <Card className="divide-y">
          {bill.priced.map(({ item, qty, price }) => (
            <div key={item.id} className="flex items-center gap-3 p-4">
              <span className="text-2xl">{item.emoji}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5"><VegMark veg={item.veg} /><span className="truncate text-sm font-semibold">{item.name}</span></div>
                <div className="text-xs text-muted">{inr(price)} each</div>
              </div>
              <QtyStepper size="sm" qty={qty} onChange={(d) => addToCart(item, d)} />
              <span className="w-16 text-right text-sm font-bold">{inr(price * qty)}</span>
            </div>
          ))}
          <div className="p-4">
            <input className="input" placeholder="Add cooking instructions (e.g. less sugar, no onion)" value={cart.note || ''} onChange={(e) => setCart({ note: e.target.value })} />
          </div>
        </Card>

        {bill.minOrderShortfall > 0 && <p className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800"><AlertTriangle size={16} /> Add {inr(bill.minOrderShortfall)} more – minimum online order is {inr(s.online.minOrder)}.</p>}
        {bill.freeDeliveryGap > 0 && <p className="rounded-xl bg-sky-50 p-3 text-sm text-sky-800">🛵 Add {inr(bill.freeDeliveryGap)} more for FREE delivery</p>}
      </div>

      <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
        <Card className="p-4 space-y-4">
          <h2 className="font-bold">Savings & rewards</h2>
          {/* Coupon */}
          {coupon && bill.couponDiscount > 0 ? (
            <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <Check size={18} className="text-emerald-600" />
              <div className="flex-1 text-sm"><b>{coupon.code}</b> applied<div className="text-xs text-emerald-700">You save {inr(bill.couponDiscount)}</div></div>
              <button onClick={() => setCart({ couponId: null })} aria-label="Remove coupon"><X size={16} /></button>
            </div>
          ) : (
            <button onClick={() => setCouponModal(true)} className="flex w-full items-center gap-3 rounded-xl border border-dashed border-brand-300 p-3 text-left">
              <Ticket size={18} className="text-brand-500" />
              <div className="flex-1 text-sm font-semibold">Apply coupon<div className="text-xs font-normal text-muted">{coupons.length} available</div></div>
              <ChevronRight size={16} />
            </button>
          )}
          {coupon && bill.couponDiscount === 0 && bill.couponResult?.reason && <p className="-mt-2 text-xs text-amber-700">{coupon.code}: {bill.couponResult.reason}</p>}

          {/* Coins */}
          <div className="rounded-xl bg-canvas p-3">
            <div className="flex items-center gap-3">
              <Coins size={18} className="text-brand-500" />
              <div className="flex-1 text-sm"><b>Use {r.name} coins</b><div className="text-xs text-muted">Balance {L.coins} · max {bill.coinsRedeemable} usable on this order</div></div>
              <Toggle checked={(cart.coinsToUse || 0) > 0} disabled={!bill.coinsRedeemable} onChange={(on) => setCart({ coinsToUse: on ? bill.coinsRedeemable : 0 })} label="Use coins" />
            </div>
            {(cart.coinsToUse || 0) > 0 && bill.coinsRedeemable > 0 && (
              <div className="mt-3">
                <input type="range" min={1} max={bill.coinsRedeemable} value={Math.min(cart.coinsToUse, bill.coinsRedeemable)} onChange={(e) => setCart({ coinsToUse: Number(e.target.value) })} className="w-full accent-brand-500" />
                <div className="text-right text-xs font-semibold text-emerald-700">− {inr(bill.coinsValue)}</div>
              </div>
            )}
          </div>

          {/* Wallet */}
          <div className="flex items-center gap-3 rounded-xl bg-canvas p-3">
            <Wallet size={18} className="text-brand-500" />
            <div className="flex-1 text-sm"><b>Repeato wallet</b><div className="text-xs text-muted">Balance {inr(currentUser.wallet)} (incl. cashback)</div></div>
            <Toggle checked={!!cart.walletOn} disabled={!currentUser.wallet} onChange={(on) => setCart({ walletOn: on })} label="Use wallet" />
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="mb-3 font-bold">Bill details</h2>
          <BillSummary bill={bill} mode={mode} gstin={s.gstin} />
          {bill.savings > 0 && <div className="mt-3 rounded-xl bg-emerald-50 p-2.5 text-center text-xs font-semibold text-emerald-700">🎉 You&apos;re saving {inr(bill.savings)} on this order</div>}
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-brand-50 p-2.5 text-xs text-brand-800"><Sparkles size={14} /> You&apos;ll earn ~{Math.floor((bill.itemTotal - bill.couponDiscount) / 100) * s.loyalty.coinsPer100}+ coins & 1 stamp</div>
          <Button size="lg" className="mt-4 w-full" disabled={blocked} onClick={() => nav('/app/pay')} iconRight={ChevronRight}>
            Proceed to pay {inr(bill.payable)}
          </Button>
          {mode === 'dine-in' && !cart.table && <p className="mt-2 text-center text-xs text-amber-700">Select your table number to continue</p>}
        </Card>
      </div>

      <Modal open={couponModal} onClose={() => setCouponModal(false)} title="Apply coupon">
        <div className="flex gap-2">
          <Input placeholder="Enter coupon code" value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setCodeErr(''); }} />
          <Button onClick={applyCode} disabled={!code}>Apply</Button>
        </div>
        {codeErr && <p className="mt-2 text-sm text-red-600">{codeErr}</p>}
        <h4 className="mb-2 mt-5 text-xs font-bold uppercase tracking-wide text-muted">Available for you</h4>
        <div className="space-y-2">
          {coupons.map((c) => {
            const res = evaluateCoupon(c, { itemTotal: bill.itemTotal, restaurantId: r.id, userId: currentUser.id });
            return (
              <div key={c.id} className="flex items-center gap-3 rounded-xl border p-3">
                <Ticket size={20} className="text-brand-500" />
                <div className="min-w-0 flex-1">
                  <code className="text-sm font-bold">{c.code}</code>{c.userId && <span className="ml-2 chip bg-violet-50 py-0 text-[10px] text-violet-700">Just for you</span>}
                  <div className="text-xs text-muted">{c.title}{c.minOrder ? ` · min ${inr(c.minOrder)}` : ''}</div>
                  {!res.ok && <div className="text-xs text-amber-700">{res.reason}</div>}
                </div>
                <Button size="sm" variant={res.ok ? 'primary' : 'outline'} disabled={!res.ok} onClick={() => applyCoupon(c)}>{res.ok ? `Save ${inr(res.discount)}` : 'Apply'}</Button>
              </div>
            );
          })}
          {!coupons.length && <p className="text-sm text-muted">No coupons right now – keep ordering to unlock rewards!</p>}
        </div>
      </Modal>
    </div>
  );
}
