import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { removeToast, selectToasts } from '../../redux/slices/uiSlice';

const TOAST_STYLES = {
    success: {
        classes: 'border-[#BBF7D0] bg-white text-[#0F172A]',
        iconClass: 'text-[#16A34A]',
        Icon: CheckCircle2,
    },
    error: {
        classes: 'border-[#FECACA] bg-white text-[#0F172A]',
        iconClass: 'text-[#DC2626]',
        Icon: XCircle,
    },
    warning: {
        classes: 'border-[#FDE68A] bg-white text-[#0F172A]',
        iconClass: 'text-[#D97706]',
        Icon: AlertTriangle,
    },
    info: {
        classes: 'border-[#CBD5E1] bg-white text-[#0F172A]',
        iconClass: 'text-[#0F766E]',
        Icon: Info,
    },
};

function ToastItem({ toast }) {
    const dispatch = useDispatch();
    const config = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
    const Icon = config.Icon;

    useEffect(() => {
        const timer = setTimeout(() => {
            dispatch(removeToast(toast.id));
        }, 4000);
        return () => clearTimeout(timer);
    }, [dispatch, toast.id]);

    return (
        <div
            role="status"
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-md ${config.classes}`}
        >
            <Icon size={18} className={`mt-0.5 shrink-0 ${config.iconClass}`} aria-hidden="true" />
            <div className="flex-1 text-sm">
                {toast.title && <p className="font-semibold text-[#0F172A]">{toast.title}</p>}
                <p className="text-[#334155]">{toast.message}</p>
            </div>
            <button
                type="button"
                onClick={() => dispatch(removeToast(toast.id))}
                aria-label="Dismiss notification"
                className="rounded-md p-1 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            >
                <X size={15} />
            </button>
        </div>
    );
}

export default function ToastContainer() {
    const toasts = useSelector(selectToasts);
    if (toasts.length === 0) return null;

    return (
        <div
            className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
            aria-live="polite"
        >
            {toasts.map((toast) => (
                <ToastItem key={toast.id} toast={toast} />
            ))}
        </div>
    );
}
