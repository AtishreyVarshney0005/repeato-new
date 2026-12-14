import { useState } from 'react';
import { Plus, Pencil, Trash2, Search, Flame, Upload, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, Field, Input, Modal, PageHeader, Select, Toggle, VegMark, cx } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { inr } from '../../lib/format.js';
import { unitPrice } from '../../lib/pricing.js';
import { useMyRestaurant } from './useMyRestaurant.js';

const EMOJIS = ['☕', '🧊', '🥛', '🍵', '🫖', '🍋', '🥤', '🍊', '🥑', '🥪', '🥐', '🍫', '🧁', '🍰', '🍕', '🍝', '🍛', '🍗', '🥘', '🫓', '🥞', '🍚', '🥗', '🍔', '🍟', '🍩', '🍮', '🍯'];
const blank = (rid) => ({ restaurantId: rid, name: '', category: '', price: '', emoji: '☕', image: '', desc: '', veg: true, available: true, bestseller: false });

async function optimizeFoodImage(file) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode();

    const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not process image');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.78);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export default function RMenu() {
  const { upsertMenuItem, deleteMenuItem } = useStore();
  const { restaurant: r, menu } = useMyRestaurant();
  const toast = useToast();
  const [edit, setEdit] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const categories = Array.from(new Set(menu.map((m) => m.category)));
  const shown = menu.filter((m) => (cat === 'All' || m.category === cat) && m.name.toLowerCase().includes(q.toLowerCase()));
  const errors = edit ? { name: !edit.name.trim(), category: !edit.category.trim(), price: !(Number(edit.price) > 0) } : {};

  const save = () => {
    if (Object.values(errors).some(Boolean)) return toast('Fill in name, category and a valid price', 'error');
    upsertMenuItem({ ...edit, price: Number(edit.price) });
    toast(edit.id ? 'Item updated' : 'Item added to menu');
    setEdit(null);
  };

  const uploadImage = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast('Choose an image file', 'error');
    if (file.size > 10 * 1024 * 1024) return toast('Image must be 10 MB or smaller', 'error');
    try {
      const image = await optimizeFoodImage(file);
      setEdit((current) => current ? { ...current, image } : current);
    } catch {
      toast('Could not load this image. Try another file.', 'error');
    }
  };

  return (
    <div>
      <PageHeader title="Menu" subtitle={`${menu.length} items · ${menu.filter((m) => !m.available).length} sold out`} actions={<Button icon={Plus} onClick={() => setEdit(blank(r.id))}>Add item</Button>} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input className="input pl-9" placeholder="Search items" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="flex gap-2 overflow-x-auto scrollbar-none">
          {['All', ...categories].map((c) => <button key={c} onClick={() => setCat(c)} className={cx('shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold', cat === c ? 'bg-ink text-white' : 'bg-white border text-gray-600')}>{c}</button>)}
        </div>
      </div>
      <p className="mb-3 text-xs text-muted">Online prices are calculated automatically with your {r.settings.online.priceMarkupPct}% online markup (change in Charges & GST).</p>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((m) => (
          <Card key={m.id} className={cx('flex gap-3 p-4', !m.available && 'opacity-60')}>
            {m.image
              ? <img src={m.image} alt={m.name} className="h-16 w-16 shrink-0 rounded-2xl object-cover" />
              : <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-canvas text-3xl">{m.emoji}</span>}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5"><VegMark veg={m.veg} /><span className="truncate font-semibold">{m.name}</span>{m.bestseller && <Flame size={14} className="text-brand-500" />}</div>
              <div className="text-xs text-muted">{m.category}</div>
              <div className="mt-1 text-sm"><b>{inr(m.price)}</b> <span className="text-xs text-muted">dine-in · {inr(unitPrice(m, r, 'delivery'))} online</span></div>
              <div className="mt-2 flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-semibold"><Toggle checked={m.available} onChange={(v) => { upsertMenuItem({ ...m, available: v }); toast(v ? `${m.name} is back in stock` : `${m.name} marked sold out`, 'info'); }} label="Available" />{m.available ? 'In stock' : 'Sold out'}</label>
                <div className="flex gap-1">
                  <button className="rounded-lg p-1.5 hover:bg-gray-100" onClick={() => setEdit({ ...m })} aria-label="Edit"><Pencil size={15} /></button>
                  <button className="rounded-lg p-1.5 hover:bg-red-50 hover:text-red-600" onClick={() => setConfirm(m)} aria-label="Delete"><Trash2 size={15} /></button>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit item' : 'New menu item'} size="lg"
        footer={<><Button variant="outline" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={save}>Save item</Button></>}>
        {edit && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Item name *" error={errors.name && edit.name !== '' ? 'Required' : null}><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="e.g. Cappuccino" /></Field>
            <Field label="Category *" hint="Pick existing or type a new one">
              <Input list="cats" value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })} placeholder="Coffee, Soft Drinks…" />
              <datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
            </Field>
            <Field label="Dine-in price (₹) *" hint={Number(edit.price) > 0 ? `Online price: ${inr(Math.round(Number(edit.price) * (1 + r.settings.online.priceMarkupPct / 100)))}` : 'Base price before GST'}>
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
        footer={<><Button variant="outline" onClick={() => setConfirm(null)}>Cancel</Button><Button variant="danger" onClick={() => { deleteMenuItem(confirm.id); toast('Item deleted'); setConfirm(null); }}>Delete</Button></>}>
        <p className="text-sm text-muted">“{confirm?.name}” will be removed from your menu permanently. Past orders keep their record. Tip: mark it <b>sold out</b> instead if it&apos;s only temporary.</p>
      </Modal>
    </div>
  );
}
