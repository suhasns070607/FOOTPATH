import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ArrowLeft, AlertTriangle, CheckCircle2, Wrench, XCircle } from 'lucide-react';
import { issuesApi } from '../../api/issuesApi';
import { haversineDistanceMeters, formatDistance } from '../../utils/geo';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import StatusChip, { SeverityBadge, SlaBadge } from '../../components/StatusChip';
import FileDropzone from '../../components/FileDropzone';
import MapPicker from '../../components/MapPicker';
import Timeline from '../../components/Timeline';
import { CardSkeleton } from '../../components/ui/Skeleton';
import { ErrorState } from '../../components/ui/EmptyState';

export default function ResolveIssuePage() {
  const { issueId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [workNotes, setWorkNotes] = useState('');
  const [afterPhoto, setAfterPhoto] = useState(null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  const issueQuery = useQuery({
    queryKey: ['issue', issueId],
    queryFn: () => issuesApi.getById(issueId),
  });

  const updateMutation = useMutation({
    mutationFn: (payload) => issuesApi.updateStatus(issueId, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(['issue', issueId], updated);
      queryClient.invalidateQueries({ queryKey: ['official-queue'] });
      queryClient.invalidateQueries({ queryKey: ['official-issues'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      toast.success(`Ticket ${updated.id} updated to ${updated.status}`);
      if (updated.status === 'Fixed' || updated.status === 'Rejected') {
        navigate('/official/issues');
      }
    },
    onError: (err) => toast.error(err.message),
  });

  const issue = issueQuery.data;

  const exifDistance = useMemo(() => {
    if (!issue || !afterPhoto?.exifGps) return null;
    return haversineDistanceMeters(
      issue.lat,
      issue.lng,
      afterPhoto.exifGps.lat,
      afterPhoto.exifGps.lng
    );
  }, [issue, afterPhoto]);

  if (issueQuery.isLoading) {
    return <CardSkeleton count={3} />;
  }

  if (issueQuery.isError) {
    return <ErrorState message={issueQuery.error?.message} onRetry={issueQuery.refetch} />;
  }

  const hasAfterPhoto = Boolean(afterPhoto?.previewUrl || issue.afterPhotoUrl);
  const isClosed = ['Fixed', 'Verified', 'Rejected'].includes(issue.status);

  function handleMarkInProgress() {
    updateMutation.mutate({
      status: 'In Progress',
      workNotes: workNotes.trim() || 'Inspection started; crew dispatched.',
    });
  }

  function handleMarkFixed() {
    if (!hasAfterPhoto) {
      toast.error('Please upload an "after" photo before marking as Fixed.');
      return;
    }
    updateMutation.mutate({
      status: 'Fixed',
      workNotes: workNotes.trim() || 'Repair completed and after-photo uploaded.',
      afterPhotoFile: afterPhoto?.file,
      afterPhotoPreviewUrl: afterPhoto?.previewUrl || issue.afterPhotoUrl,
    });
  }

  function handleRejectConfirm() {
    if (rejectionReason.trim().length < 10) {
      toast.error('Please provide a clear rejection reason (at least 10 characters).');
      return;
    }
    setRejectModalOpen(false);
    updateMutation.mutate({
      status: 'Rejected',
      rejectionReason: rejectionReason.trim(),
      auditNote: `Rejected: ${rejectionReason.trim()}`,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/official/issues"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Assigned Queue
        </Link>
        <div className="flex items-center gap-2">
          <StatusChip status={issue.status} />
          <SeverityBadge severity={issue.severity} />
          <SlaBadge issue={issue} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Report + Side-by-side Before/After + Action Form */}
        <div className="lg:col-span-8 space-y-6">
          <Card>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              {issue.id} · {issue.category}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {issue.address} ({issue.wardName})
            </p>
            <p className="mt-3 text-sm text-slate-700 bg-slate-50 rounded-xl p-3.5 border border-slate-100">
              {issue.description}
            </p>

            {/* Side by side Before & After Preview */}
            <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Citizen Before Photo
                </p>
                <img
                  src={issue.beforePhotoUrl}
                  alt="Citizen reported before condition"
                  className="h-56 w-full rounded-xl object-cover border border-slate-200"
                />
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-brand-700 mb-2">
                  Official After Photo (Required to Close)
                </p>
                {afterPhoto?.previewUrl || issue.afterPhotoUrl ? (
                  <img
                    src={afterPhoto?.previewUrl || issue.afterPhotoUrl}
                    alt="Official after repair preview"
                    className="h-56 w-full rounded-xl object-cover border border-brand-300"
                  />
                ) : (
                  <div className="h-56 w-full rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-xs text-slate-500 p-4 text-center">
                    Upload an after photo below to preview side-by-side.
                  </div>
                )}
              </div>
            </div>
          </Card>

          <Card className="space-y-4">
            <h2 className="text-base font-bold text-slate-900">Update Work & Upload After Photo</h2>

            <FileDropzone
              label='Upload "After" Photo Proof'
              required
              value={afterPhoto}
              onChange={setAfterPhoto}
              hint="Required before clicking Mark as Fixed. EXIF GPS is checked against report coordinates."
            />

            {exifDistance !== null && exifDistance > 100 && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900"
              >
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <p className="font-bold">EXIF Location Mismatch Warning</p>
                  <p className="mt-0.5">
                    The after photo GPS is <strong>{formatDistance(exifDistance)}</strong> away from the reported coordinates (threshold: 100 m). Please verify you uploaded the photo for the correct site.
                  </p>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="work-notes" className="block text-sm font-medium text-slate-700 mb-1.5">
                Work Notes
              </label>
              <textarea
                id="work-notes"
                rows={3}
                value={workNotes}
                onChange={(e) => setWorkNotes(e.target.value)}
                placeholder="Describe repair materials used, slab replacements, or encroachment clearance..."
                className="block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap gap-2.5">
                {issue.status === 'Assigned' && (
                  <Button
                    type="button"
                    variant="secondary"
                    loading={updateMutation.isPending}
                    onClick={handleMarkInProgress}
                  >
                    <Wrench className="h-4 w-4" aria-hidden="true" />
                    Mark In Progress
                  </Button>
                )}

                <Button
                  type="button"
                  variant="primary"
                  disabled={!hasAfterPhoto || isClosed}
                  loading={updateMutation.isPending}
                  onClick={handleMarkFixed}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Mark as Fixed
                </Button>
              </div>

              {!isClosed && (
                <Button
                  type="button"
                  variant="danger"
                  onClick={() => setRejectModalOpen(true)}
                  disabled={updateMutation.isPending}
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  Rejected / Cannot Fix
                </Button>
              )}
            </div>
            {!hasAfterPhoto && !isClosed && (
              <p className="text-xs text-slate-500">
                * &ldquo;Mark as Fixed&rdquo; stays disabled until an after photo is attached.
              </p>
            )}
          </Card>
        </div>

        {/* Right: Map & Audit History */}
        <div className="lg:col-span-4 space-y-6">
          <Card>
            <h2 className="text-base font-bold text-slate-900 mb-3">Site Location</h2>
            <MapPicker
              lat={issue.lat}
              lng={issue.lng}
              interactive={false}
              status={issue.status}
              heightClass="h-52"
              zoom={16}
            />
            <p className="mt-2 font-mono text-xs text-slate-500">
              {issue.lat}, {issue.lng}
            </p>
          </Card>

          <Card>
            <h2 className="text-base font-bold text-slate-900 mb-4">Audit History</h2>
            <Timeline events={issue.auditLogs} />
          </Card>
        </div>
      </div>

      {/* Mandatory Rejection Reason Modal */}
      <Modal
        isOpen={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title={`Reject / Cannot Fix (${issue.id})`}
        description="Provide a mandatory reason visible to the citizen and BBMP admin."
        footer={
          <>
            <Button variant="secondary" onClick={() => setRejectModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={updateMutation.isPending}
              onClick={handleRejectConfirm}
            >
              Confirm Rejection
            </Button>
          </>
        }
      >
        <div>
          <label htmlFor="reject-reason" className="block text-sm font-medium text-slate-700 mb-1.5">
            Reason <span className="text-red-500">*</span>
          </label>
          <textarea
            id="reject-reason"
            rows={4}
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="e.g. Private gated property outside BBMP road right-of-way, or duplicate ticket..."
            className="block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200"
          />
        </div>
      </Modal>
    </div>
  );
}
