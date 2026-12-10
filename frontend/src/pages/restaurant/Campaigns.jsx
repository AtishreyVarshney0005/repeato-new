import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pause, Play, Search } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { AccountStatus, Button, Card, DataTable, PageHeader, Tabs, Toggle, Badge } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { date, compact, inr } from '../../lib/format.js';
import { useMyRestaurant } from './useMyRestaurant.js';

export const CAMPAIGN_TYPES = {
  offer: { label: 'Discount offer', emoji: '🏷️' },
  double_coins: { label: 'Double coins', emoji: '✨' },
  referral: { label: 'Refer & earn', emoji: '🤝' },
  birthday: { label: 'Birthday reward', emoji: '🎂' },
  winback: { label: 'Win-back', emoji: '💌' },
};

export default function RCampaigns() {
  const { updateCampaign, setCouponActive } = useStore();
  const { campaigns, coupons } = useMyRestaurant();
  const toast = useToast();
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const list = campaigns.filter((c) => (tab === 'all' || c.status === tab) && c.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <PageHeader title="Campaign management" subtitle="Create and manage offers that bring customers back" actions={<Link to="/restaurant/campaigns/new"><Button icon={Plus}>Create campaign</Button></Link>} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={tab} onChange={setTab} tabs={[{ value: 'all', label: 'All' }, { value: 'active', label: 'Active' }, { value: 'scheduled', label: 'Scheduled' }, { value: 'paused', label: 'Paused' }]} />
        <div className="relative sm:w-64"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input className="input h-10 pl-9" placeholder="Search campaigns" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((c) => (
          <Card key={c.id} className="overflow-hidden">
            <div className="relative grid h-28 place-items-center bg-gradient-to-br from-brand-400 to-brand-600 text-5xl">
              {c.emoji}
              <span className="absolute right-3 top-3"><AccountStatus status={c.status} /></span>
            </div>
            <div className="p-4">
              <div className="flex items-start justify-between gap-2"><h3 className="font-bold">{c.name}</h3><Badge>{CAMPAIGN_TYPES[c.type]?.label}</Badge></div>
              <p className="mt-0.5 text-sm text-muted">{c.description}</p>
              <p className="mt-1 text-xs text-muted">{date(c.startAt)} – {date(c.endAt)} · Audience: <span className="capitalize">{c.audience}</span>{c.couponCode && <> · <code className="font-bold text-brand-700">{c.couponCode}</code></>}</p>
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-canvas p-2.5 text-center">
                <div><div className="font-bold">{compact(c.reach)}</div><div className="text-[11px] text-muted">Reach</div></div>
                <div><div className="font-bold">{compact(c.redeemed)}</div><div className="text-[11px] text-muted">Redeemed</div></div>
                <div><div className="font-bold">{c.reach ? Math.round((c.redeemed / c.reach) * 100) : 0}%</div><div className="text-[11px] text-muted">Rate</div></div>
              </div>
              {c.status !== 'ended' && (
                <Button size="sm" variant="outline" className="mt-3 w-full" icon={c.status === 'paused' ? Play : Pause}
                  onClick={() => { updateCampaign(c.id, { status: c.status === 'paused' ? 'active' : 'paused' }); toast(c.status === 'paused' ? 'Campaign resumed' : 'Campaign paused', 'info'); }}>
                  {c.status === 'paused' ? 'Resume' : 'Pause'}
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>

      <h2 className="mb-3 mt-8 text-lg font-bold">Coupons</h2>
      <Card className="p-2 sm:p-4">
        <DataTable rows={coupons} columns={[
          { key: 'code', label: 'Code', render: (c) => <code className="font-bold">{c.code}</code> },
          { key: 'title', label: 'Offer', render: (c) => <span>{c.title}{c.userId && <Badge tone="violet" className="ml-2 py-0">Personal</Badge>}</span> },
          { key: 'value', label: 'Value', render: (c) => (c.type === 'percent' ? `${c.value}% (max ${inr(c.maxDiscount)})` : inr(c.value)) },
          { key: 'min', label: 'Min order', hideMobile: true, render: (c) => inr(c.minOrder) },
          { key: 'used', label: 'Used', render: (c) => c.usedBy.length },
          { key: 'exp', label: 'Expires', hideMobile: true, render: (c) => date(c.expiresAt) },
          { key: 'active', label: 'Active', render: (c) => <Toggle checked={c.active} onChange={(v) => setCouponActive(c.id, v)} label="Active" /> },
        ]} />
      </Card>
    </div>
  );
}
