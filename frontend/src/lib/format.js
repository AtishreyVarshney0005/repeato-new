export const inr = (n, opts = {}) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: opts.decimals ?? 2, minimumFractionDigits: opts.decimals ?? ((n || 0) % 1 ? 2 : 0) }).format(n || 0);

export const num = (n) => new Intl.NumberFormat('en-IN').format(n || 0);

export const compact = (n) => new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(n || 0);

export const date = (ts) => new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const dateTime = (ts) =>
  new Date(ts).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return date(ts);
}

export const initials = (name = '') => name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

export const ORDER_STATUS = {
  placed: { label: 'Placed', tone: 'blue' },
  accepted: { label: 'Accepted', tone: 'indigo' },
  preparing: { label: 'Preparing', tone: 'amber' },
  ready: { label: 'Ready', tone: 'violet' },
  out_for_delivery: { label: 'Out for delivery', tone: 'orange' },
  completed: { label: 'Completed', tone: 'green' },
  cancelled: { label: 'Cancelled', tone: 'red' },
};

export const MODE_LABEL = { 'dine-in': 'Dine-in', delivery: 'Delivery', takeaway: 'Takeaway' };

export const PAY_LABEL = { upi: 'UPI', card: 'Card', netbanking: 'Net banking', wallet: 'Repeato Wallet', cash: 'Cash on pickup', paylater: 'Pay Later' };

/** Next status a restaurant can move an order to. */
export function nextStatus(order) {
  const flow = order.mode === 'delivery'
    ? ['placed', 'accepted', 'preparing', 'ready', 'out_for_delivery', 'completed']
    : ['placed', 'accepted', 'preparing', 'ready', 'completed'];
  const i = flow.indexOf(order.status);
  return i >= 0 && i < flow.length - 1 ? flow[i + 1] : null;
}

export const uid = (p = 'id') => `${p}_${Math.random().toString(36).slice(2, 9)}`;
