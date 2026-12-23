import { useEffect, useMemo, useState } from 'react';
import { Eye, Pencil, Play, Plus, Search, Trash2, Pause, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { AccountStatus, Badge, Button, Card, DataTable, Field, Input, Modal, PageHeader, Select, Tabs, Toggle } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { inr, date, compact } from '../../lib/format.js';
import { CAMPAIGN_TYPES } from '../restaurant/Campaigns.jsx';

const audienceLabels = {
  all: 'All Customers',
  selected: 'Selected Customers',
  new: 'New Customers Only',
  existing: 'Existing Customers Only',
};

const blankCoupon = () => ({
  id: null,
  code: '',
  title: '',
  visibleToCustomers: true,
  targetAudience: 'all',
  customerIds: [],
  assignedCustomers: [],
  restaurantIds: [],
  applicableCategories: [],
  applicableProductIds: [],
  discountType: 'percent',
  value: 10,
  minOrder: 0,
  maxDiscount: '',
  maxTotalUses: '',
  maxUsesPerCustomer: 1,
  startsAt: '',
  expiresAt: '',
  active: true,
});

function localDateTime(value) {
  if (!value) return '';
  const parsed = new Date(value);
  return new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function isoDateTime(value) {
  return value ? new Date(value).toISOString() : null;
}

function formFromCoupon(coupon) {
  return {
    ...blankCoupon(),
    ...coupon,
    assignedCustomers: coupon.assignedCustomers || [],
    customerIds: coupon.customerIds || [],
    restaurantIds: coupon.restaurantIds || [],
    applicableCategories: coupon.applicableCategories || [],
    applicableProductIds: coupon.applicableProductIds || [],
    startsAt: localDateTime(coupon.startsAt),
    expiresAt: localDateTime(coupon.expiresAt),
    maxTotalUses: coupon.maxTotalUses ?? '',
    maxDiscount: coupon.maxDiscount ?? '',
  };
}

function couponPayload(form) {
  return {
    code: form.code.trim().toUpperCase(),
    title: form.title.trim(),
    restaurantIds: form.restaurantIds,
    customerIds: form.targetAudience === 'selected' ? form.customerIds : [],
    visibleToCustomers: form.visibleToCustomers,
    targetAudience: form.targetAudience,
    maxTotalUses: form.maxTotalUses === '' ? null : Number(form.maxTotalUses),
    maxUsesPerCustomer: Number(form.maxUsesPerCustomer),
    startsAt: isoDateTime(form.startsAt),
    expiresAt: isoDateTime(form.expiresAt),
    discountType: form.discountType,
    value: Number(form.value),
    minOrder: Number(form.minOrder),
    maxDiscount: form.maxDiscount === '' ? null : Number(form.maxDiscount),
    applicableCategories: form.applicableCategories,
    applicableProductIds: form.applicableProductIds,
    active: form.active,
  };
}

function couponStatus(coupon, now) {
  if (!coupon.active) return 'inactive';
  if (coupon.startsAt && coupon.startsAt > now) return 'scheduled';
  if (coupon.expiresAt && coupon.expiresAt <= now) return 'expired';
  if (coupon.maxTotalUses != null && coupon.usageCount >= coupon.maxTotalUses) return 'exhausted';
  return 'active';
}

function couponCampaignStatus(coupon, now) {
  if (!coupon.active) return 'paused';
  if (coupon.startsAt && coupon.startsAt > now) return 'scheduled';
  if ((coupon.expiresAt && coupon.expiresAt <= now)
    || (coupon.maxTotalUses != null && coupon.usageCount >= coupon.maxTotalUses)) return 'ended';
  return 'active';
}

export default function ACampaigns() {
  const {
    db, updateCampaign, getAdminCoupons, getAdminCouponCustomers, getAdminCouponOptions,
    createAdminCoupon, updateAdminCoupon, deleteAdminCoupon,
  } = useStore();
  const toast = useToast();
  const [tab, setTab] = useState('campaigns');
  const [coupons, setCoupons] = useState([]);
  const [couponOptions, setCouponOptions] = useState({ restaurants: [], products: [] });
  const [couponSearch, setCouponSearch] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerResults, setCustomerResults] = useState([]);
  const [form, setForm] = useState(blankCoupon);
  const [viewCoupon, setViewCoupon] = useState(null);
  const [modal, setModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [optionsLoaded, setOptionsLoaded] = useState(false);
  const rest = (id) => db.restaurants.find((r) => r.id === id)?.name || 'Platform-wide';
  const now = Date.now();

  const loadCoupons = async () => {
    setLoading(true);
    const result = await getAdminCoupons();
    if (result.error) toast(result.error, 'error');
    else setCoupons(result.coupons);
    setLoading(false);
  };

  useEffect(() => {
    loadCoupons();
    getAdminCouponOptions().then((result) => {
      if (result.error) toast(result.error, 'error');
      else {
        setCouponOptions(result);
        setOptionsLoaded(true);
      }
    });
  }, [getAdminCouponOptions, getAdminCoupons, toast]);

  useEffect(() => {
    if (!modal || form.targetAudience !== 'selected') return undefined;
    let active = true;
    getAdminCouponCustomers(customerSearch).then((result) => {
      if (!active) return;
      if (result.error) toast(result.error, 'error');
      else setCustomerResults(result.customers);
    });
    return () => { active = false; };
  }, [customerSearch, form.targetAudience, getAdminCouponCustomers, modal, toast]);

  const visibleCoupons = useMemo(() => coupons.filter((coupon) => (
    `${coupon.code} ${coupon.title} ${coupon.assignedCustomers.map((customer) => customer.name).join(' ')}`
      .toLowerCase().includes(couponSearch.trim().toLowerCase())
  )), [couponSearch, coupons]);

  const campaignRows = useMemo(() => {
    const linkedCouponIds = new Set(db.campaigns.map((campaign) => campaign.couponId).filter(Boolean));
    const publicCouponCampaigns = coupons
      .filter((coupon) => (
        coupon.targetAudience === 'all'
        && coupon.visibleToCustomers
        && !linkedCouponIds.has(coupon.id)
      ))
      .map((coupon) => ({
        id: `coupon-${coupon.id}`,
        name: coupon.title,
        type: 'coupon',
        restaurantId: coupon.restaurantIds.length === 1 ? coupon.restaurantIds[0] : null,
        restaurantIds: coupon.restaurantIds,
        reach: 0,
        redeemed: coupon.usageCount,
        startsAt: coupon.startsAt,
        endsAt: coupon.expiresAt,
        status: couponCampaignStatus(coupon, now),
        couponCampaign: true,
        sourceCoupon: coupon,
      }));
    return [...db.campaigns, ...publicCouponCampaigns];
  }, [coupons, db.campaigns, now]);

  const categories = useMemo(() => {
    const products = couponOptions.products.filter((product) => (
      !form.restaurantIds.length || form.restaurantIds.includes(product.restaurantId)
    ));
    return [...new Set(products.map((product) => product.category))].sort();
  }, [couponOptions.products, form.restaurantIds]);

  const openNew = () => {
    setCustomerSearch('');
    setCustomerResults([]);
    setForm(blankCoupon());
    setModal(true);
  };

  const openEdit = (coupon) => {
    setCustomerSearch('');
    setCustomerResults([]);
    setForm(formFromCoupon(coupon));
    setModal(true);
  };

  const saveCoupon = async (event) => {
    event.preventDefault();
    const payload = couponPayload(form);
    if (!/^[A-Z0-9_-]{2,50}$/.test(payload.code)) return toast('Use a unique code with 2–50 letters, numbers, dashes or underscores.', 'error');
    if (!payload.title || !(payload.value > 0) || payload.minOrder < 0) return toast('Enter a title, valid discount and minimum order.', 'error');
    if (payload.discountType === 'percent' && payload.value > 100) return toast('Percentage discount cannot exceed 100%.', 'error');
    if (payload.maxTotalUses != null && !(payload.maxTotalUses > 0)) return toast('Maximum total uses must be greater than zero.', 'error');
    if (!(payload.maxUsesPerCustomer > 0)) return toast('Maximum uses per customer must be greater than zero.', 'error');
    if (payload.targetAudience === 'selected' && !payload.customerIds.length) return toast('Select at least one customer.', 'error');
    if (payload.startsAt && payload.expiresAt && new Date(payload.expiresAt) <= new Date(payload.startsAt)) return toast('Expiry date must be after the start date.', 'error');

    setSaving(true);
    const result = form.id
      ? await updateAdminCoupon(form.id, payload)
      : await createAdminCoupon(payload);
    setSaving(false);
    if (result.error) return toast(result.error, 'error');
    toast(form.id ? 'Coupon updated' : 'Coupon created');
    setModal(false);
    await loadCoupons();
  };

  const toggleArrayValue = (key, value) => {
    setForm((current) => ({
      ...current,
      [key]: current[key].includes(value)
        ? current[key].filter((entry) => entry !== value)
        : [...current[key], value],
    }));
  };

  const toggleCustomer = (customer) => {
    setForm((current) => {
      const selected = current.customerIds.includes(customer.id);
      return {
        ...current,
        customerIds: selected
          ? current.customerIds.filter((id) => id !== customer.id)
          : [...current.customerIds, customer.id],
        assignedCustomers: selected
          ? current.assignedCustomers.filter((entry) => entry.id !== customer.id)
          : [...current.assignedCustomers.filter((entry) => entry.id !== customer.id), customer],
      };
    });
  };

  const changeActive = async (coupon, active, visibleToCustomers = coupon.visibleToCustomers) => {
    const result = await updateAdminCoupon(coupon.id, couponPayload(formFromCoupon({ ...coupon, active, visibleToCustomers })));
    if (result.error) return toast(result.error, 'error');
    toast(active ? 'Coupon activated' : 'Coupon deactivated');
    await loadCoupons();
  };

  const toggleCouponActive = (coupon) => {
    const active = !coupon.active;
    return changeActive(coupon, active, active ? true : coupon.visibleToCustomers);
  };

  const removeCoupon = async (coupon) => {
    if (!window.confirm(`Delete coupon ${coupon.code}? It will be deactivated and hidden, while redemption history is kept.`)) return;
    const result = await deleteAdminCoupon(coupon.id);
    if (result.error) return toast(result.error, 'error');
    toast('Coupon deleted');
    await loadCoupons();
  };

  const todayDateTime = localDateTime(new Date().setHours(0, 0, 0, 0));
  const minCouponDate = form.id ? undefined : todayDateTime;
  const minExpiryDate = form.id ? undefined : (form.startsAt || todayDateTime);

  return (
    <div>
      <PageHeader
        title="Campaigns & coupons"
        subtitle="Manage promotions and customer coupon access."
        actions={<Button icon={Plus} onClick={openNew}>Create coupon</Button>}
      />
      <Tabs value={tab} onChange={setTab} tabs={[
        { value: 'campaigns', label: 'Campaigns', count: campaignRows.length },
        { value: 'coupons', label: 'Coupons', count: coupons.length },
      ]} />
      <Card className="mt-4 p-2 sm:p-4">
        {tab === 'campaigns' ? (
          <DataTable rows={campaignRows} columns={[
            { key: 'name', label: 'Campaign', render: (c) => <span className="font-semibold">{c.emoji} {c.name}</span> },
            { key: 'r', label: 'Restaurant', render: (c) => c.couponCampaign
              ? (c.restaurantIds.length ? c.restaurantIds.map(rest).join(', ') : 'Platform-wide')
              : rest(c.restaurantId) },
            { key: 'type', label: 'Type', hideMobile: true, render: (c) => <Badge>{c.couponCampaign ? 'Coupon' : CAMPAIGN_TYPES[c.type]?.label}</Badge> },
            { key: 'reach', label: 'Reach', render: (c) => c.couponCampaign ? 'All customers' : compact(c.reach) },
            { key: 'rate', label: 'Redemption', render: (c) => c.couponCampaign
              ? `${c.redeemed} used`
              : `${c.reach ? Math.round((c.redeemed / c.reach) * 100) : 0}%` },
            { key: 'dates', label: 'Runs', hideMobile: true, render: (c) => <span className="text-xs">{date(c.startsAt ?? c.startAt)} – {date(c.endsAt ?? c.endAt)}</span> },
            { key: 'status', label: 'Status', render: (c) => <AccountStatus status={c.status} /> },
            { key: 'act', label: '', render: (c) => (
              <div className="flex items-center justify-end gap-1.5">
                <Button size="sm" variant="ghost" icon={c.status === 'paused' ? Play : Pause} onClick={() => c.couponCampaign
                  ? changeActive(c.sourceCoupon, c.status === 'paused')
                  : updateCampaign(c.id, { status: c.status === 'paused' ? 'active' : 'paused' })}>{c.couponCampaign ? (c.status === 'paused' ? 'Activate' : 'Deactivate') : (c.status === 'paused' ? 'Resume' : 'Pause')}</Button>
                {c.couponCampaign && <Button size="sm" variant="danger" icon={Trash2} onClick={() => removeCoupon(c.sourceCoupon)}>Delete</Button>}
              </div>
            ) },
          ]} />
        ) : (
          <>
            <div className="mb-3 max-w-sm">
              <Input icon={Search} placeholder="Search code, title or assigned customer" value={couponSearch} onChange={(event) => setCouponSearch(event.target.value)} />
            </div>
            {loading
              ? <p className="py-10 text-center text-sm text-muted" role="status">Loading coupons…</p>
              : <DataTable rows={visibleCoupons} columns={[
                { key: 'code', label: 'Coupon Code', render: (coupon) => <code className="font-bold">{coupon.code}</code> },
                { key: 'discount', label: 'Discount', render: (coupon) => <span className="font-semibold">{coupon.type === 'percent' ? `${coupon.value}%` : inr(coupon.value)}{coupon.maxDiscount != null && coupon.type === 'percent' ? ` · max ${inr(coupon.maxDiscount)}` : ''}</span> },
                { key: 'visibility', label: 'Visibility', render: (coupon) => <Badge tone={coupon.visibleToCustomers ? 'green' : 'gray'}>{coupon.visibleToCustomers ? 'Visible' : 'Hidden'}</Badge> },
                { key: 'audience', label: 'Target Audience', render: (coupon) => audienceLabels[coupon.targetAudience] || 'All Customers' },
                { key: 'assigned', label: 'Assigned Customers', hideMobile: true, render: (coupon) => {
                  const names = coupon.assignedCustomers.map((customer) => customer.name);
                  return coupon.targetAudience === 'selected'
                    ? (names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(', ') || 'Selected customers')
                    : '—';
                } },
                { key: 'usage', label: 'Usage Count', render: (coupon) => `${coupon.usageCount}${coupon.maxTotalUses == null ? ' / ∞' : ` / ${coupon.maxTotalUses}`}` },
                { key: 'expiry', label: 'Expiry Date', hideMobile: true, render: (coupon) => date(coupon.expiresAt) },
                { key: 'status', label: 'Status', render: (coupon) => <AccountStatus status={couponStatus(coupon, now)} /> },
                { key: 'actions', label: 'Actions', render: (coupon) => (
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="ghost" icon={coupon.active ? Pause : Play} aria-label={`${coupon.active ? 'Deactivate' : coupon.visibleToCustomers ? 'Activate' : 'Activate and show'} ${coupon.code}`} onClick={() => toggleCouponActive(coupon)}>{coupon.active ? 'Deactivate' : coupon.visibleToCustomers ? 'Activate' : 'Activate & show'}</Button>
                    <Button size="sm" variant="ghost" icon={Eye} aria-label={`View ${coupon.code}`} onClick={() => setViewCoupon(coupon)} />
                    <Button size="sm" variant="ghost" icon={Pencil} aria-label={`Edit ${coupon.code}`} onClick={() => openEdit(coupon)} />
                    <Button size="sm" variant="danger" icon={Trash2} aria-label={`Delete ${coupon.code}`} onClick={() => removeCoupon(coupon)}>Delete</Button>
                  </div>
                ) },
              ]} empty="No coupons yet. Create a coupon to get started." />}
          </>
        )}
      </Card>

      <Modal open={modal} onClose={() => !saving && setModal(false)} title={form.id ? `Edit coupon ${form.code}` : 'Create coupon'} size="lg" footer={(
        <>
          <Button variant="outline" disabled={saving} onClick={() => setModal(false)}>Cancel</Button>
          <Button loading={saving} onClick={saveCoupon}>{form.id ? 'Save changes' : 'Create coupon'}</Button>
        </>
      )}>
        <form id="coupon-form" onSubmit={saveCoupon} className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Coupon Code"><Input required maxLength={50} value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '') })} placeholder="WELCOME25" /></Field>
            <Field label="Coupon Title"><Input required maxLength={200} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Welcome discount" /></Field>
            <Field label="Discount Type"><Select value={form.discountType} onChange={(event) => setForm({ ...form, discountType: event.target.value })}><option value="percent">Percentage</option><option value="flat">Fixed amount</option></Select></Field>
            <Field label={form.discountType === 'percent' ? 'Discount percentage' : 'Discount amount (₹)'}><Input type="number" min="0.01" max={form.discountType === 'percent' ? 100 : undefined} step="0.01" required value={form.value} onChange={(event) => setForm({ ...form, value: Number(event.target.value) })} /></Field>
            <Field label="Maximum discount (₹)" hint="Optional cap for percentage discounts"><Input type="number" min="0" step="0.01" value={form.maxDiscount} onChange={(event) => setForm({ ...form, maxDiscount: event.target.value })} placeholder="No cap" /></Field>
            <Field label="Minimum order value (₹)"><Input type="number" min="0" step="0.01" value={form.minOrder} onChange={(event) => setForm({ ...form, minOrder: Number(event.target.value) })} /></Field>
            <Field label="Maximum total usage" hint="Leave blank for unlimited"><Input type="number" min="1" step="1" value={form.maxTotalUses} onChange={(event) => setForm({ ...form, maxTotalUses: event.target.value })} placeholder="Unlimited" /></Field>
            <Field label="Maximum use per customer"><Input type="number" min="1" step="1" required value={form.maxUsesPerCustomer} onChange={(event) => setForm({ ...form, maxUsesPerCustomer: Number(event.target.value) })} /></Field>
            <Field label="Start date" hint={!form.id ? 'Past dates are unavailable' : undefined}><Input type="datetime-local" min={minCouponDate} value={form.startsAt} onChange={(event) => setForm({ ...form, startsAt: event.target.value })} /></Field>
            <Field label="Expiry date" hint={!form.id ? 'Must be today or after the start date' : undefined}><Input type="datetime-local" min={minExpiryDate} value={form.expiresAt} onChange={(event) => setForm({ ...form, expiresAt: event.target.value })} /></Field>
          </div>

          <div className="grid gap-4 rounded-2xl bg-orange-50/60 p-4 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3">
              <div><p className="text-sm font-bold">Show This Coupon to Customers?</p><p className="text-xs text-muted">Hidden coupons cannot be discovered or applied.</p></div>
              <Toggle checked={form.visibleToCustomers} onChange={(visibleToCustomers) => setForm({ ...form, visibleToCustomers })} label="Show this coupon to customers" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div><p className="text-sm font-bold">Coupon Status</p><p className="text-xs text-muted">Inactive coupons cannot be used.</p></div>
              <Toggle checked={form.active} onChange={(active) => setForm({ ...form, active })} label="Coupon active" />
            </div>
            <Field label="Who Can Use This Coupon?" className="sm:col-span-2">
              <Select value={form.targetAudience} onChange={(event) => setForm({ ...form, targetAudience: event.target.value })}>
                <option value="all">All Customers</option>
                <option value="selected">Selected Customers</option>
                <option value="new">New Customers Only</option>
                <option value="existing">Existing Customers Only</option>
              </Select>
            </Field>
          </div>

          {form.targetAudience === 'selected' && (
            <section className="space-y-3 rounded-2xl border border-violet-100 p-4">
              <div><h3 className="text-sm font-bold">Assign to customers</h3><p className="text-xs text-muted">Search by name, email or phone. Select one customer for a personal coupon, or several.</p></div>
              <Input icon={Search} value={customerSearch} onChange={(event) => setCustomerSearch(event.target.value)} placeholder="Search customers…" />
              <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border p-2">
                {customerResults.map((customer) => {
                  const selected = form.customerIds.includes(customer.id);
                  return (
                    <button key={customer.id} type="button" aria-pressed={selected} onClick={() => toggleCustomer(customer)} className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm ${selected ? 'bg-violet-50 text-violet-800' : 'hover:bg-gray-50'}`}>
                      <span className="min-w-0"><span className="block truncate font-semibold">{customer.name}</span><span className="block truncate text-xs text-muted">{customer.email} · {customer.phone || 'No phone'}</span></span>
                      <span className="text-xs font-bold">{selected ? 'Selected' : 'Add'}</span>
                    </button>
                  );
                })}
                {!customerResults.length && <p className="py-4 text-center text-xs text-muted">No customers found.</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                {form.assignedCustomers.map((customer) => (
                  <span key={customer.id} className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-800">
                    {customer.name}
                    <button type="button" aria-label={`Remove ${customer.name}`} onClick={() => toggleCustomer(customer)}><X size={13} /></button>
                  </span>
                ))}
                {!form.assignedCustomers.length && <span className="text-xs text-muted">No customers selected.</span>}
              </div>
            </section>
          )}

          <section className="space-y-3 rounded-2xl border border-orange-100 p-4">
            <div><h3 className="text-sm font-bold">Applicable restaurants</h3><p className="text-xs text-muted">Leave all unchecked to allow every active restaurant.</p></div>
            <div className="grid max-h-36 gap-2 overflow-y-auto sm:grid-cols-2">
              {couponOptions.restaurants.map((restaurant) => (
                <label key={restaurant.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.restaurantIds.includes(restaurant.id)} onChange={() => toggleArrayValue('restaurantIds', restaurant.id)} />
                  <span>{restaurant.name}</span>
                </label>
              ))}
              {!couponOptions.restaurants.length && <span className="text-xs text-muted">No active restaurants found.</span>}
            </div>
          </section>

          <section className="space-y-3 rounded-2xl border border-orange-100 p-4">
            <div><h3 className="text-sm font-bold">Applicable food categories or products</h3><p className="text-xs text-muted">If selected, the discount applies only to matching items. Leave both empty for the full order.</p></div>
            <Field label="Categories">
              <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto">
                {categories.map((category) => (
                  <label key={category} className="inline-flex items-center gap-1.5 rounded-full bg-gray-50 px-3 py-1.5 text-xs">
                    <input type="checkbox" checked={form.applicableCategories.includes(category)} onChange={() => toggleArrayValue('applicableCategories', category)} />
                    {category}
                  </label>
                ))}
                {!categories.length && <span className="text-xs text-muted">Select restaurants to view their categories.</span>}
              </div>
            </Field>
            <Field label="Products">
              <div className="grid max-h-40 gap-2 overflow-y-auto sm:grid-cols-2">
                {couponOptions.products.filter((product) => !form.restaurantIds.length || form.restaurantIds.includes(product.restaurantId)).map((product) => (
                  <label key={product.id} className="flex items-center gap-2 text-xs">
                    <input type="checkbox" checked={form.applicableProductIds.includes(product.id)} onChange={() => toggleArrayValue('applicableProductIds', product.id)} />
                    <span className="truncate">{product.name} <span className="text-muted">· {product.category}</span></span>
                  </label>
                ))}
                {!couponOptions.products.length && <span className="text-xs text-muted">No products found.</span>}
              </div>
            </Field>
          </section>
          {!optionsLoaded && <p className="text-xs text-muted" role="status">Loading restaurant and product options…</p>}
        </form>
      </Modal>

      <Modal open={!!viewCoupon} onClose={() => setViewCoupon(null)} title={viewCoupon ? `Coupon ${viewCoupon.code}` : 'Coupon details'} size="md">
        {viewCoupon && (
          <div className="space-y-3 text-sm">
            <p className="text-lg font-extrabold">{viewCoupon.title}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <p><span className="text-muted">Discount:</span> {viewCoupon.type === 'percent' ? `${viewCoupon.value}%` : inr(viewCoupon.value)}</p>
              <p><span className="text-muted">Visibility:</span> {viewCoupon.visibleToCustomers ? 'Visible' : 'Hidden'}</p>
              <p><span className="text-muted">Audience:</span> {audienceLabels[viewCoupon.targetAudience]}</p>
              <p><span className="text-muted">Usage:</span> {viewCoupon.usageCount}{viewCoupon.maxTotalUses == null ? ' / unlimited' : ` / ${viewCoupon.maxTotalUses}`}</p>
              <p><span className="text-muted">Per customer:</span> {viewCoupon.maxUsesPerCustomer}</p>
              <p><span className="text-muted">Minimum order:</span> {inr(viewCoupon.minOrder)}</p>
              <p><span className="text-muted">Start:</span> {date(viewCoupon.startsAt)}</p>
              <p><span className="text-muted">Expiry:</span> {date(viewCoupon.expiresAt)}</p>
              <p><span className="text-muted">Status:</span> {couponStatus(viewCoupon, now)}</p>
              <p><span className="text-muted">Restaurants:</span> {viewCoupon.restaurantIds.length ? viewCoupon.restaurantIds.map(rest).join(', ') : 'All active restaurants'}</p>
              <p className="sm:col-span-2"><span className="text-muted">Assigned customers:</span> {viewCoupon.targetAudience === 'selected' ? viewCoupon.assignedCustomers.map((customer) => `${customer.name} (${customer.email})`).join(', ') : '—'}</p>
              <p className="sm:col-span-2"><span className="text-muted">Categories:</span> {viewCoupon.applicableCategories.join(', ') || 'All categories'}</p>
              <p className="sm:col-span-2"><span className="text-muted">Products:</span> {viewCoupon.applicableProductIds.map((id) => couponOptions.products.find((product) => product.id === id)?.name || id).join(', ') || 'All products'}</p>
            </div>
            <div className="flex gap-2 border-t pt-3">
              <Button size="sm" icon={Pencil} onClick={() => { setViewCoupon(null); openEdit(viewCoupon); }}>Edit coupon</Button>
              <Button size="sm" variant="outline" onClick={() => toggleCouponActive(viewCoupon)}>{viewCoupon.active ? 'Deactivate' : viewCoupon.visibleToCustomers ? 'Activate' : 'Activate & show'}</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
