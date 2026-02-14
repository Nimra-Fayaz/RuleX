/**
 * Card Component
 * Glass-style dark card with subtle border glow
 */

export default function Card({ children, className = '', hover = false, ...props }) {
  return (
    <div
      className={`
        rounded-2xl border border-white/[0.06] bg-white/[0.03]
        ${hover ? 'transition-all duration-200 hover:border-white/[0.1] hover:bg-white/[0.05]' : ''}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return <div className={`px-5 py-4 border-b border-white/[0.06] ${className}`}>{children}</div>;
}

export function CardBody({ children, className = '' }) {
  return <div className={`px-5 py-4 ${className}`}>{children}</div>;
}

export function CardFooter({ children, className = '' }) {
  return <div className={`px-5 py-3 border-t border-white/[0.06] ${className}`}>{children}</div>;
}
