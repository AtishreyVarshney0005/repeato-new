import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Check, Coins, Wallet, Gift, Sparkles, Crown } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card } from '../../components/ui/index.jsx';
import { StampDots } from '../../components/RestaurantBits.jsx';
import { inr, MODE_LABEL, PAY_LABEL } from '../../lib/format.js';

function Confetti() {
  const colors = ['#FF7A00', '#0F0F0F', '#FFCB99', '#10B981', '#6366F1'];
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-0 overflow-visible">
      {Array.from({ length: 28 }).map((_, i) => (
        <span key={i} className="absolute top-0 h-2.5 w-1.5 rounded-sm" style={{ left: `${(i * 37) % 100}%`, background: colors[i % colors.length], animation: `confetti ${1.6 + (i % 5) * 0.3}s ease-in ${(i % 7) * 0.1}s forwards` }} />
      ))}
    </div>
  );
}

export default function OrderSuccess() {
  const { id } = useParams();
  const { db } = useStore();
  const [scratched, setScratched] = useState(false);
  const o = db.orders.find((x) => x.id === id);
  if (!o) return <Navigate to="/app/orders" replace />;
  const r = db.restaurants.find((x) => x.id === o.restaurantId);
  const rw = o.rewards;

  return (
    <div className="relative mx-auto max-w-lg">
      <Confetti />
      <div className="pt-4 text-center">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-emerald-500 text-white shadow-xl shadow-emerald-500/30" style={{ animation: 'pop .5s ease' }}><Check size={44} strokeWidth={3} /></span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight">Order placed!</h1>
        <p className="text-sm text-muted">#{o.id} · {r.name} · {MODE_LABEL[o.mode]}{o.table ? ` · Table ${o.table}` : ''}</p>
        <p className="mt-1 text-sm">{o.payment.method === 'cash'
          ? o.bill.payable > 0
            ? <>Pay <b>{inr(o.bill.payable)}</b> in cash when you pick up your order</>
            : <>Paid fully using rewards</>
          : <>Paid <b>{inr(o.bill.payable)}</b> via {PAY_LABEL[o.payment.method]}</>}</p>
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="bg-gradient-to-r from-brand-500 to-brand-600 p-4 text-white">
          <div className="flex items-center gap-2 text-sm font-semibold"><Sparkles size={16} /> Rewards you just earned</div>
        </div>
        <div className="space-y-3 p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-500"><Coins size={22} /></span>
            <div className="flex-1">
              <div className="font-bold">+{rw.baseCoins} coins at {r.name}</div>
              <div className="text-xs text-muted">{rw.multiplier > 1 && <><Crown size={11} className="inline -mt-0.5" /> {rw.tierName} {rw.multiplier}× bonus · </>}{rw.doubleCoins && 'Double-coin campaign · '}Use them on your next visit</div>
            </div>
          </div>

          {rw.cashback > 0 && (
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><Wallet size={22} /></span>
              <div><div className="font-bold">{inr(rw.cashback)} cashback</div><div className="text-xs text-muted">Added to your Repeato wallet</div></div>
            </div>
          )}

          {rw.scratchBonus != null && (
            <button onClick={() => setScratched(true)} className="relative flex h-24 w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50">
              {scratched ? (
                <div style={{ animation: 'pop .4s ease' }} className="text-center">
                  {rw.scratchBonus > 0 ? <><div className="text-2xl font-extrabold text-brand-600">+{rw.scratchBonus} coins</div><div className="text-xs text-muted">Bonus added to your balance</div></> : <><div className="font-bold">Better luck next time!</div><div className="text-xs text-muted">Every order gets a new scratch card</div></>}
                </div>
              ) : (
                <div className="absolute inset-0 grid place-items-center bg-[repeating-linear-gradient(45deg,#FF9A40,#FF9A40_10px,#FF7A00_10px,#FF7A00_20px)] text-white">
                  <span className="rounded-full bg-black/30 px-4 py-1.5 text-sm font-bold">🎟️ Tap to scratch</span>
                </div>
              )}
            </button>
          )}

          <div className="rounded-2xl bg-canvas p-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold">Stamp card</span>
              <span className="text-xs text-muted">{rw.stampCardCompleted ? 'Completed!' : `${rw.stampsAfter}/${rw.stampTarget}`}</span>
            </div>
            <div className="mt-2"><StampDots stamps={rw.stampCardCompleted ? rw.stampTarget : rw.stampsAfter} target={rw.stampTarget} /></div>
            {rw.stampCardCompleted ? (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-ink p-3 text-sm text-white"><Gift size={18} className="text-brand-400" /> Unlocked <b>{rw.stampReward}</b> – code <code className="font-bold text-brand-400">{rw.coupon}</code></div>
            ) : (
              <p className="mt-2 text-xs text-muted">{rw.stampTarget - rw.stampsAfter} more visit{rw.stampTarget - rw.stampsAfter > 1 ? 's' : ''} to unlock <b>{rw.stampReward}</b> 🎁</p>
            )}
          </div>
        </div>
      </Card>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <Link to={`/app/orders/${o.id}`}><Button variant="secondary" className="w-full">Track order</Button></Link>
        <Link to="/app"><Button variant="outline" className="w-full">Back to home</Button></Link>
      </div>
    </div>
  );
}
