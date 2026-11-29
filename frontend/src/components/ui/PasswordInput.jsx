import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function PasswordInput({
    id,
    label = 'Password',
    required = true,
    error,
    hint,
    ref,
    ...props
}) {
    const [visible, setVisible] = useState(false);
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ');

    return (
        <div className="space-y-1.5">
            <label htmlFor={id} className="block text-sm font-semibold text-[#1E293B]">
                {label}{' '}
                {required && <span className="text-xs font-normal text-[#64748B]">(required)</span>}
            </label>
            <div className="relative flex items-center">
                <input
                    ref={ref}
                    id={id}
                    type={visible ? 'text' : 'password'}
                    aria-invalid={Boolean(error)}
                    aria-describedby={describedBy || undefined}
                    className={`block w-full rounded-lg border bg-white py-2.5 pl-3.5 pr-11 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-colors ${
                        error
                            ? 'border-[#DC2626] bg-[#FEF2F2]/40'
                            : 'border-[#CBD5E1] hover:border-[#94A3B8] focus:border-[#0F766E]'
                    }`}
                    {...props}
                />
                <button
                    type="button"
                    onClick={() => setVisible((prev) => !prev)}
                    aria-label={
                        visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`
                    }
                    aria-pressed={visible}
                    className="absolute right-2 inline-flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                >
                    {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
            </div>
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
