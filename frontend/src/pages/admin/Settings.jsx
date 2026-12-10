import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, RotateCcw, Crown, AlertTriangle } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, Field, Input, Modal, PageHeader } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';

export default function ASettings() {
  const { db, updatePlatform, resetDemo } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  const [p, setP] = useState(() => structuredClone(db.platform));
  const [confirm, setConfirm] = useState(false);
  const num = (k, props) => <Input type="number" min="0" step="any" value={p[k]} onChange={(e) => setP({ ...p, [k]: Number(e.target.value) })} {...props} />;
  const save = () => {
    if (p.commissionPct > 30) return toast('Commission above 30% is not allowed', 'error');
    updatePlatform(p);
    toast('Platform settings saved');
  };

  return (
    <div className="max-w-4xl">
      <PageHeader title="Platform settings" subtitle="Global rules applied across every restaurant" actions={<Button icon={Save} onClick={save}>Save</Button>} />
      <div className="space-y-4">
        <Card className="p-5">
          <h2 className="mb-4 font-bold">Fees & commission</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Commission on item total">{num('commissionPct', { suffix: '%' })}</Field>
            <Field label="Platform fee (online orders)">{num('platformFee', { suffix: '₹' })}</Field>
            <Field label="Coin value" hint="₹ value of 1 coin">{num('coinValue', { suffix: '₹' })}</Field>
          </div>
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 font-bold">Wallet & cashback</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Online prepaid cashback">{num('onlineCashbackPct', { suffix: '%' })}</Field>
            <Field label="Cashback cap per order">{num('onlineCashbackCap', { suffix: '₹' })}</Field>
            <Field label="Welcome wallet credit">{num('welcomeWallet', { suffix: '₹' })}</Field>
          </div>
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 font-bold">Loyalty tiers</h2>
          <div className="space-y-2">
            {p.tiers.map((t, i) => (
              <div key={t.name} className="grid grid-cols-[auto_1fr_1fr] items-center gap-3 rounded-xl bg-canvas p-3">
                <span className="flex w-24 items-center gap-2 text-sm font-bold"><Crown size={16} className="text-amber-500" />{t.name}</span>
                <Field label="Min visits"><Input type="number" value={t.minVisits} disabled={i === 0} onChange={(e) => setP({ ...p, tiers: p.tiers.map((x, j) => (j === i ? { ...x, minVisits: Number(e.target.value) } : x)) })} /></Field>
                <Field label="Coin multiplier"><Input type="number" step="0.05" value={t.multiplier} onChange={(e) => setP({ ...p, tiers: p.tiers.map((x, j) => (j === i ? { ...x, multiplier: Number(e.target.value) } : x)) })} suffix="×" /></Field>
              </div>
            ))}
          </div>
        </Card>
        <Card className="border-red-200 p-5">
          <h2 className="flex items-center gap-2 font-bold text-red-700"><AlertTriangle size={18} /> Danger zone</h2>
          <p className="mt-1 text-sm text-muted">Reset all demo data (users, orders, restaurants) back to the original seed. Only affects this browser.</p>
          <Button variant="danger" className="mt-3" icon={RotateCcw} onClick={() => setConfirm(true)}>Reset demo data</Button>
        </Card>
      </div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Reset all demo data?" size="sm"
        footer={<><Button variant="outline" onClick={() => setConfirm(false)}>Cancel</Button><Button variant="danger" onClick={() => { resetDemo(); nav('/'); }}>Reset</Button></>}>
        <p className="text-sm text-muted">Everything you created in this demo (orders, menu edits, campaigns) will be erased and you&apos;ll be logged out. In production this action would not exist.</p>
      </Modal>
    </div>
  );
}
