/**
 * Router Configuration
 */

import { createBrowserRouter } from 'react-router-dom';

// Pages
import HomePage from '@/pages/HomePage';
import RulesPage from '@/pages/RulesPage';
import CreateRulePage from '@/pages/CreateRulePage';
import NotFoundPage from '@/pages/NotFoundPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/rules',
    element: <RulesPage />,
  },
  {
    path: '/rules/create',
    element: <CreateRulePage />,
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);
