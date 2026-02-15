/**
 * Router Configuration
 */

import { createBrowserRouter } from 'react-router-dom';

// Layout
import AppLayout from '@/shared/components/layout/AppLayout';

// Pages
import HomePage from '@/pages/HomePage';
import RulesPage from '@/pages/RulesPage';
import CreateRulePage from '@/pages/CreateRulePage';
import EditRulePage from '@/pages/EditRulePage';
import NotFoundPage from '@/pages/NotFoundPage';

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/rules', element: <RulesPage /> },
      { path: '/rules/create', element: <CreateRulePage /> },
      { path: '/rules/:id/edit', element: <EditRulePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
