import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, MapPin, Fingerprint, LogOut, Plus, Trash2, Store, RotateCcw, Bell, ChevronRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Avatar, Button, Card, Field, Input, Modal, Toggle } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { date, uid } from '../../lib/format.js';

export default function Profile() {
  const { currentUser, updateUser, logout, resetDemo, db } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ name: currentUser.name, email: currentUser.email, phone: currentUser.phone });
  const [addr, setAddr] = useState(null);
  const [passkeyModal, setPasskeyModal] = useState(false);
  const mine = db.restaurants.filter((r) => currentUser.myRestaurants?.includes(r.id));

  const save = (e) => { e.preventDefault(); updateUser(currentUser.id, form); toast('Profile updated'); };
  const saveAddr = () => {
    if (!addr.label || !addr.line) return;
    const list = currentUser.addresses || [];
    updateUser(currentUser.id, { addresses: addr.id ? list.map((a) => (a.id === addr.id ? addr : a)) : [...list, { ...addr, id: uid('a') }] });
    setAddr(null); toast('Address saved');
  };
  const enablePasskey = () => {
    setPasskeyModal(true);
    setTimeout(() => { updateUser(currentUser.id, { passkey: true }); setPasskeyModal(false); toast('Passkey created – sign in with Face ID / fingerprint next time'); }, 1500);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Card className="flex items-center gap-4 p-5">
        <Avatar name={currentUser.name} size={64} />
        <div className="flex-1">
          <h1 className="text-xl font-extrabold">{currentUser.name}</h1>
          <p className="text-sm text-muted">{currentUser.email}</p>
          <p className="text-xs text-muted">Member since {date(currentUser.joinedAt)}</p>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="mb-4 font-bold">Personal details</h2>
        <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
          <Field label="Full name"><Input icon={User} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Mobile"><Input icon={Phone} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Email" className="sm:col-span-2"><Input icon={Mail} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <div className="sm:col-span-2"><Button type="submit">Save changes</Button></div>
        </form>
      </Card>

      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-bold">Saved addresses</h2><Button size="sm" variant="soft" icon={Plus} onClick={() => setAddr({ label: '', line: '' })}>Add</Button></div>
        <div className="space-y-2">
          {(currentUser.addresses || []).map((a) => (
            <div key={a.id} className="flex items-start gap-3 rounded-xl bg-canvas p-3 text-sm">
              <MapPin size={16} className="mt-0.5 text-brand-500" />
              <button className="flex-1 text-left" onClick={() => setAddr(a)}><b>{a.label}</b><div className="text-muted">{a.line}</div></button>
              <button aria-label="Delete address" onClick={() => updateUser(currentUser.id, { addresses: currentUser.addresses.filter((x) => x.id !== a.id) })}><Trash2 size={16} className="text-gray-400 hover:text-red-600" /></button>
            </div>
          ))}
          {!currentUser.addresses?.length && <p className="text-sm text-muted">No addresses yet.</p>}
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 font-bold">Security & sign-in</h2>
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-500"><Fingerprint size={20} /></span>
          <div className="flex-1 text-sm"><b>Passkey</b><div className="text-xs text-muted">{currentUser.passkey ? 'Enabled on this device' : 'Sign in with Face ID / fingerprint instead of a password'}</div></div>
          {currentUser.passkey ? <Button size="sm" variant="outline" onClick={() => updateUser(currentUser.id, { passkey: false })}>Remove</Button> : <Button size="sm" onClick={enablePasskey}>Create</Button>}
        </div>
        <div className="mt-4 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-500"><Bell size={20} /></span>
          <div className="flex-1 text-sm"><b>Offer notifications</b><div className="text-xs text-muted">Rewards, stamp reminders & personal offers</div></div>
          <Toggle checked={currentUser.notify !== false} onChange={(v) => updateUser(currentUser.id, { notify: v })} label="Notifications" />
        </div>
      </Card>

      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-bold">My cafes & restaurants</h2><Link to="/app/select-cafes" className="text-sm font-semibold text-brand-600">Manage</Link></div>
        <div className="flex flex-wrap gap-2">
          {mine.map((r) => <Link key={r.id} to={`/app/r/${r.id}`} className="chip bg-canvas py-1.5 text-gray-700">{r.emoji} {r.name}</Link>)}
          {!mine.length && <span className="text-sm text-muted">None selected</span>}
        </div>
      </Card>

      <Card className="divide-y">
        <Link to="/signup?role=restaurant" className="flex items-center gap-3 p-4 text-sm"><Store size={18} className="text-brand-500" /><span className="flex-1 font-semibold">Own a cafe? Partner with Repeato</span><ChevronRight size={16} /></Link>
        <button onClick={() => { resetDemo(); nav('/'); }} className="flex w-full items-center gap-3 p-4 text-left text-sm"><RotateCcw size={18} className="text-gray-500" /><span className="flex-1 font-semibold">Reset demo data</span></button>
        <button onClick={() => { logout(); nav('/'); }} className="flex w-full items-center gap-3 p-4 text-left text-sm text-red-600"><LogOut size={18} /><span className="font-semibold">Log out</span></button>
      </Card>

      <Modal open={!!addr} onClose={() => setAddr(null)} title={addr?.id ? 'Edit address' : 'Add address'} footer={<><Button variant="outline" onClick={() => setAddr(null)}>Cancel</Button><Button onClick={saveAddr}>Save</Button></>}>
        {addr && (
          <div className="space-y-3">
            <Field label="Label"><Input placeholder="Home / Work / Other" value={addr.label} onChange={(e) => setAddr({ ...addr, label: e.target.value })} /></Field>
            <Field label="Full address"><textarea className="input min-h-[90px]" value={addr.line} onChange={(e) => setAddr({ ...addr, line: e.target.value })} /></Field>
          </div>
        )}
      </Modal>
      <Modal open={passkeyModal} onClose={() => {}} size="sm">
        <div className="py-6 text-center"><Fingerprint size={48} className="mx-auto animate-pulse text-brand-500" /><p className="mt-3 font-bold">Confirm with your device</p></div>
      </Modal>
    </div>
  );
}
