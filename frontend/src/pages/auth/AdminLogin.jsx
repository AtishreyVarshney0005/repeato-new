import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Mail } from 'lucide-react';
import { Button, Input } from '../../components/ui/index.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import AuthShell from './AuthShell.jsx';

export default function AdminLogin({ initialError = '' }) {
  const { loginAdmin } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(initialError);
  const [loading, setLoading] = useState(false);

  useEffect(() => setError(initialError), [initialError]);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    const result = await loginAdmin(email, password);
    setLoading(false);
    if (result.error) setError(result.error);
  };

  return (
    <AuthShell variant="admin-login">
      <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-600">Administrator access</p>
      <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Admin sign in</h1>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted">Sign in with your administrator account to securely manage Repeato.</p>

      <form onSubmit={submit} className="admin-login-form mt-6 space-y-3">
        <Input icon={Mail} type="email" placeholder="Admin email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="username" />
        <Input icon={Lock} type="password" placeholder="Password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" />
        {error && <p role="alert" className="rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-sm font-medium leading-5 text-red-700">{error}</p>}
        <Button type="submit" size="lg" className="admin-login-submit w-full" loading={loading}>Sign in as administrator</Button>
      </form>

      <p className="mt-6 text-center text-sm leading-6 text-muted">
        Need a user account instead? <Link to="/login" className="font-semibold text-brand-600 underline-offset-4 hover:underline">Go to user sign in</Link>
      </p>
    </AuthShell>
  );
}
