export function Card({ children, className = '', padding = 'p-6', ...props }) {
  return (
    <div
      className={`rounded-2xl border border-[#E6D6FF]/80 bg-white shadow-card ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`mb-4 flex flex-wrap items-start justify-between gap-3 ${className}`}>
      <div>
        <h3 className="font-heading text-base font-semibold text-[#25213A] sm:text-lg">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-[#77738A] sm:text-sm">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
