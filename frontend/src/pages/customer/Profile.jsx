import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Home, Compass, ShoppingBag, Gift, User, Mail, Phone, MapPin, LogOut, Plus, Trash2, Store, Bell, ChevronRight, Wallet, ShoppingCart, ArrowRight, Camera, Check, Headphones, CalendarDays } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Avatar, Button, Card, Field, Input, Modal, Toggle, Logo } from '../../components/ui/index.jsx';
import { Cover } from '../../components/RestaurantBits.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { date, inr } from '../../lib/format.js';
import grillImage from '../../../assets/story-grill.webp';
import saladImage from '../../../assets/story-salad.webp';

const profileNav = [
  { to: '/app', label: 'Home', icon: Home },
  { to: '/app/explore', label: 'Explore', icon: Compass },
  { to: '/app/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/app/rewards', label: 'Rewards', icon: Gift },
  { to: '/app/profile', label: 'Profile', icon: User },
];
export default function Profile() {
  const { currentUser, updateUser, updateProfile, saveAddress, deleteAddress, logout, db, cart } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ name: currentUser.name, email: currentUser.email, phone: currentUser.phone });
  const [addr, setAddr] = useState(null);
  const [addrError, setAddrError] = useState('');
  const [savingAddress, setSavingAddress] = useState(false);
  const mine = db.restaurants.filter((r) => currentUser.myRestaurants?.includes(r.id));
  const cartCount = Object.values(cart.items).reduce((total, qty) => total + qty, 0);
  const unread = db.notifications.filter((notification) => notification.userId === currentUser.id && !notification.read).length;

  const save = async (e) => {
    e.preventDefault();
    const result = await updateProfile(form);
    if (result.error) return toast(result.error, 'error');
    setForm({ name: result.user.name, email: result.user.email, phone: result.user.phone });
    toast('Profile updated');
  };
  const saveAddr = async () => {
    if (!addr || savingAddress) return;
    const label = addr.label.trim();
    const line = addr.line.trim();
    if (!label) return setAddrError('Please enter a label, such as Home or Work.');
    if (label.length > 60) return setAddrError('Address labels must be 60 characters or fewer.');
    if (line.length < 4) return setAddrError('Please enter a full address (at least 4 characters).');
    if (line.length > 500) return setAddrError('Addresses must be 500 characters or fewer.');

    setAddrError('');
    setSavingAddress(true);
    const result = await saveAddress({ ...addr, label, line });
    setSavingAddress(false);
    if (result.error) {
      setAddrError(result.error);
      toast(result.error, 'error');
      return;
    }
    setAddr(null);
    toast(addr.id ? 'Address updated' : 'Address saved');
  };
  return (
    <div className="relative isolate min-h-screen overflow-hidden pb-5">
      <div aria-hidden="true" className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-orange-200/30 blur-3xl" />
      <div className="relative mx-auto grid w-full gap-4 py-3 md:grid-cols-[160px_minmax(0,1fr)] lg:grid-cols-[200px_minmax(0,1fr)]">
        <aside className="hidden md:block">
          <div className="sticky top-4 flex max-h-[calc(100vh-2rem)] flex-col gap-4">
            <Link to="/app" className="flex items-center rounded-2xl bg-white/80 px-3 py-3 shadow-sm">
              <div><Logo size="sm" /><span className="ml-9 mt-0.5 block text-[9px] font-semibold text-gray-500">Eat · Enjoy · Repeat</span></div>
            </Link>
            <nav className="space-y-1.5">
              {profileNav.map(({ to, label, icon: Icon }) => {
                const active = to === '/app/profile';
                return (
                  <Link key={to} to={to} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${active ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/20' : 'text-gray-600 hover:bg-white/80'}`}>
                    <Icon size={19} />{label}
                  </Link>
                );
              })}
            </nav>
            <Link to="/app/explore" className="group relative mt-1 min-h-[160px] overflow-hidden rounded-2xl bg-gradient-to-br from-orange-100 to-amber-50 p-3 shadow-sm">
              <img src={grillImage} alt="" className="absolute inset-x-0 top-0 h-[76px] w-full object-cover opacity-80 mix-blend-multiply" />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-transparent via-[#fff2df]/70 to-[#fff2df]" />
              <div className="relative z-10 pt-[72px]">
                <p className="text-sm font-extrabold leading-tight text-[#432518]">Good Food<br />Good Mood <span className="text-brand-500">♡</span></p>
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-bold text-brand-700">Explore Now <ArrowRight size={13} /></span>
              </div>
            </Link>
            <Link to="/app/notifications" className="mt-auto flex items-center gap-2 rounded-xl bg-white/80 p-3 text-gray-700 shadow-sm transition hover:bg-white">
              <Headphones size={20} className="shrink-0 text-gray-500" />
              <span className="min-w-0 flex-1"><b className="block text-xs">Need help?</b><span className="text-[10px] text-gray-500">View your updates</span></span>
              <ChevronRight size={15} />
            </Link>
          </div>
        </aside>

        <div className="min-w-0 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Link to="/app" className="md:hidden"><Logo size="sm" /></Link>
            <div className="ml-auto flex items-center gap-1.5 rounded-full border border-white/90 bg-white/85 p-1.5 shadow-sm sm:gap-2 sm:px-2">
              <Link to="/app/rewards" className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-2.5 py-2 text-xs font-bold text-brand-700 sm:px-3"><Wallet size={16} /><span className="hidden sm:inline">{inr(currentUser.wallet)}</span></Link>
              <Link to="/app/notifications" aria-label="Notifications" className="relative grid h-9 w-9 place-items-center rounded-full hover:bg-orange-50"><Bell size={19} />{unread > 0 && <span className="absolute right-0 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{unread}</span>}</Link>
              <Link to="/app/cart" aria-label="Cart" className="relative grid h-9 w-9 place-items-center rounded-full border border-orange-100 bg-orange-50 text-brand-600"><ShoppingCart size={19} />{cartCount > 0 && <span className="absolute right-0 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{cartCount}</span>}</Link>
              <Link to="/app/profile" aria-label="Profile" className="flex items-center gap-2 rounded-full p-0.5 pr-1 sm:pr-2">
                <Avatar name={currentUser.name} size={32} />
                <span className="hidden text-sm font-semibold sm:inline">{currentUser.name.split(' ')[0]}</span>
                <ChevronRight size={15} className="hidden rotate-90 sm:block" />
              </Link>
            </div>
          </div>

          <section className="relative isolate min-h-[145px] overflow-hidden rounded-[24px] border border-orange-100 bg-gradient-to-r from-[#fff0df] via-[#ffe3c3] to-[#ffd6aa] shadow-sm sm:min-h-[150px]">
            <img src={grillImage} alt="" aria-hidden="true" className="absolute inset-y-0 right-0 h-full w-[45%] object-cover object-center opacity-80 mix-blend-multiply sm:w-[38%]" />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#ffe9d0] via-[#ffe9d0]/90 to-transparent" />
            <div className="relative z-10 flex min-h-[145px] items-center gap-4 px-4 py-4 sm:min-h-[150px] sm:px-7">
              <div className="relative shrink-0">
                <Avatar name={currentUser.name} size={68} />
                <span aria-hidden="true" className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-orange-50 text-brand-600 shadow-sm"><Camera size={14} /></span>
              </div>
              <div className="min-w-0">
                <h1 className="flex flex-wrap items-center gap-2 text-xl font-extrabold text-[#171513] sm:text-2xl">{currentUser.name}<span className="grid h-5 w-5 place-items-center rounded-full bg-orange-500 text-white"><Check size={13} strokeWidth={3} /></span></h1>
                <p className="mt-1 flex items-center gap-2 truncate text-xs text-gray-700 sm:text-sm"><Mail size={14} />{currentUser.email}</p>
                <p className="mt-1 flex items-center gap-2 text-xs text-gray-700 sm:text-sm"><CalendarDays size={14} />Member since {date(currentUser.joinedAt)}</p>
              </div>
              <p className="relative z-10 ml-auto hidden shrink-0 font-serif text-2xl font-semibold italic leading-tight text-[#432518] xl:block">Eat · Enjoy · Repeat <span className="text-orange-500">♡</span></p>
            </div>
          </section>

          <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <div className="space-y-3">
              <Card className="rounded-[22px] border border-white/90 bg-white/85 p-4 shadow-sm sm:p-5">
                <h2 className="mb-4 flex items-center gap-2 font-extrabold text-[#171513]"><User size={19} className="text-orange-500" />Personal details</h2>
                <form onSubmit={save} className="space-y-2.5">
                  <div className="grid items-center gap-1.5 sm:grid-cols-[100px_minmax(0,1fr)] sm:gap-3">
                    <label htmlFor="profile-name" className="text-xs font-bold text-gray-700">Full name</label>
                    <Input id="profile-name" icon={User} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    <label htmlFor="profile-phone" className="text-xs font-bold text-gray-700">Mobile</label>
                    <Input id="profile-phone" icon={Phone} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                    <label htmlFor="profile-email" className="text-xs font-bold text-gray-700">Email</label>
                    <Input id="profile-email" icon={Mail} type="email" value={form.email} readOnly />
                  </div>
                  <Button type="submit" variant="outline" icon={Check} className="border-orange-300 text-orange-600 hover:bg-orange-50">Save changes</Button>
                </form>
              </Card>

              <Card className="rounded-[22px] border border-white/90 bg-white/85 p-4 shadow-sm sm:p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="flex items-center gap-2 font-extrabold text-[#171513]"><MapPin size={19} className="text-orange-500" />Saved addresses</h2>
                  <Button size="sm" variant="soft" icon={Plus} onClick={() => { setAddrError(''); setAddr({ label: '', line: '' }); }}>Add</Button>
                </div>
                <div className="space-y-2">
                  {(currentUser.addresses || []).map((a) => (
                    <div key={a.id} className="flex items-start gap-3 rounded-xl bg-[#fff9f3] p-3 text-sm">
                      <MapPin size={16} className="mt-0.5 text-brand-500" />
                      <button className="flex-1 text-left" onClick={() => { setAddrError(''); setAddr(a); }}><b>{a.label}</b><div className="text-muted">{a.line}</div></button>
                      <button aria-label="Delete address" onClick={async () => { const result = await deleteAddress(a.id); if (result.error) toast(result.error, 'error'); else toast('Address deleted'); }}><Trash2 size={16} className="text-gray-400 hover:text-red-600" /></button>
                    </div>
                  ))}
                  {!currentUser.addresses?.length && <p className="text-sm text-muted">No addresses yet.</p>}
                </div>
              </Card>
            </div>

            <div className="space-y-3">
              <Card className="rounded-[22px] border border-white/90 bg-white/85 p-4 shadow-sm sm:p-5">
                <h2 className="mb-3 flex items-center gap-2 font-extrabold text-[#171513]"><Bell size={19} className="text-orange-500" />Notifications</h2>
                <div className="flex items-center gap-3 rounded-2xl bg-[#fff9f3] p-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-100 text-brand-600"><Gift size={20} /></span>
                  <div className="min-w-0 flex-1 text-sm"><b>Offer notifications</b><div className="text-xs text-muted">Rewards, stamp reminders &amp; personal offers</div></div>
                  <Toggle checked={currentUser.notify !== false} onChange={(value) => updateUser(currentUser.id, { notify: value })} label="Notifications" />
                </div>
              </Card>

              <Card className="rounded-[22px] border border-white/90 bg-white/85 p-4 shadow-sm sm:p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-extrabold text-[#171513]"><Store size={19} className="text-orange-500" />My cafes &amp; restaurants</h2>
                  <Link to="/app/select-cafes" className="shrink-0 text-sm font-semibold text-brand-600">Manage <ArrowRight size={14} className="inline" /></Link>
                </div>
                <div className="space-y-2">
                  {mine.map((restaurant) => {
                    return (
                      <Link key={restaurant.id} to={`/app/r/${restaurant.id}`} className="flex items-center gap-3 rounded-2xl bg-[#fff9f3] p-2.5 transition hover:bg-orange-50">
                        <span className="grid h-14 w-[74px] shrink-0 place-items-center overflow-hidden rounded-xl bg-orange-100">
                          <span className="h-full w-full"><Cover restaurant={restaurant} className="h-full w-full text-2xl" /></span>
                        </span>
                        <span className="min-w-0 flex-1"><b className="block truncate text-sm">{restaurant.name}</b><span className="text-xs text-muted">Your favourite restaurant</span></span>
                        <ChevronRight size={17} className="shrink-0 text-brand-500" />
                      </Link>
                    );
                  })}
                  {!mine.length && <p className="text-sm text-muted">No cafes selected yet.</p>}
                </div>
              </Card>

              <Link to="/signup?role=restaurant" className="group relative flex min-h-[110px] items-center overflow-hidden rounded-[22px] border border-white/90 bg-gradient-to-r from-white/95 via-white/85 to-orange-100/70 p-4 shadow-sm sm:p-5">
                <img src={saladImage} alt="" aria-hidden="true" className="absolute inset-y-0 right-0 h-full w-[36%] object-cover opacity-50 mix-blend-multiply" />
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-white via-white/90 to-transparent" />
                <div className="relative z-10 flex max-w-[75%] items-start gap-3">
                  <Store size={22} className="mt-0.5 shrink-0 text-orange-500" />
                  <div><h2 className="font-extrabold text-[#171513]">Own a cafe? Partner with Repeato</h2><p className="mt-1 text-xs text-gray-600 sm:text-sm">Grow your business and reach more food lovers.</p><span className="mt-2 inline-flex items-center gap-1 rounded-full border border-orange-400 bg-white/90 px-3 py-1.5 text-xs font-bold text-brand-700">Partner Now <ArrowRight size={14} /></span></div>
                </div>
              </Link>
            </div>
          </div>

          <Card className="rounded-[22px] border border-white/90 bg-white/85 p-0 shadow-sm">
            <button onClick={() => { logout(); nav('/login'); }} className="flex w-full items-center gap-3 rounded-[22px] p-4 text-left text-sm font-bold text-red-600 transition hover:bg-red-50/60 sm:px-5">
              <LogOut size={20} /><span className="flex-1">Log out</span><ChevronRight size={18} className="text-gray-500" />
            </button>
          </Card>
        </div>
      </div>

      <Modal
        open={!!addr}
        onClose={() => { if (!savingAddress) { setAddr(null); setAddrError(''); } }}
        title={addr?.id ? 'Edit address' : 'Add address'}
        footer={
          <>
            <Button variant="outline" disabled={savingAddress} onClick={() => { setAddr(null); setAddrError(''); }}>Cancel</Button>
            <Button loading={savingAddress} onClick={saveAddr}>Save address</Button>
          </>
        }
      >
        {addr && (
          <div className="space-y-3">
            <Field label="Address label" hint="For example: Home, Work or Other">
              <Input placeholder="Home / Work / Other" value={addr.label} maxLength={60} onChange={(e) => { setAddr({ ...addr, label: e.target.value }); setAddrError(''); }} />
            </Field>
            <Field label="Full address" hint={`${addr.line.length}/500 characters`}>
              <textarea className="input min-h-[100px] resize-y" placeholder="House/flat, street, area, city and PIN code" value={addr.line} maxLength={500} onChange={(e) => { setAddr({ ...addr, line: e.target.value }); setAddrError(''); }} />
            </Field>
            {addrError && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{addrError}</p>}
          </div>
        )}
      </Modal>
    </div>
  );
}
