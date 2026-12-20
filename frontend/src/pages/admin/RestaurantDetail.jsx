import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Eye, Ban, CheckCircle2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { AccountStatus, Button, Card, DataTable, Modal, StatCard, StatusBadge, Tabs, VegMark, Toggle } from '../../components/ui/index.jsx';
import { Cover } from '../../components/RestaurantBits.jsx';
import { inr, dateTime, MODE_LABEL } from '../../lib/format.js';
import { IndianRupee, ShoppingBag, Users, Star } from 'lucide-react';
import { useToast } from '../../components/ui/Toast.jsx';

export default function ARestaurantDetail() {
  const { id } = useParams();
  const { db, refreshAdminRestaurants, setRestaurantStatus, impersonate, upsertMenuItem } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  const [tab, setTab] = useState('overview');
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    let active = true;
    refreshAdminRestaurants().then((result) => {
      if (active && result.error) toast(result.error, 'error');
    });
    return () => { active = false; };
  }, [refreshAdminRestaurants, toast]);

  const r = db.restaurants.find((x) => x.id === id);
  if (!r) return <p>Not found. <Link to="/admin/restaurants" className="text-brand-600">Back</Link></p>;
  const updateStatus = async (status) => {
    const result = await setRestaurantStatus(r.id, status);
    if (result.error) {
      toast(result.error, 'error');
      return false;
    }
    return true;
  };
  const updateMenuAvailability = async (item, available) => {
    const result = await upsertMenuItem({ ...item, available });
    if (result.error) toast(result.error, 'error');
  };
  const s = r.settings;
  const owner = db.users.find((u) => u.id === r.ownerId);
  const orders = db.orders.filter((o) => o.restaurantId === r.id);
  const valid = orders.filter((o) => o.status !== 'cancelled');
  const menu = db.menuItems.filter((m) => m.restaurantId === r.id);
  const members = Object.values(db.loyalty).filter((l) => l.restaurantId === r.id);
  const gmv = valid.reduce((a, o) => a + o.bill.total, 0);

  return (
    <div className="space-y-5">
      <button onClick={() => nav('/admin/restaurants')} className="flex items-center gap-1 text-sm font-semibold text-muted"><ArrowLeft size={16} /> Restaurants</button>
      <Card className="overflow-hidden">
        <Cover restaurant={r} className="h-28" />
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <div className="flex-1">
            <div className="flex items-center gap-2"><h1 className="text-2xl font-extrabold">{r.name}</h1><AccountStatus status={r.status} /></div>
            <p className="text-sm text-muted">{r.cuisine} · {r.address}</p>
            <p className="text-xs text-muted">Owner: {owner?.name} · {owner?.email} · {r.phone}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {owner && <Button variant="outline" icon={Eye} onClick={() => { impersonate(owner.id); nav('/restaurant'); }}>View as owner</Button>}
            {r.status === 'active' ? <Button variant="danger" icon={Ban} onClick={() => setConfirm(true)}>Suspend</Button> : <Button icon={CheckCircle2} onClick={() => updateStatus('active')}>{r.status === 'pending' ? 'Approve' : 'Reactivate'}</Button>}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={IndianRupee} label="GMV" value={inr(gmv, { decimals: 0 })} />
        <StatCard icon={ShoppingBag} label="Orders" value={valid.length} tone="blue" />
        <StatCard icon={Users} label="Loyalty members" value={members.length} tone="violet" />
        <StatCard icon={Star} label="Rating" value={r.rating || '—'} tone="amber" />
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'overview', label: 'Charges & compliance' }, { value: 'menu', label: 'Menu', count: menu.length }, { value: 'orders', label: 'Orders', count: orders.length }]} />

      {tab === 'overview' && (
        <div className="grid gap-4 md:grid-cols-2">
          {[
            ['Compliance', [['GSTIN', s.gstin], ['FSSAI', s.fssai], ['GST rate', `${s.gstRate}%`]]],
            ['Dine-in', [['Enabled', s.modes.dineIn ? 'Yes' : 'No'], ['Service charge', `${s.dineIn.serviceChargePct}%`], ['Tables', s.dineIn.tables]]],
            ['Online', [['Delivery / Takeaway', `${s.modes.delivery ? 'On' : 'Off'} / ${s.modes.takeaway ? 'On' : 'Off'}`], ['Price markup', `${s.online.priceMarkupPct}%`], ['Packaging', inr(s.online.packagingFee)], ['Delivery fee', `${inr(s.online.deliveryFee)} (free > ${inr(s.online.freeDeliveryAbove)})`], ['Min order', inr(s.online.minOrder)]]],
            ['Loyalty', [['Coins per ₹100', s.loyalty.coinsPer100], ['Max coin redemption', `${s.loyalty.maxRedeemPct}%`], ['Stamp card', `${s.loyalty.stampTarget} visits → ${s.loyalty.stampReward}`]]],
          ].map(([title, rows]) => (
            <Card key={title} className="p-5">
              <h3 className="mb-3 font-bold">{title}</h3>
              <dl className="space-y-2 text-sm">{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}</dl>
            </Card>
          ))}
        </div>
      )}
      {tab === 'menu' && (
        <Card className="p-2 sm:p-4">
          <DataTable rows={menu} columns={[
            { key: 'name', label: 'Item', render: (m) => <span className="flex items-center gap-2"><VegMark veg={m.veg} />{m.emoji} {m.name}</span> },
            { key: 'category', label: 'Category' },
            { key: 'price', label: 'Price', render: (m) => inr(m.price) },
            { key: 'available', label: 'Available', render: (m) => <Toggle checked={m.available} onChange={(v) => updateMenuAvailability(m, v)} label="Available" /> },
          ]} />
        </Card>
      )}
      {tab === 'orders' && (
        <Card className="p-2 sm:p-4">
          <DataTable rows={orders.slice(0, 50)} columns={[
            { key: 'id', label: 'Order', render: (o) => <b>#{o.id}</b> },
            { key: 'c', label: 'Customer', render: (o) => db.users.find((u) => u.id === o.userId)?.name },
            { key: 'm', label: 'Type', render: (o) => MODE_LABEL[o.mode] },
            { key: 't', label: 'Total', render: (o) => inr(o.bill.total) },
            { key: 's', label: 'Status', render: (o) => <StatusBadge status={o.status} /> },
            { key: 'd', label: 'Date', hideMobile: true, render: (o) => dateTime(o.createdAt) },
          ]} />
        </Card>
      )}

      <Modal open={confirm} onClose={() => setConfirm(false)} title={`Suspend ${r.name}?`} size="sm"
        footer={<><Button variant="outline" onClick={() => setConfirm(false)}>Cancel</Button><Button variant="danger" onClick={async () => { if (await updateStatus('suspended')) setConfirm(false); }}>Suspend</Button></>}>
        <p className="text-sm text-muted">The restaurant will disappear from customer search and can&apos;t take new orders. Live orders stay visible. This is reversible – you can reactivate any time. The action is recorded in the audit log.</p>
      </Modal>
    </div>
  );
}
