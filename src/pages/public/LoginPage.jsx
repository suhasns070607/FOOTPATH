import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { LogIn, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { Logo } from '../../components/ui/Logo';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const DEMO_ACCOUNTS = [
  { role: 'Citizen', email: 'citizen@footpath.in', pass: 'Citizen@123', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  { role: 'Official', email: 'official@footpath.in', pass: 'Official@123', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  { role: 'Admin', email: 'admin@footpath.in', pass: 'Admin@123', badge: 'bg-slate-100 text-slate-800 border-slate-300' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [authError, setAuthError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  function redirectByRole(role) {
    const fromPath = location.state?.from?.pathname;
    if (fromPath && !fromPath.startsWith('/login')) {
      navigate(fromPath, { replace: true });
      return;
    }
    if (role === 'admin') navigate('/admin', { replace: true });
    else if (role === 'official') navigate('/official', { replace: true });
    else navigate('/citizen', { replace: true });
  }

  async function onSubmit(values) {
    setAuthError('');
    try {
      const user = await login(values);
      redirectByRole(user.role);
    } catch (err) {
      const msg = err?.message || 'Sign in failed. Please verify your credentials.';
      setAuthError(msg);
      toast.error(msg);
    }
  }

  async function handleDemoLogin(account) {
    setValue('email', account.email);
    setValue('password', account.pass);
    setAuthError('');
    try {
      const user = await login({ email: account.email, password: account.pass });
      redirectByRole(user.role);
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 space-y-6">
      <div className="text-center">
        <Logo className="h-12 w-12 mx-auto mb-3" />
        <h1 className="text-2xl font-extrabold text-slate-900">Sign in to FootpathScore</h1>
        <p className="mt-1 text-sm text-slate-600">
          Report footpath issues, resolve ward tickets, or monitor BBMP scores.
        </p>
      </div>

      <Card>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {authError && (
            <div role="alert" className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {authError}
            </div>
          )}

          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password')}
          />

          <div className="flex items-center justify-between text-xs">
            <Link to="/forgot-password" className="font-medium text-brand-700 hover:underline">
              Forgot password?
            </Link>
            <Link to="/register" className="font-medium text-slate-600 hover:text-brand-700">
              Create citizen account
            </Link>
          </div>

          <Button type="submit" className="w-full" loading={isSubmitting}>
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Sign In
          </Button>
        </form>
      </Card>

      {/* Demo Credentials Box */}
      <Card className="bg-slate-50 border-slate-200">
        <div className="flex items-center gap-2 mb-3">
          <KeyRound className="h-4 w-4 text-brand-700" aria-hidden="true" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Demo Credentials (1-Click Sign In)
          </h2>
        </div>
        <div className="space-y-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <div
              key={acc.role}
              className="flex items-center justify-between gap-2 rounded-lg bg-white border border-slate-200 px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold mr-2 ${acc.badge}`}>
                  {acc.role}
                </span>
                <span className="font-mono text-slate-700 block sm:inline truncate">
                  {acc.email} / {acc.pass}
                </span>
              </div>
              <Button size="sm" variant="secondary" onClick={() => handleDemoLogin(acc)}>
                Use
              </Button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
