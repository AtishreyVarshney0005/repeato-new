import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts';
import {
  Ban, CalendarDays, CheckCircle2, Download, IndianRupee, Package, Search, ShoppingBag,
  Store, TrendingUp,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, DataTable, PageHeader, Select, StatCard, AccountStatus } from '../../components/ui/index.jsx';
import { compact, dateTime, inr } from '../../lib/format.js';
import { downloadCsv } from '../../lib/csv.js';
import { useToast } from '../../components/ui/Toast.jsx';

const PAGE_SIZE = 12;
const PRODUCT_PAGE_SIZE = 20;
const STATUS_COLORS = {
  placed: '#FF7A00',
  accepted: '#6366F1',
  preparing: '#F59E0B',
  ready: '#8B5CF6',
  out_for_delivery: '#FB923C',
  completed: '#22C55E',
  cancelled: '#EF4444',
};
const STATUS_LABELS = {
  placed: 'Placed',
  accepted: 'Accepted',
  preparing: 'Preparing',
  ready: 'Ready',
  out_for_delivery: 'Out for delivery',
  completed: 'Completed',
  cancelled: 'Cancelled',
};
const PRESETS = [
  ['today', 'Today'],
  ['yesterday', 'Yesterday'],
  ['last7', 'Last 7 days'],
  ['last30', 'Last 30 days'],
  ['thisMonth', 'This month'],
  ['lastMonth', 'Last month'],
  ['custom', 'Custom range'],
];

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dateRange(preset) {
  const today = new Date();
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (preset === 'today') return { from: localDateString(end), to: localDateString(end) };
  if (preset === 'yesterday') {
    end.setDate(end.getDate() - 1);
    return { from: localDateString(end), to: localDateString(end) };
  }
  if (preset === 'thisMonth') {
    return { from: localDateString(new Date(end.getFullYear(), end.getMonth(), 1)), to: localDateString(end) };
  }
  if (preset === 'lastMonth') {
    return {
      from: localDateString(new Date(end.getFullYear(), end.getMonth() - 1, 1)),
      to: localDateString(new Date(end.getFullYear(), end.getMonth(), 0)),
    };
  }
  const days = preset === 'last7' ? 6 : 29;
  const start = new Date(end);
  start.setDate(start.getDate() - days);
  return { from: localDateString(start), to: localDateString(end) };
}

function downloadRestaurants(rows) {
  downloadCsv('repeato-restaurant-sales.csv', [
    ['Restaurant', 'Restaurant ID', 'Total Orders', 'Total Sales (item subtotal)', 'Total Order Value', 'Total Items Sold', 'Average Order Value', 'Pending Orders', 'Completed Orders', 'Cancelled Orders', 'Restaurant Status'],
    ...rows.map((row) => [
      row.name, row.id, row.totalOrders, row.restaurantSales, row.orderValue, row.totalItemsSold,
      row.averageOrderValue, row.pendingOrders, row.completedOrders, row.cancelledOrders, row.status,
    ]),
  ]);
}

function ProductImage({ product }) {
  return product.productImage ? (
    <img
      src={product.productImage}
      alt=""
      loading="lazy"
      className="h-10 w-10 shrink-0 rounded-lg border border-gray-100 object-cover"
    />
  ) : (
    <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-orange-50 text-xl">
      {product.emoji || '🍽️'}
    </span>
  );
}

export default function ASales() {
  const { getAdminSales, exportAdminSales } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  const [preset, setPreset] = useState('last30');
  const [range, setRange] = useState(() => dateRange('last30'));
  const [restaurantId, setRestaurantId] = useState('all');
  const [restaurantSearch, setRestaurantSearch] = useState('');
  const [restaurantPage, setRestaurantPage] = useState(1);
  const [productQuery, setProductQuery] = useState('');
  const [debouncedProductQuery, setDebouncedProductQuery] = useState('');
  const [productPage, setProductPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedProductQuery(productQuery.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [productQuery]);

  const filters = useMemo(() => ({
    from: range.from,
    to: range.to,
    ...(restaurantId !== 'all' ? { restaurantId } : {}),
    productPage,
    productLimit: PRODUCT_PAGE_SIZE,
    productQuery: debouncedProductQuery,
  }), [debouncedProductQuery, productPage, range.from, range.to, restaurantId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getAdminSales(filters).then((result) => {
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
  }, [filters, getAdminSales, toast]);

  const restaurants = data?.restaurants || [];
  const restaurantRows = useMemo(() => restaurants
    .filter((restaurant) => `${restaurant.name} ${restaurant.id}`.toLowerCase().includes(restaurantSearch.toLowerCase()))
    .slice((restaurantPage - 1) * PAGE_SIZE, restaurantPage * PAGE_SIZE), [restaurantPage, restaurantSearch, restaurants]);
  const totalRestaurantPages = Math.max(1, Math.ceil(
    restaurants.filter((restaurant) => `${restaurant.name} ${restaurant.id}`.toLowerCase().includes(restaurantSearch.toLowerCase())).length / PAGE_SIZE,
  ));
  const productTotalPages = Math.max(1, Math.ceil((data?.productTotal || 0) / PRODUCT_PAGE_SIZE));
  const summary = data?.summary;
  const chartRestaurants = (restaurants || [])
    .filter((restaurant) => restaurant.restaurantSales > 0)
    .slice()
    .sort((a, b) => b.restaurantSales - a.restaurantSales)
    .slice(0, 10)
    .map((restaurant) => ({ ...restaurant, chartName: restaurant.name.length > 18 ? `${restaurant.name.slice(0, 17)}…` : restaurant.name }));
  const chartProducts = (data?.topProducts || []).map((product) => ({
    ...product,
    chartName: product.productName.length > 18 ? `${product.productName.slice(0, 17)}…` : product.productName,
  }));
  const orderStatuses = (data?.statusDistribution || [])
    .map(({ status, total }) => ({ name: STATUS_LABELS[status] || status, status, value: total }))
    .filter((entry) => entry.value > 0);

  const handlePreset = (value) => {
    setPreset(value);
    if (value !== 'custom') setRange(dateRange(value));
  };
  const updateDate = (key, value) => {
    setPreset('custom');
    setRange((current) => ({ ...current, [key]: value }));
    setRestaurantPage(1);
    setProductPage(1);
  };

  const exportReport = async (kind) => {
    setExporting(kind);
    let rows;
    if (kind === 'restaurants') {
      if (!data?.restaurants) {
        setExporting('');
        return;
      }
      rows = data.restaurants.filter((restaurant) => restaurantId === 'all' || restaurant.id === restaurantId);
      downloadRestaurants(rows);
      setExporting('');
      return;
    }
    const result = await exportAdminSales({
      kind,
      from: range.from,
      to: range.to,
      ...(restaurantId !== 'all' ? { restaurantId } : {}),
      ...(kind === 'products' && debouncedProductQuery ? { search: debouncedProductQuery } : {}),
    });
    setExporting('');
    if (result.error) {
      toast(result.error, 'error');
      return;
    }
    if (kind === 'products') {
      downloadCsv('repeato-product-sales.csv', [
        ['Product', 'Restaurant', 'Order', 'Quantity Sold', 'Price Per Item', 'Total Product Sales', 'Order Date'],
        ...(result.rows || []).map((row) => [
          row.productName, row.restaurantName, row.orderId, row.quantitySold, row.unitPrice, row.totalProductSales, row.orderDate,
        ]),
      ]);
      return;
    }
    downloadCsv('repeato-date-wise-transactions.csv', [
      ['Order', 'Restaurant', 'Customer', 'Status', 'Payment Status', 'Payment Method', 'Item Subtotal', 'Discount', 'Platform Fee', 'GST', 'Order Value', 'Payable', 'Items Sold', 'Order Date'],
      ...(result.rows || []).map((row) => [
        row.id, row.restaurantName, row.customerName, row.status, row.paymentStatus, row.paymentMethod,
        row.itemTotal, row.couponDiscount, row.platformFee, row.gst, row.total, row.payable, row.totalItemsSold, row.orderDate,
      ]),
    ]);
  };

  const mostSellingRestaurant = summary?.mostSellingRestaurant;
  const mostSellingItem = summary?.mostSellingFoodItem;
  const metrics = [
    { icon: IndianRupee, label: 'Total platform sales', value: inr(summary?.orderValue || 0, { decimals: 0 }), tone: 'orange', sub: 'Paid, completed order value' },
    { icon: Store, label: 'Total restaurant sales', value: inr(summary?.restaurantSales || 0, { decimals: 0 }), tone: 'blue', sub: 'Item subtotals on paid, completed orders' },
    { icon: TrendingUp, label: 'Repeato fee revenue', value: inr(summary?.platformRevenue || 0, { decimals: 0 }), tone: 'green', sub: `Saved platform fees + configured ${summary?.commissionPct || 0}% commission` },
    { icon: ShoppingBag, label: 'Total orders', value: compact(summary?.totalOrders || 0), tone: 'violet', sub: 'All order statuses' },
    { icon: CheckCircle2, label: 'Completed orders', value: compact(summary?.completedOrders || 0), tone: 'green', sub: 'Completed status' },
    { icon: Ban, label: 'Cancelled orders', value: compact(summary?.cancelledOrders || 0), tone: 'red', sub: 'Cancelled status' },
    { icon: Store, label: 'Registered restaurants', value: compact(summary?.registeredRestaurants || 0), tone: 'blue', sub: 'All restaurant accounts' },
    { icon: TrendingUp, label: 'Most selling restaurant', value: mostSellingRestaurant?.name || '—', tone: 'orange', sub: mostSellingRestaurant ? `${inr(mostSellingRestaurant.restaurantSales, { decimals: 0 })} in item sales` : 'No eligible sales in this range' },
    { icon: Package, label: 'Most selling food item', value: mostSellingItem?.productName || '—', tone: 'violet', sub: mostSellingItem ? `${compact(mostSellingItem.quantitySold)} sold · ${mostSellingItem.restaurantName}` : 'No eligible sales in this range' },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        title="Restaurant sales & analytics"
        subtitle="Live reporting from paid, completed orders in the Repeato database."
        actions={
          <>
            <Button variant="outline" icon={Download} loading={exporting === 'restaurants'} onClick={() => exportReport('restaurants')}>Export restaurants</Button>
            <Button variant="outline" icon={Download} loading={exporting === 'products'} onClick={() => exportReport('products')}>Export products</Button>
            <Button variant="secondary" icon={Download} loading={exporting === 'orders'} onClick={() => exportReport('orders')}>Export transactions</Button>
          </>
        }
      />

      <Card className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block">
          <span className="label">Date range</span>
          <Select value={preset} onChange={(event) => handlePreset(event.target.value)}>
            {PRESETS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </label>
        <label className="block">
          <span className="label">Restaurant</span>
          <Select value={restaurantId} onChange={(event) => { setRestaurantId(event.target.value); setRestaurantPage(1); setProductPage(1); }}>
            <option value="all">All restaurants</option>
            {(data?.restaurantOptions || restaurants).map((restaurant) => (
              <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>
            ))}
          </Select>
        </label>
        <label className="block">
          <span className="label">From</span>
          <div className="relative">
            <CalendarDays size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input pl-9" type="date" value={range.from} max={range.to || undefined} onChange={(event) => updateDate('from', event.target.value)} />
          </div>
        </label>
        <label className="block">
          <span className="label">To</span>
          <div className="relative">
            <CalendarDays size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input pl-9" type="date" value={range.to} min={range.from || undefined} onChange={(event) => updateDate('to', event.target.value)} />
          </div>
        </label>
      </Card>

      {loading && !data && <Card className="p-8 text-center text-sm text-muted" role="status">Loading live sales analytics…</Card>}
      {error && !data && <Card className="p-8 text-center text-sm text-red-600" role="alert">{error}</Card>}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-5">
            {metrics.map(({ icon, label, value, tone, sub }) => (
              <StatCard key={label} icon={icon} label={label} value={value} sub={sub} tone={tone} />
            ))}
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <Card className="p-4 sm:p-5">
              <h2 className="font-bold">Restaurant-wise revenue</h2>
              <p className="text-xs text-muted">Top 10 by restaurant item sales · completed &amp; paid orders</p>
              <div className="mt-3 h-72">
                {chartRestaurants.length ? (
                  <ResponsiveContainer>
                    <BarChart data={chartRestaurants} layout="vertical" margin={{ left: 8, right: 12 }}>
                      <CartesianGrid horizontal={false} stroke="#eee" />
                      <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={(value) => `₹${compact(value)}`} />
                      <YAxis type="category" dataKey="chartName" width={112} tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(value) => inr(value)} />
                      <Bar dataKey="restaurantSales" name="Restaurant item sales" fill="#FF7A00" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <p className="grid h-full place-items-center text-sm text-muted">No eligible restaurant sales in this range.</p>}
              </div>
            </Card>

            <Card className="p-4 sm:p-5">
              <h2 className="font-bold">Daily sales growth</h2>
              <p className="text-xs text-muted">Order value · latest 90 days within the selected range</p>
              <div className="mt-3 h-72">
                {data.dailySales.length ? (
                  <ResponsiveContainer>
                    <LineChart data={data.dailySales} margin={{ left: 0, right: 10 }}>
                      <CartesianGrid vertical={false} stroke="#eee" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} minTickGap={24} />
                      <YAxis tick={{ fontSize: 10 }} tickFormatter={(value) => `₹${compact(value)}`} />
                      <Tooltip formatter={(value) => inr(value)} />
                      <Line type="monotone" dataKey="orderValue" name="Paid order value" stroke="#FF7A00" strokeWidth={2.5} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : <p className="grid h-full place-items-center text-sm text-muted">No daily sales data in this range.</p>}
              </div>
            </Card>

            <Card className="p-4 sm:p-5">
              <h2 className="font-bold">Weekly sales report</h2>
              <p className="text-xs text-muted">Paid order value by week · latest 52 weeks</p>
              <div className="mt-3 h-64">
                {data.weeklySales.length ? (
                  <ResponsiveContainer>
                    <BarChart data={data.weeklySales}>
                      <CartesianGrid vertical={false} stroke="#eee" />
                      <XAxis dataKey="week" tick={{ fontSize: 10 }} minTickGap={22} />
                      <YAxis tick={{ fontSize: 10 }} tickFormatter={(value) => `₹${compact(value)}`} />
                      <Tooltip formatter={(value) => inr(value)} />
                      <Bar dataKey="orderValue" name="Paid order value" fill="#F59E0B" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <p className="grid h-full place-items-center text-sm text-muted">No weekly sales data in this range.</p>}
              </div>
            </Card>

            <Card className="p-4 sm:p-5">
              <h2 className="font-bold">Monthly revenue trends</h2>
              <p className="text-xs text-muted">Paid order value by month · latest 24 months</p>
              <div className="mt-3 h-64">
                {data.monthlySales.length ? (
                  <ResponsiveContainer>
                    <LineChart data={data.monthlySales}>
                      <CartesianGrid vertical={false} stroke="#eee" />
                      <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} tickFormatter={(value) => `₹${compact(value)}`} />
                      <Tooltip formatter={(value) => inr(value)} />
                      <Line type="monotone" dataKey="orderValue" name="Paid order value" stroke="#16A36A" strokeWidth={2.5} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : <p className="grid h-full place-items-center text-sm text-muted">No monthly sales data in this range.</p>}
              </div>
            </Card>

            <Card className="p-4 sm:p-5">
              <h2 className="font-bold">Best-selling food items</h2>
              <p className="text-xs text-muted">Top products by quantity sold</p>
              <div className="mt-3 h-72">
                {chartProducts.length ? (
                  <ResponsiveContainer>
                    <BarChart data={chartProducts} layout="vertical" margin={{ left: 8, right: 12 }}>
                      <CartesianGrid horizontal={false} stroke="#eee" />
                      <XAxis type="number" tick={{ fontSize: 10 }} allowDecimals={false} />
                      <YAxis type="category" dataKey="chartName" width={112} tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(value, name, entry) => [value, `${name} · ${entry.payload.restaurantName}`]} />
                      <Bar dataKey="quantitySold" name="Units sold" fill="#8B5CF6" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <p className="grid h-full place-items-center text-sm text-muted">No sold items in this range.</p>}
              </div>
            </Card>

            <Card className="p-4 sm:p-5">
              <h2 className="font-bold">Order status distribution</h2>
              <p className="text-xs text-muted">All orders in the selected date range</p>
              <div className="mt-3 grid h-72 items-center gap-2 sm:grid-cols-[1fr_0.8fr]">
                {orderStatuses.length ? (
                  <>
                    <div className="h-64">
                      <ResponsiveContainer>
                        <PieChart>
                          <Pie data={orderStatuses} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={2}>
                            {orderStatuses.map((entry) => <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || '#9CA3AF'} />)}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="space-y-2">
                      {orderStatuses.map((entry) => (
                        <div key={entry.status} className="flex items-center gap-2 text-xs">
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: STATUS_COLORS[entry.status] || '#9CA3AF' }} />
                          <span className="min-w-0 flex-1 truncate">{entry.name}</span>
                          <b>{compact(entry.value)}</b>
                        </div>
                      ))}
                    </div>
                  </>
                ) : <p className="col-span-full grid h-full place-items-center text-sm text-muted">No orders in this range.</p>}
              </div>
            </Card>
          </div>

          <Card className="overflow-hidden p-2 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 px-2 pb-3">
              <div>
                <h2 className="font-bold">Restaurant-wise sales overview</h2>
                <p className="text-xs text-muted">{restaurants.length} restaurants · click a row for detailed analytics</p>
              </div>
              <div className="relative w-full sm:max-w-xs">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input className="input pl-9" aria-label="Search restaurants" placeholder="Search restaurant or ID" value={restaurantSearch} onChange={(event) => { setRestaurantSearch(event.target.value); setRestaurantPage(1); }} />
              </div>
            </div>
            <DataTable
              rows={restaurantRows}
              onRowClick={(restaurant) => nav(`/admin/sales/${encodeURIComponent(restaurant.id)}?from=${range.from}&to=${range.to}`)}
              columns={[
                { key: 'name', label: 'Restaurant', render: (row) => <span className="font-semibold">{row.name}</span> },
                { key: 'id', label: 'Restaurant ID', hideMobile: true, render: (row) => <span className="font-mono text-xs">{row.id}</span> },
                { key: 'totalOrders', label: 'Total Orders' },
                { key: 'restaurantSales', label: 'Total Sales', render: (row) => inr(row.restaurantSales, { decimals: 0 }) },
                { key: 'orderValue', label: 'Total Revenue', render: (row) => inr(row.orderValue, { decimals: 0 }) },
                { key: 'totalItemsSold', label: 'Items Sold', hideMobile: true },
                { key: 'averageOrderValue', label: 'Avg. Order Value', hideMobile: true, render: (row) => inr(row.averageOrderValue, { decimals: 0 }) },
                { key: 'pendingOrders', label: 'Pending', hideMobile: true },
                { key: 'completedOrders', label: 'Completed', hideMobile: true },
                { key: 'cancelledOrders', label: 'Cancelled', hideMobile: true },
                { key: 'status', label: 'Status', render: (row) => <AccountStatus status={row.status} /> },
              ]}
              empty={loading ? 'Loading restaurant sales…' : 'No restaurant sales match your search.'}
            />
            <div className="flex items-center justify-between border-t px-2 pt-3 text-xs text-muted">
              <span>Page {Math.min(restaurantPage, totalRestaurantPages)} of {totalRestaurantPages}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={restaurantPage <= 1} onClick={() => setRestaurantPage((page) => page - 1)}>Previous</Button>
                <Button size="sm" variant="outline" disabled={restaurantPage >= totalRestaurantPages} onClick={() => setRestaurantPage((page) => page + 1)}>Next</Button>
              </div>
            </div>
          </Card>

          <Card className="overflow-hidden p-2 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 px-2 pb-3">
              <div>
                <h2 className="font-bold">Products sold</h2>
                <p className="text-xs text-muted">{compact(data.productTotal)} eligible order lines · completed and paid only</p>
              </div>
              <div className="relative w-full sm:max-w-xs">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input className="input pl-9" aria-label="Search sold products" placeholder="Search product, restaurant, order" value={productQuery} onChange={(event) => { setProductQuery(event.target.value); setProductPage(1); }} />
              </div>
            </div>
            <DataTable
              rows={data.products}
              rowKey="id"
              columns={[
                { key: 'productName', label: 'Product', render: (row) => <span className="flex items-center gap-2 font-semibold"><ProductImage product={row} />{row.productName}</span> },
                { key: 'quantitySold', label: 'Qty sold' },
                { key: 'unitPrice', label: 'Price/item', render: (row) => inr(row.unitPrice) },
                { key: 'totalProductSales', label: 'Product sales', render: (row) => inr(row.totalProductSales) },
                { key: 'restaurantName', label: 'Restaurant' },
                { key: 'orderId', label: 'Order', hideMobile: true, render: (row) => `#${row.orderId}` },
                { key: 'orderDate', label: 'Order date', hideMobile: true, render: (row) => dateTime(row.orderDate) },
              ]}
              empty={loading ? 'Loading sold products…' : 'No eligible product sales match this filter.'}
            />
            <div className="flex items-center justify-between border-t px-2 pt-3 text-xs text-muted">
              <span>Page {Math.min(productPage, productTotalPages)} of {productTotalPages}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={productPage <= 1 || loading} onClick={() => setProductPage((page) => page - 1)}>Previous</Button>
                <Button size="sm" variant="outline" disabled={productPage >= productTotalPages || loading} onClick={() => setProductPage((page) => page + 1)}>Next</Button>
              </div>
            </div>
          </Card>
          <p className="text-xs leading-5 text-muted">
            Sales totals include only orders marked completed and paid. Total platform sales is the final order value; restaurant sales is the stored item subtotal; Repeato fee revenue combines saved platform fees with the configured commission rate. No commission is inferred from cancelled, failed, pending, or refunded payments.
          </p>
        </>
      )}
    </div>
  );
}
