import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  ThumbsUp,
  MapPin,
  MessageSquare,
  Send,
  Users,
  AlertTriangle,
} from 'lucide-react';
import { issuesApi } from '../../api/issuesApi';
import { useAuth } from '../../context/AuthContext';
import { formatDateTime } from '../../utils/date';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import StatusChip, { SeverityBadge, SlaBadge } from '../../components/StatusChip';
import BeforeAfterSlider from '../../components/BeforeAfterSlider';
import MapPicker from '../../components/MapPicker';
import Timeline, { StatusProgressBar } from '../../components/Timeline';
import { CardSkeleton } from '../../components/ui/Skeleton';
import { ErrorState } from '../../components/ui/EmptyState';

export default function IssueDetailPage() {
  const { issueId } = useParams();
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [commentText, setCommentText] = useState('');

  const issueQuery = useQuery({
    queryKey: ['issue', issueId],
    queryFn: () => issuesApi.getById(issueId),
  });

  const upvoteMutation = useMutation({
    mutationFn: () => issuesApi.upvote(issueId),
    onSuccess: (res) => {
      queryClient.setQueryData(['issue', issueId], (old) =>
        old ? { ...old, upvotes: res.upvotes } : old
      );
      toast.success(res.hasUpvoted ? 'Upvoted — thanks for corroborating!' : 'Upvote removed');
    },
    onError: (err) => toast.error(err.message),
  });

  const commentMutation = useMutation({
    mutationFn: (text) => issuesApi.addComment(issueId, text),
    onSuccess: (newComment) => {
      setCommentText('');
      queryClient.setQueryData(['issue', issueId], (old) =>
        old ? { ...old, comments: [...(old.comments || []), newComment] } : old
      );
      toast.success('Comment posted');
    },
    onError: (err) => toast.error(err.message),
  });

  if (issueQuery.isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
        <CardSkeleton count={3} />
      </div>
    );
  }

  if (issueQuery.isError) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
        <ErrorState message={issueQuery.error?.message} onRetry={issueQuery.refetch} />
      </div>
    );
  }

  const issue = issueQuery.data;
  const uid = user?.id || 'anonymous-guest';
  const hasUpvoted = issue.upvotedBy?.includes(uid);

  function handleCommentSubmit(e) {
    e.preventDefault();
    if (!commentText.trim()) return;
    commentMutation.mutate(commentText);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/map"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Issue Map
        </Link>
        {user?.role === 'official' && (
          <Link to={`/official/issues/${issue.id}`}>
            <Button size="sm" variant="primary">
              Manage / Resolve in Official Portal
            </Button>
          </Link>
        )}
      </div>

      {/* Header */}
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {issue.id}
              </span>
              <StatusChip status={issue.status} />
              <SeverityBadge severity={issue.severity} />
              <SlaBadge issue={issue} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {issue.category}
            </h1>
            <p className="text-sm text-slate-600 flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-brand-600 shrink-0" aria-hidden="true" />
              <span>
                {issue.address} ·{' '}
                <Link to={`/wards/${issue.wardId}`} className="font-semibold text-brand-700 hover:underline">
                  {issue.wardName}
                </Link>
              </span>
            </p>
          </div>

          <Button
            variant={hasUpvoted ? 'primary' : 'outline'}
            onClick={() => upvoteMutation.mutate()}
            loading={upvoteMutation.isPending}
          >
            <ThumbsUp className="h-4 w-4" aria-hidden="true" />
            I face this too ({issue.upvotes})
          </Button>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-100">
          <StatusProgressBar currentStatus={issue.status} />
        </div>
      </Card>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <h2 className="text-base font-bold text-slate-900 mb-3">
              {issue.afterPhotoUrl ? 'Before & After Comparison' : 'Reported Photo'}
            </h2>
            <BeforeAfterSlider
              beforeUrl={issue.beforePhotoUrl}
              afterUrl={issue.afterPhotoUrl}
              beforeAlt={`Before photo of ${issue.category}`}
              afterAlt={`After photo of ${issue.category} repair`}
            />
          </Card>

          <Card>
            <h2 className="text-base font-bold text-slate-900 mb-2">Issue Description</h2>
            <p className="text-sm text-slate-700 leading-relaxed">{issue.description}</p>

            {issue.affects?.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  Especially affects:
                </span>
                {issue.affects.map((tag) => (
                  <Badge key={tag} tone="amber">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}

            {issue.workNotes && (
              <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-900">
                <p className="font-bold mb-1">Ward Engineer Work Notes</p>
                <p>{issue.workNotes}</p>
              </div>
            )}

            {issue.status === 'Rejected' && issue.rejectionReason && (
              <div className="mt-4 rounded-xl bg-slate-100 border border-slate-300 p-3.5 text-xs text-slate-800 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-slate-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Rejection Reason</p>
                  <p>{issue.rejectionReason}</p>
                </div>
              </div>
            )}
          </Card>

          {/* Comments Section */}
          <Card>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
              <MessageSquare className="h-4 w-4 text-brand-600" aria-hidden="true" />
              Community Updates & Comments ({issue.comments?.length || 0})
            </h2>

            <div className="space-y-3 mb-5">
              {issue.comments?.length ? (
                issue.comments.map((c) => (
                  <div key={c.id} className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                    <div className="flex items-center justify-between gap-2 text-xs mb-1">
                      <span className="font-bold text-slate-900">
                        {c.authorName}{' '}
                        <span className="font-medium capitalize text-brand-700">
                          ({c.authorRole})
                        </span>
                      </span>
                      <span className="text-slate-400">{formatDateTime(c.createdAt)}</span>
                    </div>
                    <p className="text-sm text-slate-700">{c.text}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">No comments yet. Add an update below.</p>
              )}
            </div>

            {isAuthenticated ? (
              <form onSubmit={handleCommentSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Share an on-ground observation..."
                  aria-label="Write a comment"
                  className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
                />
                <Button
                  type="submit"
                  size="sm"
                  loading={commentMutation.isPending}
                  disabled={!commentText.trim()}
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Post
                </Button>
              </form>
            ) : (
              <p className="text-xs text-slate-500">
                <Link to="/login" className="font-semibold text-brand-700 hover:underline">
                  Sign in
                </Link>{' '}
                to add comments or verify repairs.
              </p>
            )}
          </Card>
        </div>

        {/* Right Column: Mini Map + Audit Timeline */}
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <h2 className="text-base font-bold text-slate-900 mb-3">Exact Location</h2>
            <MapPicker
              lat={issue.lat}
              lng={issue.lng}
              interactive={false}
              status={issue.status}
              heightClass="h-56"
              zoom={16}
            />
            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-slate-50 p-2.5">
                <dt className="text-slate-500">Reported by</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">{issue.reporterName}</dd>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5">
                <dt className="text-slate-500">Assigned Engineer</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">
                  {issue.assignedOfficialName || 'Pending Assignment'}
                </dd>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5">
                <dt className="text-slate-500">Reported On</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">
                  {formatDateTime(issue.createdAt)}
                </dd>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5">
                <dt className="text-slate-500">SLA Deadline</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">
                  {formatDateTime(issue.slaDeadline)}
                </dd>
              </div>
            </dl>
          </Card>

          <Card>
            <h2 className="text-base font-bold text-slate-900 mb-4">Status Audit Log</h2>
            <Timeline events={issue.auditLogs} />
          </Card>
        </div>
      </div>
    </div>
  );
}
