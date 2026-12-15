const BADGE_VARIANTS = {
  purple: 'bg-[#E6D6FF]/65 text-[#452078] border-[#B58AE8]/40',
  success: 'bg-green-50 text-[#16A34A] border-green-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  error: 'bg-red-50 text-[#DC2626] border-red-200',
  neutral: 'bg-[#F8F7FC] text-[#77738A] border-[#E6D6FF]',
};

export function Badge({ children, variant = 'purple', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${BADGE_VARIANTS[variant] || BADGE_VARIANTS.purple} ${className}`}
    >
      {children}
    </span>
  );
}
