import { useRef, useState } from 'react';
import { Save, Upload, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { AccountStatus, Button, Card, Field, Input, PageHeader, Select, cx } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { Cover } from '../../components/RestaurantBits.jsx';
import { optimizeImage } from '../../lib/image.js';
import { useMyRestaurant } from './useMyRestaurant.js';

const COVERS = ['from-amber-200 via-orange-200 to-orange-400', 'from-red-200 via-orange-300 to-amber-400', 'from-lime-200 via-emerald-200 to-teal-300', 'from-rose-200 via-red-200 to-orange-300', 'from-pink-200 via-fuchsia-200 to-violet-300', 'from-sky-200 via-cyan-200 to-teal-300'];
const EMOJIS = ['☕', '🍛', '🍵', '🍕', '🥞', '🥤', '🍔', '🍜', '🍰', '🍽️'];

export default function RProfile() {
  const { updateRestaurant, updateRestaurantRemote } = useStore();
  const { restaurant: r } = useMyRestaurant();
  const toast = useToast();
  const fileInput = useRef(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [f, setF] = useState({ name: r.name, type: r.type, cuisine: r.cuisine, area: r.area, city: r.city, address: r.address, phone: r.phone, costForTwo: r.costForTwo, eta: r.eta, emoji: r.emoji, cover: r.cover, coverImage: r.settings.coverImage || '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const uploadCover = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast('Choose an image file', 'error');
    if (file.size > 10 * 1024 * 1024) return toast('Image must be 10 MB or smaller', 'error');
    setUploading(true);
    try {
      const coverImage = await optimizeImage(file);
      if (coverImage.length > 700000) return toast('Image is still too large after compression. Choose a smaller image.', 'error');
      setF((current) => ({ ...current, coverImage }));
    } catch {
      toast('Could not load this image. Try another file.', 'error');
    } finally {
      setUploading(false);
    }
  };
  const save = async () => {
    if (!f.name.trim() || !f.address.trim()) return toast('Name and address are required', 'error');
    setSaving(true);
    const { coverImage, ...profile } = f;
    const patch = {
      ...profile,
      costForTwo: Number(f.costForTwo),
      settings: { ...r.settings, coverImage },
    };
    const result = r.apiManaged
      ? await updateRestaurantRemote(r.id, patch, 'restaurant.profile.update')
      : (updateRestaurant(r.id, patch, 'restaurant.profile.update'), { ok: true });
    setSaving(false);
    if (result.error) return toast(result.error, 'error');
    toast('Restaurant profile saved');
  };

  return (
    <div>
      <PageHeader title="Restaurant profile" subtitle="How customers see you on Repeato" actions={<Button icon={Save} loading={saving} disabled={uploading} onClick={save}>Save</Button>} />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <Card className="p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Restaurant name"><Input value={f.name} onChange={set('name')} /></Field>
            <Field label="Type"><Select value={f.type} onChange={set('type')}><option>Cafe</option><option>Restaurant</option><option>Bakery</option><option>Cloud Kitchen</option></Select></Field>
            <Field label="Cuisines / tagline" className="sm:col-span-2"><Input value={f.cuisine} onChange={set('cuisine')} /></Field>
            <Field label="Full address" className="sm:col-span-2"><Input value={f.address} onChange={set('address')} /></Field>
            <Field label="Area"><Input value={f.area} onChange={set('area')} /></Field>
            <Field label="City"><Input value={f.city} onChange={set('city')} /></Field>
            <Field label="Contact phone"><Input value={f.phone} onChange={set('phone')} /></Field>
            <Field label="Cost for two (₹)"><Input type="number" value={f.costForTwo} onChange={set('costForTwo')} /></Field>
            <Field label="Avg. preparation time"><Input value={f.eta} onChange={set('eta')} /></Field>
            <div className="sm:col-span-2">
              <span className="label">Icon</span>
              <div className="flex flex-wrap gap-1.5">{EMOJIS.map((e) => <button key={e} onClick={() => setF({ ...f, emoji: e })} className={cx('grid h-10 w-10 place-items-center rounded-xl text-xl', f.emoji === e ? 'bg-brand-100 ring-2 ring-brand-500' : 'bg-canvas')}>{e}</button>)}</div>
            </div>
            <div className="sm:col-span-2">
              <span className="label">Cover colour</span>
              <div className="flex flex-wrap gap-2">{COVERS.map((c) => <button key={c} onClick={() => setF({ ...f, cover: c })} className={cx('h-10 w-16 rounded-xl bg-gradient-to-br', c, f.cover === c && 'ring-2 ring-brand-500 ring-offset-2')} aria-label="Cover colour" />)}</div>
            </div>
            <Field label="Restaurant photo" hint="Image up to 10 MB; compressed before saving" className="sm:col-span-2">
              <div className="flex flex-wrap items-center gap-3">
                {f.coverImage && <img src={f.coverImage} alt="Restaurant cover preview" className="h-20 w-28 rounded-xl object-cover" />}
                <Button type="button" variant="outline" icon={Upload} loading={uploading} onClick={() => fileInput.current?.click()}>
                  {f.coverImage ? 'Change photo' : 'Upload photo'}
                </Button>
                {f.coverImage && <Button type="button" variant="outline" icon={X} onClick={() => setF({ ...f, coverImage: '' })}>Remove</Button>}
                <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={uploadCover} />
              </div>
            </Field>
          </div>
        </Card>
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <Cover restaurant={f} className="h-28" />
            <div className="p-4"><div className="flex items-center justify-between"><b>{f.name}</b><AccountStatus status={r.status} /></div><p className="text-xs text-muted">{f.cuisine}</p><p className="text-xs text-muted">{f.area}, {f.city}</p></div>
          </Card>
        </div>
      </div>
    </div>
  );
}
