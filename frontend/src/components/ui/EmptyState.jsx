export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#B58AE8]/60 bg-[#F8F7FC]/70 px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6D6FF]/60 text-[#7027C8]">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h4 className="font-heading text-base font-semibold text-[#25213A]">{title}</h4>
      {description && <p className="mt-1.5 max-w-md text-sm text-[#77738A]">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
