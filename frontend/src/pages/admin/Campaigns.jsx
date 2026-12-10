import { useState } from 'react';
import { Plus, Pause, Play } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { AccountStatus, Badge, Button, Card, DataTable, Field, Input, Modal, PageHeader, Select, Tabs, Toggle } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { inr, date, compact } from '../../lib/format.js';
import { CAMPAIGN_TYPES } from '../restaurant/Campaigns.jsx';

export default function ACampaigns() {
  const { db, updateCampaign, setCouponActive, createCampaign } = useStore();
  const toast = useToast();
  const [tab, setTab] = useState('campaigns');
  const [modal, setModal] = useState(false);
  const [f, setF] = useState({ code: '', title: '', discountType: 'flat', value: 50, minOrder: 199, days: 30 });
  const rest = (id) => db.restaurants.find((r) => r.id === id)?.name || 'Platform-wide';

  const createPlatformCoupon = () => {
    if (!/^[A-Z0-9]{4,15}$/.test(f.code) || db.coupons.some((c) => c.code === f.code)) return toast('Enter a unique 4–15 character code', 'error');
    createCampaign({ restaurantId: null, name: f.title || f.code, description: f.title || `${f.code} offer`, type: 'offer', emoji: '🏷️', startAt: Date.now(), endAt: Date.now() + f.days * 86400000, audience: 'all', couponCode: f.code, discountType: f.discountType, value: f.value, maxDiscount: f.value, minOrder: f.minOrder });
    toast('Platform coupon created'); setModal(false);
  };

  return (
    <div>
      <PageHeader title="Campaigns & coupons" subtitle="Monitor every offer running on Repeato" actions={<Button icon={Plus} onClick={() => setModal(true)}>Platform coupon</Button>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'campaigns', label: 'Campaigns', count: db.campaigns.length }, { value: 'coupons', label: 'Coupons', count: db.coupons.length }]} />
      <Card className="mt-4 p-2 sm:p-4">
        {tab === 'campaigns' ? (
          <DataTable rows={db.campaigns} columns={[
            { key: 'name', label: 'Campaign', render: (c) => <span className="font-semibold">{c.emoji} {c.name}</span> },
            { key: 'r', label: 'Restaurant', render: (c) => rest(c.restaurantId) },
            { key: 'type', label: 'Type', hideMobile: true, render: (c) => <Badge>{CAMPAIGN_TYPES[c.type]?.label}</Badge> },
            { key: 'reach', label: 'Reach', render: (c) => compact(c.reach) },
            { key: 'rate', label: 'Redemption', render: (c) => `${c.reach ? Math.round((c.redeemed / c.reach) * 100) : 0}%` },
            { key: 'dates', label: 'Runs', hideMobile: true, render: (c) => <span className="text-xs">{date(c.startAt)} – {date(c.endAt)}</span> },
            { key: 'status', label: 'Status', render: (c) => <AccountStatus status={c.status} /> },
            { key: 'act', label: '', render: (c) => <Button size="sm" variant="ghost" icon={c.status === 'paused' ? Play : Pause} onClick={() => updateCampaign(c.id, { status: c.status === 'paused' ? 'active' : 'paused' })}>{c.status === 'paused' ? 'Resume' : 'Pause'}</Button> },
          ]} />
        ) : (
          <DataTable rows={db.coupons} columns={[
            { key: 'code', label: 'Code', render: (c) => <code className="font-bold">{c.code}</code> },
            { key: 'r', label: 'Scope', render: (c) => rest(c.restaurantId) },
            { key: 'title', label: 'Offer', hideMobile: true },
            { key: 'value', label: 'Value', render: (c) => (c.type === 'percent' ? `${c.value}%` : inr(c.value)) },
            { key: 'user', label: 'Assigned', hideMobile: true, render: (c) => (c.userId ? db.users.find((u) => u.id === c.userId)?.name : 'Everyone') },
            { key: 'used', label: 'Used', render: (c) => c.usedBy.length },
            { key: 'exp', label: 'Expires', hideMobile: true, render: (c) => date(c.expiresAt) },
            { key: 'active', label: 'Active', render: (c) => <Toggle checked={c.active} onChange={(v) => setCouponActive(c.id, v)} label="Active" /> },
          ]} />
        )}
      </Card>

      <Modal open={modal} onClose={() => setModal(false)} title="New platform-wide coupon" footer={<><Button variant="outline" onClick={() => setModal(false)}>Cancel</Button><Button onClick={createPlatformCoupon}>Create</Button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Code"><Input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })} placeholder="FESTIVE75" /></Field>
          <Field label="Title"><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="₹75 off this festive season" /></Field>
          <Field label="Type"><Select value={f.discountType} onChange={(e) => setF({ ...f, discountType: e.target.value })}><option value="flat">Flat ₹</option><option value="percent">Percent %</option></Select></Field>
          <Field label="Value"><Input type="number" value={f.value} onChange={(e) => setF({ ...f, value: Number(e.target.value) })} /></Field>
          <Field label="Min order (₹)"><Input type="number" value={f.minOrder} onChange={(e) => setF({ ...f, minOrder: Number(e.target.value) })} /></Field>
          <Field label="Valid for (days)"><Input type="number" value={f.days} onChange={(e) => setF({ ...f, days: Number(e.target.value) })} /></Field>
        </div>
        <p className="mt-3 text-xs text-muted">Platform coupons are funded by Repeato and valid at every restaurant.</p>
      </Modal>
    </div>
  );
}
