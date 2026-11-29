export function Card({ className = '', children, ...props }) {
    return (
        <div
            className={`rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs ${className}`}
            {...props}
        >
            {children}
        </div>
    );
}

export function CardHeader({ className = '', children }) {
    return <div className={`mb-4 ${className}`}>{children}</div>;
}

export function CardTitle({ as: Tag = 'h2', className = '', children }) {
    return (
        <Tag className={`text-lg font-semibold tracking-tight text-[#0F172A] ${className}`}>
            {children}
        </Tag>
    );
}

export function CardDescription({ className = '', children }) {
    return <p className={`mt-1 text-sm text-[#475569] ${className}`}>{children}</p>;
}
