export default function Select({ id, label, children, className = '', ref, ...props }) {
    return (
        <div className="space-y-1.5">
            {label && (
                <label htmlFor={id} className="block text-sm font-semibold text-[#1E293B]">
                    {label}
                </label>
            )}
            <select
                ref={ref}
                id={id}
                className={`block w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] transition-colors hover:border-[#94A3B8] focus:border-[#0F766E] ${className}`}
                {...props}
            >
                {children}
            </select>
        </div>
    );
}
