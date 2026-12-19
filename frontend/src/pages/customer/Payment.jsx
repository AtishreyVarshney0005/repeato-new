import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Banknote, Lock, Gift, Wallet } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, Modal } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { inr, MODE_LABEL } from '../../lib/format.js';
import { useCheckout } from './useCheckout.js';
import BillSummary from './BillSummary.jsx';

export default function Payment() {
  const { cart, placeOrder, clearCart, currentUser } = useStore();
  const { restaurant: r, lines, bill } = useCheckout();
  const nav = useNavigate();
  const toast = useToast();
  const [stage, setStage] = useState(false);

  if (!r || !lines.length) return <Navigate to="/app/cart" replace />;

  const zeroPay = bill.payable === 0;

  const finish = async () => {
    const result = await placeOrder({
      restaurantId: r.id, lines, mode: 'takeaway',
      couponId: cart.couponId, coinsToUse: cart.coinsToUse || 0, walletToUse: cart.walletOn ? currentUser.wallet : 0, note: cart.note,
    });
    if (result.error) {
      setStage(false);
      toast(result.error, 'error');
      return;
    }
    clearCart();
    nav(`/app/orders/${result.order.id}/success`, { replace: true });
  };

  const pay = () => {
    setStage(true);
    setTimeout(() => { finish(); }, 900);
  };

  return (
    <div className="mx-auto max-w-5xl">
      <button onClick={() => nav('/app/cart')} className="mb-4 flex items-center gap-1 text-sm font-semibold text-muted"><ArrowLeft size={16} /> Back to cart</button>
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <div className="flex items-end justify-between">
            <div><h1 className="text-2xl font-extrabold tracking-tight">Payment</h1><p className="text-sm text-muted">{r.name} · {MODE_LABEL.takeaway}</p></div>
          </div>

          {zeroPay ? (
            <Card className="p-6 text-center">
              <Gift className="mx-auto text-brand-500" size={36} />
              <h2 className="mt-2 text-lg font-bold">Fully covered by your rewards!</h2>
              <p className="text-sm text-muted">Coins and wallet balance cover this whole order.</p>
            </Card>
          ) : (
            <Card className="flex items-center gap-3 p-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-500 text-white"><Banknote size={19} /></span>
              <div><div className="text-sm font-bold">Cash on pickup</div><div className="text-xs text-muted">Pay when you collect your takeaway order.</div></div>
            </Card>
          )}
          {(bill.coinsUsed > 0 || bill.walletUsed > 0) && (
            <Card className="flex items-center gap-3 p-4 text-sm"><Wallet className="text-brand-500" size={18} /> Rewards applied: {bill.coinsUsed > 0 && <b>{bill.coinsUsed} coins</b>} {bill.walletUsed > 0 && <b>{inr(bill.walletUsed)} wallet</b>}</Card>
          )}
        </div>

        <div className="lg:sticky lg:top-20 lg:self-start">
          <Card className="p-4">
            <h2 className="mb-3 font-bold">Order summary</h2>
            <div className="mb-3 space-y-1.5">
              {bill.priced.map(({ item, qty, price }) => <div key={item.id} className="flex justify-between text-sm"><span className="truncate">{qty}× {item.name}</span><span>{inr(price * qty)}</span></div>)}
            </div>
            <div className="border-t pt-3"><BillSummary bill={bill} mode={cart.mode} compact gstin={r.settings.gstin} /></div>
            <Button size="lg" className="mt-4 w-full" onClick={pay} disabled={stage} icon={Lock}>
              {zeroPay ? 'Place order' : `Place order · ${inr(bill.payable)}`}
            </Button>
          </Card>
        </div>
      </div>

      <Modal open={!!stage} onClose={() => {}} size="sm">
        <div className="py-6 text-center">
          <span className="mx-auto block h-12 w-12 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
          <h3 className="mt-4 font-bold">Placing your takeaway order…</h3>
          <p className="mt-1 text-sm text-muted">Pay in cash when you pick it up.</p>
        </div>
      </Modal>
    </div>
  );
}
