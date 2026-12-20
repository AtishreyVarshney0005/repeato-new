import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Eye, Download } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { AccountStatus, Avatar, Button, Card, DataTable, PageHeader, Tabs } from '../../components/ui/index.jsx';
import { inr, date, timeAgo } from '../../lib/format.js';
import { downloadCsv } from '../../lib/csv.js';
import { HOME_FOR } from '../../App.jsx';
import { useToast } from '../../components/ui/Toast.jsx';

export default function AUsers() {
  const { db, refreshAdminUsers, setUserStatus, impersonate, currentUser } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  const [tab, setTab] = useState('customer');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    let active = true;
    refreshAdminUsers().then((result) => {
      if (!active) return;
      setLoadError(result.error || '');
      setLoading(false);
      if (result.error) toast(result.error, 'error');
    });
    return () => { active = false; };
  }, [refreshAdminUsers, toast]);

  const rows = db.users
    .filter((u) => u.role === tab)
    .filter((u) => `${u.name} ${u.email} ${u.phone}`.toLowerCase().includes(q.toLowerCase()))
    .map((u) => {
      const orders = db.orders.filter((o) => o.userId === u.id && o.status !== 'cancelled');
      return {
        ...u,
        orderCount: u.apiManaged ? u.orderCount : orders.length,
        spend: u.apiManaged ? u.spend : orders.reduce((a, o) => a + o.bill.total, 0),
        restaurant: db.restaurants.find((r) => r.id === u.restaurantId),
      };
    });

  const exportCsv = () => downloadCsv(`repeato-${tab}s.csv`, [['Name', 'Email', 'Phone', 'Status', 'Joined', 'Orders', 'Spend'], ...rows.map((u) => [u.name, u.email, u.phone, u.status, date(u.joinedAt), u.orderCount, u.spend.toFixed(2)])]);

  const changeStatus = async (user) => {
    const status = user.status === 'blocked' ? 'active' : 'blocked';
    setUpdatingId(user.id);
    const result = await setUserStatus(user.id, status);
    setUpdatingId(null);
    if (result.error) {
      toast(result.error, 'error');
      return;
    }
    toast(`User ${status === 'blocked' ? 'blocked' : 'unblocked'}`);
  };

  return (
    <div>
      <PageHeader title="Users" subtitle="Audit and manage every account on the platform" actions={<Button variant="secondary" icon={Download} onClick={exportCsv}>Export</Button>} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={tab} onChange={setTab} tabs={[['customer', 'Customers'], ['restaurant', 'Restaurant owners'], ['admin', 'Admins']].map(([v, l]) => ({ value: v, label: l, count: db.users.filter((u) => u.role === v).length }))} />
        <div className="relative sm:w-72"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input className="input h-10 pl-9" placeholder="Name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      {loadError && <p role="alert" className="mt-3 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">{loadError}</p>}
      <Card className="mt-4 p-2 sm:p-4">
        <DataTable rows={rows} empty={loading ? 'Loading users…' : loadError ? 'Users could not be loaded.' : 'No users found.'} onRowClick={(u) => nav(`/admin/users/${u.id}`)} columns={[
          { key: 'name', label: 'User', render: (u) => <div className="flex items-center gap-2.5"><Avatar name={u.name} size={32} /><div><div className="font-semibold">{u.name}</div><div className="text-xs text-muted">{u.email}</div></div></div> },
          { key: 'phone', label: 'Phone', hideMobile: true },
          ...(tab === 'customer' ? [
            { key: 'orders', label: 'Orders', render: (u) => u.orderCount },
            { key: 'spend', label: 'Spend', render: (u) => inr(u.spend, { decimals: 0 }) },
            { key: 'wallet', label: 'Wallet', hideMobile: true, render: (u) => inr(u.wallet) },
          ] : tab === 'restaurant' ? [{ key: 'rest', label: 'Restaurant', render: (u) => u.restaurant?.name || <span className="text-muted">Not set up</span> }] : []),
          { key: 'last', label: 'Last login', hideMobile: true, render: (u) => (u.lastLoginAt ? timeAgo(u.lastLoginAt) : '—') },
          { key: 'status', label: 'Status', render: (u) => <AccountStatus status={u.status} /> },
          { key: 'act', label: '', render: (u) => u.id !== currentUser.id && (
            <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
              {u.role !== 'admin' && !u.apiManaged && <Button size="sm" variant="ghost" icon={Eye} onClick={() => { impersonate(u.id); nav(HOME_FOR[u.role]); }}>View as</Button>}
              <Button size="sm" loading={updatingId === u.id} variant={u.status === 'blocked' ? 'primary' : 'outline'} onClick={() => changeStatus(u)}>{u.status === 'blocked' ? 'Unblock' : 'Block'}</Button>
            </div>
          ) },
        ]} />
      </Card>
    </div>
  );
}
