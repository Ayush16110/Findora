import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';
import Button from './Button';

export function LoadingState({ message = 'Loading...' }) {
    return (
        <div
            className="flex items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-6 py-12 text-sm font-medium text-[#475569]"
            role="status"
            aria-live="polite"
        >
            {message}
        </div>
    );
}

export function ErrorBanner({ message, errors = [], onRetry }) {
    if (!message) return null;

    return (
        <div
            className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-[#991B1B]"
            role="alert"
        >
            <div className="flex items-start gap-2.5">
                <AlertCircle
                    size={18}
                    className="mt-0.5 shrink-0 text-[#DC2626]"
                    aria-hidden="true"
                />
                <div>
                    <p className="text-sm font-semibold">{message}</p>
                    {errors.length > 0 && (
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs">
                            {errors.map((err, idx) => (
                                <li key={`${err.field || 'error'}-${idx}`}>
                                    {err.field ? `${err.field}: ` : ''}
                                    {err.message}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
            {onRetry && (
                <Button variant="outline" size="sm" onClick={onRetry} className="shrink-0">
                    <RefreshCw size={14} aria-hidden="true" />
                    Retry
                </Button>
            )}
        </div>
    );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action = null }) {
    return (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-12 text-center">
            <div
                className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#E6F4F1] text-[#0F766E]"
                aria-hidden="true"
            >
                <Icon size={22} />
            </div>
            <h2 className="text-base font-semibold text-[#0F172A]">{title}</h2>
            {description && <p className="mt-1 max-w-md text-sm text-[#475569]">{description}</p>}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}
