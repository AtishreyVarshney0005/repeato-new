import { useMemo, useState } from 'react';
import { Save, Receipt, Coins, RotateCcw } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, Field, Input, PageHeader, Select } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { computeBill } from '../../lib/pricing.js';
import { useMyRestaurant } from './useMyRestaurant.js';
import BillSummary from '../customer/BillSummary.jsx';

const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export default function RCharges() {
  const { db, updateRestaurant } = useStore();
  const { restaurant: r, menu } = useMyRestaurant();
  const toast = useToast();
  const [s, setS] = useState(() => structuredClone(r.settings));
  const dirty = JSON.stringify(s) !== JSON.stringify(r.settings);
  const set = (path, value) => setS((prev) => {
    const next = structuredClone(prev);
    const keys = path.split('.');
    let o = next; keys.slice(0, -1).forEach((k) => { o = o[k]; });
    o[keys.at(-1)] = value;
    return next;
  });
  const numIn = (path, props = {}) => {
    const v = path.split('.').reduce((o, k) => o[k], s);
    return <Input type="number" min="0" step="any" value={v} onChange={(e) => set(path, e.target.value === '' ? '' : Number(e.target.value))} {...props} />;
  };

  // Live preview using 2 sample items from the real menu
  const preview = useMemo(() => {
    const sample = menu.slice(0, 2).map((item) => ({ item, qty: 1 }));
    const fake = { ...r, settings: s };
    return {
      takeaway: computeBill(sample, fake, db.platform, { mode: 'takeaway' }),
      sample,
    };
  }, [s, menu, r, db.platform]);

  const gstinErr = s.gstin && !GSTIN_RE.test(s.gstin) ? 'Format: 22AAAAA0000A1Z5' : null;
  const save = () => {
    if (gstinErr) return toast('Fix the GSTIN format before saving', 'error');
    if (s.online.priceMarkupPct > 50) return toast('Markup max 50%', 'error');
    updateRestaurant(r.id, { settings: s }, 'restaurant.settings.update');
    toast('Charges & tax settings saved – live for new orders');
  };

  return (
    <div>
      <PageHeader title="Charges & GST" subtitle="Set taxes and fees for takeaway orders. Customers see these on the bill."
        actions={<><Button variant="outline" icon={RotateCcw} disabled={!dirty} onClick={() => setS(structuredClone(r.settings))}>Discard</Button><Button icon={Save} disabled={!dirty} onClick={save}>Save changes</Button></>} />

      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-bold"><Receipt size={18} className="text-brand-500" /> Tax registration</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <Field label="GST rate on food" hint="Most restaurants: 5% (no ITC)">
                <Select value={s.gstRate} onChange={(e) => set('gstRate', Number(e.target.value))}>{[0, 5, 12, 18].map((g) => <option key={g} value={g}>{g}%</option>)}</Select>
              </Field>
              <Field label="GSTIN" error={gstinErr}><Input value={s.gstin} onChange={(e) => set('gstin', e.target.value.toUpperCase())} placeholder="29ABCDE1234F1Z5" /></Field>
              <Field label="FSSAI licence no."><Input value={s.fssai} onChange={(e) => set('fssai', e.target.value.replace(/\D/g, '').slice(0, 14))} /></Field>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-bold">Takeaway orders</h2>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <Field label="Takeaway price markup" hint="Added to menu prices">{numIn('online.priceMarkupPct', { suffix: '%' })}</Field>
              <Field label="Packaging charge">{numIn('online.packagingFee', { suffix: '₹' })}</Field>
              <Field label="Minimum order value">{numIn('online.minOrder', { suffix: '₹' })}</Field>
            </div>
            <p className="mt-3 text-xs text-muted">A platform fee of ₹{db.platform.platformFee} per takeaway order is set by Repeato and shown separately.</p>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-bold"><Coins size={18} className="text-brand-500" /> Loyalty rules</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <Field label="Coins per ₹100 spent" hint={`= ${s.loyalty.coinsPer100}% back`}>{numIn('loyalty.coinsPer100')}</Field>
              <Field label="Max bill payable with coins">{numIn('loyalty.maxRedeemPct', { suffix: '%' })}</Field>
              <Field label="Stamps to complete card">{numIn('loyalty.stampTarget')}</Field>
              <Field label="Stamp card reward" className="sm:col-span-2"><Input value={s.loyalty.stampReward} onChange={(e) => set('loyalty.stampReward', e.target.value)} /></Field>
              <Field label="Reward value">{numIn('loyalty.stampRewardValue', { suffix: '₹' })}</Field>
            </div>
          </Card>
        </div>

        <div className="xl:sticky xl:top-20 xl:self-start space-y-4">
          <Card className="p-5">
            <h3 className="font-bold">Live bill preview</h3>
            <p className="text-xs text-muted">{preview.sample.map((l) => l.item.name).join(' + ')}</p>
            <div className="mt-4 space-y-5">
              <div><div className="mb-2 flex items-center gap-1.5 text-sm font-semibold">Takeaway</div><BillSummary bill={preview.takeaway} mode="takeaway" compact /></div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
