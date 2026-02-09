/**
 * Page Layout Component
 * Main layout wrapper for pages
 */

export default function PageLayout({ children }) {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* TODO: Add Header */}
      <main className="container mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
