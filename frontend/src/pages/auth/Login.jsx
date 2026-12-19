import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Store, UserRound } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Input } from '../../components/ui/index.jsx';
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

export default function Login() {
  const { loginCustomer, loginRestaurant } = useStore();
  const after = useAfterLogin();
  const toast = useToast();
  const [params] = useSearchParams();
  const restaurantMode = params.get('role') === 'restaurant';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submitEmail = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = restaurantMode
      ? await loginRestaurant(email, password)
      : await loginCustomer(email, password);
    setLoading(false);
    if (res.error) return setError(res.error);
    if (restaurantMode && res.user.role !== 'restaurant') return setError('Please use a restaurant partner account.');
    toast(`Welcome back, ${res.user.name.split(' ')[0]}!`);
    after(res.user);
  };

  return (
    <AuthShell variant={restaurantMode ? 'restaurant-login' : 'login'}>
      {restaurantMode ? (
        <>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-orange-100 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-brand-700">
            <Store size={14} /> Restaurant partner
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Welcome back <span className="bg-gradient-to-r from-orange-500 to-red-500 bg-clip-text text-transparent">partner</span>
          </h1>
        </>
      ) : (
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          Welcome <span className="bg-gradient-to-r from-orange-500 to-red-500 bg-clip-text text-transparent">back!</span>
        </h1>
      )}
      <p className="mt-1 text-sm text-muted">{restaurantMode ? 'Sign in to manage your restaurant orders, rewards and insights.' : 'Sign in to continue your loyalty journey'}</p>

      <form onSubmit={submitEmail} className={`mt-6 space-y-3 ${restaurantMode ? 'restaurant-login-form' : ''}`}>
          <Input icon={Mail} type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
          <div className="relative">
            <Input icon={Lock} type={show ? 'text' : 'password'} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" className="pr-12" />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-gray-500 hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" aria-label="Toggle password">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
          </div>
          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center gap-2"><input type="checkbox" className="accent-brand-500" defaultChecked /> Remember me</label>
            <button type="button" className="font-semibold text-brand-600" onClick={() => toast('Password reset is not available yet. Please contact support.', 'info')}>Forgot password?</button>
          </div>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <Button type="submit" size="lg" className="login-gradient-button w-full" loading={loading} iconRight={ArrowRight}>Sign In</Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">Don&apos;t have an account? <Link to={restaurantMode ? '/signup?role=restaurant' : '/signup'} className="font-semibold text-brand-600">{restaurantMode ? 'Register as a partner' : 'Register'}</Link></p>

      <div className="mt-6 rounded-2xl border border-orange-100 bg-gradient-to-r from-orange-50 to-rose-50 p-3">
        <div className="mb-2 text-xs font-semibold text-brand-700">Choose login type</div>
        <div className="grid grid-cols-2 gap-2">
          <Link
            to="/login"
            aria-current={restaurantMode ? undefined : 'page'}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition ${restaurantMode ? 'bg-white text-ink shadow-sm hover:bg-orange-100' : 'bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-md shadow-orange-500/20'}`}
          >
            <UserRound size={14} /> Customer login
          </Link>
          <Link
            to="/login?role=restaurant"
            aria-current={restaurantMode ? 'page' : undefined}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition ${restaurantMode ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-md shadow-orange-500/20' : 'bg-white text-ink shadow-sm hover:bg-orange-100'}`}
          >
            <Store size={14} /> Restaurant login
          </Link>
        </div>
      </div>

    </AuthShell>
  );
}
