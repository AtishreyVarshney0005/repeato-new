import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight, Check, ChefHat, Coins, Gift, Home, MapPin, PackageCheck, Sparkles, ShoppingBag, ShoppingCart, Trophy, Utensils, Wallet } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card } from '../../components/ui/index.jsx';
import { inr, PAY_LABEL } from '../../lib/format.js';
import { tierFor } from '../../lib/pricing.js';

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
  const o = db.orders.find((x) => x.id === id);
  if (!o) return <Navigate to="/app/orders" replace />;
  const r = db.restaurants.find((x) => x.id === o.restaurantId) || { name: o.restaurantName || 'Restaurant', emoji: '🍽️', address: '', settings: { gstin: '', fssai: '', loyalty: { stampTarget: 0, stampReward: 'Loyalty reward' } } };
  const rw = o.rewards || {};
  const loyalty = db.loyalty[`${o.userId}:${o.restaurantId}`];
  const loyaltySettings = r.settings?.loyalty || { stampTarget: 0, stampReward: 'Loyalty reward', coinsPer100: 0 };
  const stampTarget = loyaltySettings.stampTarget || 0;
  const isCancelled = o.status === 'cancelled';
  const isCompleted = o.status === 'completed';
  const tiers = db.platform?.tiers;
  const visitsAfterOrder = Number(loyalty?.visits || 0) + 1;
  const nextOrderTier = Array.isArray(tiers) && tiers.length ? tierFor(visitsAfterOrder, db.platform) : null;
  const expectedCoins = Math.floor(
    (Number(o.bill?.itemTotal || 0) / 100) *
    Number(loyaltySettings.coinsPer100 || 0) *
    Number(nextOrderTier?.multiplier || 1),
  );
  const coinsToShow = isCompleted ? Number(rw.coins || 0) : expectedCoins;
  const currentStamps = Math.min(Number(loyalty?.stamps || 0), stampTarget);
  const stampRewardUnlocked = isCompleted && Boolean(rw.stampReward);
  const flow = o.mode === 'delivery'
    ? [
      { status: 'placed', label: 'Order placed', icon: ShoppingBag },
      { status: 'accepted', label: 'Accepted', icon: Check },
      { status: 'preparing', label: 'Preparing', icon: ChefHat },
      { status: 'ready', label: 'Packed', icon: PackageCheck },
      { status: 'out_for_delivery', label: 'On the way', icon: ArrowRight },
      { status: 'completed', label: 'Delivered', icon: Check },
    ]
    : [
      { status: 'placed', label: 'Order placed', icon: ShoppingBag },
      { status: 'accepted', label: 'Accepted', icon: Check },
      { status: 'preparing', label: 'Preparing', icon: ChefHat },
      { status: 'ready', label: o.mode === 'dine-in' ? 'Ready to enjoy' : 'Ready for pickup', icon: Utensils },
      { status: 'completed', label: o.mode === 'dine-in' ? 'Served' : 'Picked up', icon: Check },
    ];
  const currentStep = Math.max(0, flow.findIndex((step) => step.status === o.status));
  const isOrderInProgress = ['accepted', 'preparing', 'ready', 'out_for_delivery'].includes(o.status);
  const rewardProgress = isCompleted ? 100 : isOrderInProgress ? 68 : 34;
  const orderMessage = isCancelled
    ? 'This order has been cancelled.'
    : isCompleted
      ? 'Your order is complete. Enjoy!'
      : o.status === 'ready'
        ? o.mode === 'takeaway' ? 'Your order is ready for pickup!' : 'Your order is ready!'
        : o.mode === 'takeaway'
          ? `${r.name} is getting your order ready.`
          : 'Your delicious food is on its way!';
  const rewardMilestones = [
    { label: 'Place order', icon: ShoppingBag },
    { label: 'Complete order', icon: Utensils },
    { label: 'Rewards credited', icon: Trophy },
  ];

  return (
    <div className="relative mx-auto w-full max-w-6xl space-y-4 pb-8">
      <Confetti />
      <section className="relative isolate overflow-hidden rounded-[30px] border border-orange-100 bg-gradient-to-br from-[#fffaf5] via-[#fff0df] to-[#ffdcb7] px-4 py-6 shadow-[0_14px_40px_rgba(154,79,24,0.12)] sm:px-7 sm:py-8">
        <div aria-hidden="true" className="absolute -left-12 -top-16 h-44 w-44 rounded-full bg-orange-400/20 blur-2xl" />
        <div aria-hidden="true" className="absolute -bottom-16 -right-10 h-48 w-48 rounded-full bg-amber-400/25 blur-2xl" />
        <div className="relative grid items-center gap-4 md:grid-cols-[minmax(150px,.8fr)_minmax(320px,1.4fr)_minmax(150px,.8fr)]">
          <div className="flex justify-center md:flex" aria-hidden="true">
            <div className="order-success-enter relative h-32 w-32 sm:h-40 sm:w-40">
              <div className="relative h-full w-full animate-float">
                <span className="absolute inset-[5%] rounded-full border border-white/80 bg-gradient-to-br from-white/90 to-orange-100/70 shadow-inner" />
                <span className="absolute left-[27%] top-[3%] h-[32%] w-[46%] rounded-t-full border-[7px] border-b-0 border-orange-800/65 drop-shadow-sm" />
                <span className="absolute bottom-[3%] left-[13%] right-[10%] h-[13%] rounded-full bg-orange-950/20 blur-md" />
                <div className="absolute inset-x-[7%] bottom-[8%] top-[23%] -rotate-3 overflow-hidden rounded-b-[25%] rounded-t-lg bg-gradient-to-br from-[#ff9a28] via-[#ff7a00] to-[#d95a00] shadow-[0_18px_25px_rgba(194,74,0,0.3)]">
                  <span className="absolute inset-x-[12%] top-0 h-[17%] rounded-b-sm bg-gradient-to-b from-amber-200/70 to-orange-300/35" />
                  <span className="absolute bottom-[8%] left-[8%] top-[13%] w-[10%] rounded-full bg-white/15 blur-sm" />
                  <span className="absolute inset-0 grid place-items-center">
                    <span className="grid h-[56%] w-[56%] place-items-center rounded-[22%] border border-white/55 bg-white/15 text-white shadow-[inset_0_2px_8px_rgba(255,255,255,0.25),0_5px_12px_rgba(130,50,0,0.12)]">
                      <ShoppingCart size={38} strokeWidth={2.2} />
                    </span>
                  </span>
                </div>
                <Sparkles className="absolute right-0 top-[10%] text-orange-500 drop-shadow-sm" size={24} />
                <Sparkles className="absolute left-0 top-[28%] text-amber-500 drop-shadow-sm" size={18} />
              </div>
            </div>
          </div>

          <div className="text-center">
            <span className={`success-tick mx-auto grid h-[76px] w-[76px] place-items-center rounded-full text-white shadow-xl ${isCancelled ? 'bg-red-500 shadow-red-500/25 ring-8 ring-red-100/70' : 'bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-emerald-600/30 ring-8 ring-emerald-100/70'}`}>
              {isCancelled ? <span className="text-4xl leading-none">×</span> : <Check size={42} strokeWidth={3} />}
            </span>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-[#172044] sm:text-4xl">
              {isCancelled ? <>Order <span className="text-red-500">Cancelled</span></> : <>Order <span className="text-orange-500">Placed!</span></>}
            </h1>
            <p className="mt-1 text-sm font-semibold text-[#30344a] sm:text-base">{orderMessage}</p>
            <p className="mt-2 text-xs font-semibold text-gray-600 sm:text-sm">Order ID: <span className="text-[#172044]">#{o.id}</span></p>
          </div>

          <div className="hidden text-center md:block" aria-hidden="true">
            <p className="font-serif text-3xl font-semibold italic leading-tight text-[#222334]">Good Food<br />Good Mood <span className="text-4xl text-orange-500">♡</span></p>
            <span className="mx-auto mt-2 block h-1 w-32 -rotate-6 rounded-full bg-orange-500" />
          </div>
        </div>

        {!isCancelled && (
          <div className="relative mx-auto mt-5 flex max-w-2xl flex-col items-center gap-3 rounded-[22px] border border-white/90 bg-white/80 px-4 py-3 shadow-[0_10px_28px_rgba(139,76,22,0.1)] backdrop-blur sm:flex-row sm:justify-between sm:px-5">
            <span className="flex min-w-0 items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-orange-100 to-amber-50 text-orange-600 shadow-inner"><Wallet size={22} /></span>
              <span className="min-w-0 text-left">
                <span className="block text-sm font-extrabold text-[#25211e]">
                  {o.payment.method === 'cash' && o.bill.payable > 0 ? 'Cash due at pickup' : 'Payment confirmed'}
                </span>
                <span className="block text-xs text-gray-600">
                  {o.payment.method === 'cash'
                    ? o.bill.payable > 0 ? 'Pay when you collect your order' : 'Your order is fully covered by rewards'
                    : `Paid via ${PAY_LABEL[o.payment.method]}`}
                </span>
              </span>
            </span>
            <span className="shrink-0 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2 text-lg font-black text-white shadow-md shadow-orange-500/20">
              {o.bill.payable > 0 ? inr(o.bill.payable) : 'Covered'}
            </span>
          </div>
        )}
      </section>

      {!isCancelled && (
        <>
          <Card className="relative overflow-hidden rounded-[28px] border border-orange-100/80 bg-gradient-to-br from-white via-[#fffaf4] to-[#fff1de] p-4 shadow-[0_14px_36px_rgba(100,58,18,0.09)] sm:p-6">
            <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-amber-200/20 blur-3xl" />
            <div className="relative">
              <div className="flex flex-col gap-3 border-b border-orange-100/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-orange-100 to-amber-50 text-orange-600 shadow-inner"><Sparkles size={21} /></span>
                  <div>
                    <h2 className="text-lg font-extrabold tracking-tight text-[#24180d] sm:text-xl">Your Repeato rewards</h2>
                    <p className="text-xs text-gray-600">{isCompleted ? 'Your order rewards are now earned.' : 'Rewards unlock when your order is completed.'}</p>
                  </div>
                </div>
                <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${isCompleted ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${isCompleted ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                  {isCompleted ? 'Earned' : 'Pending completion'}
                </span>
              </div>

              <div className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
                <div className="rounded-[24px] border border-orange-100 bg-white/80 p-4 shadow-sm sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#24180d] sm:text-base">Your rewards journey</h3>
                      <p className="mt-0.5 text-xs text-gray-600">Each completed order brings you closer.</p>
                    </div>
                    <Trophy className="shrink-0 text-amber-500" size={20} />
                  </div>

                  <div className="relative mt-5">
                    <div
                      className="absolute left-[16.7%] right-[16.7%] top-4 h-1 rounded-full bg-orange-100"
                      role="progressbar"
                      aria-label="Order reward progress"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={rewardProgress}
                    >
                      <span className="reward-progress-fill absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-orange-400 via-orange-500 to-amber-400" style={{ width: `${rewardProgress}%` }} />
                    </div>
                    <div className="relative flex justify-between">
                      {rewardMilestones.map((milestone, index) => {
                        const Icon = milestone.icon;
                        const complete = index === 0 || isCompleted;
                        const active = index === 1 && !isCompleted;
                        return (
                          <div key={milestone.label} className="w-1/3 text-center">
                            <span className={`relative mx-auto grid h-9 w-9 place-items-center rounded-full ring-4 ring-white transition-colors duration-500 ${complete ? 'bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/20' : active ? 'bg-orange-50 text-orange-600 ring-orange-50' : 'bg-gray-100 text-gray-400'}`}>
                              {complete ? <Check size={16} strokeWidth={3} /> : <Icon size={16} />}
                            </span>
                            <span className={`mt-2 block text-[10px] font-bold leading-tight sm:text-xs ${complete || active ? 'text-[#24180d]' : 'text-gray-500'}`}>{milestone.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {stampTarget > 0 && (
                    <div className="mt-5 rounded-2xl border border-amber-100 bg-gradient-to-r from-[#fff8e9] to-[#fffdf8] p-3.5 sm:p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-extrabold text-[#35220d]">Stamp card</p>
                          <p className="mt-0.5 text-xs text-gray-600">{loyaltySettings.stampReward}</p>
                        </div>
                        <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-amber-900 shadow-sm">
                          {currentStamps}/{stampTarget} stamps
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {Array.from({ length: stampTarget }).map((_, index) => {
                          const filled = index < currentStamps;
                          const rewardSlot = index === stampTarget - 1;
                          return (
                            <span
                              key={index}
                              className={`grid h-9 w-9 place-items-center rounded-full border text-xs font-bold shadow-sm transition-all duration-500 sm:h-10 sm:w-10 ${filled ? 'border-amber-400 bg-gradient-to-br from-amber-300 to-orange-400 text-white' : rewardSlot ? 'border-dashed border-orange-300 bg-white text-orange-500' : 'border-dashed border-amber-200 bg-white/80 text-amber-700'}`}
                              style={{ transitionDelay: `${index * 45}ms` }}
                            >
                              {rewardSlot ? <Gift size={16} /> : filled ? <Check size={15} strokeWidth={3} /> : index + 1}
                            </span>
                          );
                        })}
                      </div>
                      <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                        <Gift size={14} className="shrink-0 text-orange-500" />
                        {stampRewardUnlocked
                          ? `Unlocked: ${rw.stampReward}`
                          : isCompleted
                            ? `+${Number(rw.stamps || 0)} stamp earned`
                            : '1 stamp will be added after order completion'}
                      </p>
                    </div>
                  )}
                </div>

                <div className="relative isolate flex min-h-56 flex-col justify-between overflow-hidden rounded-[24px] bg-gradient-to-br from-[#45280f] via-[#87480d] to-[#d97706] p-5 text-white shadow-[0_16px_30px_rgba(128,70,11,0.24)] sm:p-6">
                  <div aria-hidden="true" className="absolute -right-10 -top-12 h-40 w-40 rounded-full border-[18px] border-white/10" />
                  <div aria-hidden="true" className="absolute bottom-0 right-0 h-36 w-36 rounded-full bg-amber-300/15 blur-2xl" />
                  <div className="relative flex items-center justify-between gap-3">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-amber-200 to-yellow-500 text-amber-950 shadow-[0_7px_18px_rgba(0,0,0,0.18)]">
                      <Coins size={27} strokeWidth={2.2} />
                    </span>
                    <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-amber-50">
                      {isCompleted ? 'Added to balance' : 'Pending'}
                    </span>
                  </div>
                  <div className="relative mt-5">
                    <p className="text-xs font-semibold text-amber-100">{isCompleted ? 'Coins earned from this order' : 'Coins to earn after completion'}</p>
                    <p className="mt-1 flex items-baseline gap-2 text-4xl font-black tracking-tight text-white">
                      +{coinsToShow}
                      <span className="text-base font-bold text-amber-100">coins</span>
                    </p>
                    <p className="mt-2 text-xs text-amber-100/90">
                      {isCompleted ? 'Credited with your completed order.' : 'Calculated from this order and your current loyalty tier.'}
                    </p>
                  </div>
                  <Coins className="pointer-events-none absolute -bottom-5 -right-4 rotate-12 text-amber-100/10" size={100} />
                </div>
              </div>

              {rw.cashback > 0 && (
                <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/80 px-4 py-3 text-sm font-semibold text-emerald-800">
                  <Wallet size={17} /> {inr(rw.cashback)} cashback added to your Repeato wallet
                </div>
              )}
            </div>
          </Card>

          <Card className="rounded-[26px] border border-orange-100/80 bg-white/95 p-4 shadow-[0_8px_24px_rgba(74,49,28,0.07)] sm:p-5">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
              <div className="flex min-w-[210px] items-center gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-orange-100 text-orange-600"><MapPin size={24} /></span>
                <div>
                  <h2 className="font-extrabold text-[#171513]">Track your order</h2>
                  <p className="text-xs text-gray-600">Follow your order in real time</p>
                </div>
              </div>

              <div className="flex min-w-0 flex-1 items-start overflow-x-auto pb-1">
                {flow.map((step, index) => {
                  const Icon = step.icon;
                  const active = index <= currentStep;
                  const complete = index < currentStep || isCompleted;
                  return (
                    <div key={step.status} className="relative min-w-[78px] flex-1 text-center">
                      {index > 0 && <span className={`absolute right-1/2 top-4 h-0.5 w-full ${active ? 'bg-orange-400' : 'bg-gray-200'}`} />}
                      <span className={`relative mx-auto grid h-8 w-8 place-items-center rounded-full ${active ? 'bg-orange-500 text-white shadow-sm' : 'bg-gray-100 text-gray-400'} ${index === currentStep && !isCompleted ? 'ring-4 ring-orange-100' : ''}`}>
                        {complete ? <Check size={15} strokeWidth={3} /> : <Icon size={15} />}
                      </span>
                      <p className={`mt-2 text-[10px] font-semibold leading-tight sm:text-xs ${active ? 'text-[#171513]' : 'text-gray-500'}`}>{step.label}</p>
                    </div>
                  );
                })}
              </div>

              <Link to={`/app/orders/${o.id}`} className="shrink-0">
                <Button className="w-full rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-6 text-white hover:from-orange-600 hover:to-amber-600 lg:w-auto" iconRight={ArrowRight}>
                  Track Order
                </Button>
              </Link>
            </div>
          </Card>
        </>
      )}

      <div className="flex flex-col justify-center gap-3 pt-1 sm:flex-row">
        <Link to="/app">
          <Button variant="outline" className="w-full rounded-full border-orange-200 px-8 sm:w-auto" icon={Home}>Back to Home</Button>
        </Link>
        <Link to="/app/orders">
          <Button variant="outline" className="w-full rounded-full border-orange-400 px-8 text-orange-600 hover:bg-orange-50 sm:w-auto" icon={PackageCheck}>View My Orders</Button>
        </Link>
      </div>
    </div>
  );
}
