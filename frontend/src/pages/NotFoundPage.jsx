/**
 * 404 Not Found Page
 */

import { Link } from 'react-router-dom';
import { ROUTES } from '@/shared/lib/constants';
import Button from '@/shared/components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center gap-6 py-28 text-center">
      <div className="relative">
        <p className="text-8xl font-black text-white/[0.06]">404</p>
        <p className="absolute inset-0 flex items-center justify-center text-4xl font-bold text-emerald-400">
          404
        </p>
      </div>
      <div className="space-y-2">
        <h1 className="text-xl font-semibold text-white">Page not found</h1>
        <p className="max-w-sm text-sm text-slate-500">
          The page you are looking for does not exist or has been moved.
        </p>
      </div>
      <Link to={ROUTES.HOME}>
        <Button variant="secondary">Back to Dashboard</Button>
      </Link>
    </div>
  );
}
