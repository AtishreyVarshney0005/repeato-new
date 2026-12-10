import { useState } from 'react';
import { Armchair, Bike, ShoppingBag, Check, X, ChevronRight, Banknote, Clock } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, DataTable, Modal, PageHeader, StatusBadge, Tabs, VegMark, Badge, cx } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { inr, dateTime, timeAgo, MODE_LABEL, PAY_LABEL, ORDER_STATUS, nextStatus } from '../../lib/format.js';
import { useMyRestaurant } from './useMyRestaurant.js';
import BillSummary from '../customer/BillSummary.jsx';

const COLUMNS = [
  { key: 'new', title: 'New', statuses: ['placed'], tone: 'bg-sky-500' },
  { key: 'kitchen', title: 'In kitchen', statuses: ['accepted', 'preparing'], tone: 'bg-amber-500' },
  { key: 'ready', title: 'Ready / Out', statuses: ['ready', 'out_for_delivery'], tone: 'bg-violet-500' },
];
const ModeIcon = { 'dine-in': Armchair, delivery: Bike, takeaway: ShoppingBag };

export default function ROrders() {
  const { db, updateOrderStatus } = useStore();
  const { orders } = useMyRestaurant();
  const toast = useToast();
  const [view, setView] = useState('board');
  const [col, setCol] = useState('new');
  const [open, setOpen] = useState(null);
  const [filter, setFilter] = useState('all');

  const live = orders.filter((o) => !['completed', 'cancelled'].includes(o.status));
  const advance = (o) => {
    const n = nextStatus(o);
    if (!n) return;
    updateOrderStatus(o.id, n);
    toast(`#${o.id} → ${ORDER_STATUS[n].label}`);
  };
  const customer = (o) => db.users.find((u) => u.id === o.userId);

  const OrderCard = ({ o }) => {
    const I = ModeIcon[o.mode];
    const n = nextStatus(o);
    return (
      <div className="rounded-xl border bg-white p-3.5 shadow-sm">
        <button className="w-full text-left" onClick={() => setOpen(o)}>
          <div className="flex items-center justify-between">
            <span className="font-bold">#{o.id}</span>
            <span className="flex items-center gap-1 text-xs text-muted"><Clock size={12} />{timeAgo(o.createdAt)}</span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-gray-700"><I size={14} className="text-brand-500" />{MODE_LABEL[o.mode]}{o.table && ` · Table ${o.table}`} · {customer(o)?.name}</div>
          <ul className="mt-2 space-y-0.5 text-sm">{o.items.map((i) => <li key={i.itemId}>{i.qty}× {i.name}</li>)}</ul>
          {o.note && <p className="mt-1 text-xs italic text-amber-700">“{o.note}”</p>}
        </button>
        <div className="mt-3 flex items-center justify-between border-t pt-2.5">
          <div className="text-sm font-bold">{inr(o.bill.payable)} <Badge tone={o.payment.status === 'paid' ? 'green' : 'amber'} className="ml-1 py-0">{o.payment.status === 'paid' ? 'Paid' : PAY_LABEL[o.payment.method]}</Badge></div>
          <div className="flex gap-1.5">
            {o.status === 'placed' && <Button size="sm" variant="outline" onClick={() => { updateOrderStatus(o.id, 'cancelled'); toast(`#${o.id} rejected`, 'info'); }} aria-label="Reject"><X size={14} /></Button>}
            {n && <Button size="sm" onClick={() => advance(o)} icon={o.status === 'placed' ? Check : ChevronRight}>{o.status === 'placed' ? 'Accept' : ORDER_STATUS[n].label}</Button>}
          </div>
        </div>
      </div>
    );
  };

  const history = orders.filter((o) => filter === 'all' || o.status === filter);

  return (
    <div>
      <PageHeader title="Orders" subtitle={`${live.length} live · ${orders.length} total`} />
      <Tabs value={view} onChange={setView} tabs={[{ value: 'board', label: 'Live board', count: live.length }, { value: 'history', label: 'All orders' }]} />

      {view === 'board' ? (
        <>
          <div className="mt-4 flex gap-2 md:hidden">
            {COLUMNS.map((c) => (
              <button key={c.key} onClick={() => setCol(c.key)} className={cx('flex-1 rounded-xl px-2 py-2 text-xs font-bold', col === c.key ? 'bg-ink text-white' : 'bg-white border')}>
                {c.title} ({live.filter((o) => c.statuses.includes(o.status)).length})
              </button>
            ))}
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {COLUMNS.map((c) => {
              const list = live.filter((o) => c.statuses.includes(o.status));
              return (
                <div key={c.key} className={cx('rounded-2xl bg-gray-100/80 p-3', col !== c.key && 'hidden md:block')}>
                  <div className="mb-3 flex items-center gap-2 px-1 text-sm font-bold"><span className={cx('h-2.5 w-2.5 rounded-full', c.tone)} />{c.title}<span className="text-muted">{list.length}</span></div>
                  <div className="space-y-3">
                    {list.map((o) => <OrderCard key={o.id} o={o} />)}
                    {!list.length && <p className="py-8 text-center text-xs text-muted">Nothing here</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <Card className="mt-4 p-2 sm:p-4">
          <div className="mb-3 flex flex-wrap gap-2 px-2">
            {['all', 'completed', 'cancelled', 'placed', 'preparing'].map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={cx('rounded-full px-3 py-1 text-xs font-semibold capitalize', filter === f ? 'bg-brand-500 text-white' : 'bg-canvas text-gray-600')}>{f}</button>
            ))}
          </div>
          <DataTable rows={history.slice(0, 80)} onRowClick={setOpen} columns={[
            { key: 'id', label: 'Order', render: (o) => <b>#{o.id}</b> },
            { key: 'c', label: 'Customer', render: (o) => customer(o)?.name },
            { key: 'mode', label: 'Type', render: (o) => MODE_LABEL[o.mode] },
            { key: 'items', label: 'Items', hideMobile: true, render: (o) => o.items.reduce((a, i) => a + i.qty, 0) },
            { key: 'gst', label: 'GST', hideMobile: true, render: (o) => inr(o.bill.gst) },
            { key: 'total', label: 'Total', render: (o) => <b>{inr(o.bill.total)}</b> },
            { key: 'pay', label: 'Payment', hideMobile: true, render: (o) => PAY_LABEL[o.payment.method] },
            { key: 'status', label: 'Status', render: (o) => <StatusBadge status={o.status} /> },
            { key: 'at', label: 'Date', hideMobile: true, render: (o) => <span className="text-xs text-muted">{dateTime(o.createdAt)}</span> },
          ]} />
        </Card>
      )}

      <Modal open={!!open} onClose={() => setOpen(null)} title={open ? `Order #${open.id}` : ''}
        footer={open && !['completed', 'cancelled'].includes(open.status) && (
          <>
            {open.payment.method === 'cash' && open.payment.status !== 'paid' && <Button variant="outline" icon={Banknote} onClick={() => { updateOrderStatus(open.id, 'completed'); setOpen(null); toast('Cash collected · order completed'); }}>Cash collected & complete</Button>}
            {nextStatus(open) && <Button onClick={() => { advance(open); setOpen(null); }}>Mark {ORDER_STATUS[nextStatus(open)].label}</Button>}
          </>
        )}>
        {open && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-sm"><StatusBadge status={open.status} /><Badge>{MODE_LABEL[open.mode]}{open.table && ` · T${open.table}`}</Badge><span className="text-muted">{dateTime(open.createdAt)}</span></div>
            <div className="rounded-xl bg-canvas p-3 text-sm"><b>{customer(open)?.name}</b> · {customer(open)?.phone}{open.address && <div className="text-muted">{open.address}</div>}</div>
            <div className="space-y-1.5">{open.items.map((i) => <div key={i.itemId} className="flex items-center gap-2 text-sm"><VegMark veg={i.veg} /><span className="flex-1">{i.qty}× {i.name}</span><span>{inr(i.qty * i.price)}</span></div>)}</div>
            <div className="border-t pt-3"><BillSummary bill={open.bill} mode={open.mode} compact /></div>
            <div className="text-xs text-muted">Payment: {PAY_LABEL[open.payment.method]} · <span className="capitalize">{open.payment.status}</span>{open.payment.txnId && ` · ${open.payment.txnId}`}</div>
          </div>
        )}
      </Modal>
    </div>
  );
}
