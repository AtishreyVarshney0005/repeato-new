import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, Phone, ArrowRight, ArrowLeft, ShieldCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Field, Input, Modal, Segmented } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { HOME_FOR } from '../../lib/navigation.js';
import AuthShell from './AuthShell.jsx';

export function useAfterLogin() {
  const nav = useNavigate();
  const loc = useLocation();
  return (user) => {
    if (user.role === 'customer' && !user.onboarded) return nav('/app/select-cafes', { replace: true });
    const from = loc.state?.from;
    nav(from && from.startsWith(HOME_FOR[user.role]) ? from : HOME_FOR[user.role], { replace: true });
  };
}

export function OtpInput({ value, onChange, length = 6 }) {
  const refs = useRef([]);
  const set = (i, v) => {
    const digits = value.split('');
    digits[i] = v.slice(-1);
    const next = digits.join('').slice(0, length);
    onChange(next);
    if (v && i < length - 1) refs.current[i + 1]?.focus();
  };
  return (
    <div className="flex gap-2" onPaste={(e) => { const t = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length); if (t) { onChange(t); e.preventDefault(); } }}>
      {Array.from({ length }).map((_, i) => (
        <input key={i} ref={(el) => (refs.current[i] = el)} inputMode="numeric" autoComplete="one-time-code" maxLength={1} value={value[i] || ''}
          onChange={(e) => set(i, e.target.value.replace(/\D/g, ''))}
          onKeyDown={(e) => e.key === 'Backspace' && !value[i] && i > 0 && refs.current[i - 1]?.focus()}
          className="h-12 w-11 rounded-xl border border-gray-200 text-center text-lg font-bold outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100" />
      ))}
    </div>
  );
}

export default function Login() {
  const { login, loginCustomer, loginRestaurant, loginWithIdentity, db, updateUser } = useStore();
  const after = useAfterLogin();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const restaurantMode = params.get('role') === 'restaurant';
  const [method, setMethod] = useState('email');
  const [email, setEmail] = useState(params.get('demo') || '');
  const [password, setPassword] = useState(params.get('demo') ? 'demo123' : '');
  const [show, setShow] = useState(false);
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [timer, setTimer] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetStep, setResetStep] = useState('email');
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirm, setResetConfirm] = useState('');
  const [resetError, setResetError] = useState('');

  useEffect(() => { if (timer <= 0) return; const t = setTimeout(() => setTimer(timer - 1), 1000); return () => clearTimeout(t); }, [timer]);
  useEffect(() => { if (restaurantMode) setMethod('email'); }, [restaurantMode]);

  const submitEmail = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    let res;
    if (restaurantMode) {
      const localUser = db.users.find((user) => user.email.toLowerCase() === email.trim().toLowerCase());
      res = localUser?.role === 'restaurant' && localUser.password
        ? login(email, password)
        : await loginRestaurant(email, password);
      if (res.error === 'Incorrect email or password') res = await loginRestaurant(email, password);
    } else {
      const localUser = db.users.find((user) => user.email.toLowerCase() === email.trim().toLowerCase());
      if (localUser?.role === 'admin') {
        res = login(email, password);
      } else if (localUser?.role === 'restaurant') {
        res = { error: 'Please use the restaurant partner sign-in.' };
      } else {
        res = login(email, password);
        if (res.apiRequired || res.error === 'Incorrect email or password') {
          res = await loginCustomer(email, password);
        }
      }
    }
    setLoading(false);
    if (res.error) return setError(res.error);
    if (restaurantMode && res.user.role !== 'restaurant') return setError('Please use a restaurant partner account.');
    toast(`Welcome back, ${res.user.name.split(' ')[0]}!`);
    after(res.user);
  };

  const sendOtp = () => {
    setError('');
    const digits = phone.replace(/\D/g, '');
    if (digits.length !== 10) return setError('Enter a valid 10-digit mobile number');
    setOtpSent(true); setTimer(30);
    toast('Demo only: SMS delivery is not configured. Use code 123456.', 'info');
  };
  const verifyOtp = () => {
    if (otp.length !== 6) return setError('Enter the 6-digit code');
    if (otp !== '123456') return setError('Incorrect code. Use 123456 in this demo.');
    const res = loginWithIdentity(`+91${phone.replace(/\D/g, '')}`, 'otp');
    if (res.error) {
      return setError(res.error.includes('Restaurant partners')
        ? res.error
        : `${res.error} Try 90000 00001 (customer) or 98450 11223 (restaurant demo).`);
    }
    after(res.user);
  };

  const openPasswordReset = () => {
    setResetEmail(email);
    setResetStep('email');
    setResetOtp('');
    setResetPassword('');
    setResetConfirm('');
    setResetError('');
    setResetOpen(true);
  };
  const sendResetCode = (e) => {
    e.preventDefault();
    const target = db.users.find((u) => u.email.toLowerCase() === resetEmail.trim().toLowerCase());
    if (!target) return setResetError('No account found with that email address');
    if (target.apiManaged) return setResetError('Email password reset is not set up yet. Please contact support.');
    setResetError('');
    setResetStep('otp');
    toast('Reset code sent (demo code: 123456)', 'info');
  };
  const verifyResetCode = (e) => {
    e.preventDefault();
    if (resetOtp !== '123456') return setResetError('Incorrect code. Use 123456 in this demo.');
    setResetError('');
    setResetStep('password');
  };
  const saveNewPassword = (e) => {
    e.preventDefault();
    if (resetPassword.length < 8) return setResetError('Password must be at least 8 characters');
    if (resetPassword !== resetConfirm) return setResetError('Passwords do not match');
    const target = db.users.find((u) => u.email.toLowerCase() === resetEmail.trim().toLowerCase());
    if (!target) return setResetError('No account found with that email address');
    updateUser(target.id, { password: resetPassword });
    setResetOpen(false);
    toast('Password updated. Sign in with your new password.');
  };

  const quick = (em) => { const res = login(em, 'demo123'); if (!res.error) after(res.user); };

  return (
    <AuthShell>
      <h1 className="text-3xl font-extrabold tracking-tight">{restaurantMode ? 'Restaurant partner sign in' : 'Welcome back!'}</h1>
      <p className="mt-1 text-sm text-muted">{restaurantMode ? 'Sign in to open your restaurant dashboard.' : 'Sign in to continue your loyalty journey'}</p>

      {!restaurantMode && (
        <Segmented className="mt-6 mb-4 w-full [&>button]:flex-1 [&>button]:justify-center" value={method} onChange={(v) => { setMethod(v); setError(''); }}
          options={[{ value: 'email', label: 'Email', icon: Mail }, { value: 'otp', label: 'Mobile OTP', icon: Phone }]} />
      )}

      {method === 'email' || restaurantMode ? (
        <form onSubmit={submitEmail} className="space-y-3">
          <Input icon={Mail} type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
          <div className="relative">
            <Input icon={Lock} type={show ? 'text' : 'password'} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" className="pr-12" />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-gray-500 hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" aria-label="Toggle password">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
          </div>
          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center gap-2"><input type="checkbox" className="accent-brand-500" defaultChecked /> Remember me</label>
            <button type="button" className="font-semibold text-brand-600" onClick={openPasswordReset}>Forgot password?</button>
          </div>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <Button type="submit" size="lg" className="w-full" loading={loading} iconRight={ArrowRight}>Sign In</Button>
        </form>
      ) : (
        <div className="space-y-3">
          {!otpSent ? (
            <>
              <Field label="Mobile number">
                <div className="flex gap-2">
                  <span className="input w-16 text-center font-semibold">+91</span>
                  <Input inputMode="tel" placeholder="90000 00001" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
              </Field>
              {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
              <Button size="lg" className="w-full" onClick={sendOtp}>Send OTP</Button>
            </>
          ) : (
            <>
              <button className="flex items-center gap-1 text-xs font-semibold text-muted" onClick={() => { setOtpSent(false); setOtp(''); }}><ArrowLeft size={14} /> Change number</button>
              <p className="text-sm">Enter the code sent to <b>+91 {phone}</b></p>
              <OtpInput value={otp} onChange={setOtp} />
              {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
              <Button size="lg" className="w-full" onClick={verifyOtp} icon={ShieldCheck}>Verify & continue</Button>
              <p className="text-center text-xs text-muted">{timer > 0 ? `Resend in ${timer}s` : <button className="font-semibold text-brand-600" onClick={sendOtp}>Resend OTP</button>}</p>
            </>
          )}
        </div>
      )}

      <p className="mt-6 text-center text-sm text-muted">Don&apos;t have an account? <Link to={restaurantMode ? '/signup?role=restaurant' : '/signup'} className="font-semibold text-brand-600">{restaurantMode ? 'Register as a partner' : 'Register'}</Link></p>

      {!restaurantMode && <div className="mt-6 rounded-2xl border border-dashed border-brand-200 bg-brand-50/50 p-3">
        <div className="mb-2 text-xs font-semibold text-brand-700">Demo quick login</div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => quick('brunda@repeato.app')} className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold shadow-sm hover:bg-brand-500 hover:text-white">Customer</button>
          <button onClick={() => navigate('/login?role=restaurant')} className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold shadow-sm hover:bg-brand-500 hover:text-white">Restaurant</button>
        </div>
      </div>}

      <Modal open={resetOpen} onClose={() => setResetOpen(false)} title="Reset password" size="sm">
        {resetStep === 'email' && (
          <form onSubmit={sendResetCode} className="space-y-3">
            <p className="text-sm text-muted">Enter the email address linked to your account.</p>
            <Field label="Email address">
              <Input icon={Mail} type="email" autoComplete="email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} required />
            </Field>
            {resetError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{resetError}</p>}
            <Button type="submit" className="w-full">Send reset code</Button>
          </form>
        )}
        {resetStep === 'otp' && (
          <form onSubmit={verifyResetCode} className="space-y-3">
            <p className="text-sm text-muted">Enter the 6-digit code sent to <b>{resetEmail}</b>.</p>
            <Input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={resetOtp} onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, ''))} required />
            {resetError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{resetError}</p>}
            <Button type="submit" className="w-full">Verify code</Button>
          </form>
        )}
        {resetStep === 'password' && (
          <form onSubmit={saveNewPassword} className="space-y-3">
            <Field label="New password">
              <Input type="password" autoComplete="new-password" minLength={8} value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} required />
            </Field>
            <Field label="Confirm new password">
              <Input type="password" autoComplete="new-password" minLength={8} value={resetConfirm} onChange={(e) => setResetConfirm(e.target.value)} required />
            </Field>
            {resetError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{resetError}</p>}
            <Button type="submit" className="w-full">Update password</Button>
          </form>
        )}
      </Modal>

    </AuthShell>
  );
}
