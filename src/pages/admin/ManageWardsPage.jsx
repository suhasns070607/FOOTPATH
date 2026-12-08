import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Plus, Pencil } from 'lucide-react';
import { wardsApi } from '../../api/wardsApi';
import { usersApi } from '../../api/usersApi';
import { useDebounce } from '../../hooks/useDebounce';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import Table from '../../components/ui/Table';
import Pagination from '../../components/ui/Pagination';
import { ScoreBadge } from '../../components/ScoreGauge';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { ErrorState } from '../../components/ui/EmptyState';

const wardSchema = z.object({
  name: z.string().min(2, 'Ward name is required'),
  wardNumber: z.coerce.number().int().min(1, 'Valid ward number required'),
  centerLat: z.coerce.number().min(12.5).max(13.5, 'Latitude must be near Bengaluru'),
  centerLng: z.coerce.number().min(77.0).max(78.2, 'Longitude must be near Bengaluru'),
  assignedOfficialId: z.string().optional(),
});

export default function ManageWardsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 200);
  const [page, setPage] = useState(1);
  const [editingWard, setEditingWard] = useState(null); // null | 'new' | ward object

  const wardsQuery = useQuery({
    queryKey: ['wards'],
    queryFn: () => wardsApi.list(),
  });

  const officialsQuery = useQuery({
    queryKey: ['officials'],
    queryFn: () => usersApi.listOfficials(),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(wardSchema),
  });

  const saveMutation = useMutation({
    mutationFn: (values) =>
      editingWard === 'new'
        ? wardsApi.create(values)
        : wardsApi.update(editingWard.id, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wards'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      toast.success(editingWard === 'new' ? 'Ward added' : 'Ward updated');
      setEditingWard(null);
    },
    onError: (err) => toast.error(err.message),
  });

  function openAdd() {
    reset({
      name: '',
      wardNumber: 199,
      centerLat: 12.9716,
      centerLng: 77.5946,
      assignedOfficialId: officialsQuery.data?.[0]?.id || '',
    });
    setEditingWard('new');
  }

  function openEdit(ward) {
    reset({
      name: ward.name,
      wardNumber: ward.wardNumber,
      centerLat: ward.centerLat,
      centerLng: ward.centerLng,
      assignedOfficialId: ward.assignedOfficialId || '',
    });
    setEditingWard(ward);
  }

  const filtered = useMemo(() => {
    const list = wardsQuery.data || [];
    if (!debouncedSearch.trim()) return list;
    const q = debouncedSearch.toLowerCase();
    return list.filter(
      (w) => w.name.toLowerCase().includes(q) || String(w.wardNumber).includes(q)
    );
  }, [wardsQuery.data, debouncedSearch]);

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const columns = [
    { key: 'wardNumber', header: 'Ward #', render: (w) => <span className="font-bold">#{w.wardNumber}</span> },
    { key: 'name', header: 'Ward Name', render: (w) => <span className="font-semibold text-slate-900">{w.name}</span> },
    {
      key: 'coords',
      header: 'Center Lat / Lng',
      render: (w) => (
        <span className="font-mono text-xs text-slate-600">
          {w.centerLat.toFixed(4)}, {w.centerLng.toFixed(4)}
        </span>
      ),
    },
    { key: 'assignedOfficialName', header: 'Assigned Official' },
    {
      key: 'walkabilityScore',
      header: 'Score',
      render: (w) => <ScoreBadge score={w.walkabilityScore} size="sm" />,
    },
    {
      key: 'actions',
      header: '',
      render: (w) => (
        <Button size="sm" variant="secondary" onClick={() => openEdit(w)}>
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          Edit
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Manage BBMP Wards</h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure ward centers and assign Ward Engineers.
          </p>
        </div>
        <Button variant="primary" onClick={openAdd}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Ward
        </Button>
      </div>

      <Card padding="p-4">
        <Input
          label="Search wards"
          placeholder="Search by ward name or number..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </Card>

      {wardsQuery.isLoading ? (
        <TableSkeleton rows={8} />
      ) : wardsQuery.isError ? (
        <ErrorState message={wardsQuery.error?.message} onRetry={wardsQuery.refetch} />
      ) : (
        <div className="space-y-4">
          <Table columns={columns} data={paginated} />
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={filtered.length}
            onPageChange={setPage}
          />
        </div>
      )}

      <Modal
        isOpen={Boolean(editingWard)}
        onClose={() => setEditingWard(null)}
        title={editingWard === 'new' ? 'Add BBMP Ward' : `Edit ${editingWard?.name}`}
      >
        <form onSubmit={handleSubmit((vals) => saveMutation.mutate(vals))} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Ward Number"
              type="number"
              error={errors.wardNumber?.message}
              {...register('wardNumber')}
            />
            <Input
              label="Ward Name"
              error={errors.name?.message}
              {...register('name')}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Center Latitude"
              type="number"
              step="0.0001"
              error={errors.centerLat?.message}
              {...register('centerLat')}
            />
            <Input
              label="Center Longitude"
              type="number"
              step="0.0001"
              error={errors.centerLng?.message}
              {...register('centerLng')}
            />
          </div>
          <Select
            label="Assigned Ward Engineer"
            options={[
              { value: '', label: 'Unassigned' },
              ...(officialsQuery.data || []).map((o) => ({
                value: o.id,
                label: `${o.name} (${o.email})`,
              })),
            ]}
            {...register('assignedOfficialId')}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setEditingWard(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting || saveMutation.isPending}>
              Save Ward
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
