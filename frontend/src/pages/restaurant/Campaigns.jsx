import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pause, Play, Search, Gift, Megaphone, Ticket, TrendingUp, CalendarDays, Sparkles } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { AccountStatus, Button, Card, DataTable, Tabs, Toggle, Badge, cx } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { date, compact, inr } from '../../lib/format.js';
import { getRestaurantImage } from '../../components/RestaurantBits.jsx';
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
  const { restaurant: r, campaigns, coupons } = useMyRestaurant();
  const toast = useToast();
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const list = campaigns.filter((c) => (tab === 'all' || c.status === tab) && c.name.toLowerCase().includes(q.toLowerCase()));
  const restaurantImage = getRestaurantImage(r);
  const activeCampaigns = campaigns.filter((campaign) => campaign.status === 'active').length;
  const totalRedemptions = campaigns.reduce((total, campaign) => total + (campaign.redeemed || 0), 0);
  const activeCoupons = coupons.filter((coupon) => coupon.active).length;

  return (
    <div className="space-y-5 pb-6">
      <section
        className="relative isolate min-h-[170px] overflow-hidden rounded-[26px] border border-orange-100/80 bg-gradient-to-br from-[#fffaf6] via-[#fff0dc] to-[#ffd79f] px-5 py-5 shadow-[0_12px_34px_rgba(154,79,24,0.08)] sm:min-h-[190px] sm:px-7 sm:py-6"
        style={restaurantImage ? {
          backgroundImage: `linear-gradient(90deg, rgba(255,250,246,0.99) 0%, rgba(255,246,234,0.92) 42%, rgba(255,240,220,0.3) 100%), url("${restaurantImage}")`,
          backgroundPosition: 'center, right 38%',
          backgroundSize: 'cover, cover',
        } : undefined}
      >
        <div aria-hidden="true" className="pointer-events-none absolute -right-7 -top-20 h-56 w-56 rounded-full border-[22px] border-white/35" />
        <div className="relative z-10 flex min-h-[126px] flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-700/80">{r.name}</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#171513] sm:text-3xl">Campaigns &amp; Rewards</h1>
            <p className="mt-1 text-sm text-gray-700">Turn great visits into lasting customer relationships.</p>
          </div>
          <Link to="/restaurant/campaigns/new" className="self-start sm:self-center">
            <Button icon={Plus} className="!h-12 !rounded-full !px-6">Create campaign</Button>
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: 'Active campaigns', value: activeCampaigns, icon: Megaphone, tone: 'from-orange-50 to-white text-orange-600' },
          { label: 'Total redemptions', value: compact(totalRedemptions), icon: Gift, tone: 'from-amber-50 to-white text-amber-600' },
          { label: 'Active coupons', value: activeCoupons, icon: Ticket, tone: 'from-emerald-50 to-white text-emerald-600' },
          { label: 'Campaigns created', value: campaigns.length, icon: TrendingUp, tone: 'from-rose-50 to-white text-rose-600' },
        ].map(({ label, value, icon: Icon, tone }) => (
          <Card key={label} className={cx('relative isolate min-h-[112px] overflow-hidden border border-orange-100/70 bg-gradient-to-br p-4 sm:min-h-[124px]', tone)}>
            <span aria-hidden="true" className="pointer-events-none absolute -right-5 -top-6 h-16 w-16 rounded-full border-[9px] border-white/60" />
            <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-white/90 shadow-sm"><Icon size={18} /></span>
            <div className="relative mt-3 text-2xl font-extrabold text-[#171513]">{value}</div>
            <div className="relative text-xs font-medium text-gray-600">{label}</div>
          </Card>
        ))}
      </div>

      <section className="rounded-[22px] border border-orange-100/80 bg-white/90 p-3 shadow-[0_8px_24px_rgba(74,49,28,0.06)] sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Tabs value={tab} onChange={setTab} className="!border-0" tabs={[
            { value: 'all', label: 'All', count: campaigns.length },
            { value: 'active', label: 'Active', count: campaigns.filter((campaign) => campaign.status === 'active').length },
            { value: 'scheduled', label: 'Scheduled', count: campaigns.filter((campaign) => campaign.status === 'scheduled').length },
            { value: 'paused', label: 'Paused', count: campaigns.filter((campaign) => campaign.status === 'paused').length },
          ]} />
          <div className="relative lg:w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input h-11 rounded-full border-transparent bg-orange-50/60 pl-9" placeholder="Search campaigns..." aria-label="Search campaigns" value={q} onChange={(event) => setQ(event.target.value)} />
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {list.map((c) => (
          <Card key={c.id} className="overflow-hidden rounded-[24px] border border-orange-100/80 bg-white/95 shadow-[0_10px_28px_rgba(74,49,28,0.06)]">
            <div className="relative flex min-h-[126px] items-center gap-4 overflow-hidden bg-gradient-to-br from-orange-100 via-amber-50 to-rose-100 px-5 py-4">
              <span aria-hidden="true" className="pointer-events-none absolute -right-5 -top-10 h-40 w-40 rounded-full border-[16px] border-white/45" />
              <span className="relative grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/80 text-4xl shadow-sm">{c.emoji || CAMPAIGN_TYPES[c.type]?.emoji || '🎁'}</span>
              <div className="relative min-w-0 flex-1">
                <Badge tone="orange" className="border border-white/70 bg-white/75">{CAMPAIGN_TYPES[c.type]?.label || 'Reward'}</Badge>
                <div className="mt-2 truncate text-lg font-extrabold text-[#171513]">{c.name}</div>
                <div className="text-xs text-gray-600">For {c.audience} customers</div>
              </div>
              <span className="absolute right-3 top-3"><AccountStatus status={c.status} /></span>
            </div>
            <div className="p-4 sm:p-5">
              {c.description && <p className="line-clamp-2 min-h-10 text-sm leading-relaxed text-gray-600">{c.description}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500">
                <CalendarDays size={14} className="text-orange-500" />{date(c.startAt)} – {date(c.endAt)}
                {c.couponCode && <><span className="text-orange-300">·</span><code className="rounded-md bg-orange-50 px-2 py-1 font-bold text-orange-700">{c.couponCode}</code></>}
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-gradient-to-r from-orange-50/80 via-amber-50/70 to-orange-50/80 p-3 text-center">
                <div><div className="font-extrabold text-[#171513]">{compact(c.reach)}</div><div className="mt-0.5 text-[11px] text-gray-500">Reached</div></div>
                <div><div className="font-extrabold text-[#171513]">{compact(c.redeemed)}</div><div className="mt-0.5 text-[11px] text-gray-500">Redeemed</div></div>
                <div><div className="font-extrabold text-[#171513]">{c.reach ? Math.round((c.redeemed / c.reach) * 100) : 0}%</div><div className="mt-0.5 text-[11px] text-gray-500">Conversion</div></div>
              </div>
              {c.status !== 'ended' && (
                <Button size="sm" variant="outline" className="mt-3 h-10 w-full !rounded-full" icon={c.status === 'paused' ? Play : Pause}
                  onClick={() => { updateCampaign(c.id, { status: c.status === 'paused' ? 'active' : 'paused' }); toast(c.status === 'paused' ? 'Campaign resumed' : 'Campaign paused', 'info'); }}>
                  {c.status === 'paused' ? 'Resume campaign' : 'Pause campaign'}
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>

      {!list.length && (
        <Card className="flex min-h-[170px] flex-col items-center justify-center rounded-[24px] bg-white/90 p-6 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-50 text-brand-500"><Sparkles size={22} /></span>
          <h2 className="mt-3 font-bold text-[#171513]">{campaigns.length ? 'No campaigns match your filters' : 'Start with your first campaign'}</h2>
          <p className="mt-1 text-sm text-gray-500">{campaigns.length ? 'Try another status or search term.' : 'Create a reward to bring customers back to your restaurant.'}</p>
          {!campaigns.length && <Link to="/restaurant/campaigns/new" className="mt-4"><Button icon={Plus} size="sm" className="!rounded-full">Create campaign</Button></Link>}
        </Card>
      )}

      <section className="space-y-3 pt-2">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-600">Offer codes</p>
            <h2 className="mt-0.5 text-xl font-extrabold text-[#171513]">Coupons</h2>
          </div>
          <span className="rounded-full bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700">{coupons.length} total · {activeCoupons} active</span>
        </div>
        <Card className="overflow-hidden rounded-[22px] border border-orange-100/80 bg-white/95 p-2 shadow-[0_10px_28px_rgba(74,49,28,0.06)] sm:p-4">
          <DataTable rows={coupons} empty="No coupons yet. Create a discount campaign to add a coupon." columns={[
            { key: 'code', label: 'Code', render: (c) => <code className="font-bold">{c.code}</code> },
            { key: 'title', label: 'Offer', render: (c) => <span>{c.title}{c.userId && <Badge tone="violet" className="ml-2 py-0">Personal</Badge>}</span> },
            { key: 'value', label: 'Value', render: (c) => (c.type === 'percent' ? `${c.value}% (max ${inr(c.maxDiscount)})` : inr(c.value)) },
            { key: 'min', label: 'Min order', hideMobile: true, render: (c) => inr(c.minOrder) },
            { key: 'used', label: 'Used', render: (c) => c.usedBy.length },
            { key: 'exp', label: 'Expires', hideMobile: true, render: (c) => date(c.expiresAt) },
            { key: 'active', label: 'Active', render: (c) => <Toggle checked={c.active} onChange={(v) => setCouponActive(c.id, v)} label="Active" /> },
          ]} />
        </Card>
      </section>
    </div>
  );
}
