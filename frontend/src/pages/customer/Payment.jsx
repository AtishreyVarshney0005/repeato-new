import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Smartphone, CreditCard, Landmark, Banknote, ShieldCheck, Lock, Check, Gift, Wallet } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, Input, Modal, Select, cx } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { inr, MODE_LABEL } from '../../lib/format.js';
import { useCheckout } from './useCheckout.js';
import BillSummary from './BillSummary.jsx';

const UPI_APPS = [
  { id: 'gpay', name: 'Google Pay', color: 'bg-white', label: 'G' },
  { id: 'phonepe', name: 'PhonePe', color: 'bg-violet-600 text-white', label: 'Pe' },
  { id: 'paytm', name: 'Paytm', color: 'bg-sky-500 text-white', label: 'P' },
  { id: 'bhim', name: 'BHIM', color: 'bg-orange-500 text-white', label: 'B' },
];

export default function Payment() {
  const { cart, placeOrder, clearCart, currentUser } = useStore();
  const { restaurant: r, lines, bill } = useCheckout();
  const nav = useNavigate();
  const toast = useToast();
  const [method, setMethod] = useState('upi');
  const [upiApp, setUpiApp] = useState('gpay');
  const [upiId, setUpiId] = useState('');
  const [card, setCard] = useState({ number: '', exp: '', cvv: '', name: currentUser.name });
  const [bank, setBank] = useState('HDFC Bank');
  const [stage, setStage] = useState(null); // null | processing | approving
  const [secs, setSecs] = useState(0);

  useEffect(() => { if (stage !== 'approving') return; if (secs <= 0) return; const t = setTimeout(() => setSecs((s) => s - 1), 1000); return () => clearTimeout(t); }, [stage, secs]);

  if (!r || !lines.length) return <Navigate to="/app/cart" replace />;

  const zeroPay = bill.payable === 0;
  const cashLabel = cart.mode === 'delivery' ? 'Cash on delivery' : cart.mode === 'takeaway' ? 'Pay at pickup' : 'Pay at counter';
  const methods = [
    { id: 'upi', label: 'UPI', icon: Smartphone, sub: 'GPay, PhonePe, Paytm & more' },
    { id: 'card', label: 'Credit / Debit card', icon: CreditCard, sub: 'Visa, Mastercard, RuPay' },
    { id: 'netbanking', label: 'Net banking', icon: Landmark, sub: 'All major banks' },
    { id: 'cash', label: cashLabel, icon: Banknote, sub: 'Pay in cash or UPI on the spot' },
  ];

  const finish = (pm) => {
    const order = placeOrder({
      restaurantId: r.id, lines, mode: cart.mode, table: cart.table,
      address: (currentUser.addresses || []).find((a) => a.id === cart.addressId)?.line || currentUser.addresses?.[0]?.line,
      couponId: cart.couponId, coinsToUse: cart.coinsToUse || 0, walletToUse: cart.walletOn ? currentUser.wallet : 0, paymentMethod: pm, note: cart.note,
    });
    clearCart();
    setStage(null);
    nav(`/app/orders/${order.id}/success`, { replace: true });
  };

  const pay = () => {
    if (zeroPay) return finish('wallet');
    if (method === 'upi' && upiApp === 'id' && !/^[\w.-]+@[\w]+$/.test(upiId)) return toast('Enter a valid UPI ID, e.g. name@okhdfc', 'error');
    if (method === 'card' && (card.number.replace(/\s/g, '').length < 15 || !/^\d{2}\/\d{2}$/.test(card.exp) || card.cvv.length < 3)) return toast('Check your card details', 'error');
    if (method === 'cash') { setStage('processing'); return setTimeout(() => finish('cash'), 900); }
    if (method === 'upi') { setStage('approving'); setSecs(5); return setTimeout(() => finish('upi'), 3200); }
    setStage('processing');
    setTimeout(() => finish(method), 1800);
  };

  return (
    <div className="mx-auto max-w-5xl">
      <button onClick={() => nav('/app/cart')} className="mb-4 flex items-center gap-1 text-sm font-semibold text-muted"><ArrowLeft size={16} /> Back to cart</button>
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <div className="flex items-end justify-between">
            <div><h1 className="text-2xl font-extrabold tracking-tight">Payment</h1><p className="text-sm text-muted">{r.name} · {MODE_LABEL[cart.mode]}{cart.mode === 'dine-in' && ` · Table ${cart.table}`}</p></div>
            <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700"><ShieldCheck size={14} /> 100% secure</span>
          </div>

          {zeroPay ? (
            <Card className="p-6 text-center">
              <Gift className="mx-auto text-brand-500" size={36} />
              <h2 className="mt-2 text-lg font-bold">Fully covered by your rewards!</h2>
              <p className="text-sm text-muted">Coins and wallet balance cover this whole order.</p>
            </Card>
          ) : (
            <Card className="divide-y">
              {methods.map((m) => (
                <div key={m.id}>
                  <button onClick={() => setMethod(m.id)} className="flex w-full items-center gap-3 p-4 text-left">
                    <span className={cx('grid h-10 w-10 place-items-center rounded-xl', method === m.id ? 'bg-brand-500 text-white' : 'bg-canvas text-gray-600')}><m.icon size={19} /></span>
                    <div className="flex-1"><div className="text-sm font-bold">{m.label}</div><div className="text-xs text-muted">{m.sub}</div></div>
                    <span className={cx('grid h-5 w-5 place-items-center rounded-full border-2', method === m.id ? 'border-brand-500 bg-brand-500' : 'border-gray-300')}>{method === m.id && <Check size={12} className="text-white" />}</span>
                  </button>
                  {method === m.id && m.id === 'upi' && (
                    <div className="px-4 pb-4">
                      <div className="grid grid-cols-4 gap-2">
                        {UPI_APPS.map((a) => (
                          <button key={a.id} onClick={() => setUpiApp(a.id)} className={cx('flex flex-col items-center gap-1 rounded-xl border p-2.5 text-[11px] font-semibold', upiApp === a.id && 'border-brand-500 bg-brand-50')}>
                            <span className={cx('grid h-9 w-9 place-items-center rounded-full border text-sm font-extrabold', a.color)}>{a.label}</span>{a.name}
                          </button>
                        ))}
                      </div>
                      <button onClick={() => setUpiApp('id')} className={cx('mt-2 w-full rounded-xl border p-2.5 text-left text-sm font-semibold', upiApp === 'id' && 'border-brand-500 bg-brand-50')}>Pay via UPI ID</button>
                      {upiApp === 'id' && <Input className="mt-2" placeholder="yourname@okhdfcbank" value={upiId} onChange={(e) => setUpiId(e.target.value)} />}
                    </div>
                  )}
                  {method === m.id && m.id === 'card' && (
                    <div className="grid grid-cols-2 gap-3 px-4 pb-4">
                      <Input className="col-span-2" inputMode="numeric" autoComplete="cc-number" placeholder="Card number" value={card.number} onChange={(e) => setCard({ ...card, number: e.target.value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ') })} />
                      <Input placeholder="MM/YY" autoComplete="cc-exp" value={card.exp} onChange={(e) => setCard({ ...card, exp: e.target.value.replace(/\D/g, '').slice(0, 4).replace(/(\d{2})(\d)/, '$1/$2') })} />
                      <Input placeholder="CVV" type="password" autoComplete="cc-csc" inputMode="numeric" value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
                      <Input className="col-span-2" placeholder="Name on card" autoComplete="cc-name" value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} />
                      <p className="col-span-2 flex items-center gap-1 text-[11px] text-muted"><Lock size={11} /> Card details go straight to the payment gateway – Repeato never stores them. Try 4111 1111 1111 1111.</p>
                    </div>
                  )}
                  {method === m.id && m.id === 'netbanking' && (
                    <div className="px-4 pb-4"><Select value={bank} onChange={(e) => setBank(e.target.value)}>{['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra Bank'].map((b) => <option key={b}>{b}</option>)}</Select></div>
                  )}
                  {method === m.id && m.id === 'cash' && (
                    <p className="mx-4 mb-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Your coins & stamp are added now. Online-payment cashback isn&apos;t available for cash orders.</p>
                  )}
                </div>
              ))}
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
            <Button size="lg" className="mt-4 w-full" onClick={pay} icon={Lock}>
              {zeroPay ? 'Place order' : method === 'cash' ? `Place order · ${inr(bill.payable)}` : `Pay ${inr(bill.payable)}`}
            </Button>
          </Card>
        </div>
      </div>

      <Modal open={!!stage} onClose={() => {}} size="sm">
        <div className="py-6 text-center">
          {stage === 'approving' ? (
            <>
              <span className="mx-auto grid h-16 w-16 animate-pulse place-items-center rounded-2xl bg-brand-50 text-brand-500"><Smartphone size={32} /></span>
              <h3 className="mt-4 font-bold">Approve the payment in your UPI app</h3>
              <p className="mt-1 text-sm text-muted">{inr(bill.payable)} request sent to {upiApp === 'id' ? upiId : UPI_APPS.find((a) => a.id === upiApp)?.name}</p>
              <p className="mt-3 text-xs text-muted">Waiting… {secs > 0 ? `${secs}s` : ''}</p>
            </>
          ) : (
            <>
              <span className="mx-auto block h-12 w-12 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
              <h3 className="mt-4 font-bold">{method === 'cash' ? 'Placing your order…' : 'Processing payment…'}</h3>
              <p className="mt-1 text-sm text-muted">Please don&apos;t close this window</p>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}
