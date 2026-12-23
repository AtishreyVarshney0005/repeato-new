import { useEffect, useMemo, useState } from 'react';
import { Search, Download } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, DataTable, Modal, PageHeader, Select, StatusBadge, VegMark } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { inr, dateTime, MODE_LABEL, PAY_LABEL, ORDER_STATUS } from '../../lib/format.js';
import { downloadCsv } from '../../lib/csv.js';
import BillSummary from '../customer/BillSummary.jsx';

const PAGE_SIZE = 25;
const EXPORT_PAGE_SIZE = 100;

export default function AOrders() {
  const { db, getAdminOrders, updateOrderStatus } = useStore();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [rid, setRid] = useState('all');
  const [status, setStatus] = useState('all');
  const [mode, setMode] = useState('all');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [pageError, setPageError] = useState('');
  const user = (order) => db.users.find((entry) => entry.id === order.userId)
    || (order.customerName ? { name: order.customerName, email: order.customerEmail } : null);
  const rest = (order) => db.restaurants.find((entry) => entry.id === order.restaurantId) || order.restaurant;
  const filters = useMemo(() => ({
    ...(debouncedQuery ? { q: debouncedQuery } : {}),
    ...(rid !== 'all' ? { restaurantId: rid } : {}),
    ...(status !== 'all' ? { status } : {}),
    ...(mode !== 'all' ? { mode } : {}),
  }), [debouncedQuery, mode, rid, status]);
  const request = useMemo(() => ({ ...filters, page, limit: PAGE_SIZE }), [filters, page]);
  const rows = result?.orders || [];
  const totalOrders = Number(result?.total || 0);
  const totalPages = Math.max(1, Math.ceil(totalOrders / PAGE_SIZE));

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(q.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getAdminOrders(request).then((response) => {
      if (!active) return;
      if (response.error) {
        setResult(null);
        setError(response.error);
        toast(response.error, 'error');
      } else {
        setResult(response);
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, [getAdminOrders, request, toast]);

  useEffect(() => {
    if (!loading && page > totalPages) setPage(totalPages);
  }, [loading, page, totalPages]);

  const exportOrders = async () => {
    setExporting(true);
    setPageError('');
    try {
      const first = await getAdminOrders({ ...filters, page: 1, limit: EXPORT_PAGE_SIZE });
      if (first.error) {
        setPageError(first.error);
        toast(first.error, 'error');
        return;
      }
      const allOrders = [...first.orders];
      const exportPages = Math.ceil(Number(first.total || 0) / EXPORT_PAGE_SIZE);
      for (let exportPage = 2; exportPage <= exportPages; exportPage += 1) {
        const next = await getAdminOrders({ ...filters, page: exportPage, limit: EXPORT_PAGE_SIZE });
        if (next.error) {
          setPageError(next.error);
          toast(next.error, 'error');
          return;
        }
        allOrders.push(...next.orders);
      }
      downloadCsv('repeato-orders.csv', [
        ['Order', 'Customer', 'Restaurant', 'Mode', 'Item total', 'GST', 'Total', 'Payable', 'Payment', 'Status', 'Date'],
        ...allOrders.map((order) => [
          order.id, user(order)?.name, rest(order)?.name, order.mode, order.bill.itemTotal,
          order.bill.gst, order.bill.total, order.bill.payable, order.payment.method,
          order.status, new Date(order.createdAt).toISOString(),
        ]),
      ]);
    } finally {
      setExporting(false);
    }
  };

  const cancelOrder = async () => {
    if (!open) return;
    const response = await updateOrderStatus(open.id, 'cancelled');
    if (response.error) {
      toast(response.error, 'error');
      return;
    }
    toast('Order cancelled – refund initiated');
    setConfirm(false);
    setOpen(null);
    const refreshed = await getAdminOrders(request);
    if (refreshed.error) {
      setError(refreshed.error);
      toast(refreshed.error, 'error');
    } else {
      setResult(refreshed);
    }
  };

  return (
    <div>
      <PageHeader title="All orders" subtitle={loading ? 'Loading orders…' : `${totalOrders} orders match`}
        actions={<Button variant="secondary" icon={Download} loading={exporting} disabled={exporting || loading} onClick={exportOrders}>Export all matching</Button>} />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input className="input pl-9" placeholder="Order ID, customer or email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
        <Select value={rid} onChange={(e) => { setRid(e.target.value); setPage(1); }}><option value="all">All restaurants</option>{db.restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>
        <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="all">All statuses</option>{Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select>
        <Select value={mode} onChange={(e) => { setMode(e.target.value); setPage(1); }}><option value="all">All types</option>{Object.entries(MODE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
      </div>
      <Card className="p-2 sm:p-4">
        {error && <p className="m-2 text-sm text-red-600" role="alert">{error}</p>}
        {pageError && <p className="m-2 text-sm text-red-600" role="alert">{pageError}</p>}
        <DataTable rows={rows} empty={loading ? 'Loading orders…' : error || 'No orders match these filters'} onRowClick={setOpen} columns={[
          { key: 'id', label: 'Order', render: (o) => <b>#{o.id}</b> },
          { key: 'u', label: 'Customer', render: (o) => user(o)?.name || 'Unknown customer' },
          { key: 'r', label: 'Restaurant', render: (o) => rest(o)?.name || o.restaurantName || 'Unknown restaurant' },
          { key: 'm', label: 'Type', hideMobile: true, render: (o) => MODE_LABEL[o.mode] || o.mode },
          { key: 't', label: 'Total', render: (o) => inr(o.bill.total) },
          { key: 'p', label: 'Payment', hideMobile: true, render: (o) => `${PAY_LABEL[o.payment.method] || o.payment.method} · ${o.payment.status}` },
          { key: 's', label: 'Status', render: (o) => <StatusBadge status={o.status} /> },
          { key: 'd', label: 'Date', hideMobile: true, render: (o) => <span className="text-xs text-muted">{dateTime(o.createdAt)}</span> },
        ]} />
        {totalOrders > 0 && <div className="flex flex-wrap items-center justify-between gap-3 px-2 pt-3 text-xs text-muted">
          <span>Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalOrders)} of {totalOrders} orders</span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={loading || page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</Button>
            <span>Page {page} of {totalPages}</span>
            <Button size="sm" variant="outline" disabled={loading || page >= totalPages} onClick={() => setPage((current) => current + 1)}>Next</Button>
          </div>
        </div>}
      </Card>

      <Modal open={!!open} onClose={() => setOpen(null)} title={open && `Order #${open.id}`}
        footer={open && open.status !== 'cancelled' && open.status !== 'completed' && <Button variant="danger" onClick={() => setConfirm(true)}>Cancel & refund</Button>}>
        {open && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2 text-sm"><StatusBadge status={open.status} /><span className="text-muted">{rest(open)?.name} · {MODE_LABEL[open.mode]} · {dateTime(open.createdAt)}</span></div>
            <div className="rounded-xl bg-canvas p-3 text-sm"><b>{user(open)?.name || 'Unknown customer'}</b> · {user(open)?.email || ''}</div>
            {open.items.map((i) => <div key={i.itemId} className="flex items-center gap-2 text-sm"><VegMark veg={i.veg} /><span className="flex-1">{i.qty}× {i.name}</span>{inr(i.qty * i.price)}</div>)}
            <div className="border-t pt-3"><BillSummary bill={open.bill} mode={open.mode} compact gstin={rest(open)?.settings.gstin} /></div>
            <p className="text-xs text-muted">Payment {PAY_LABEL[open.payment.method]} · {open.payment.status}{open.payment.txnId && ` · ${open.payment.txnId}`} · Rewards: +{open.rewards?.coins || 0} coins{open.rewards?.cashback ? `, ${inr(open.rewards.cashback)} cashback` : ''}</p>
          </div>
        )}
      </Modal>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Cancel this order?" size="sm"
        footer={<><Button variant="outline" onClick={() => setConfirm(false)}>Keep order</Button><Button variant="danger" onClick={cancelOrder}>Cancel & refund</Button></>}>
        <p className="text-sm text-muted">The customer will be notified and any online payment refunded to source. This can&apos;t be undone and is written to the audit log.</p>
      </Modal>
    </div>
  );
}
