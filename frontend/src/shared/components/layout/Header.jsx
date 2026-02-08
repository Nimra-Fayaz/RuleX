/**
 * Header Component
 */

import { Link } from 'react-router-dom';
import { ROUTES } from '@/shared/lib/constants';

export default function Header() {
  return (
    <header className="bg-white shadow">
      <nav className="container mx-auto px-4 py-4">
        <Link to={ROUTES.HOME}>Rulex</Link>
        {/* TODO: Add navigation links */}
      </nav>
    </header>
  );
}
