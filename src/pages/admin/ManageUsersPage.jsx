import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { UserPlus } from 'lucide-react';
import { usersApi } from '../../api/usersApi';
import { wardsApi } from '../../api/wardsApi';
import { useDebounce } from '../../hooks/useDebounce';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import Table from '../../components/ui/Table';
import Modal, { ConfirmModal } from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { ErrorState } from '../../components/ui/EmptyState';

const officialSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Valid email required'),
  wardId: z.string().min(1, 'Select ward'),
  password: z.string().min(6, 'Min 6 characters'),
});

export default function ManageUsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [roleFilter, setRoleFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [confirmToggleUser, setConfirmToggleUser] = useState(null);

  const usersQuery = useQuery({
    queryKey: ['admin-users', roleFilter, debouncedSearch],
    queryFn: () => usersApi.list({ role: roleFilter, search: debouncedSearch || undefined }),
  });

  const wardsQuery = useQuery({
    queryKey: ['wards'],
    queryFn: () => wardsApi.list(),
  });

  const updateMutation = useMutation({
    mutationFn: ({ userId, patch }) => usersApi.updateUser(userId, patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['officials'] });
      toast.success('User updated');
      setConfirmToggleUser(null);
    },
    onError: (err) => toast.error(err.message),
  });

  const createOfficialMutation = useMutation({
    mutationFn: (vals) => usersApi.createOfficial(vals),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['officials'] });
      toast.success('Official account created');
      setCreateOpen(false);
      reset();
    },
    onError: (err) => toast.error(err.message),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(officialSchema),
    defaultValues: { name: '', email: '', wardId: 'w-151', password: '' },
  });

  const allUsers = usersQuery.data || [];
  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(allUsers.length / pageSize));
  const paginated = allUsers.slice((page - 1) * pageSize, page * pageSize);

  const columns = [
    {
      key: 'name',
      header: 'User',
      render: (u) => (
        <div>
          <p className="font-semibold text-slate-900">{u.name}</p>
          <p className="text-xs text-slate-500">{u.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (u) => (
        <select
          aria-label={`Change role for ${u.name}`}
          value={u.role}
          onChange={(e) =>
            updateMutation.mutate({ userId: u.id, patch: { role: e.target.value } })
          }
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold capitalize text-slate-800"
        >
          <option value="citizen">citizen</option>
          <option value="official">official</option>
          <option value="admin">admin</option>
        </select>
      ),
    },
    {
      key: 'active',
      header: 'Status',
      render: (u) =>
        u.active ? <Badge tone="green">Active</Badge> : <Badge tone="red">Deactivated</Badge>,
    },
    {
      key: 'actions',
      header: '',
      render: (u) => (
        <Button
          size="sm"
          variant={u.active ? 'danger' : 'secondary'}
          onClick={() => setConfirmToggleUser(u)}
        >
          {u.active ? 'Deactivate' : 'Activate'}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Manage Users</h1>
          <p className="mt-1 text-sm text-slate-600">
            Assign roles, deactivate accounts, and onboard BBMP Ward Engineers.
          </p>
        </div>
        <Button variant="primary" onClick={() => setCreateOpen(true)}>
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          Create Official Account
        </Button>
      </div>

      <Card padding="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Search users"
            placeholder="Name or email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <Select
            label="Filter by role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Roles' },
              { value: 'citizen', label: 'Citizens' },
              { value: 'official', label: 'Officials' },
              { value: 'admin', label: 'Admins' },
            ]}
          />
        </div>
      </Card>

      {usersQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : usersQuery.isError ? (
        <ErrorState message={usersQuery.error?.message} onRetry={usersQuery.refetch} />
      ) : (
        <div className="space-y-4">
          <Table columns={columns} data={paginated} />
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={allUsers.length}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Create Official Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Official (Ward Engineer) Account"
      >
        <form
          onSubmit={handleSubmit((vals) => createOfficialMutation.mutate(vals))}
          className="space-y-4"
        >
          <Input
            label="Engineer Name"
            placeholder="e.g. Er. Prakash Shetty"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="BBMP Email"
            type="email"
            placeholder="prakash.s@bbmp.gov.in"
            error={errors.email?.message}
            {...register('email')}
          />
          <Select
            label="Primary Ward"
            options={(wardsQuery.data || []).map((w) => ({
              value: w.id,
              label: `#${w.wardNumber} ${w.name}`,
            }))}
            error={errors.wardId?.message}
            {...register('wardId')}
          />
          <Input
            label="Temporary Password"
            type="password"
            error={errors.password?.message}
            {...register('password')}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createOfficialMutation.isPending}>
              Create Official
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(confirmToggleUser)}
        onClose={() => setConfirmToggleUser(null)}
        title={confirmToggleUser?.active ? 'Deactivate Account' : 'Activate Account'}
        message={`Are you sure you want to ${
          confirmToggleUser?.active ? 'deactivate' : 'activate'
        } ${confirmToggleUser?.name}?`}
        confirmLabel={confirmToggleUser?.active ? 'Deactivate' : 'Activate'}
        confirmVariant={confirmToggleUser?.active ? 'danger' : 'primary'}
        loading={updateMutation.isPending}
        onConfirm={() =>
          updateMutation.mutate({
            userId: confirmToggleUser.id,
            patch: { active: !confirmToggleUser.active },
          })
        }
      />
    </div>
  );
}
