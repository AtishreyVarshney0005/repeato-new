import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, Fingerprint, Phone, ArrowRight, ArrowLeft, ShieldCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Avatar, Button, Field, Input, Modal, Segmented } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { HOME_FOR } from '../../App.jsx';
import AuthShell from './AuthShell.jsx';

export function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
  );
}
export function MicrosoftIcon() {
  return (<svg width="16" height="16" viewBox="0 0 23 23" aria-hidden="true"><path fill="#f35325" d="M1 1h10v10H1z" /><path fill="#81bc06" d="M12 1h10v10H12z" /><path fill="#05a6f0" d="M1 12h10v10H1z" /><path fill="#ffba08" d="M12 12h10v10H12z" /></svg>);
}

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

export function SocialAccountPicker({ provider, open, onClose, onPick }) {
  const { db } = useStore();
  const accounts = db.users.filter((u) => ['u-cust1', 'u-own1', 'u-admin', 'u-c2'].includes(u.id));
  return (
    <Modal open={open} onClose={onClose} title={`Continue with ${provider}`} size="sm">
      <p className="mb-3 text-sm text-muted">Choose an account (simulated {provider} sign-in)</p>
      <div className="space-y-1">
        {accounts.map((u) => (
          <button key={u.id} onClick={() => onPick(u)} className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left hover:bg-gray-50">
            <Avatar name={u.name} size={36} />
            <div className="min-w-0"><div className="text-sm font-semibold">{u.name}</div><div className="truncate text-xs text-muted">{u.email}</div></div>
            <span className="ml-auto text-[11px] capitalize text-muted">{u.role}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}

export default function Login() {
  const { login, loginWithIdentity, db } = useStore();
  const after = useAfterLogin();
  const toast = useToast();
  const [params] = useSearchParams();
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
  const [passkey, setPasskey] = useState(false);
  const [social, setSocial] = useState(null);

  useEffect(() => { if (timer <= 0) return; const t = setTimeout(() => setTimer(timer - 1), 1000); return () => clearTimeout(t); }, [timer]);

  const submitEmail = (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    setTimeout(() => {
      const res = login(email, password);
      setLoading(false);
      if (res.error) return setError(res.error);
      toast(`Welcome back, ${res.user.name.split(' ')[0]}!`);
      after(res.user);
    }, 500);
  };

  const sendOtp = () => {
    setError('');
    const digits = phone.replace(/\D/g, '');
    if (digits.length !== 10) return setError('Enter a valid 10-digit mobile number');
    setOtpSent(true); setTimer(30);
    toast('OTP sent via SMS & WhatsApp (demo code: 123456)', 'info');
  };
  const verifyOtp = () => {
    if (otp.length !== 6) return setError('Enter the 6-digit code');
    if (otp !== '123456') return setError('Incorrect code. Use 123456 in this demo.');
    const res = loginWithIdentity(`+91${phone.replace(/\D/g, '')}`, 'otp');
    if (res.error) return setError(`${res.error} Try 90000 00001 (customer) or 98450 11223 (restaurant).`);
    after(res.user);
  };

  const doPasskey = () => {
    setPasskey(true);
    setTimeout(() => {
      const target = db.users.find((u) => u.email === email && u.passkey) || db.users.find((u) => u.passkey);
      setPasskey(false);
      const res = loginWithIdentity(target.id, 'passkey');
      if (res.error) return setError(res.error);
      toast(`Signed in with passkey as ${res.user.name}`);
      after(res.user);
    }, 1400);
  };

  const quick = (em) => { const res = login(em, 'demo123'); if (!res.error) after(res.user); };

  return (
    <AuthShell>
      <h1 className="text-3xl font-extrabold tracking-tight">Welcome back!</h1>
      <p className="mt-1 text-sm text-muted">Sign in to continue your loyalty journey</p>

      <Button variant="secondary" size="lg" icon={Fingerprint} className="mt-6 w-full" onClick={doPasskey}>Sign in with passkey</Button>
      <p className="mt-1.5 text-center text-xs text-muted">Face ID, fingerprint or device PIN – no password needed</p>

      <div className="my-5 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-gray-200" />or<span className="h-px flex-1 bg-gray-200" /></div>

      <Segmented className="mb-4 w-full [&>button]:flex-1 [&>button]:justify-center" value={method} onChange={(v) => { setMethod(v); setError(''); }}
        options={[{ value: 'email', label: 'Email', icon: Mail }, { value: 'otp', label: 'Mobile OTP', icon: Phone }]} />

      {method === 'email' ? (
        <form onSubmit={submitEmail} className="space-y-3">
          <Input icon={Mail} type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username webauthn" />
          <div className="relative">
            <Input icon={Lock} type={show ? 'text' : 'password'} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" aria-label="Toggle password">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
          </div>
          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center gap-2"><input type="checkbox" className="accent-brand-500" defaultChecked /> Remember me</label>
            <button type="button" className="font-semibold text-brand-600" onClick={() => toast('Password reset link sent (demo)', 'info')}>Forgot password?</button>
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

      <div className="mt-5 grid grid-cols-2 gap-3">
        <Button variant="outline" onClick={() => setSocial('Google')}><GoogleIcon /> Google</Button>
        <Button variant="outline" onClick={() => setSocial('Microsoft')}><MicrosoftIcon /> Microsoft</Button>
      </div>

      <p className="mt-6 text-center text-sm text-muted">Don&apos;t have an account? <Link to="/signup" className="font-semibold text-brand-600">Register</Link></p>

      <div className="mt-6 rounded-2xl border border-dashed border-brand-200 bg-brand-50/50 p-3">
        <div className="mb-2 text-xs font-semibold text-brand-700">Demo quick login</div>
        <div className="flex flex-wrap gap-2">
          {[['Customer', 'brunda@repeato.app'], ['Restaurant', 'owner@brewhouse.in'], ['Admin', 'admin@repeato.app']].map(([l, e]) => (
            <button key={l} onClick={() => quick(e)} className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold shadow-sm hover:bg-brand-500 hover:text-white">{l}</button>
          ))}
        </div>
      </div>

      <Modal open={passkey} onClose={() => setPasskey(false)} size="sm">
        <div className="py-6 text-center">
          <span className="mx-auto grid h-20 w-20 animate-pulse place-items-center rounded-full bg-brand-50 text-brand-500"><Fingerprint size={44} /></span>
          <h3 className="mt-4 font-bold">Verify it&apos;s you</h3>
          <p className="mt-1 text-sm text-muted">Use Face ID / fingerprint to sign in to Repeato</p>
        </div>
      </Modal>
      <SocialAccountPicker provider={social} open={!!social} onClose={() => setSocial(null)} onPick={(u) => { setSocial(null); const r = loginWithIdentity(u.id, social?.toLowerCase()); if (!r.error) after(r.user); else setError(r.error); }} />
    </AuthShell>
  );
}
