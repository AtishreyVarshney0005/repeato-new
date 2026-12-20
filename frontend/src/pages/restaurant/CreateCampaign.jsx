import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Sparkles } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, Field, Input, Select, cx } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { getRestaurantImage } from '../../components/RestaurantBits.jsx';
import { inr, date } from '../../lib/format.js';
import { useMyRestaurant } from './useMyRestaurant.js';
import { CAMPAIGN_TYPES } from './Campaigns.jsx';

const STEPS = ['Basic details', 'Reward', 'Target audience', 'Review'];
const toInput = (ts) => new Date(ts).toISOString().slice(0, 10);

export default function RCreateCampaign() {
  const { createCampaign, db } = useStore();
  const { restaurant: r, customers } = useMyRestaurant();
  const restaurantImage = getRestaurantImage(r);
  const nav = useNavigate();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [f, setF] = useState({
    name: 'Summer Special Offer', description: 'Get up to 50% off on your next purchase!', type: 'offer',
    start: toInput(Date.now()), end: toInput(Date.now() + 30 * 86400000),
    discountType: 'percent', value: 20, maxDiscount: 150, minOrder: 300, couponCode: 'SUMMER20', audience: 'all', channel: ['push', 'in-app'],
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target ? e.target.value : e });
  const needsCoupon = ['offer', 'winback', 'birthday'].includes(f.type);
  const audienceCount = { all: customers.length, new: customers.filter((c) => c.segment === 'new').length, regular: customers.filter((c) => c.segment === 'regular').length, lapsed: customers.filter((c) => c.segment === 'lapsed').length, gold: customers.filter((c) => c.tier === 'Gold').length };

  const validate = () => {
    if (step === 0 && (!f.name.trim() || new Date(f.end) <= new Date(f.start))) { toast('Add a name and make sure the end date is after the start', 'error'); return false; }
    if (step === 1 && needsCoupon) {
      if (!(Number(f.value) > 0) || !/^[A-Z0-9]{4,15}$/.test(f.couponCode)) { toast('Enter a value and a 4–15 character code (A–Z, 0–9)', 'error'); return false; }
      if (db.coupons.some((c) => c.code === f.couponCode)) { toast('That coupon code already exists', 'error'); return false; }
      if (f.discountType === 'percent' && Number(f.value) > 90) { toast('Percent discount can\'t exceed 90%', 'error'); return false; }
    }
    return true;
  };

  const submit = () => {
    createCampaign({
      restaurantId: r.id, name: f.name, description: f.description, type: f.type, emoji: CAMPAIGN_TYPES[f.type].emoji,
      startAt: new Date(f.start).getTime(), endAt: new Date(f.end).getTime() + 86399000, audience: f.audience,
      couponCode: needsCoupon ? f.couponCode : null, discountType: f.discountType, value: f.value, maxDiscount: f.discountType === 'flat' ? f.value : f.maxDiscount, minOrder: f.minOrder,
    });
    toast('Campaign created successfully! 🎉');
    nav('/restaurant/campaigns');
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-6">
      <section
        className="relative isolate min-h-[150px] overflow-hidden rounded-[26px] border border-orange-100/80 bg-gradient-to-br from-[#fffaf6] via-[#fff0dc] to-[#ffd79f] px-5 py-5 shadow-[0_12px_34px_rgba(154,79,24,0.08)] sm:px-7 sm:py-6"
        style={restaurantImage ? {
          backgroundImage: `linear-gradient(90deg, rgba(255,250,246,0.99) 0%, rgba(255,246,234,0.92) 42%, rgba(255,240,220,0.3) 100%), url("${restaurantImage}")`,
          backgroundPosition: 'center, right 38%',
          backgroundSize: 'cover, cover',
        } : undefined}
      >
        <div aria-hidden="true" className="pointer-events-none absolute -right-7 -top-20 h-56 w-56 rounded-full border-[22px] border-white/35" />
        <div className="relative z-10 flex min-h-[110px] flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <button onClick={() => nav('/restaurant/campaigns')} className="mb-2 inline-flex items-center gap-1 text-xs font-bold text-orange-700 transition hover:text-orange-900"><ArrowLeft size={15} /> Campaigns &amp; Rewards</button>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#171513] sm:text-3xl">Create a campaign</h1>
            <p className="mt-1 text-sm text-gray-700">Make a thoughtful offer for {r.name} customers.</p>
          </div>
          <span className="hidden h-14 w-14 place-items-center rounded-2xl bg-white/80 text-orange-600 shadow-sm sm:grid"><Sparkles size={26} /></span>
        </div>
      </section>

      <div className="my-6 flex items-start">
        {STEPS.map((s, i) => (
          <div key={s} className="flex flex-1 flex-col items-center text-center">
            <div className="flex w-full items-center">
              <span className={cx('h-0.5 flex-1', i === 0 ? 'opacity-0' : i <= step ? 'bg-brand-500' : 'bg-gray-200')} />
              <span className={cx('grid h-8 w-8 place-items-center rounded-full text-sm font-bold', i < step ? 'bg-brand-500 text-white' : i === step ? 'bg-brand-500 text-white ring-4 ring-brand-100' : 'bg-gray-100 text-gray-400')}>{i < step ? <Check size={15} /> : i + 1}</span>
              <span className={cx('h-0.5 flex-1', i === STEPS.length - 1 ? 'opacity-0' : i < step ? 'bg-brand-500' : 'bg-gray-200')} />
            </div>
            <span className={cx('mt-1.5 text-[11px] font-semibold sm:text-xs', i === step ? 'text-brand-600' : 'text-muted')}>{s}</span>
          </div>
        ))}
      </div>

      <Card className="rounded-[24px] border border-orange-100/80 bg-white/95 p-4 shadow-[0_10px_28px_rgba(74,49,28,0.06)] sm:p-6">
        {step === 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Campaign name *" className="sm:col-span-2"><Input value={f.name} onChange={set('name')} /></Field>
            <Field label="Description" className="sm:col-span-2"><Input value={f.description} onChange={set('description')} /></Field>
            <Field label="Campaign type" className="sm:col-span-2">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {Object.entries(CAMPAIGN_TYPES).map(([k, v]) => (
                  <button key={k} type="button" onClick={() => setF({ ...f, type: k })} className={cx('rounded-xl border p-3 text-center text-xs font-semibold', f.type === k && 'border-brand-500 bg-brand-50')}>
                    <div className="text-2xl">{v.emoji}</div>{v.label}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Start date"><Input type="date" value={f.start} onChange={set('start')} /></Field>
            <Field label="End date"><Input type="date" value={f.end} onChange={set('end')} /></Field>
          </div>
        )}
        {step === 1 && (needsCoupon ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Discount type"><Select value={f.discountType} onChange={set('discountType')}><option value="percent">Percentage off</option><option value="flat">Flat ₹ off</option></Select></Field>
            <Field label={f.discountType === 'percent' ? 'Discount %' : 'Discount ₹'}><Input type="number" value={f.value} onChange={set('value')} /></Field>
            {f.discountType === 'percent' && <Field label="Max discount (₹)"><Input type="number" value={f.maxDiscount} onChange={set('maxDiscount')} /></Field>}
            <Field label="Minimum order (₹)"><Input type="number" value={f.minOrder} onChange={set('minOrder')} /></Field>
            <Field label="Coupon code" hint="Customers enter this at checkout" className="sm:col-span-2"><Input value={f.couponCode} onChange={(e) => setF({ ...f, couponCode: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })} /></Field>
          </div>
        ) : (
          <div className="rounded-xl bg-brand-50 p-4 text-sm">
            {f.type === 'double_coins' && <>Customers in the selected audience earn <b>2× coins</b> on every order while the campaign is active (stacks with tier bonus).</>}
            {f.type === 'referral' && <>When a referred friend places their first order, <b>both get 50 coins</b> at {r.name}.</>}
          </div>
        ))}
        {step === 2 && (
          <div className="space-y-2">
            {[['all', 'All loyalty members'], ['new', 'New (1–2 visits)'], ['regular', 'Regulars (3+ visits)'], ['lapsed', 'Lapsed (no visit in 21+ days)'], ['gold', 'Gold tier only']].map(([k, l]) => (
              <label key={k} className={cx('flex cursor-pointer items-center gap-3 rounded-xl border p-3.5', f.audience === k && 'border-brand-500 bg-brand-50/60')}>
                <input type="radio" name="aud" className="accent-brand-500" checked={f.audience === k} onChange={() => setF({ ...f, audience: k })} />
                <span className="flex-1 text-sm font-semibold">{l}</span><span className="text-xs text-muted">{audienceCount[k]} customers</span>
              </label>
            ))}
            <div className="pt-3"><span className="label">Notify via</span>
              <div className="flex flex-wrap gap-2">
                {['push', 'in-app', 'sms', 'whatsapp', 'email'].map((ch) => (
                  <button key={ch} type="button" onClick={() => setF({ ...f, channel: f.channel.includes(ch) ? f.channel.filter((x) => x !== ch) : [...f.channel, ch] })} className={cx('rounded-full border px-3 py-1.5 text-xs font-semibold capitalize', f.channel.includes(ch) && 'border-brand-500 bg-brand-500 text-white')}>{ch}</button>
                ))}
              </div>
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-600 p-5 text-white">
              <span className="text-5xl">{CAMPAIGN_TYPES[f.type].emoji}</span>
              <div><div className="text-lg font-extrabold">{f.name}</div><div className="text-sm opacity-90">{f.description}</div></div>
            </div>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {[
                ['Type', CAMPAIGN_TYPES[f.type].label], ['Runs', `${date(new Date(f.start))} – ${date(new Date(f.end))}`],
                ...(needsCoupon ? [['Reward', f.discountType === 'percent' ? `${f.value}% off (max ${inr(f.maxDiscount)})` : `${inr(f.value)} off`], ['Coupon', `${f.couponCode} · min ${inr(f.minOrder)}`]] : []),
                ['Audience', `${f.audience} · ${audienceCount[f.audience]} customers`], ['Channels', f.channel.join(', ')],
              ].map(([k, v]) => <div key={k} className="rounded-xl bg-canvas p-3"><dt className="text-xs text-muted">{k}</dt><dd className="font-semibold capitalize">{v}</dd></div>)}
            </dl>
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2 border-t pt-4">
          <Button variant="outline" onClick={() => (step ? setStep(step - 1) : nav('/restaurant/campaigns'))}>{step ? 'Back' : 'Cancel'}</Button>
          {step < STEPS.length - 1 ? <Button onClick={() => validate() && setStep(step + 1)}>Next</Button> : <Button onClick={submit} icon={Check}>Launch campaign</Button>}
        </div>
      </Card>
    </div>
  );
}
