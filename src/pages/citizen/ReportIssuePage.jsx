import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Camera,
  MapPin,
  FileText,
  CheckCircle2,
  Crosshair,
  AlertTriangle,
  ThumbsUp,
  ArrowLeft,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { wardsApi } from '../../api/wardsApi';
import { issuesApi } from '../../api/issuesApi';
import { useAuth } from '../../context/AuthContext';
import {
  AFFECTS_OPTIONS,
  BENGALURU_CENTER,
  ISSUE_CATEGORIES,
  ISSUE_SEVERITIES,
  SLA_HOURS_BY_SEVERITY,
} from '../../utils/constants';
import { findNearestWard, formatDistance, reverseGeocode } from '../../utils/geo';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import FileDropzone from '../../components/FileDropzone';
import MapPicker from '../../components/MapPicker';
import StatusChip from '../../components/StatusChip';

const STEPS = [
  { num: 1, title: 'Photo', icon: Camera },
  { num: 2, title: 'Location', icon: MapPin },
  { num: 3, title: 'Details', icon: FileText },
  { num: 4, title: 'Review', icon: CheckCircle2 },
];

export default function ReportIssuePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [step, setStep] = useState(1);
  const [photo, setPhoto] = useState(null);
  const [lat, setLat] = useState(BENGALURU_CENTER[0]);
  const [lng, setLng] = useState(BENGALURU_CENTER[1]);
  const [address, setAddress] = useState('');
  const [wardId, setWardId] = useState(user?.wardId || 'w-151');
  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);

  const [category, setCategory] = useState(ISSUE_CATEGORIES[1]);
  const [severity, setSeverity] = useState('Medium');
  const [description, setDescription] = useState('');
  const [affects, setAffects] = useState([]);
  const [errors, setErrors] = useState({});
  const [submittedResult, setSubmittedResult] = useState(null);

  const wardsQuery = useQuery({
    queryKey: ['wards'],
    queryFn: () => wardsApi.list(),
  });

  const wards = wardsQuery.data || [];

  // Duplicate detection within 50m
  const nearbyQuery = useQuery({
    queryKey: ['nearby-duplicates', lat, lng],
    queryFn: () => issuesApi.getNearby(lat, lng, 50),
    enabled: step >= 2 && Number.isFinite(lat) && Number.isFinite(lng),
  });

  const upvoteMutation = useMutation({
    mutationFn: (issueId) => issuesApi.upvote(issueId),
    onSuccess: (res, issueId) => {
      queryClient.invalidateQueries({ queryKey: ['nearby-duplicates'] });
      toast.success(`Upvoted ${issueId} (${res.upvotes} votes). Thank you for avoiding duplicates!`);
    },
    onError: (err) => toast.error(err.message),
  });

  const submitMutation = useMutation({
    mutationFn: (payload) => issuesApi.create(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['my-reports'] });
      queryClient.invalidateQueries({ queryKey: ['map-issues'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      queryClient.invalidateQueries({ queryKey: ['analytics-summary'] });
      setSubmittedResult(res);
      toast.success(`Report ${res.issue.id} submitted!`);
    },
    onError: (err) => toast.error(err.message || 'Failed to submit report'),
  });

  async function applyCoordinates(newLat, newLng) {
    setLat(newLat);
    setLng(newLng);
    const nearest = findNearestWard(newLat, newLng, wards);
    if (nearest) {
      setWardId(nearest.id);
    }
    setGeocoding(true);
    try {
      const resolved = await reverseGeocode(newLat, newLng, nearest?.name || 'Bengaluru');
      setAddress(resolved);
    } finally {
      setGeocoding(false);
    }
  }

  // If photo has EXIF GPS, pre-populate location automatically
  useEffect(() => {
    if (photo?.exifGps && wards.length) {
      applyCoordinates(photo.exifGps.lat, photo.exifGps.lng);
      toast.success('GPS coordinates extracted from photo EXIF!');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo?.exifGps]);

  function handleBrowserGeolocation() {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await applyCoordinates(
          Number(pos.coords.latitude.toFixed(6)),
          Number(pos.coords.longitude.toFixed(6))
        );
        setLocating(false);
        toast.success('Location detected');
      },
      () => {
        setLocating(false);
        // Fallback to user's home ward center for smooth demo
        const homeWard = wards.find((w) => w.id === wardId) || wards[0];
        if (homeWard) {
          applyCoordinates(homeWard.centerLat, homeWard.centerLng);
          toast('GPS permission denied — pinned to your ward center. Drag pin to adjust.', {
            icon: '📍',
          });
        }
      }
    );
  }

  function toggleAffects(opt) {
    setAffects((prev) =>
      prev.includes(opt) ? prev.filter((item) => item !== opt) : [...prev, opt]
    );
  }

  function validateStep(currentStep) {
    const nextErrors = {};
    if (currentStep === 1 && !photo?.previewUrl) {
      nextErrors.photo = 'Please capture or upload a photo of the footpath issue.';
    }
    if (currentStep === 2) {
      if (!address.trim()) nextErrors.address = 'Please enter or detect the street address.';
      if (!wardId) nextErrors.wardId = 'Please select a BBMP ward.';
    }
    if (currentStep === 3) {
      if (!category) nextErrors.category = 'Select a category.';
      if (description.trim().length < 10) {
        nextErrors.description = 'Please describe the issue in at least 10 characters.';
      }
      if (description.length > 300) {
        nextErrors.description = 'Description must be 300 characters or fewer.';
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function goNext() {
    if (validateStep(step)) {
      if (step === 1 && !address && wards.length) {
        const w = wards.find((item) => item.id === wardId) || wards[0];
        applyCoordinates(w.centerLat, w.centerLng);
      }
      setStep((s) => Math.min(4, s + 1));
    }
  }

  function handleFinalSubmit() {
    submitMutation.mutate({
      category,
      severity,
      description: description.trim(),
      wardId,
      address: address.trim(),
      lat,
      lng,
      affects,
      photoFile: photo?.file,
      photoPreviewUrl: photo?.previewUrl,
    });
  }

  function resetWizard() {
    setStep(1);
    setPhoto(null);
    setAddress('');
    setDescription('');
    setAffects([]);
    setSubmittedResult(null);
  }

  if (submittedResult) {
    const { issue, slaHours } = submittedResult;
    return (
      <div className="max-w-xl mx-auto py-8">
        <Card className="text-center p-8 space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Report Submitted!</h1>
          <p className="text-sm text-slate-600">
            Your footpath hazard report has been logged and assigned to{' '}
            <strong>{issue.assignedOfficialName || 'the Ward Engineer'}</strong>.
          </p>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-2 gap-3 text-left text-sm">
            <div>
              <p className="text-xs text-slate-500">Ticket ID</p>
              <p className="font-extrabold text-brand-700">{issue.id}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Expected SLA</p>
              <p className="font-bold text-slate-900">{slaHours} hours</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Ward</p>
              <p className="font-semibold text-slate-900">{issue.wardName}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Status</p>
              <StatusChip status={issue.status} size="sm" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link to={`/issues/${issue.id}`}>
              <Button variant="primary">View Ticket Status</Button>
            </Link>
            <Button variant="secondary" onClick={resetWizard}>
              Report Another Issue
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const selectedWard = wards.find((w) => w.id === wardId);
  const nearbyDuplicates = nearbyQuery.data || [];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Report a Footpath Issue</h1>
        <p className="mt-1 text-sm text-slate-600">
          Complete the 4 quick steps below to alert your BBMP Ward Engineer.
        </p>
      </div>

      {/* Stepper */}
      <nav aria-label="Report progress" className="grid grid-cols-4 gap-2">
        {STEPS.map((s) => {
          const Icon = s.icon;
          const active = step === s.num;
          const done = step > s.num;
          return (
            <div
              key={s.num}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                active
                  ? 'border-brand-600 bg-brand-50 text-brand-800'
                  : done
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-white text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {s.num}. {s.title}
              </span>
            </div>
          );
        })}
      </nav>

      <Card className="space-y-5">
        {/* Step 1: Photo */}
        {step === 1 && (
          <div className="space-y-4">
            <FileDropzone
              label="Step 1: Capture or upload photo"
              required
              value={photo}
              onChange={(val) => {
                setPhoto(val);
                setErrors({});
              }}
              error={errors.photo}
            />
            <p className="text-xs text-slate-500">
              Tip: Photos taken with GPS enabled automatically pin the exact street location in Step 2.
            </p>
          </div>
        )}

        {/* Step 2: Location */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">Pin Exact Location</h2>
                <p className="text-xs text-slate-500">
                  Click the map, drag the pin, or auto-detect your GPS.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleBrowserGeolocation}
                loading={locating}
              >
                <Crosshair className="h-4 w-4" aria-hidden="true" />
                Use My GPS
              </Button>
            </div>

            <MapPicker
              lat={lat}
              lng={lng}
              onChange={(newLat, newLng) => applyCoordinates(newLat, newLng)}
              heightClass="h-64"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Input
                  label="Street / Landmark Address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. 100 Feet Road, near BDA Complex"
                  error={errors.address}
                />
                {geocoding && (
                  <p className="mt-1 text-xs text-slate-500 flex items-center gap-1">
                    <Loader2 className="h-3 w-3 animate-spin" /> Resolving address...
                  </p>
                )}
              </div>

              <Select
                label="BBMP Ward (auto-detected, override if needed)"
                value={wardId}
                onChange={(e) => setWardId(e.target.value)}
                error={errors.wardId}
                options={wards.map((w) => ({
                  value: w.id,
                  label: `#${w.wardNumber} ${w.name}`,
                }))}
              />
            </div>

            {/* Duplicate warning within 50m */}
            {nearbyDuplicates.length > 0 && (
              <div
                role="region"
                aria-label="Possible duplicate issues nearby"
                className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-2.5"
              >
                <div className="flex items-start gap-2 text-amber-900">
                  <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-bold">
                      Similar open issue(s) found within 50 m
                    </h3>
                    <p className="text-xs text-amber-800">
                      Upvoting an existing report boosts its priority faster than creating a duplicate.
                    </p>
                  </div>
                </div>
                <div className="space-y-2">
                  {nearbyDuplicates.slice(0, 3).map((dup) => (
                    <div
                      key={dup.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white border border-amber-200 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <Link to={`/issues/${dup.id}`} className="font-bold text-slate-900 hover:underline">
                          {dup.id} · {dup.category}
                        </Link>
                        <p className="text-slate-500">
                          {formatDistance(dup.distanceMeters)} away · {dup.status}
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => upvoteMutation.mutate(dup.id)}
                        loading={upvoteMutation.isPending}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                        Upvote instead ({dup.upvotes})
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 3: Category, Severity, Description, Affects */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Issue Category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                error={errors.category}
                options={ISSUE_CATEGORIES}
              />

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Severity (sets SLA target)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {ISSUE_SEVERITIES.map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setSeverity(sev)}
                      className={`rounded-lg border py-2 text-xs font-semibold transition-colors ${
                        severity === sev
                          ? 'border-brand-600 bg-brand-50 text-brand-800'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {sev} ({SLA_HOURS_BY_SEVERITY[sev]}h)
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="issue-desc" className="block text-sm font-medium text-slate-700">
                  Description <span className="text-red-500">*</span>
                </label>
                <span
                  className={`text-xs font-medium ${
                    description.length > 300 ? 'text-red-600' : 'text-slate-500'
                  }`}
                >
                  {description.length}/300
                </span>
              </div>
              <textarea
                id="issue-desc"
                rows={4}
                maxLength={320}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the hazard, landmark, and how it blocks pedestrian movement..."
                className="block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
              />
              {errors.description && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                  {errors.description}
                </p>
              )}
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-700 mb-2">
                Who does this especially affect? (optional)
              </span>
              <div className="flex flex-wrap gap-2">
                {AFFECTS_OPTIONS.map((opt) => {
                  const selected = affects.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleAffects(opt)}
                      aria-pressed={selected}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        selected
                          ? 'border-brand-600 bg-brand-600 text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Review */}
        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900">Review Your Report</h2>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              {photo?.previewUrl && (
                <img
                  src={photo.previewUrl}
                  alt="Review footpath photo"
                  className="sm:col-span-5 h-44 w-full rounded-xl object-cover border border-slate-200"
                />
              )}
              <dl className="sm:col-span-7 space-y-2 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">Category & Severity</dt>
                  <dd className="font-semibold text-slate-900">
                    {category} · {severity} ({SLA_HOURS_BY_SEVERITY[severity]}h SLA)
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Ward & Location</dt>
                  <dd className="font-semibold text-slate-900">
                    {selectedWard?.name} (#{selectedWard?.wardNumber}) — {address}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Coordinates</dt>
                  <dd className="font-mono text-xs text-slate-700">
                    {lat}, {lng}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Description</dt>
                  <dd className="text-slate-700">{description}</dd>
                </div>
                {affects.length > 0 && (
                  <div>
                    <dt className="text-xs text-slate-500">Affects</dt>
                    <dd className="text-slate-700">{affects.join(', ')}</dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <Button
            type="button"
            variant="secondary"
            disabled={step === 1 || submitMutation.isPending}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </Button>

          {step < 4 ? (
            <Button type="button" variant="primary" onClick={goNext}>
              Continue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              loading={submitMutation.isPending}
              onClick={handleFinalSubmit}
            >
              Submit Report
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
