import { useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Lock, Gift, Wallet, Check, Info, Sparkles, Pencil } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, Modal } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { inr } from '../../lib/format.js';
import { useCheckout } from './useCheckout.js';
import BillSummary from './BillSummary.jsx';
import { getRestaurantImage } from '../../components/RestaurantBits.jsx';
import grillImage from '../../../assets/story-grill.webp';
import saladImage from '../../../assets/story-salad.webp';
import pizzaImage from '../../../assets/story-pizza.webp';
import burgerImage from '../../../assets/story-burger.webp';

const itemImages = { 'r2-m1': grillImage, 'r2-m2': grillImage, 'r2-m3': burgerImage, 'r2-m4': saladImage, 'r4-m1': pizzaImage };

export default function Payment() {
  const { cart, placeOrder, clearCart, currentUser } = useStore();
  const { restaurant: r, lines, bill } = useCheckout();
  const nav = useNavigate();
  const toast = useToast();
  const [stage, setStage] = useState(false);
  const submitting = useRef(false);

  if (!r || !lines.length) return <Navigate to="/app/cart" replace />;

  const zeroPay = bill.payable === 0;

  const pay = async () => {
    if (submitting.current) return;
    submitting.current = true;
    setStage(true);
    try {
      const result = await placeOrder({
        restaurantId: r.id, lines, requestId: cart.requestId, mode: 'takeaway',
        couponId: cart.couponId, coinsToUse: cart.coinsToUse || 0, walletToUse: cart.walletOn ? currentUser.wallet : 0, note: cart.note,
      });
      if (result.error) {
        toast(result.error, 'error');
        submitting.current = false;
        setStage(false);
        return;
      }
      if (result.warning) toast(result.warning, 'info');
      clearCart();
      nav(`/app/orders/${result.order.id}/success`, { replace: true });
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Unable to place your order. Please try again.', 'error');
      submitting.current = false;
      setStage(false);
    }
  };

  return (
    <div className="mx-auto w-full space-y-5 py-5 sm:py-7">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(360px,.9fr)]">
        <section className="space-y-4">
          <button onClick={() => nav('/app/cart')} className="inline-flex items-center gap-2 rounded-full border border-white bg-white/80 px-4 py-2 text-sm font-semibold text-[#171513] shadow-sm transition hover:bg-white">
            <ArrowLeft size={17} /> Back to cart
          </button>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#171513] sm:text-4xl">Payment</h1>
            <p className="mt-1 text-sm text-gray-600 sm:text-base">Choose your payment method</p>
          </div>

          {zeroPay ? (
            <Card className="flex items-center gap-4 rounded-3xl border border-orange-200 bg-gradient-to-r from-orange-50 to-amber-50 p-5 sm:p-6">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-orange-500 text-white"><Gift size={27} /></span>
              <div>
                <h2 className="font-extrabold text-[#171513]">Fully covered by your rewards!</h2>
                <p className="mt-1 text-sm text-gray-600">Coins and wallet balance cover this whole order.</p>
              </div>
              <Check size={25} className="ml-auto shrink-0 text-orange-600" />
            </Card>
          ) : (
            <Card className="flex items-center gap-4 rounded-3xl border-2 border-orange-500 bg-gradient-to-r from-orange-50 to-amber-50 p-4 shadow-[0_8px_24px_rgba(74,49,28,0.06)] sm:p-5">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-sm sm:h-16 sm:w-16"><Wallet size={29} /></span>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-extrabold text-[#171513] sm:text-xl">Cash on pickup</h2>
                <p className="mt-1 text-sm text-gray-700">Pay when you collect your takeaway order.</p>
              </div>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-orange-500 text-orange-600"><Check size={23} strokeWidth={3} /></span>
            </Card>
          )}

          <div className="flex items-center gap-3 rounded-2xl bg-orange-100/80 px-4 py-3.5 text-sm text-gray-700">
            <Info size={20} className="shrink-0 text-orange-600" />
            {zeroPay ? 'Your rewards cover this order. No payment is due at pickup.' : 'No online payment required. Just pay at the restaurant!'}
          </div>

          {(bill.coinsUsed > 0 || bill.walletUsed > 0) && (
            <Card className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/90 p-4 text-sm text-emerald-900">
              <Wallet className="shrink-0 text-emerald-700" size={19} />
              <span>Rewards applied: {bill.coinsUsed > 0 && <b>{bill.coinsUsed} coins</b>} {bill.walletUsed > 0 && <b>{inr(bill.walletUsed)} wallet</b>}</span>
            </Card>
          )}

          <section className="relative isolate mt-5 min-h-[220px] overflow-hidden rounded-[26px] border border-orange-100 bg-gradient-to-br from-[#fff8f1] via-[#fff0df] to-[#ffdcb7] shadow-[0_10px_28px_rgba(154,79,24,0.10)] sm:min-h-[290px]">
            {getRestaurantImage(r) && <img src={getRestaurantImage(r)} alt="" aria-hidden="true" className="absolute inset-y-0 right-0 h-full w-[76%] object-cover object-center opacity-90 mix-blend-multiply sm:w-[70%]" />}
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#fff8f1]/90 via-[#fff3e7]/65 to-transparent" />
            <div className="relative z-10 flex min-h-[220px] items-end p-5 sm:min-h-[290px] sm:p-7">
              <p className="max-w-[65%] font-serif text-3xl font-semibold italic leading-[1.05] text-[#18203d] sm:text-5xl">
                Good Food<br />Good Mood <span className="text-orange-500">♡</span>
              </p>
            </div>
          </section>
        </section>

        <aside className="lg:sticky lg:top-20">
          <Card className="rounded-[26px] border border-white/80 bg-white/90 p-4 shadow-[0_10px_30px_rgba(74,49,28,0.09)] sm:p-5">
            <div className="mb-4 flex items-center justify-between border-b border-orange-100 pb-3">
              <h2 className="text-xl font-extrabold text-[#171513] sm:text-2xl">Order Summary</h2>
              <button onClick={() => nav('/app/cart')} className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-600 hover:text-orange-700"><Pencil size={16} /> Edit</button>
            </div>
            <div className="mb-4 divide-y divide-orange-100/80">
              {bill.priced.map(({ item, qty, price }) => {
                const image = item.image || itemImages[item.id];
                return (
                  <div key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-3">
                    <div className="grid h-[72px] w-[82px] shrink-0 place-items-center overflow-hidden rounded-2xl bg-orange-50">
                      {image ? <img src={image} alt={item.name} className="h-full w-full object-cover" /> : <span className="text-3xl">{item.emoji}</span>}
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-gray-700">{qty}×</span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-[#171513]">{item.name}</span>
                    <span className="shrink-0 text-sm font-bold text-[#171513]">{inr(price * qty)}</span>
                  </div>
                );
              })}
            </div>
            <div className="border-t border-orange-100 pt-4">
              <BillSummary bill={bill} mode="takeaway" compact gstin={r.settings.gstin} />
            </div>
            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-amber-100 to-orange-50 p-3.5 text-sm font-semibold text-[#432518]">
              <Sparkles size={20} className="shrink-0 text-orange-500" />
              You&apos;ll earn +{Math.floor((bill.itemTotal - bill.couponDiscount) / 100) * r.settings.loyalty.coinsPer100} coins &amp; 1 stamp
              <ArrowRight size={18} className="ml-auto shrink-0 text-orange-600" />
            </div>
            <Button size="lg" className="mt-5 h-14 w-full rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-base shadow-lg shadow-orange-500/20 hover:from-orange-600 hover:to-amber-600" onClick={pay} disabled={stage} icon={Lock} iconRight={ArrowRight}>
              {stage ? 'Placing order…' : zeroPay ? 'Place Order' : `Place Order · ${inr(bill.payable)}`}
            </Button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-medium text-gray-500"><Check size={14} className="rounded-full bg-emerald-600 p-0.5 text-white" /> 100% Secure Payment</p>
          </Card>
        </aside>
      </div>

      <Modal open={!!stage} onClose={() => {}} size="sm">
        <div className="py-6 text-center">
          <span className="mx-auto block h-12 w-12 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
          <h3 className="mt-4 font-bold">Confirming your order…</h3>
          <p className="mt-1 text-sm text-muted">{zeroPay ? 'Your rewards will be applied to this order.' : 'Please wait while we place your order. Pay in cash when you pick it up.'}</p>
        </div>
      </Modal>
    </div>
  );
}
