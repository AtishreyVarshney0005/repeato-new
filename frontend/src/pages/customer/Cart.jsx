import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Ticket, Coins, Wallet, ChevronRight, ShoppingBag, X, Check, Sparkles, AlertTriangle, ArrowLeft, ArrowRight, MapPin, Trash2, LockKeyhole, Search, Leaf } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, Input, Modal, QtyStepper, Toggle, VegMark } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { evaluateCoupon } from '../../lib/pricing.js';
import { inr } from '../../lib/format.js';
import { useCheckout } from './useCheckout.js';
import BillSummary from './BillSummary.jsx';
import { getRestaurantImage } from '../../components/RestaurantBits.jsx';
import cafeImage from '../../../assets/story-sandwich.webp';
import saladImage from '../../../assets/story-salad.webp';
import grillImage from '../../../assets/story-grill.webp';
import burgerImage from '../../../assets/story-burger.webp';
import pizzaImage from '../../../assets/story-pizza.webp';

const cartItemImages = {
  'r1-m1': cafeImage,
  'r1-m6': saladImage,
  'r1-m7': cafeImage,
  'r2-m1': grillImage,
  'r2-m2': grillImage,
  'r2-m3': burgerImage,
  'r2-m4': saladImage,
  'r2-m5': grillImage,
  'r3-m1': cafeImage,
  'r3-m3': cafeImage,
  'r3-m5': saladImage,
  'r4-m1': pizzaImage,
  'r4-m2': pizzaImage,
  'r5-m1': saladImage,
};

export default function Cart() {
  const { db, cart, setCart, addToCart, currentUser } = useStore();
  const { restaurant: r, lines, bill, loyalty: L, coupon, coupons } = useCheckout();
  const nav = useNavigate();
  const toast = useToast();
  const [couponModal, setCouponModal] = useState(false);
  const [code, setCode] = useState('');
  const [codeErr, setCodeErr] = useState('');

  if (!r || !lines.length) {
    return (
      <div className="mx-auto w-full py-5 sm:py-7">
        <section className="relative isolate flex min-h-[520px] flex-col items-center justify-center overflow-hidden rounded-[30px] border border-orange-100 bg-white/90 px-5 py-10 text-center shadow-[0_14px_38px_rgba(154,79,24,0.11)] sm:min-h-[590px] sm:rounded-[36px]">
          <div aria-hidden="true" className="absolute left-0 top-0 h-28 w-48 rounded-br-[100%] bg-gradient-to-br from-orange-400 via-orange-300 to-transparent sm:h-36 sm:w-64" />
          <div aria-hidden="true" className="absolute -bottom-28 -right-16 h-48 w-[55%] rotate-[-12deg] rounded-[50%] bg-gradient-to-r from-amber-300 to-orange-500 sm:-bottom-32 sm:h-60" />
          <div aria-hidden="true" className="absolute -bottom-4 -left-8 h-36 w-44 overflow-hidden opacity-45 mix-blend-multiply sm:h-52 sm:w-64 sm:opacity-75">
            <img src={pizzaImage} alt="" className="h-full w-full object-cover object-left-top" />
            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-transparent to-white/95" />
          </div>
          <Leaf aria-hidden="true" className="absolute left-[5%] top-[35%] h-8 w-8 -rotate-45 fill-green-600/80 text-green-600/80 sm:h-10 sm:w-10" />
          <Leaf aria-hidden="true" className="absolute right-[5%] top-[28%] h-7 w-7 rotate-45 fill-green-600/80 text-green-600/80 sm:h-9 sm:w-9" />

          <div className="relative z-10 flex flex-col items-center">
            <div className="relative grid h-36 w-36 place-items-center rounded-full bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100 sm:h-44 sm:w-44">
              <span className="absolute inset-3 rounded-full border border-orange-200/70" />
              <span className="grid h-24 w-24 place-items-center rounded-[28px] bg-gradient-to-br from-orange-500 to-amber-500 shadow-[0_12px_24px_rgba(234,88,12,0.28)] sm:h-28 sm:w-28">
                <ShoppingCart size={66} strokeWidth={2.1} className="text-white drop-shadow-sm sm:h-[76px] sm:w-[76px]" />
              </span>
              <Sparkles size={25} className="absolute right-0 top-1 text-orange-400" />
              <span className="absolute -left-1 top-10 text-2xl">🍕</span>
              <span className="absolute -right-2 bottom-7 text-2xl">🥤</span>
            </div>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#17203b] sm:mt-6 sm:text-4xl">
              Your cart is <span className="text-orange-500">empty</span>
            </h1>
            <p className="mt-2 text-sm font-semibold text-gray-600 sm:text-base">Looks like you haven&apos;t added anything yet.</p>
            <p className="mt-1 max-w-md text-sm text-gray-500 sm:text-base">Explore delicious food and add your favourite items!</p>
            <Link to="/app/explore" className="mt-6 inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-gradient-to-r from-orange-500 to-orange-600 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition hover:-translate-y-0.5 hover:shadow-xl sm:px-9 sm:text-base">
              <Search size={20} /> Explore Restaurants <ArrowRight size={19} />
            </Link>
          </div>
        </section>
      </div>
    );
  }
  const s = r.settings;
  const mode = 'takeaway';

  const applyCoupon = (c) => {
    const res = evaluateCoupon(c, { itemTotal: bill.itemTotal, restaurantId: r.id, userId: currentUser.id, lines: bill.priced });
    if (!res.ok) { setCodeErr(res.reason); return false; }
    setCart({ couponId: c.id }); setCouponModal(false); setCodeErr(''); setCode('');
    toast(`${c.code} applied – you save ${inr(res.discount)}`);
    return true;
  };
  const applyCode = () => {
    const c = db.coupons.find((x) => x.code.toUpperCase() === code.trim().toUpperCase());
    if (!c) return setCodeErr("This coupon isn't available for your account or this order.");
    applyCoupon(c);
  };

  const blocked = bill.minOrderShortfall > 0;

  return (
    <div className="mx-auto w-full space-y-5 py-5 sm:py-7">
      <section className="relative isolate min-h-[145px] overflow-hidden rounded-[26px] border border-orange-100 bg-gradient-to-r from-[#fff8f1] via-[#fff0df] to-[#ffdcb7] shadow-[0_10px_28px_rgba(154,79,24,0.10)] sm:min-h-[160px]">
        {getRestaurantImage(r) && <img src={getRestaurantImage(r)} alt="" aria-hidden="true" className="absolute inset-y-0 right-0 h-full w-[54%] object-cover object-center opacity-90 mix-blend-multiply sm:w-[48%]" />}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#fff8f1] via-[#fff4e9]/95 to-[#fff0df]/10" />
        <div className="relative z-10 flex min-h-[145px] items-center gap-4 px-4 py-5 sm:min-h-[160px] sm:px-7">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-lg shadow-orange-500/25 sm:h-16 sm:w-16">
            <ShoppingCart size={29} />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#171513] sm:text-3xl">Your Cart</h1>
            <p className="mt-1 text-xs font-medium text-gray-700 sm:text-sm">Review your items and complete your order</p>
          </div>
          <p className="relative z-10 ml-auto hidden shrink-0 font-serif text-2xl font-semibold italic leading-tight text-[#432518] sm:block sm:text-3xl">
            Good Food<br />Good Mood <span className="text-brand-500">♡</span>
          </p>
        </div>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.85fr)_minmax(320px,.85fr)]">
        <div className="space-y-4">
          <Card className="rounded-[26px] border border-white/80 bg-white/90 p-4 shadow-[0_8px_24px_rgba(74,49,28,0.07)] sm:p-5">
            <div className="grid gap-4 sm:grid-cols-[160px_minmax(0,1fr)_auto] sm:items-center">
              <div className="relative h-28 overflow-hidden rounded-2xl bg-gradient-to-br from-orange-100 to-amber-100 sm:h-28">
                {getRestaurantImage(r)
                  ? <img src={getRestaurantImage(r)} alt={r.name} className="h-full w-full object-cover" />
                  : <span className="grid h-full w-full place-items-center text-4xl" aria-hidden="true">{r.emoji || '🍽️'}</span>}
              </div>
              <div className="min-w-0">
                <Link to={`/app/r/${r.id}`} className="text-lg font-extrabold text-[#171513] hover:text-brand-600 sm:text-xl">{r.name}</Link>
                <div className="mt-1 flex items-center gap-1.5 text-sm text-gray-600"><MapPin size={16} className="shrink-0 text-brand-500" />{r.area}</div>
                <div className="mt-3 inline-flex items-center gap-2 rounded-xl bg-orange-50 px-3 py-2 text-xs font-medium text-gray-700">
                  <ShoppingBag size={15} className="shrink-0 text-brand-500" />
                  Takeaway only. Pay in cash when you pick up your order.
                </div>
              </div>
              <div className="text-xl font-extrabold text-[#171513] sm:text-right">{inr(bill.itemTotal)}</div>
            </div>
          </Card>

          <div className="space-y-3">
            {bill.priced.map(({ item, qty, price }) => {
              const image = item.image || cartItemImages[item.id];
              return (
                <article key={item.id} className="grid min-w-0 gap-3 rounded-[26px] border border-white/80 bg-white/90 p-3.5 shadow-[0_8px_24px_rgba(74,49,28,0.07)] sm:grid-cols-[160px_minmax(0,1fr)_auto] sm:items-center sm:gap-4 sm:p-5">
                  <div className="relative h-28 overflow-hidden rounded-2xl bg-gradient-to-br from-orange-50 to-amber-100 sm:h-32">
                    {image
                      ? <img src={image} alt={item.name} className="h-full w-full object-cover" />
                      : <span className="grid h-full w-full place-items-center text-5xl">{item.emoji}</span>}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <VegMark veg={item.veg} />
                      <h2 className="truncate text-base font-extrabold text-[#171513] sm:text-lg">{item.name}</h2>
                    </div>
                    <p className="mt-1 text-sm font-bold text-[#171513]">{inr(price)} <span className="font-normal text-muted">each</span></p>
                    <div className="mt-3 flex items-center justify-between gap-3 sm:hidden">
                      <QtyStepper size="sm" qty={qty} onChange={(d) => addToCart(item, d)} />
                      <span className="font-extrabold">{inr(price * qty)}</span>
                      <button type="button" onClick={() => addToCart(item, -qty)} aria-label={`Remove ${item.name}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-orange-50 text-brand-600 hover:bg-orange-100"><Trash2 size={16} /></button>
                    </div>
                  </div>
                  <div className="hidden items-center gap-3 sm:flex">
                    <QtyStepper size="sm" qty={qty} onChange={(d) => addToCart(item, d)} />
                    <span className="w-20 text-right font-extrabold">{inr(price * qty)}</span>
                    <button type="button" onClick={() => addToCart(item, -qty)} aria-label={`Remove ${item.name}`} className="grid h-9 w-9 place-items-center rounded-full bg-orange-50 text-brand-600 hover:bg-orange-100"><Trash2 size={16} /></button>
                  </div>
                </article>
              );
            })}
          </div>

          <Card className="rounded-2xl border border-white/80 bg-white/80 p-3.5 shadow-sm">
            <label className="flex items-center gap-3">
              <Sparkles size={17} className="shrink-0 text-gray-500" />
              <input className="w-full border-0 bg-transparent text-sm outline-none placeholder:text-gray-400 focus:ring-0" placeholder="Add cooking instructions (e.g. less sugar, no onion)" value={cart.note || ''} onChange={(e) => setCart({ note: e.target.value })} />
            </label>
          </Card>

          {bill.minOrderShortfall > 0 && <p className="flex items-center gap-2 rounded-2xl bg-amber-50 p-3 text-sm text-amber-800"><AlertTriangle size={16} /> Add {inr(bill.minOrderShortfall)} more – minimum online order is {inr(s.online.minOrder)}.</p>}

          <Link to="/app/explore" className="inline-flex items-center gap-2 rounded-full border border-orange-400 bg-white/70 px-5 py-3 text-sm font-bold text-[#171513] transition hover:bg-orange-50">
            <ArrowLeft size={17} className="text-brand-600" /> Continue Shopping
          </Link>

          <Link to="/app/explore" className="group relative isolate block min-h-[190px] overflow-hidden rounded-[26px] border border-orange-100 bg-gradient-to-br from-[#fff8f1] via-[#fff0df] to-[#ffdcb7] shadow-[0_10px_28px_rgba(154,79,24,0.10)] sm:min-h-[210px]">
            <img src={saladImage} alt="" aria-hidden="true" className="absolute inset-y-0 right-0 h-full w-[54%] object-cover object-center opacity-85 mix-blend-multiply transition duration-300 group-hover:scale-105" />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#fff8f1] via-[#fff4e9]/95 to-[#fff0df]/10" />
            <div className="relative z-10 flex min-h-[190px] items-center p-5 sm:min-h-[210px] sm:p-7">
              <div className="max-w-[68%] sm:max-w-[56%]">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-600">More to explore</span>
                <h2 className="mt-1 text-xl font-extrabold leading-tight text-[#171513] sm:text-2xl">Something delicious is waiting</h2>
                <p className="mt-1 text-xs text-gray-600 sm:text-sm">Discover local favourites and find your next go-to spot.</p>
                <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-2 text-xs font-bold text-white shadow-md shadow-orange-500/20 transition group-hover:gap-3">
                  Explore restaurants <ArrowRight size={15} />
                </span>
              </div>
            </div>
          </Link>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20">
          <Card className="space-y-4 rounded-[26px] border border-white/80 bg-white/85 p-4 shadow-[0_8px_24px_rgba(74,49,28,0.07)] sm:p-5">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#171513]"><Sparkles size={20} className="text-brand-500" /> Savings &amp; Rewards</h2>

            {coupon && bill.couponDiscount > 0 ? (
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3">
                <Check size={19} className="shrink-0 text-emerald-600" />
                <div className="flex-1 text-sm"><b>{coupon.code}</b> applied<div className="text-xs text-emerald-700">You save {inr(bill.couponDiscount)}</div></div>
                <button onClick={() => setCart({ couponId: null })} aria-label="Remove coupon"><X size={16} /></button>
              </div>
            ) : (
              <button onClick={() => setCouponModal(true)} className="flex w-full items-center gap-3 rounded-2xl border border-orange-100 bg-white/85 p-3.5 text-left shadow-sm transition hover:bg-orange-50">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-brand-500"><Ticket size={20} /></span>
                <span className="flex-1 text-sm font-bold text-[#171513]">Apply Coupon<span className="block text-xs font-normal text-muted">Get exciting discounts · {coupons.length} available</span></span>
                <ChevronRight size={18} className="text-brand-500" />
              </button>
            )}
            {coupon && bill.couponDiscount === 0 && bill.couponResult?.reason && <p className="-mt-2 text-xs text-amber-700">{coupon.code}: {bill.couponResult.reason}</p>}

            <div className="flex items-center gap-3 rounded-2xl bg-[#fff9f3] p-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-100 text-brand-600"><Coins size={20} /></span>
              <div className="min-w-0 flex-1 text-sm"><b className="block truncate">Use {r.name} Coins</b><span className="text-xs text-muted">Balance: {L.coins} coins · Use on this order</span></div>
              <Toggle checked={(cart.coinsToUse || 0) > 0} disabled={!bill.coinsRedeemable} onChange={(on) => setCart({ coinsToUse: on ? bill.coinsRedeemable : 0 })} label="Use coins" />
            </div>
            {(cart.coinsToUse || 0) > 0 && bill.coinsRedeemable > 0 && (
              <div className="-mt-2 px-2">
                <input type="range" min={1} max={bill.coinsRedeemable} value={Math.min(cart.coinsToUse, bill.coinsRedeemable)} onChange={(e) => setCart({ coinsToUse: Number(e.target.value) })} className="w-full accent-brand-500" />
                <div className="text-right text-xs font-semibold text-emerald-700">− {inr(bill.coinsValue)}</div>
              </div>
            )}

            <div className="flex items-center gap-3 rounded-2xl bg-[#fff9f3] p-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-100 text-brand-600"><Wallet size={20} /></span>
              <div className="min-w-0 flex-1 text-sm"><b className="block">Repeato Wallet</b><span className="text-xs text-muted">Balance: {inr(currentUser.wallet)} (incl. cashback)</span></div>
              <Toggle checked={!!cart.walletOn} disabled={!currentUser.wallet} onChange={(on) => setCart({ walletOn: on })} label="Use wallet" />
            </div>
          </Card>

          <Card className="rounded-[26px] border border-white/80 bg-white/90 p-4 shadow-[0_8px_24px_rgba(74,49,28,0.07)] sm:p-5">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold text-[#171513]"><ShoppingBag size={19} className="text-brand-500" /> Bill Details</h2>
            <BillSummary bill={bill} mode={mode} gstin={s.gstin} />
            {bill.savings > 0 && <div className="mt-3 rounded-xl bg-emerald-50 p-2.5 text-center text-xs font-semibold text-emerald-700">🎉 You&apos;re saving {inr(bill.savings)} on this order</div>}
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-brand-50 p-2.5 text-xs text-brand-800"><Sparkles size={14} /> You&apos;ll earn ~{Math.floor((bill.itemTotal - bill.couponDiscount) / 100) * s.loyalty.coinsPer100}+ coins &amp; 1 stamp</div>
            <Button size="lg" className="mt-4 h-14 w-full rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-base shadow-lg shadow-orange-500/20 hover:from-orange-600 hover:to-amber-600" disabled={blocked} onClick={() => nav('/app/pay')} icon={LockKeyhole} iconRight={ArrowRight}>
              Proceed to Pay
            </Button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-medium text-gray-500"><Check size={14} className="rounded-full bg-emerald-600 p-0.5 text-white" /> 100% Secure Payment</p>
          </Card>
        </aside>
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
            const res = evaluateCoupon(c, { itemTotal: bill.itemTotal, restaurantId: r.id, userId: currentUser.id, lines: bill.priced });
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
