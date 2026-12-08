import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { wardsApi } from '../../api/wardsApi';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import { Logo } from '../../components/ui/Logo';

const schema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Enter a valid email address'),
    wardId: z.string().min(1, 'Please choose your BBMP ward'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

function getPasswordStrength(pw = '') {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  const labels = ['Too weak', 'Fair', 'Good', 'Strong', 'Very strong'];
  const colors = ['bg-red-500', 'bg-amber-500', 'bg-yellow-500', 'bg-emerald-500', 'bg-emerald-600'];
  return { score, label: labels[score], color: colors[score] };
}

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();

  const wardsQuery = useQuery({
    queryKey: ['wards'],
    queryFn: () => wardsApi.list(),
  });

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      email: '',
      wardId: 'w-151',
      password: '',
      confirmPassword: '',
    },
  });

  const passwordVal = watch('password');
  const strength = useMemo(() => getPasswordStrength(passwordVal), [passwordVal]);

  async function onSubmit(values) {
    try {
      await registerUser(values);
      navigate('/citizen', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Registration failed');
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10 space-y-6">
      <div className="text-center">
        <Logo className="h-12 w-12 mx-auto mb-3" />
        <h1 className="text-2xl font-extrabold text-slate-900">Create Citizen Account</h1>
        <p className="mt-1 text-sm text-slate-600">
          Join thousands of Bengalureans tracking local footpath repairs.
        </p>
      </div>

      <Card>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input
            label="Full name"
            placeholder="e.g. Ananya Rao"
            error={errors.name?.message}
            {...register('name')}
          />

          <Input
            label="Email address"
            type="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email')}
          />

          <Select
            label="Home BBMP Ward"
            error={errors.wardId?.message}
            options={(wardsQuery.data || []).map((w) => ({
              value: w.id,
              label: `#${w.wardNumber} ${w.name}`,
            }))}
            {...register('wardId')}
          />

          <div>
            <Input
              label="Password"
              type="password"
              placeholder="Min 8 chars, uppercase & number"
              error={errors.password?.message}
              {...register('password')}
            />
            {passwordVal && (
              <div className="mt-2 space-y-1">
                <div className="flex gap-1">
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className={`h-1.5 flex-1 rounded-full ${
                        idx < strength.score ? strength.color : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-[11px] font-medium text-slate-600">
                  Strength: <span className="font-semibold">{strength.label}</span>
                </p>
              </div>
            )}
          </div>

          <Input
            label="Confirm password"
            type="password"
            placeholder="Re-enter password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          <Button type="submit" className="w-full" loading={isSubmitting}>
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Register as Citizen
          </Button>
        </form>

        <p className="mt-4 text-center text-xs text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-700 hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
