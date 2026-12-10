import { useMemo, useState } from 'react';
import { Download, IndianRupee, Percent, Receipt, Banknote } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Badge, Button, Card, DataTable, PageHeader, Select, StatCard } from '../../components/ui/index.jsx';
import { inr, dateTime, compact, PAY_LABEL } from '../../lib/format.js';
import { downloadCsv } from '../../lib/csv.js';

export default function ATransactions() {
  const { db } = useStore();
  const [method, setMethod] = useState('all');
  const [rid, setRid] = useState('all');

  const rows = useMemo(() => db.orders
    .filter((o) => (method === 'all' || o.payment.method === method) && (rid === 'all' || o.restaurantId === rid))
    .map((o) => {
      const commission = o.status === 'cancelled' ? 0 : +(o.bill.itemTotal * db.platform.commissionPct / 100).toFixed(2);
      const payout = o.status === 'cancelled' ? 0 : +(o.bill.total - o.bill.platformFee - commission).toFixed(2);
      return { ...o, commission, payout, restaurant: db.restaurants.find((r) => r.id === o.restaurantId)?.name };
    }), [db, method, rid]);

  const paid = rows.filter((r) => r.payment.status === 'paid');
  const tot = (k) => paid.reduce((a, r) => a + (typeof k === 'function' ? k(r) : r[k]), 0);

  return (
    <div>
      <PageHeader title="Transactions & payouts" subtitle="Payments, GST collected, commission and restaurant settlements"
        actions={<Button variant="secondary" icon={Download} onClick={() => downloadCsv('repeato-transactions.csv', [['Txn', 'Order', 'Restaurant', 'Method', 'Status', 'Total', 'GST', 'Platform fee', 'Commission', 'Payout', 'Coins redeemed', 'Wallet used', 'Date'], ...rows.map((r) => [r.payment.txnId || '-', r.id, r.restaurant, r.payment.method, r.payment.status, r.bill.total, r.bill.gst, r.bill.platformFee, r.commission, r.payout, r.bill.coinsRedeemed, r.bill.walletUsed, new Date(r.createdAt).toISOString()])])}>Export</Button>} />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={IndianRupee} label="Collected" value={`₹${compact(tot((r) => r.bill.total))}`} />
        <StatCard icon={Receipt} label="GST collected (passed to restaurants)" value={`₹${compact(tot((r) => r.bill.gst))}`} tone="blue" />
        <StatCard icon={Percent} label={`Commission (${db.platform.commissionPct}%) + fees`} value={`₹${compact(tot('commission') + tot((r) => r.bill.platformFee))}`} tone="green" />
        <StatCard icon={Banknote} label="Restaurant payouts" value={`₹${compact(tot('payout'))}`} tone="violet" />
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:w-1/2">
        <Select value={method} onChange={(e) => setMethod(e.target.value)}><option value="all">All methods</option>{Object.entries(PAY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
        <Select value={rid} onChange={(e) => setRid(e.target.value)}><option value="all">All restaurants</option>{db.restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>
      </div>
      <Card className="p-2 sm:p-4">
        <DataTable rows={rows.slice(0, 100)} columns={[
          { key: 'txn', label: 'Transaction', render: (r) => <span className="font-mono text-xs">{r.payment.txnId || '—'}</span> },
          { key: 'order', label: 'Order', render: (r) => `#${r.id}` },
          { key: 'rest', label: 'Restaurant', hideMobile: true, render: (r) => r.restaurant },
          { key: 'method', label: 'Method', render: (r) => PAY_LABEL[r.payment.method] },
          { key: 'total', label: 'Amount', render: (r) => <b>{inr(r.bill.total)}</b> },
          { key: 'gst', label: 'GST', hideMobile: true, render: (r) => inr(r.bill.gst) },
          { key: 'comm', label: 'Commission', hideMobile: true, render: (r) => inr(r.commission) },
          { key: 'payout', label: 'Payout', hideMobile: true, render: (r) => inr(r.payout) },
          { key: 'status', label: 'Status', render: (r) => <Badge tone={{ paid: 'green', pending: 'amber', refunded: 'red' }[r.payment.status]} className="capitalize">{r.payment.status}</Badge> },
          { key: 'date', label: 'Date', hideMobile: true, render: (r) => <span className="text-xs text-muted">{dateTime(r.createdAt)}</span> },
        ]} />
      </Card>
    </div>
  );
}
