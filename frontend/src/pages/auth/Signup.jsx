import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { User, Mail, Phone, Lock, Store, ShoppingBag, ArrowRight, ShieldCheck, ArrowLeft, Check } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Field, Input, Segmented } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import AuthShell from './AuthShell.jsx';
import { GoogleIcon, MicrosoftIcon, OtpInput } from './Login.jsx';

function strength(p) {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return s;
}

export default function Signup() {
  const { signup } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const [role, setRole] = useState(params.get('role') === 'restaurant' ? 'restaurant' : 'customer');
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [otp, setOtp] = useState('');
  const [errors, setErrors] = useState({});
  const [agree, setAgree] = useState(true);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const pw = strength(form.password);

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Enter your full name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email';
    if (form.phone.replace(/\D/g, '').length !== 10) e.phone = 'Enter a 10-digit mobile number';
    if (pw < 2 || form.password.length < 8) e.password = 'Use 8+ characters with a number or capital letter';
    if (!agree) e.agree = 'Please accept the terms';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const next = (e) => {
    e.preventDefault();
    if (!validate()) return;
    setStep(2);
    toast('Verification code sent to your mobile (demo: 123456)', 'info');
  };

  const create = () => {
    if (otp !== '123456') return setErrors({ otp: 'Incorrect code – use 123456 in this demo' });
    const res = signup({ ...form, phone: `+91 ${form.phone.replace(/\D/g, '').replace(/(\d{5})(\d{5})/, '$1 $2')}`, role });
    if (res.error) { setStep(1); return setErrors({ email: res.error }); }
    toast(role === 'customer' ? 'Account created! ₹100 welcome credit added 🎉' : 'Account created! Let\'s set up your restaurant.');
    nav(role === 'customer' ? '/app/select-cafes' : '/restaurant/onboarding', { replace: true });
  };

  return (
    <AuthShell>
      {step === 1 ? (
        <>
          <h1 className="text-3xl font-extrabold tracking-tight">Create your account</h1>
          <p className="mt-1 text-sm text-muted">Join in under a minute</p>
          <Segmented className="mt-5 w-full [&>button]:flex-1 [&>button]:justify-center" value={role} onChange={setRole}
            options={[{ value: 'customer', label: 'I\'m a customer', icon: ShoppingBag }, { value: 'restaurant', label: 'Restaurant partner', icon: Store }]} />

          <div className="mt-4 grid grid-cols-2 gap-3">
            <Button variant="outline" type="button" onClick={() => setForm((f) => ({ ...f, name: f.name || 'Aditi Verma', email: f.email || 'aditi.verma@gmail.com' }))}><GoogleIcon /> Google</Button>
            <Button variant="outline" type="button" onClick={() => setForm((f) => ({ ...f, name: f.name || 'Aditi Verma', email: f.email || 'aditi.verma@outlook.com' }))}><MicrosoftIcon /> Microsoft</Button>
          </div>
          <div className="my-4 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-gray-200" />or with email<span className="h-px flex-1 bg-gray-200" /></div>

          <form onSubmit={next} className="space-y-3">
            <Field error={errors.name}><Input icon={User} placeholder={role === 'customer' ? 'Full name' : 'Owner\'s full name'} value={form.name} onChange={set('name')} autoComplete="name" /></Field>
            <Field error={errors.email}><Input icon={Mail} type="email" placeholder="Email address" value={form.email} onChange={set('email')} autoComplete="email" /></Field>
            <Field error={errors.phone}><Input icon={Phone} inputMode="tel" placeholder="Mobile number (10 digits)" value={form.phone} onChange={set('phone')} autoComplete="tel" /></Field>
            <Field error={errors.password}>
              <Input icon={Lock} type="password" placeholder="Create password" value={form.password} onChange={set('password')} autoComplete="new-password" />
              {form.password && (
                <div className="mt-2 flex gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className={`h-1 flex-1 rounded-full ${i < pw ? (pw < 2 ? 'bg-red-500' : pw < 3 ? 'bg-amber-500' : 'bg-emerald-500') : 'bg-gray-200'}`} />)}</div>
              )}
            </Field>
            <label className="flex items-start gap-2 text-xs text-muted"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 accent-brand-500" />I agree to the Terms of Service and Privacy Policy, and to receive order & reward updates.</label>
            {errors.agree && <p className="text-xs text-red-600">{errors.agree}</p>}
            <Button type="submit" size="lg" className="w-full" iconRight={ArrowRight}>Continue</Button>
          </form>
          <p className="mt-6 text-center text-sm text-muted">Already a member? <Link to="/login" className="font-semibold text-brand-600">Sign in</Link></p>
        </>
      ) : (
        <>
          <button className="mb-4 flex items-center gap-1 text-xs font-semibold text-muted" onClick={() => setStep(1)}><ArrowLeft size={14} /> Back</button>
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-500"><ShieldCheck size={28} /></span>
          <h1 className="mt-4 text-2xl font-extrabold">Verify your number</h1>
          <p className="mt-1 text-sm text-muted">We sent a 6-digit code to <b>+91 {form.phone}</b></p>
          <div className="mt-5"><OtpInput value={otp} onChange={setOtp} /></div>
          {errors.otp && <p className="mt-2 text-sm text-red-600">{errors.otp}</p>}
          <Button size="lg" className="mt-5 w-full" onClick={create} icon={Check}>Create account</Button>
          {role === 'customer' && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">🎁 You&apos;ll get ₹100 in your Repeato wallet + code WELCOME50 for your first order.</p>}
        </>
      )}
    </AuthShell>
  );
}
