import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { ArrowLeft, Download, IndianRupee, MessageSquare, Package, ShoppingBag, Star, TrendingUp } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { AccountStatus, Button, Card, DataTable, PageHeader, StatCard, StatusBadge } from '../../components/ui/index.jsx';
import { compact, dateTime, inr } from '../../lib/format.js';
import { downloadCsv } from '../../lib/csv.js';
import { useToast } from '../../components/ui/Toast.jsx';

const ORDER_PAGE_SIZE = 20;

function localDateString(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function defaultRange() {
  const to = new Date();
  const from = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  from.setDate(from.getDate() - 29);
  return { from: localDateString(from), to: localDateString(to) };
}

function SalesProductImage({ product }) {
  return product.productImage ? (
    <img src={product.productImage} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-lg border border-gray-100 object-cover" />
  ) : (
    <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-orange-50 text-xl">{product.emoji || '🍽️'}</span>
  );
}

export default function ARestaurantSales() {
  const { restaurantId } = useParams();
  const { getAdminRestaurantSales, exportAdminSales } = useStore();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState('');
  const fallbackRange = useMemo(defaultRange, []);
  const from = searchParams.get('from') || fallbackRange.from;
  const to = searchParams.get('to') || fallbackRange.to;
  const filters = useMemo(() => ({ from, to, orderPage: page, orderLimit: ORDER_PAGE_SIZE }), [from, page, to]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getAdminRestaurantSales(restaurantId, filters).then((result) => {
      if (!active) return;
      if (result.error) {
        setData(null);
        setError(result.error);
        toast(result.error, 'error');
      } else {
        setData(result);
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, [filters, getAdminRestaurantSales, restaurantId, toast]);

  const setDate = (key, value) => {
    const next = new URLSearchParams(searchParams);
    next.set(key, value);
    setSearchParams(next, { replace: true });
    setPage(1);
  };
  const exportReport = async (kind) => {
    setExporting(kind);
    const result = await exportAdminSales({ kind, from, to, restaurantId });
    setExporting('');
    if (result.error) {
      toast(result.error, 'error');
      return;
    }
    if (kind === 'products') {
      downloadCsv(`repeato-${restaurantId}-product-sales.csv`, [
        ['Product', 'Restaurant', 'Order', 'Quantity Sold', 'Price Per Item', 'Total Product Sales', 'Order Date'],
        ...(result.rows || []).map((row) => [
          row.productName, row.restaurantName, row.orderId, row.quantitySold, row.unitPrice, row.totalProductSales, row.orderDate,
        ]),
      ]);
      return;
    }
    downloadCsv(`repeato-${restaurantId}-order-history.csv`, [
      ['Order', 'Restaurant', 'Customer', 'Status', 'Payment Status', 'Payment Method', 'Item Subtotal', 'Discount', 'Platform Fee', 'GST', 'Order Value', 'Payable', 'Items Sold', 'Order Date'],
      ...(result.rows || []).map((row) => [
        row.id, row.restaurantName, row.customerName, row.status, row.paymentStatus, row.paymentMethod,
        row.itemTotal, row.couponDiscount, row.platformFee, row.gst, row.total, row.payable, row.totalItemsSold, row.orderDate,
      ]),
    ]);
  };

  const restaurant = data?.restaurant;
  const summary = data?.summary;
  const orderPages = Math.max(1, Math.ceil((data?.orderTotal || 0) / ORDER_PAGE_SIZE));
  const metrics = [
    { icon: IndianRupee, label: 'Total order value', value: inr(summary?.orderValue || 0, { decimals: 0 }), sub: 'Paid, completed orders', tone: 'orange' },
    { icon: TrendingUp, label: 'Restaurant item sales', value: inr(summary?.restaurantSales || 0, { decimals: 0 }), sub: 'Item subtotals on paid, completed orders', tone: 'green' },
    { icon: IndianRupee, label: 'Repeato fee revenue', value: inr(summary?.platformRevenue || 0, { decimals: 0 }), sub: `Platform fees + configured ${summary?.commissionPct || 0}% commission`, tone: 'violet' },
    { icon: ShoppingBag, label: 'Total orders', value: compact(summary?.totalOrders || 0), sub: `${summary?.pendingOrders || 0} pending · ${summary?.cancelledOrders || 0} cancelled`, tone: 'blue' },
    { icon: Package, label: 'Completed orders', value: compact(summary?.completedOrders || 0), sub: `${compact(summary?.eligibleCompletedOrders || 0)} paid & eligible`, tone: 'violet' },
    { icon: Package, label: 'Products sold', value: compact(summary?.totalItemsSold || 0), sub: 'Quantity on eligible orders', tone: 'amber' },
    { icon: IndianRupee, label: 'Average order value', value: inr(summary?.averageOrderValue || 0, { decimals: 0 }), sub: 'Paid, completed orders', tone: 'blue' },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      <Link to="/admin/sales" className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-brand-600">
        <ArrowLeft size={16} /> Restaurant sales
      </Link>

      {loading && !data && <Card className="p-8 text-center text-sm text-muted" role="status">Loading restaurant analytics…</Card>}
      {error && !data && <Card className="p-8 text-center text-sm text-red-600" role="alert">{error}</Card>}

      {data && restaurant && (
        <>
          <PageHeader
            title={restaurant.name}
            subtitle={`${restaurant.cuisine || restaurant.type || 'Restaurant'} · ${restaurant.area}, ${restaurant.city}`}
            actions={
              <>
                <Button variant="outline" icon={Download} loading={exporting === 'products'} onClick={() => exportReport('products')}>Export products</Button>
                <Button variant="secondary" icon={Download} loading={exporting === 'orders'} onClick={() => exportReport('orders')}>Export sales &amp; orders</Button>
              </>
            }
          />

          <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-orange-50 text-3xl">{restaurant.emoji || '🍽️'}</span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold">{restaurant.name}</h2>
                  <AccountStatus status={restaurant.status} />
                </div>
                <p className="break-all font-mono text-xs text-muted">ID: {restaurant.id}</p>
                <p className="mt-1 text-xs text-muted">Owner: {restaurant.ownerName} · {restaurant.ownerEmail}</p>
                <p className="text-xs text-muted">{restaurant.address} · {restaurant.phone}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:min-w-64">
              <label className="block">
                <span className="label">From</span>
                <input className="input" type="date" value={from} max={to || undefined} onChange={(event) => setDate('from', event.target.value)} />
              </label>
              <label className="block">
                <span className="label">To</span>
                <input className="input" type="date" value={to} min={from || undefined} onChange={(event) => setDate('to', event.target.value)} />
              </label>
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
            {metrics.map((metric) => <StatCard key={metric.label} {...metric} />)}
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <Card className="p-4 sm:p-5">
              <h2 className="font-bold">Daily sales history</h2>
              <p className="text-xs text-muted">Paid, completed order value · latest 90 dates in range</p>
              <div className="mt-3 h-64">
                {data.dailySales.length ? (
                  <ResponsiveContainer>
                    <LineChart data={data.dailySales}>
                      <CartesianGrid vertical={false} stroke="#eee" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} minTickGap={24} />
                      <YAxis tick={{ fontSize: 10 }} tickFormatter={(value) => `₹${compact(value)}`} />
                      <Tooltip formatter={(value) => inr(value)} />
                      <Line type="monotone" dataKey="orderValue" name="Paid order value" stroke="#FF7A00" strokeWidth={2.5} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : <p className="grid h-full place-items-center text-sm text-muted">No daily sales in this range.</p>}
              </div>
            </Card>
            <Card className="p-4 sm:p-5">
              <h2 className="font-bold">Monthly sales history</h2>
              <p className="text-xs text-muted">Paid, completed order value · latest 24 months in range</p>
              <div className="mt-3 h-64">
                {data.monthlySales.length ? (
                  <ResponsiveContainer>
                    <AreaChart data={data.monthlySales}>
                      <defs><linearGradient id="restaurantSalesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FF7A00" stopOpacity={0.3} /><stop offset="100%" stopColor="#FF7A00" stopOpacity={0} /></linearGradient></defs>
                      <CartesianGrid vertical={false} stroke="#eee" />
                      <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} tickFormatter={(value) => `₹${compact(value)}`} />
                      <Tooltip formatter={(value) => inr(value)} />
                      <Area type="monotone" dataKey="orderValue" name="Paid order value" stroke="#FF7A00" strokeWidth={2.5} fill="url(#restaurantSalesFill)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : <p className="grid h-full place-items-center text-sm text-muted">No monthly sales in this range.</p>}
              </div>
            </Card>
          </div>

          <Card className="overflow-hidden p-2 sm:p-4">
            <div className="px-2 pb-3">
              <h2 className="font-bold">Best-selling products</h2>
              <p className="text-xs text-muted">Based on paid, completed order item quantities and historical prices.</p>
            </div>
            <DataTable
              rows={data.bestSellingProducts}
              columns={[
                { key: 'productName', label: 'Product', render: (row) => <span className="flex items-center gap-2 font-semibold"><SalesProductImage product={row} />{row.productName}</span> },
                { key: 'quantitySold', label: 'Quantity sold' },
                { key: 'averageUnitPrice', label: 'Avg. price/item', render: (row) => inr(row.averageUnitPrice) },
                { key: 'totalSales', label: 'Product sales', render: (row) => inr(row.totalSales) },
              ]}
              empty="No product sales in this date range."
            />
          </Card>

          <Card className="p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-bold">Customer reviews and ratings</h2>
                <p className="text-xs text-muted">All-time restaurant feedback from completed orders</p>
              </div>
              <div className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1.5 text-sm font-bold text-amber-700">
                <Star size={15} className="fill-amber-400 text-amber-400" />
                {data.reviewSummary.reviewCount ? `${Number(data.reviewSummary.averageRating).toFixed(2)} / 5` : '— / 5'}
                <span className="font-normal text-muted">({data.reviewSummary.reviewCount})</span>
              </div>
            </div>
            {data.reviews.length ? (
              <div className="divide-y divide-orange-100">
                {data.reviews.map((review) => (
                  <article key={review.id} className="py-3 first:pt-1 last:pb-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <b>{review.customerName}</b>
                      <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                        <Star size={14} className="fill-amber-400 text-amber-400" />{review.rating} / 5
                      </span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-700">{review.feedback || 'No written feedback provided.'}</p>
                    <p className="mt-1 text-xs text-muted">Order #{review.orderId} · {dateTime(review.createdAt)}</p>
                  </article>
                ))}
              </div>
            ) : <p className="py-6 text-center text-sm text-muted"><MessageSquare size={18} className="mr-1 inline" />No restaurant reviews yet.</p>}
          </Card>

          <Card className="overflow-hidden p-2 sm:p-4">
            <div className="px-2 pb-3">
              <h2 className="font-bold">Order history</h2>
              <p className="text-xs text-muted">{compact(data.orderTotal)} orders in this date range · all payment and order statuses shown</p>
            </div>
            <DataTable
              rows={data.orders}
              columns={[
                { key: 'id', label: 'Order', render: (row) => <span className="font-mono text-xs">#{row.id}</span> },
                { key: 'customerName', label: 'Customer', render: (row) => <span>{row.customerName}<small className="block text-xs text-muted">{row.customerEmail}</small></span> },
                { key: 'itemTotal', label: 'Item subtotal', hideMobile: true, render: (row) => inr(row.itemTotal) },
                { key: 'total', label: 'Order value', render: (row) => inr(row.total) },
                { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
                { key: 'paymentStatus', label: 'Payment', hideMobile: true, render: (row) => <span className="capitalize">{row.paymentStatus} · {row.paymentMethod}</span> },
                { key: 'createdAt', label: 'Order date', hideMobile: true, render: (row) => dateTime(row.createdAt) },
              ]}
              empty={loading ? 'Loading order history…' : 'No orders in this date range.'}
            />
            <div className="flex items-center justify-between border-t px-2 pt-3 text-xs text-muted">
              <span>Page {Math.min(page, orderPages)} of {orderPages}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)}>Previous</Button>
                <Button size="sm" variant="outline" disabled={page >= orderPages || loading} onClick={() => setPage((current) => current + 1)}>Next</Button>
              </div>
            </div>
          </Card>

          <p className="text-xs leading-5 text-muted">
            Order value is the stored final order amount; restaurant item sales is the stored item subtotal. Repeato commission and platform fees are reported separately using the existing platform configuration.
          </p>
        </>
      )}
    </div>
  );
}
