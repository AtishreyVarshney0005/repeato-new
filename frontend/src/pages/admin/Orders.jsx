import { useState } from 'react';
import { Search, Download } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, DataTable, Modal, PageHeader, Select, StatusBadge, VegMark } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { inr, dateTime, MODE_LABEL, PAY_LABEL, ORDER_STATUS } from '../../lib/format.js';
import { downloadCsv } from '../../lib/csv.js';
import BillSummary from '../customer/BillSummary.jsx';

export default function AOrders() {
  const { db, updateOrderStatus } = useStore();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [rid, setRid] = useState('all');
  const [status, setStatus] = useState('all');
  const [mode, setMode] = useState('all');
  const [open, setOpen] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const user = (o) => db.users.find((u) => u.id === o.userId);
  const rest = (o) => db.restaurants.find((r) => r.id === o.restaurantId);
  const rows = db.orders.filter((o) => (rid === 'all' || o.restaurantId === rid) && (status === 'all' || o.status === status) && (mode === 'all' || o.mode === mode)
    && `${o.id} ${user(o)?.name}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <PageHeader title="All orders" subtitle={`${rows.length} orders match`} actions={<Button variant="secondary" icon={Download} onClick={() => downloadCsv('repeato-orders.csv', [['Order', 'Customer', 'Restaurant', 'Mode', 'Item total', 'GST', 'Total', 'Payable', 'Payment', 'Status', 'Date'], ...rows.map((o) => [o.id, user(o)?.name, rest(o)?.name, o.mode, o.bill.itemTotal, o.bill.gst, o.bill.total, o.bill.payable, o.payment.method, o.status, new Date(o.createdAt).toISOString()])])}>Export</Button>} />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input className="input pl-9" placeholder="Order ID or customer" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select value={rid} onChange={(e) => setRid(e.target.value)}><option value="all">All restaurants</option>{db.restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>
        <Select value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">All statuses</option>{Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select>
        <Select value={mode} onChange={(e) => setMode(e.target.value)}><option value="all">All types</option>{Object.entries(MODE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
      </div>
      <Card className="p-2 sm:p-4">
        <DataTable rows={rows.slice(0, 100)} onRowClick={setOpen} columns={[
          { key: 'id', label: 'Order', render: (o) => <b>#{o.id}</b> },
          { key: 'u', label: 'Customer', render: (o) => user(o)?.name },
          { key: 'r', label: 'Restaurant', render: (o) => rest(o)?.name },
          { key: 'm', label: 'Type', hideMobile: true, render: (o) => MODE_LABEL[o.mode] },
          { key: 't', label: 'Total', render: (o) => inr(o.bill.total) },
          { key: 'p', label: 'Payment', hideMobile: true, render: (o) => `${PAY_LABEL[o.payment.method]} · ${o.payment.status}` },
          { key: 's', label: 'Status', render: (o) => <StatusBadge status={o.status} /> },
          { key: 'd', label: 'Date', hideMobile: true, render: (o) => <span className="text-xs text-muted">{dateTime(o.createdAt)}</span> },
        ]} />
        {rows.length > 100 && <p className="pt-3 text-center text-xs text-muted">Showing first 100 – refine filters or export for the full list.</p>}
      </Card>

      <Modal open={!!open} onClose={() => setOpen(null)} title={open && `Order #${open.id}`}
        footer={open && open.status !== 'cancelled' && open.status !== 'completed' && <Button variant="danger" onClick={() => setConfirm(true)}>Cancel & refund</Button>}>
        {open && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2 text-sm"><StatusBadge status={open.status} /><span className="text-muted">{rest(open)?.name} · {MODE_LABEL[open.mode]} · {dateTime(open.createdAt)}</span></div>
            <div className="rounded-xl bg-canvas p-3 text-sm"><b>{user(open)?.name}</b> · {user(open)?.email}</div>
            {open.items.map((i) => <div key={i.itemId} className="flex items-center gap-2 text-sm"><VegMark veg={i.veg} /><span className="flex-1">{i.qty}× {i.name}</span>{inr(i.qty * i.price)}</div>)}
            <div className="border-t pt-3"><BillSummary bill={open.bill} mode={open.mode} compact gstin={rest(open)?.settings.gstin} /></div>
            <p className="text-xs text-muted">Payment {PAY_LABEL[open.payment.method]} · {open.payment.status}{open.payment.txnId && ` · ${open.payment.txnId}`} · Rewards: +{open.rewards?.coins || 0} coins{open.rewards?.cashback ? `, ${inr(open.rewards.cashback)} cashback` : ''}</p>
          </div>
        )}
      </Modal>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Cancel this order?" size="sm"
        footer={<><Button variant="outline" onClick={() => setConfirm(false)}>Keep order</Button><Button variant="danger" onClick={() => { updateOrderStatus(open.id, 'cancelled'); toast('Order cancelled – refund initiated'); setConfirm(false); setOpen(null); }}>Cancel & refund</Button></>}>
        <p className="text-sm text-muted">The customer will be notified and any online payment refunded to source. This can&apos;t be undone and is written to the audit log.</p>
      </Modal>
    </div>
  );
}
