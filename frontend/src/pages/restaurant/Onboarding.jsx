import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Check, Store, Receipt, Percent, PartyPopper, LogOut } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Field, Input, Logo, Select, cx } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';

const STEPS = [{ t: 'Restaurant details', i: Store }, { t: 'Tax & licences', i: Receipt }, { t: 'Charges', i: Percent }];

export default function ROnboarding() {
  const { createRestaurant, createRestaurantRemote, apiToken, currentUser, db, logout } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const base = db.restaurants[0].settings;
  const [f, setF] = useState({
    name: '', type: 'Cafe', cuisine: '', address: '', area: '', city: 'Bengaluru', phone: currentUser.phone || '',
    gstin: '', fssai: '', gstRate: 5, priceMarkupPct: 10, packagingFee: 20,
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  if (currentUser.restaurantId && !done) return <Navigate to="/restaurant" replace />;

  const next = async () => {
    if (step === 0 && (!f.name.trim() || !f.address.trim() || !f.area.trim())) return toast('Fill in name, address and area', 'error');
    if (step === 1 && (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(f.gstin) || f.fssai.length !== 14)) return toast('Enter a valid GSTIN and 14-digit FSSAI number', 'error');
    if (step < 2) return setStep(step + 1);
    setSubmitting(true);
    const data = {
      name: f.name, type: f.type, cuisine: f.cuisine || f.type, address: f.address, area: f.area, city: f.city, phone: f.phone,
      gstin: f.gstin, fssai: f.fssai, gstRate: Number(f.gstRate),
      priceMarkupPct: Number(f.priceMarkupPct), packagingFee: Number(f.packagingFee),
    };
    let restaurantId;
    if (apiToken) {
      const result = await createRestaurantRemote(data);
      if (result.error) {
        setSubmitting(false);
        return toast(result.error, 'error');
      }
      restaurantId = result.restaurant.id;
    }
    createRestaurant({
      ...data,
      id: restaurantId,
      apiManaged: Boolean(apiToken),
      settings: {
        ...structuredClone(base), gstin: f.gstin, fssai: f.fssai, gstRate: Number(f.gstRate),
        modes: { dineIn: false, delivery: false, takeaway: true },
        online: { ...base.online, priceMarkupPct: Number(f.priceMarkupPct), packagingFee: Number(f.packagingFee) },
      },
    });
    setSubmitting(false);
    setDone(true);
  };

  return (
    <div className="app-page-backdrop min-h-screen">
      <header className="flex h-16 items-center justify-between border-b bg-white px-4 sm:px-8"><Logo size="sm" /><button onClick={() => { logout(); nav('/'); }} className="flex items-center gap-1 text-sm text-muted"><LogOut size={16} /> Log out</button></header>
      <div className="mx-auto max-w-2xl px-4 py-8">
        {done ? (
          <div className="card p-8 text-center">
            <PartyPopper className="mx-auto text-brand-500" size={48} />
            <h1 className="mt-3 text-2xl font-extrabold">You&apos;re all set!</h1>
            <p className="mt-1 text-sm text-muted">{f.name} has been submitted for verification. Our team usually approves within 24 hours. Meanwhile, add your menu.</p>
            <Button className="mt-5" onClick={() => nav('/restaurant/menu')}>Go to dashboard</Button>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-extrabold tracking-tight">Set up your restaurant</h1>
            <p className="text-sm text-muted">3 quick steps and you&apos;re live on Repeato</p>
            <div className="my-6 grid grid-cols-3 gap-2">
              {STEPS.map((s, i) => (
                <div key={s.t} className={cx('flex items-center gap-2 rounded-xl p-3 text-xs font-semibold sm:text-sm', i === step ? 'bg-brand-500 text-white' : i < step ? 'bg-brand-50 text-brand-700' : 'bg-white text-muted')}>
                  {i < step ? <Check size={16} /> : <s.i size={16} />}<span className="truncate">{s.t}</span>
                </div>
              ))}
            </div>
            <div className="card p-5 sm:p-6">
              {step === 0 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Restaurant name *"><Input value={f.name} onChange={set('name')} placeholder="The Coffee Lab" /></Field>
                  <Field label="Type"><Select value={f.type} onChange={set('type')}><option>Cafe</option><option>Restaurant</option><option>Bakery</option><option>Cloud Kitchen</option></Select></Field>
                  <Field label="Cuisines" className="sm:col-span-2"><Input value={f.cuisine} onChange={set('cuisine')} placeholder="Coffee · Bakes · Breakfast" /></Field>
                  <Field label="Full address *" className="sm:col-span-2"><Input value={f.address} onChange={set('address')} /></Field>
                  <Field label="Area *"><Input value={f.area} onChange={set('area')} /></Field>
                  <Field label="City"><Input value={f.city} onChange={set('city')} /></Field>
                  <Field label="Contact phone"><Input value={f.phone} onChange={set('phone')} /></Field>
                </div>
              )}
              {step === 1 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="GSTIN *" hint="e.g. 29ABCDE1234F1Z5"><Input value={f.gstin} onChange={(e) => setF({ ...f, gstin: e.target.value.toUpperCase() })} /></Field>
                  <Field label="FSSAI licence *" hint="14 digits"><Input value={f.fssai} onChange={(e) => setF({ ...f, fssai: e.target.value.replace(/\D/g, '').slice(0, 14) })} /></Field>
                  <Field label="GST rate on food"><Select value={f.gstRate} onChange={set('gstRate')}>{[0, 5, 12, 18].map((g) => <option key={g} value={g}>{g}%</option>)}</Select></Field>
                  <p className="text-xs text-muted sm:col-span-2">Documents are verified by the Repeato team before your restaurant goes live.</p>
                </div>
              )}
              {step === 2 && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Takeaway price markup"><Input type="number" value={f.priceMarkupPct} onChange={set('priceMarkupPct')} suffix="%" /></Field>
                  <Field label="Packaging fee"><Input type="number" value={f.packagingFee} onChange={set('packagingFee')} suffix="₹" /></Field>
                  <p className="text-xs text-muted sm:col-span-3">Customers place takeaway orders and pay in cash at pickup. You can fine-tune charges later under Charges & GST.</p>
                </div>
              )}
              <div className="mt-6 flex justify-end gap-2 border-t pt-4">
                {step > 0 && <Button variant="outline" onClick={() => setStep(step - 1)}>Back</Button>}
                <Button onClick={next} loading={submitting}>{step < 2 ? 'Continue' : 'Submit for approval'}</Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
