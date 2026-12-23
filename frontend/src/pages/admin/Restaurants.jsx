import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { AccountStatus, Button, Card, DataTable, PageHeader, Tabs } from '../../components/ui/index.jsx';
import { Cover } from '../../components/RestaurantBits.jsx';
import { inr, date } from '../../lib/format.js';
import { useToast } from '../../components/ui/Toast.jsx';

export default function ARestaurants() {
  const { db, refreshAdminRestaurants, setRestaurantStatus, deleteRestaurant } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  useEffect(() => {
    let active = true;
    refreshAdminRestaurants().then((result) => {
      if (active && result.error) toast(result.error, 'error');
    });
    return () => { active = false; };
  }, [refreshAdminRestaurants, toast]);

  const updateStatus = async (id, status) => {
    const result = await setRestaurantStatus(id, status);
    if (result.error) toast(result.error, 'error');
  };

  const removeRestaurant = async (restaurant) => {
    const confirmed = window.confirm(
      `Permanently delete ${restaurant.name}? Restaurants with orders cannot be deleted; suspend them instead.`,
    );
    if (!confirmed) return;

    setDeletingId(restaurant.id);
    try {
      const result = await deleteRestaurant(restaurant.id);
      if (result.error) toast(result.error, 'error');
      else toast(`${restaurant.name} deleted.`, 'success');
    } finally {
      setDeletingId(null);
    }
  };

  const managedRestaurants = db.restaurants.filter((restaurant) => restaurant.apiManaged);
  const rows = managedRestaurants
    .filter((r) => tab === 'all' || r.status === tab)
    .filter((r) => `${r.name} ${r.area} ${r.settings.gstin}`.toLowerCase().includes(q.toLowerCase()))
    .map((r) => {
      const ro = db.orders.filter((o) => o.restaurantId === r.id && o.status !== 'cancelled');
      return { ...r, owner: db.users.find((u) => u.id === r.ownerId), orders: ro.length, gmv: ro.reduce((a, o) => a + o.bill.total, 0) };
    });
  const count = (s) => managedRestaurants.filter((r) => s === 'all' || r.status === s).length;

  return (
    <div>
      <PageHeader title="Restaurants" subtitle="Approve, suspend and audit restaurant partners" />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={tab} onChange={setTab} tabs={['all', 'active', 'pending', 'suspended'].map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1), count: count(s) }))} />
        <div className="relative sm:w-72"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input className="input h-10 pl-9" placeholder="Name, area or GSTIN" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      <Card className="mt-4 p-2 sm:p-4">
        <DataTable rows={rows} onRowClick={(r) => nav(`/admin/restaurants/${r.id}`)} columns={[
          { key: 'name', label: 'Restaurant', render: (r) => <div className="flex items-center gap-2.5"><Cover restaurant={r} className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-gray-100" /><div><div className="font-semibold">{r.name}</div><div className="text-xs text-muted">{r.type} · {r.area}</div></div></div> },
          { key: 'owner', label: 'Owner', hideMobile: true, render: (r) => r.owner?.name },
          { key: 'gst', label: 'GST', hideMobile: true, render: (r) => <span className="text-xs">{r.settings.gstRate}% · {r.settings.gstin}</span> },
          { key: 'orders', label: 'Orders' },
          { key: 'gmv', label: 'GMV', render: (r) => inr(r.gmv, { decimals: 0 }) },
          { key: 'joined', label: 'Joined', hideMobile: true, render: (r) => date(r.joinedAt) },
          { key: 'status', label: 'Status', render: (r) => <AccountStatus status={r.status} /> },
          { key: 'act', label: '', render: (r) => (
            <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
              {r.status !== 'active' && <Button size="sm" onClick={() => updateStatus(r.id, 'active')}>{r.status === 'pending' ? 'Approve' : 'Reactivate'}</Button>}
              {r.status === 'active' && <Button size="sm" variant="outline" onClick={() => updateStatus(r.id, 'suspended')}>Suspend</Button>}
              <Button size="sm" variant="danger" icon={Trash2} loading={deletingId === r.id} onClick={() => removeRestaurant(r)}>Delete</Button>
            </div>
          ) },
        ]} />
      </Card>
    </div>
  );
}
