import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Save } from 'lucide-react';
import { wardsApi } from '../../api/wardsApi';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';

const profileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  wardId: z.string().min(1, 'Select a ward'),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(6, 'Enter your current password'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();

  const wardsQuery = useQuery({
    queryKey: ['wards'],
    queryFn: () => wardsApi.list(),
  });

  const profileForm = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      wardId: user?.wardId || 'w-151',
    },
  });

  const passwordForm = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  async function onSaveProfile(values) {
    try {
      await updateProfile(values);
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function onChangePassword(values) {
    try {
      await updateProfile({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      passwordForm.reset();
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Account Profile</h1>
        <p className="mt-1 text-sm text-slate-600">
          Update your display name, home BBMP ward, and password.
        </p>
      </div>

      <Card>
        <h2 className="text-base font-bold text-slate-900 mb-4">Personal Details</h2>
        <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="space-y-4">
          <Input label="Email" value={user?.email || ''} disabled />
          <Input
            label="Full Name"
            error={profileForm.formState.errors.name?.message}
            {...profileForm.register('name')}
          />
          <Select
            label="Home BBMP Ward"
            error={profileForm.formState.errors.wardId?.message}
            options={(wardsQuery.data || []).map((w) => ({
              value: w.id,
              label: `#${w.wardNumber} ${w.name}`,
            }))}
            {...profileForm.register('wardId')}
          />
          <Button type="submit" loading={profileForm.formState.isSubmitting}>
            <Save className="h-4 w-4" aria-hidden="true" />
            Save Profile
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="text-base font-bold text-slate-900 mb-4">Change Password</h2>
        <form onSubmit={passwordForm.handleSubmit(onChangePassword)} className="space-y-4">
          <Input
            label="Current Password"
            type="password"
            error={passwordForm.formState.errors.currentPassword?.message}
            {...passwordForm.register('currentPassword')}
          />
          <Input
            label="New Password"
            type="password"
            error={passwordForm.formState.errors.newPassword?.message}
            {...passwordForm.register('newPassword')}
          />
          <Input
            label="Confirm New Password"
            type="password"
            error={passwordForm.formState.errors.confirmPassword?.message}
            {...passwordForm.register('confirmPassword')}
          />
          <Button
            type="submit"
            variant="secondary"
            loading={passwordForm.formState.isSubmitting}
          >
            Update Password
          </Button>
        </form>
      </Card>
    </div>
  );
}
