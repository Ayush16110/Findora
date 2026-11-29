export default function Textarea({
    id,
    label,
    required = false,
    error,
    hint,
    rows = 4,
    className = '',
    ref,
    ...props
}) {
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ');

    return (
        <div className="space-y-1.5">
            {label && (
                <label htmlFor={id} className="block text-sm font-semibold text-[#1E293B]">
                    {label}{' '}
                    {required && (
                        <span className="text-xs font-normal text-[#64748B]">(required)</span>
                    )}
                </label>
            )}
            <textarea
                ref={ref}
                id={id}
                rows={rows}
                aria-invalid={Boolean(error)}
                aria-describedby={describedBy || undefined}
                className={`block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-colors ${
                    error
                        ? 'border-[#DC2626] bg-[#FEF2F2]/40'
                        : 'border-[#CBD5E1] hover:border-[#94A3B8] focus:border-[#0F766E]'
                } disabled:bg-[#F1F5F9] disabled:text-[#64748B] ${className}`}
                {...props}
            />
            {hint && (
                <p id={hintId} className="text-xs text-[#64748B]">
                    {hint}
                </p>
            )}
            {error && (
                <p id={errorId} className="text-xs font-medium text-[#DC2626]" role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}
