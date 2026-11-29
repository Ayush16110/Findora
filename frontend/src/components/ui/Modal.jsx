import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ isOpen, onClose, title, description, children }) {
    useEffect(() => {
        if (!isOpen) return undefined;

        function handleKeyDown(e) {
            if (e.key === 'Escape') {
                onClose();
            }
        }

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 p-4 backdrop-blur-[1px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onClick={(e) => {
                if (e.target === e.currentTarget) {
                    onClose();
                }
            }}
        >
            <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-md">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h2 id="modal-title" className="text-lg font-bold text-[#0F172A]">
                            {title}
                        </h2>
                        {description && (
                            <p className="mt-1 text-sm text-[#475569]">{description}</p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close dialog"
                        className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                    >
                        <X size={18} />
                    </button>
                </div>

                {children && <div className="mt-5">{children}</div>}
            </div>
        </div>
    );
}
