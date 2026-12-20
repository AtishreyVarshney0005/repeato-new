import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Eye, Ban, Wallet, ShoppingBag, Coins, Fingerprint } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { AccountStatus, Avatar, Button, Card, DataTable, StatCard, StatusBadge } from '../../components/ui/index.jsx';
import { TierBadge } from '../../components/RestaurantBits.jsx';
import { tierFor } from '../../lib/pricing.js';
import { inr, date, dateTime, timeAgo, MODE_LABEL, PAY_LABEL } from '../../lib/format.js';
import { HOME_FOR } from '../../App.jsx';
import { useToast } from '../../components/ui/Toast.jsx';

export default function AUserDetail() {
  const { id } = useParams();
  const { db, setUserStatus, impersonate, currentUser } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  const [statusUpdating, setStatusUpdating] = useState(false);
  const u = db.users.find((x) => x.id === id);
  if (!u) return <p>User not found. <Link to="/admin/users" className="text-brand-600">Back</Link></p>;
  const orders = db.orders.filter((o) => o.userId === u.id);
  const orderCount = u.apiManaged ? u.orderCount : orders.length;
  const spend = u.apiManaged ? u.spend : orders.filter((o) => o.status !== 'cancelled').reduce((total, order) => total + order.bill.total, 0);
  const loyalty = Object.values(db.loyalty).filter((l) => l.userId === u.id);
  const logs = db.auditLogs.filter((a) => a.actorId === u.id).slice(0, 15);

  const changeStatus = async () => {
    setStatusUpdating(true);
    const status = u.status === 'blocked' ? 'active' : 'blocked';
    const result = await setUserStatus(u.id, status);
    setStatusUpdating(false);
    if (result.error) {
      toast(result.error, 'error');
      return;
    }
    toast(`User ${status === 'blocked' ? 'blocked' : 'unblocked'}`);
  };

  return (
    <div className="space-y-5">
      <button onClick={() => nav('/admin/users')} className="flex items-center gap-1 text-sm font-semibold text-muted"><ArrowLeft size={16} /> Users</button>
      <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <Avatar name={u.name} size={64} />
        <div className="flex-1">
          <div className="flex items-center gap-2"><h1 className="text-xl font-extrabold">{u.name}</h1><AccountStatus status={u.status} /></div>
          <p className="text-sm text-muted">{u.email} · {u.phone}</p>
          <p className="text-xs capitalize text-muted">{u.role} · joined {date(u.joinedAt)} · last login {u.lastLoginAt ? timeAgo(u.lastLoginAt) : '—'} {u.passkey && <span className="ml-1 inline-flex items-center gap-0.5"><Fingerprint size={12} /> passkey</span>}</p>
        </div>
        {u.id !== currentUser.id && (
          <div className="flex gap-2">
            {u.role !== 'admin' && !u.apiManaged && <Button variant="outline" icon={Eye} onClick={() => { impersonate(u.id); nav(HOME_FOR[u.role]); }}>View as user</Button>}
            <Button loading={statusUpdating} variant={u.status === 'blocked' ? 'primary' : 'danger'} icon={Ban} onClick={changeStatus}>{u.status === 'blocked' ? 'Unblock' : 'Block'}</Button>
          </div>
        )}
      </Card>

      {u.role === 'customer' && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard icon={ShoppingBag} label="Orders" value={orderCount} />
            <StatCard icon={Wallet} label="Wallet balance" value={inr(u.wallet)} tone="green" />
            <StatCard icon={Coins} label="Coins (all places)" value={loyalty.reduce((a, l) => a + l.coins, 0)} tone="violet" />
            <StatCard icon={ShoppingBag} label="Lifetime spend" value={inr(spend, { decimals: 0 })} tone="blue" />
          </div>
          <Card className="p-2 sm:p-4">
            <h3 className="px-2 pb-2 font-bold">Loyalty by restaurant</h3>
            <DataTable rows={loyalty.map((l) => ({ ...l, id: l.restaurantId }))} columns={[
              { key: 'r', label: 'Restaurant', render: (l) => db.restaurants.find((r) => r.id === l.restaurantId)?.name },
              { key: 'visits', label: 'Visits' },
              { key: 'coins', label: 'Coins' },
              { key: 'stamps', label: 'Stamps' },
              { key: 'tier', label: 'Tier', render: (l) => <TierBadge name={tierFor(l.visits, db.platform).name} /> },
              { key: 'last', label: 'Last visit', hideMobile: true, render: (l) => timeAgo(l.lastVisit) },
            ]} />
          </Card>
          <Card className="p-2 sm:p-4">
            <h3 className="px-2 pb-2 font-bold">Orders</h3>
            <DataTable rows={orders.slice(0, 30)} columns={[
              { key: 'id', label: 'Order', render: (o) => <b>#{o.id}</b> },
              { key: 'r', label: 'Restaurant', render: (o) => db.restaurants.find((r) => r.id === o.restaurantId)?.name },
              { key: 'm', label: 'Type', hideMobile: true, render: (o) => MODE_LABEL[o.mode] },
              { key: 't', label: 'Total', render: (o) => inr(o.bill.total) },
              { key: 'p', label: 'Payment', hideMobile: true, render: (o) => PAY_LABEL[o.payment.method] },
              { key: 's', label: 'Status', render: (o) => <StatusBadge status={o.status} /> },
              { key: 'd', label: 'Date', hideMobile: true, render: (o) => dateTime(o.createdAt) },
            ]} />
          </Card>
        </>
      )}

      <Card className="p-2 sm:p-4">
        <h3 className="px-2 pb-2 font-bold">Activity (audit trail)</h3>
        <DataTable rows={logs} empty="No recorded activity" columns={[
          { key: 'action', label: 'Action', render: (a) => <code className="text-xs text-brand-700">{a.action}</code> },
          { key: 'target', label: 'Target' },
          { key: 'device', label: 'Device', hideMobile: true },
          { key: 'ip', label: 'IP', hideMobile: true },
          { key: 'at', label: 'When', render: (a) => dateTime(a.at) },
        ]} />
      </Card>
    </div>
  );
}
