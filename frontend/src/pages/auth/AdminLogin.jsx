import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Lock, Mail } from 'lucide-react';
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
    <AuthShell>
      <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
        <KeyRound size={22} />
      </div>
      <h1 className="text-3xl font-extrabold tracking-tight">Admin sign in</h1>
      <p className="mt-1 text-sm text-muted">Sign in with your administrator account.</p>

      <form onSubmit={submit} className="mt-6 space-y-3">
        <Input icon={Mail} type="email" placeholder="Admin email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="username" />
        <Input icon={Lock} type="password" placeholder="Password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" />
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <Button type="submit" size="lg" className="w-full" loading={loading}>Sign in to admin</Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Not an administrator? <Link to="/login" className="font-semibold text-brand-600">Go to user sign in</Link>
      </p>
    </AuthShell>
  );
}
