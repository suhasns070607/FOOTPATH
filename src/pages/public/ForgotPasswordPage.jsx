import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MailCheck, ArrowLeft } from 'lucide-react';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
});

export default function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
  });

  async function onSubmit(values) {
    await new Promise((r) => setTimeout(r, 400));
    setSentTo(values.email);
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <Card>
        {sentTo ? (
          <div className="text-center space-y-3 py-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <MailCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Check your inbox</h1>
            <p className="text-sm text-slate-600">
              If an account exists for <strong>{sentTo}</strong>, a password reset link has been sent.
            </p>
            <Link to="/login" className="inline-block pt-2">
              <Button variant="secondary" size="sm">
                Return to Sign In
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Reset your password</h1>
              <p className="mt-1 text-sm text-slate-600">
                Enter your registered email and we will send recovery instructions.
              </p>
            </div>
            <Input
              label="Email address"
              type="email"
              placeholder="you@example.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <Button type="submit" className="w-full" loading={isSubmitting}>
              Send Reset Link
            </Button>
            <Link
              to="/login"
              className="flex items-center justify-center gap-1.5 text-xs font-medium text-slate-600 hover:text-brand-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Sign In
            </Link>
          </form>
        )}
      </Card>
    </div>
  );
}
