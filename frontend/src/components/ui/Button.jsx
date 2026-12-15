import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-[#7027C8] text-white hover:bg-[#452078] focus:ring-[#7027C8]/40 border border-transparent shadow-sm',
  secondary:
    'bg-white text-[#452078] border border-[#E6D6FF] hover:bg-[#F8F7FC] focus:ring-[#7027C8]/25',
  ghost: 'bg-transparent text-[#25213A] hover:bg-[#E6D6FF]/35 border border-transparent',
  danger: 'bg-[#DC2626] text-white hover:bg-red-700 focus:ring-red-500/30 border border-transparent',
  subtle: 'bg-[#E6D6FF]/50 text-[#452078] hover:bg-[#E6D6FF] border border-transparent',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg',
  md: 'px-4 py-2.5 text-sm rounded-xl',
  lg: 'px-5 py-3 text-base rounded-xl',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
