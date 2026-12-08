import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import Button from '../../components/ui/Button';

export default function ForbiddenPage() {
  return (
    <div className="min-h-[65vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 text-red-600 mb-4">
        <ShieldAlert className="h-8 w-8" aria-hidden="true" />
      </div>
      <h1 className="text-3xl font-extrabold text-slate-900">403 — Access Restricted</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        Your current account role does not have permission to open this workspace.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/">
          <Button variant="primary">Go Home</Button>
        </Link>
        <Link to="/login">
          <Button variant="secondary">Switch Account</Button>
        </Link>
      </div>
    </div>
  );
}
