import { useRef, useState } from 'react';
import { Save, Upload, X, MapPin, Phone, Clock3, Store, ShieldCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { AccountStatus, Button, Card, Field, Input, Select, cx } from '../../components/ui/index.jsx';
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
  const [isDragging, setIsDragging] = useState(false);
  const [f, setF] = useState({ name: r.name, type: r.type, cuisine: r.cuisine, area: r.area, city: r.city, address: r.address, phone: r.phone, costForTwo: r.costForTwo, eta: r.eta, emoji: r.emoji, cover: r.cover, coverImage: r.settings.coverImage || '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const restaurantImage = f.coverImage || r.settings.coverImage || '';
  const persistCoverImage = async (coverImage, successMessage) => {
    const patch = { settings: { coverImage } };
    const result = r.apiManaged
      ? await updateRestaurantRemote(r.id, patch, 'restaurant.cover_image.update')
      : (updateRestaurant(r.id, patch, 'restaurant.cover_image.update'), { ok: true });
    if (result.error) {
      toast(result.error, 'error');
      return false;
    }
    setF((current) => ({ ...current, coverImage }));
    toast(successMessage);
    return true;
  };
  const uploadCover = async (file) => {
    if (!file) return;
    const supportedMimeType = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type.toLowerCase());
    const supportedExtension = /\.(jpe?g|png|webp)$/i.test(file.name);
    if (!supportedMimeType && !supportedExtension) return toast('Choose a JPG, JPEG, PNG, or WebP image', 'error');
    if (file.size > 10 * 1024 * 1024) return toast('Image must be 10 MB or smaller', 'error');
    setUploading(true);
    try {
      const coverImage = await optimizeImage(file);
      if (coverImage.length > 700000) return toast('Image is still too large after compression. Choose a smaller image.', 'error');
      await persistCoverImage(coverImage, 'Cover photo updated and visible to customers');
    } catch {
      toast('Could not process this image. Choose a valid JPG, JPEG, PNG, or WebP file.', 'error');
    } finally {
      setUploading(false);
    }
  };
  const removeCover = async () => {
    if (!f.coverImage || uploading) return;
    setUploading(true);
    try {
      await persistCoverImage('', 'Cover photo removed. Customer cards now use the default image.');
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
    <div className="space-y-5 pb-6">
      <section
        className="relative isolate min-h-[170px] overflow-hidden rounded-[26px] border border-orange-100/80 bg-gradient-to-br from-[#fffaf6] via-[#fff0dc] to-[#ffd79f] px-5 py-5 shadow-[0_12px_34px_rgba(154,79,24,0.08)] sm:min-h-[190px] sm:px-7 sm:py-6"
        style={restaurantImage ? {
          backgroundImage: `linear-gradient(90deg, rgba(255,250,246,0.99) 0%, rgba(255,246,234,0.92) 42%, rgba(255,240,220,0.3) 100%), url("${restaurantImage}")`,
          backgroundPosition: 'center, right 38%',
          backgroundSize: 'cover, cover',
        } : undefined}
      >
        <div aria-hidden="true" className="pointer-events-none absolute -right-7 -top-20 h-56 w-56 rounded-full border-[22px] border-white/35" />
        <div className="relative z-10 flex min-h-[126px] flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-700/80">{r.name}</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#171513] sm:text-3xl">Restaurant Profile</h1>
            <p className="mt-1 text-sm text-gray-700">Manage your restaurant details and customer-facing cover photo.</p>
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-xs font-semibold text-gray-700">
              <span className={cx('h-2 w-2 rounded-full', r.status === 'active' ? 'bg-emerald-500' : 'bg-amber-500')} />
              <span className="capitalize">{r.status}</span>
            </div>
          </div>
          <Button icon={Save} loading={saving} disabled={uploading} onClick={save} className="self-start !h-12 !rounded-full !px-6 sm:self-center">Save changes</Button>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,.65fr)]">
        <Card className="rounded-[24px] border border-orange-100/80 bg-white/95 p-4 shadow-[0_10px_28px_rgba(74,49,28,0.06)] sm:p-6">
          <div className="mb-5">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-600">Restaurant details</p>
            <h2 className="mt-1 text-lg font-extrabold text-[#171513]">Profile information</h2>
            <p className="mt-0.5 text-xs text-gray-500">Keep these details current so customers know what to expect.</p>
          </div>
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
            <Field label="Restaurant cover photo" hint="JPG, JPEG, PNG, or WebP · up to 10 MB · saved automatically" className="sm:col-span-2">
              <div className="grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(240px,.7fr)]">
                <div>
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label="Upload or replace restaurant cover photo"
                    aria-busy={uploading}
                    onClick={() => !uploading && fileInput.current?.click()}
                    onKeyDown={(event) => {
                      if ((event.key === 'Enter' || event.key === ' ') && !uploading) {
                        event.preventDefault();
                        fileInput.current?.click();
                      }
                    }}
                    onDragOver={(event) => {
                      event.preventDefault();
                      if (!uploading) setIsDragging(true);
                    }}
                    onDragLeave={(event) => {
                      if (!event.currentTarget.contains(event.relatedTarget)) setIsDragging(false);
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      setIsDragging(false);
                      if (!uploading) uploadCover(event.dataTransfer.files?.[0]);
                    }}
                    className={cx(
                      'relative flex min-h-44 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed p-4 text-center transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-100',
                      isDragging ? 'border-brand-500 bg-orange-50' : 'border-orange-200 bg-gradient-to-br from-orange-50/80 via-white to-amber-50/80 hover:border-orange-400',
                      uploading && 'cursor-wait opacity-75',
                    )}
                  >
                    {f.coverImage && <img src={f.coverImage} alt="" className="absolute inset-0 h-full w-full object-cover" />}
                    {f.coverImage && <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-black/20" />}
                    <span className={cx('relative grid h-12 w-12 place-items-center rounded-2xl shadow-sm', f.coverImage ? 'bg-white/90 text-brand-600' : 'bg-orange-100 text-brand-600')}>
                      <Upload size={21} />
                    </span>
                    <span className={cx('relative mt-3 text-sm font-bold', f.coverImage ? 'text-white' : 'text-gray-800')}>
                      {uploading ? 'Saving your photo…' : f.coverImage ? 'Drop a new photo to replace this cover' : 'Drag and drop your restaurant photo'}
                    </span>
                    <span className={cx('relative mt-1 text-xs', f.coverImage ? 'text-white/85' : 'text-gray-500')}>
                      {uploading ? 'Please keep this page open' : 'or click to browse JPG, PNG, or WebP'}
                    </span>
                  </div>
                  <input
                    ref={fileInput}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = '';
                      uploadCover(file);
                    }}
                  />
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Button type="button" variant="outline" icon={Upload} loading={uploading} disabled={uploading} onClick={() => fileInput.current?.click()}>
                      {f.coverImage ? 'Change photo' : 'Choose photo'}
                    </Button>
                    {f.coverImage && <Button type="button" variant="outline" icon={X} disabled={uploading} onClick={removeCover}>Remove photo</Button>}
                  </div>
                </div>
                <Card className="overflow-hidden border border-orange-100/80 bg-white/95">
                  <div className="relative">
                    <Cover restaurant={{ ...f, settings: { ...r.settings, coverImage: f.coverImage } }} className="h-36 w-full" />
                    <span className="absolute bottom-2 left-2 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-semibold text-white">Customer card preview</span>
                  </div>
                  <div className="p-3.5">
                    <div className="truncate text-sm font-bold">{f.name}</div>
                    <div className="mt-0.5 truncate text-xs text-muted">{f.cuisine || 'Restaurant cuisine'}</div>
                    <p className="mt-2 text-[11px] leading-relaxed text-gray-500">Your saved cover appears on customer restaurant cards and Explore.</p>
                  </div>
                </Card>
              </div>
            </Field>
          </div>
        </Card>
        <div className="space-y-4">
          <Card className="overflow-hidden rounded-[24px] border border-orange-100/80 bg-white/95 shadow-[0_10px_28px_rgba(74,49,28,0.06)]">
            <div className="relative">
              <Cover restaurant={{ ...f, settings: { ...r.settings, coverImage: f.coverImage } }} className="h-44 w-full" />
              <span className="absolute bottom-3 left-3 rounded-full bg-black/65 px-3 py-1.5 text-[11px] font-semibold text-white">Customer-facing preview</span>
            </div>
            <div className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-base font-extrabold text-[#171513]">{f.name}</div>
                  <p className="mt-0.5 truncate text-xs text-gray-500">{f.cuisine || 'Restaurant cuisine'}</p>
                </div>
                <AccountStatus status={r.status} />
              </div>
              <div className="mt-4 space-y-2 border-t border-orange-100 pt-3 text-xs text-gray-600">
                <div className="flex items-center gap-2"><MapPin size={14} className="shrink-0 text-orange-500" /><span className="truncate">{f.area}, {f.city}</span></div>
                <div className="flex items-center gap-2"><Phone size={14} className="shrink-0 text-orange-500" /><span>{f.phone || 'Add a contact number'}</span></div>
                <div className="flex items-center gap-2"><Clock3 size={14} className="shrink-0 text-orange-500" /><span>Average prep time: {f.eta || 'Not set'}</span></div>
              </div>
            </div>
          </Card>
          <Card className="rounded-[22px] border border-orange-100/80 bg-gradient-to-br from-orange-50 via-white to-amber-50 p-4">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-orange-600 shadow-sm"><ShieldCheck size={19} /></span>
              <div><div className="text-sm font-bold text-[#171513]">Profile visibility</div><div className="text-xs text-gray-500">Your saved details appear to customers.</div></div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-orange-100 pt-3 text-xs">
              <span className="flex items-center gap-2 text-gray-600"><Store size={14} className="text-orange-500" />Restaurant status</span>
              <AccountStatus status={r.status} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
