import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { CheckCircle2, RotateCcw, PlusCircle } from 'lucide-react';
import { issuesApi } from '../../api/issuesApi';
import { useAuth } from '../../context/AuthContext';
import { ISSUE_STATUSES } from '../../utils/constants';
import { useDebounce } from '../../hooks/useDebounce';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import IssueCard from '../../components/IssueCard';
import BeforeAfterSlider from '../../components/BeforeAfterSlider';
import { CardSkeleton } from '../../components/ui/Skeleton';
import EmptyState, { ErrorState } from '../../components/ui/EmptyState';

export default function MyReportsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [page, setPage] = useState(1);

  const [verifyModal, setVerifyModal] = useState(null); // { issue, action: 'confirm' | 'reopen' }
  const [comment, setComment] = useState('');

  const query = useQuery({
    queryKey: ['my-reports', user?.id, status, debouncedSearch, page],
    queryFn: () =>
      issuesApi.list({
        reportedBy: user.id,
        status,
        search: debouncedSearch || undefined,
        page,
        limit: 9,
      }),
    enabled: Boolean(user?.id),
  });

  const confirmMutation = useMutation({
    mutationFn: ({ issueId, action, comment: text }) =>
      issuesApi.confirmFix(issueId, { action, comment: text }),
    onSuccess: (updated, vars) => {
      queryClient.invalidateQueries({ queryKey: ['my-reports'] });
      queryClient.invalidateQueries({ queryKey: ['issue', updated.id] });
      toast.success(
        vars.action === 'confirm'
          ? 'Fix verified! Thank you for closing the loop.'
          : 'Issue reopened and sent back to the Ward Engineer.'
      );
      setVerifyModal(null);
      setComment('');
    },
    onError: (err) => toast.error(err.message),
  });

  const data = query.data;
  const items = data?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">My Footpath Reports</h1>
          <p className="mt-1 text-sm text-slate-600">
            Verify completed repairs or reopen tickets if the footpath is still unsafe.
          </p>
        </div>
        <Link to="/citizen/report">
          <Button variant="primary">
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            New Report
          </Button>
        </Link>
      </div>

      <Card padding="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Search my reports"
            placeholder="Ticket ID, street, or category..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <Select
            label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Statuses' },
              ...ISSUE_STATUSES.map((s) => ({ value: s, label: s })),
            ]}
          />
        </div>
      </Card>

      {query.isLoading ? (
        <CardSkeleton count={3} />
      ) : query.isError ? (
        <ErrorState message={query.error?.message} onRetry={query.refetch} />
      ) : items.length ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((issue) => (
              <IssueCard
                key={issue.id}
                issue={issue}
                actionSlot={
                  issue.status === 'Fixed' ? (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        className="flex-1"
                        onClick={() => setVerifyModal({ issue, action: 'confirm' })}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Confirm Fix
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="flex-1"
                        onClick={() => setVerifyModal({ issue, action: 'reopen' })}
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Reopen
                      </Button>
                    </div>
                  ) : null
                }
              />
            ))}
          </div>
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            totalItems={data.total}
            onPageChange={setPage}
          />
        </>
      ) : (
        <EmptyState
          title="No reports match your filter"
          description="Try clearing filters or report a new footpath issue."
          action={
            <Link to="/citizen/report">
              <Button size="sm">Report Issue</Button>
            </Link>
          }
        />
      )}

      {/* Citizen Verification / Reopen Modal */}
      <Modal
        isOpen={Boolean(verifyModal)}
        onClose={() => {
          setVerifyModal(null);
          setComment('');
        }}
        title={
          verifyModal?.action === 'confirm'
            ? `Verify Fix for ${verifyModal?.issue?.id}`
            : `Reopen Issue ${verifyModal?.issue?.id}`
        }
        description="Compare the official's after photo with your original report."
        maxWidth="max-w-xl"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setVerifyModal(null);
                setComment('');
              }}
            >
              Cancel
            </Button>
            <Button
              variant={verifyModal?.action === 'confirm' ? 'primary' : 'danger'}
              loading={confirmMutation.isPending}
              onClick={() =>
                confirmMutation.mutate({
                  issueId: verifyModal.issue.id,
                  action: verifyModal.action,
                  comment,
                })
              }
            >
              {verifyModal?.action === 'confirm' ? 'Confirm Footpath is Safe' : 'Reopen Issue'}
            </Button>
          </>
        }
      >
        {verifyModal?.issue && (
          <div className="space-y-4">
            <BeforeAfterSlider
              beforeUrl={verifyModal.issue.beforePhotoUrl}
              afterUrl={verifyModal.issue.afterPhotoUrl}
            />
            <div>
              <label htmlFor="verify-comment" className="block text-sm font-medium text-slate-700 mb-1.5">
                {verifyModal.action === 'confirm'
                  ? 'Optional feedback on repair quality'
                  : 'Why does this need rework?'}
              </label>
              <textarea
                id="verify-comment"
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={
                  verifyModal.action === 'confirm'
                    ? 'e.g. Slabs are level and debris cleared!'
                    : 'e.g. Only half the stretch was repaired...'
                }
                className="block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
