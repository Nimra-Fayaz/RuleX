/**
 * AppLayout Component
 * Sidebar + content area with ambient lighting
 */

import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useUiStore } from '@/shared/stores/uiStore';

export default function AppLayout() {
  const { sidebarOpen, toggleSidebar } = useUiStore();

  return (
    <div className="relative flex min-h-screen bg-[#0b0f12] text-slate-100">
      {/* Ambient glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/3 h-96 w-96 rounded-full bg-emerald-600/[0.03] blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-sky-600/[0.02] blur-[100px]" />
      </div>

      {/* Sidebar */}
      <Sidebar />

      {/* Main content */}
      <div
        className={`relative flex flex-1 flex-col transition-all duration-300 ${
          sidebarOpen ? 'lg:ml-60' : 'lg:ml-[68px]'
        }`}
      >
        {/* Top bar (mobile hamburger + breadcrumb area) */}
        <header className="sticky top-0 z-30 flex h-16 items-center border-b border-white/[0.06] bg-[#0b0f12]/80 px-4 backdrop-blur-xl lg:px-8">
          {/* Mobile hamburger */}
          <button
            onClick={toggleSidebar}
            className="mr-3 rounded-lg p-2 text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white lg:hidden"
            aria-label="Open menu"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
              />
            </svg>
          </button>

          {/* Spacer -- breadcrumbs or page title can go here later */}
          <div className="flex-1" />
        </header>

        {/* Page content */}
        <main className="flex-1 px-4 py-8 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
