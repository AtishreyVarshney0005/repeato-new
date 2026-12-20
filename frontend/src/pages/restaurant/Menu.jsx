import { useState } from 'react';
import { Plus, Pencil, Trash2, Search, Flame, Upload, X, Tag, TrendingUp, Info } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, Field, Input, Modal, Select, Toggle, VegMark, cx } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { getRestaurantImage } from '../../components/RestaurantBits.jsx';
import { inr } from '../../lib/format.js';
import { optimizeImage } from '../../lib/image.js';
import { unitPrice } from '../../lib/pricing.js';
import { useMyRestaurant } from './useMyRestaurant.js';

const EMOJIS = ['☕', '🧊', '🥛', '🍵', '🫖', '🍋', '🥤', '🍊', '🥑', '🥪', '🥐', '🍫', '🧁', '🍰', '🍕', '🍝', '🍛', '🍗', '🥘', '🫓', '🥞', '🍚', '🥗', '🍔', '🍟', '🍩', '🍮', '🍯'];
const blank = (rid) => ({ restaurantId: rid, name: '', category: '', price: '', emoji: '☕', image: '', desc: '', veg: true, available: true, bestseller: false });

export default function RMenu() {
  const { upsertMenuItem, deleteMenuItem } = useStore();
  const { restaurant: r, menu } = useMyRestaurant();
  const toast = useToast();
  const [edit, setEdit] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const categories = Array.from(new Set(menu.map((m) => m.category)));
  const visibleCategories = categories.slice(0, 3);
  const moreCategories = categories.slice(3);
  const moreCategorySelected = moreCategories.includes(cat);
  const restaurantImage = getRestaurantImage(r);
  const shown = menu.filter((m) => (cat === 'All' || m.category === cat) && m.name.toLowerCase().includes(q.toLowerCase()));
  const errors = edit ? { name: !edit.name.trim(), category: !edit.category.trim(), price: !(Number(edit.price) > 0) } : {};

  const save = async () => {
    if (Object.values(errors).some(Boolean)) return toast('Fill in name, category and a valid price', 'error');
    setSaving(true);
    try {
      const result = await upsertMenuItem({ ...edit, price: Number(edit.price) });
      if (result.error) return toast(result.error, 'error');
      toast(edit.id ? 'Item updated' : 'Item added to menu');
      setEdit(null);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Unable to save this menu item.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const setAvailability = async (item, available) => {
    const result = await upsertMenuItem({ ...item, available });
    if (result.error) return toast(result.error, 'error');
    toast(available ? `${item.name} is back in stock` : `${item.name} marked sold out`, 'info');
  };

  const removeItem = async () => {
    if (!confirm) return;
    setDeleting(true);
    try {
      const result = await deleteMenuItem(confirm.id);
      if (result.error) return toast(result.error, 'error');
      toast('Item deleted');
      setConfirm(null);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Unable to delete this menu item.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const uploadImage = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast('Choose an image file', 'error');
    if (file.size > 10 * 1024 * 1024) return toast('Image must be 10 MB or smaller', 'error');
    try {
      const image = await optimizeImage(file);
      if (image.length > 700000) return toast('Compressed photo must be 700 KB or smaller.', 'error');
      setEdit((current) => current ? { ...current, image } : current);
    } catch {
      toast('Could not load this image. Try another file.', 'error');
    }
  };

  return (
    <div className="space-y-4 pb-6">
      <section
        className="relative isolate min-h-[164px] overflow-hidden rounded-[26px] border border-orange-100/80 bg-gradient-to-br from-[#fffaf6] via-[#fff0dc] to-[#ffd79f] px-5 py-5 shadow-[0_12px_34px_rgba(154,79,24,0.08)] sm:min-h-[190px] sm:px-7 sm:py-6"
        style={restaurantImage ? {
          backgroundImage: `linear-gradient(90deg, rgba(255,250,246,0.99) 0%, rgba(255,246,234,0.94) 40%, rgba(255,240,220,0.3) 100%), url("${restaurantImage}")`,
          backgroundPosition: 'center, right 38%',
          backgroundSize: 'cover, cover',
        } : undefined}
      >
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-20 h-56 w-56 rounded-full border-[22px] border-white/35" />
        <div className="relative z-10 flex min-h-[120px] items-center justify-between gap-4 sm:min-h-[138px]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-700/80">{r.name}</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#171513] sm:text-4xl">Menu</h1>
            <p className="mt-1.5 text-sm font-medium text-gray-700">
              {menu.length} {menu.length === 1 ? 'item' : 'items'} · {menu.filter((m) => !m.available).length} sold out
            </p>
          </div>
          <div className="hidden max-w-[48%] pr-4 text-right sm:block">
            <p className="font-serif text-2xl font-bold italic leading-tight text-[#38251a] lg:text-3xl">Delicious food</p>
            <p className="font-serif text-2xl font-bold italic leading-tight text-[#38251a] lg:text-3xl">Happy customers</p>
            <span aria-hidden="true" className="ml-auto mt-2 block h-1 w-24 rounded-full bg-orange-500" />
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-[22px] border border-orange-100/80 bg-white/90 p-3 shadow-[0_8px_24px_rgba(74,49,28,0.06)] backdrop-blur lg:flex-row lg:items-center">
        <div className="min-w-0 flex-1">
          <Input
            icon={Search}
            className="!h-12 !rounded-full !border-transparent !bg-orange-50/55 !shadow-none focus:!border-orange-200 focus:!ring-orange-100"
            placeholder="Search items..."
            aria-label="Search menu items"
            value={q}
            onChange={(event) => setQ(event.target.value)}
          />
        </div>
        <div className="flex min-w-0 items-center gap-2 overflow-x-auto scrollbar-none">
          {['All', ...visibleCategories].map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setCat(category)}
              className={cx(
                'shrink-0 rounded-full px-4 py-2.5 text-xs font-bold transition',
                cat === category ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm' : 'bg-orange-50/80 text-gray-700 hover:bg-orange-100',
              )}
            >
              {category}
            </button>
          ))}
          {moreCategories.length > 0 && (
            <Select
              aria-label="More menu categories"
              value={moreCategorySelected ? cat : ''}
              onChange={(event) => setCat(event.target.value || 'All')}
              className="!h-10 !min-w-[94px] !rounded-full !border-transparent !bg-orange-50/80 !py-2 !pl-4 !text-xs !font-bold !text-gray-700"
            >
              <option value="">More</option>
              {moreCategories.map((category) => <option key={category} value={category}>{category}</option>)}
            </Select>
          )}
        </div>
        <Button icon={Plus} onClick={() => setEdit(blank(r.id))} className="!h-12 shrink-0 !rounded-full !px-6">
          Add item
        </Button>
      </section>

      <div className="flex items-center gap-3 rounded-[18px] border border-orange-200/80 bg-gradient-to-r from-orange-100/90 via-amber-50 to-orange-50 px-4 py-3.5 text-sm text-gray-800">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/80 text-orange-600 shadow-sm"><TrendingUp size={21} /></span>
        <p className="flex-1"><b>Takeaway pricing</b> is calculated automatically with your {r.settings.online.priceMarkupPct}% markup. Change this in Charges &amp; GST.</p>
        <span title="The takeaway price is based on your base menu price and the configured markup." className="shrink-0 text-gray-600"><Info size={18} /></span>
      </div>

      <div className="space-y-3">
        {shown.map((m) => (
          <Card key={m.id} className={cx('overflow-hidden rounded-[24px] border border-orange-100/80 p-3 shadow-[0_10px_28px_rgba(74,49,28,0.06)] sm:p-4', !m.available && 'opacity-70')}>
            <div className="grid gap-4 sm:grid-cols-[168px_minmax(0,1fr)] lg:grid-cols-[196px_minmax(0,1fr)_auto]">
              <div className="relative h-40 overflow-hidden rounded-[19px] bg-gradient-to-br from-orange-100 to-amber-50 sm:h-[156px] lg:h-full lg:min-h-[156px]">
                {m.image
                  ? <img src={m.image} alt={m.name} className="h-full w-full object-cover" />
                  : <span className="grid h-full place-items-center text-5xl" aria-hidden="true">{m.emoji}</span>}
                <span className={cx(
                  'absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold shadow-sm',
                  m.available ? 'bg-emerald-100/95 text-emerald-800' : 'bg-gray-100/95 text-gray-700',
                )}>
                  <span className={cx('h-2 w-2 rounded-full', m.available ? 'bg-emerald-500' : 'bg-gray-400')} />
                  {m.available ? 'Live' : 'Sold out'}
                </span>
              </div>

              <div className="flex min-w-0 flex-col justify-center">
                <div className="flex items-center gap-2">
                  <VegMark veg={m.veg} />
                  <h2 className="truncate text-xl font-extrabold tracking-tight text-[#171513] sm:text-2xl">{m.name}</h2>
                  {m.bestseller && <Flame size={18} className="shrink-0 text-orange-500" aria-label="Bestseller" />}
                </div>
                <div className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-gray-600"><Tag size={15} className="text-gray-400" />{m.category}</div>
                {m.desc && <p className="mt-1 line-clamp-1 text-sm text-gray-500">{m.desc}</p>}
                <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-2xl font-extrabold tracking-tight text-[#171513]">{inr(m.price)}</span>
                  <span className="text-sm text-gray-500">Base · {inr(unitPrice(m, r, 'takeaway'))} takeaway</span>
                </div>
                <label className="mt-3 inline-flex w-fit items-center gap-2.5 text-sm font-semibold text-gray-700">
                  <Toggle checked={m.available} onChange={(value) => setAvailability(m, value)} label={`Mark ${m.name} ${m.available ? 'sold out' : 'in stock'}`} />
                  {m.available ? 'In stock' : 'Sold out'}
                </label>
              </div>

              <div className="flex items-center gap-2 border-t border-orange-100 pt-3 sm:col-span-2 lg:col-span-1 lg:items-start lg:border-0 lg:pt-1">
                <Button variant="outline" size="sm" icon={Pencil} onClick={() => setEdit({ ...m })} className="!h-10 !rounded-full !px-4">Edit</Button>
                <Button variant="outline" size="sm" icon={Trash2} onClick={() => setConfirm(m)} className="!h-10 !rounded-full !px-4 hover:!border-red-200 hover:!bg-red-50 hover:!text-red-600">Delete</Button>
              </div>
            </div>
          </Card>
        ))}
        {!shown.length && (
          <Card className="flex min-h-[190px] flex-col items-center justify-center rounded-[24px] bg-white/90 p-6 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-50 text-brand-500"><Search size={22} /></span>
            <h2 className="mt-3 font-bold text-[#171513]">{menu.length ? 'No matching menu items' : 'Your menu is empty'}</h2>
            <p className="mt-1 text-sm text-gray-500">{menu.length ? 'Try another search or category.' : 'Add your first item to start building your menu.'}</p>
            {!menu.length && <Button icon={Plus} size="sm" onClick={() => setEdit(blank(r.id))} className="mt-4 !rounded-full">Add your first item</Button>}
          </Card>
        )}
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit item' : 'New menu item'} size="lg"
        footer={<><Button variant="outline" disabled={saving} onClick={() => setEdit(null)}>Cancel</Button><Button loading={saving} onClick={save}>Save item</Button></>}>
        {edit && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Item name *" error={errors.name && edit.name !== '' ? 'Required' : null}><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="e.g. Cappuccino" /></Field>
            <Field label="Category *" hint="Pick existing or type a new one">
              <Input list="cats" value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })} placeholder="Coffee, Soft Drinks…" />
              <datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
            </Field>
            <Field label="Base menu price (₹) *" hint={Number(edit.price) > 0 ? `Takeaway price: ${inr(Math.round(Number(edit.price) * (1 + r.settings.online.priceMarkupPct / 100)))}` : 'Base price before GST'}>
              <Input type="number" min="1" value={edit.price} onChange={(e) => setEdit({ ...edit, price: e.target.value })} />
            </Field>
            <Field label="Food type"><Select value={edit.veg ? 'veg' : 'nonveg'} onChange={(e) => setEdit({ ...edit, veg: e.target.value === 'veg' })}><option value="veg">Veg</option><option value="nonveg">Non-veg</option></Select></Field>
            <Field label="Description" className="sm:col-span-2"><textarea className="input min-h-[70px]" value={edit.desc} onChange={(e) => setEdit({ ...edit, desc: e.target.value })} /></Field>
            <div className="sm:col-span-2">
              <span className="label">Food photo</span>
              <p className="mb-2 text-xs text-muted">Optional · image files up to 10 MB; compressed when saved</p>
              <div className="flex items-center gap-3">
                {edit.image
                  ? <img src={edit.image} alt="Food preview" className="h-20 w-20 rounded-xl object-cover" />
                  : <div className="grid h-20 w-20 place-items-center rounded-xl bg-canvas text-3xl">{edit.emoji}</div>}
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-ink hover:bg-gray-50">
                    <Upload size={16} /> {edit.image ? 'Change photo' : 'Upload photo'}
                    <input type="file" accept="image/*" className="sr-only" onChange={uploadImage} />
                  </label>
                  {edit.image && <Button type="button" variant="outline" icon={X} onClick={() => setEdit({ ...edit, image: '' })}>Remove</Button>}
                </div>
              </div>
            </div>
            <div className="sm:col-span-2">
              <span className="label">Icon</span>
              <div className="flex flex-wrap gap-1.5">{EMOJIS.map((em) => <button key={em} type="button" onClick={() => setEdit({ ...edit, emoji: em })} className={cx('grid h-10 w-10 place-items-center rounded-xl text-xl', edit.emoji === em ? 'bg-brand-100 ring-2 ring-brand-500' : 'bg-canvas')}>{em}</button>)}</div>
            </div>
            <label className="flex items-center gap-3 text-sm"><Toggle checked={edit.available} onChange={(v) => setEdit({ ...edit, available: v })} label="Available" /> Available now</label>
            <label className="flex items-center gap-3 text-sm"><Toggle checked={edit.bestseller} onChange={(v) => setEdit({ ...edit, bestseller: v })} label="Bestseller" /> Mark as bestseller</label>
          </div>
        )}
      </Modal>

      <Modal open={!!confirm} onClose={() => setConfirm(null)} title="Delete item?" size="sm"
        footer={<><Button variant="outline" disabled={deleting} onClick={() => setConfirm(null)}>Cancel</Button><Button variant="danger" loading={deleting} onClick={removeItem}>Delete</Button></>}>
        <p className="text-sm text-muted">“{confirm?.name}” will be removed from your menu permanently. Past orders keep their record. Tip: mark it <b>sold out</b> instead if it&apos;s only temporary.</p>
      </Modal>
    </div>
  );
}
