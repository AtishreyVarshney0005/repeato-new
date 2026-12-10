import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, RotateCcw, ChevronRight, Coins } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, EmptyState, StatusBadge, Tabs } from '../../components/ui/index.jsx';
import { inr, dateTime, MODE_LABEL } from '../../lib/format.js';
import { useReorder } from './useReorder.js';

export default function Orders() {
  const { db, currentUser } = useStore();
  const reorder = useReorder();
  const mine = db.orders.filter((o) => o.userId === currentUser.id);
  const active = mine.filter((o) => !['completed', 'cancelled'].includes(o.status));
  const past = mine.filter((o) => ['completed', 'cancelled'].includes(o.status));
  const [tab, setTab] = useState(active.length ? 'active' : 'past');
  const list = tab === 'active' ? active : past;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-extrabold tracking-tight">Your orders</h1>
      <Tabs className="mt-3" value={tab} onChange={setTab} tabs={[{ value: 'active', label: 'Active', count: active.length }, { value: 'past', label: 'Past', count: past.length }]} />
      <div className="mt-4 space-y-3">
        {list.map((o) => {
          const r = db.restaurants.find((x) => x.id === o.restaurantId);
          return (
            <Card key={o.id} className="p-4">
              <Link to={`/app/orders/${o.id}`} className="flex items-start gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-canvas text-2xl">{r?.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2"><span className="truncate font-bold">{r?.name}</span><StatusBadge status={o.status} /></div>
                  <div className="text-xs text-muted">#{o.id} · {MODE_LABEL[o.mode]} · {dateTime(o.createdAt)}</div>
                  <div className="mt-1 truncate text-sm text-gray-600">{o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</div>
                </div>
                <ChevronRight size={18} className="mt-3 text-gray-400" />
              </Link>
              <div className="mt-3 flex items-center justify-between border-t pt-3">
                <div className="text-sm"><b>{inr(o.bill.total)}</b>{o.rewards?.coins > 0 && <span className="ml-2 text-xs font-semibold text-brand-600"><Coins size={12} className="inline -mt-0.5" /> +{o.rewards.coins}</span>}</div>
                {o.status === 'completed' && <Button size="sm" variant="soft" icon={RotateCcw} onClick={() => reorder(o)}>Reorder</Button>}
              </div>
            </Card>
          );
        })}
        {!list.length && <Card><EmptyState icon={ShoppingBag} title={tab === 'active' ? 'No active orders' : 'No past orders yet'} body="Your orders will show up here." action={<Link to="/app"><Button>Order now</Button></Link>} /></Card>}
      </div>
    </div>
  );
}
