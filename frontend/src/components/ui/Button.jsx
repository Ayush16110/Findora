import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
    primary: 'bg-[#0F766E] text-white hover:bg-[#115E59] active:bg-[#134E4A] border-transparent',
    secondary:
        'bg-[#F1F5F9] text-[#0F172A] hover:bg-[#E2E8F0] active:bg-[#CBD5E1] border-[#CBD5E1]',
    outline: 'bg-white text-[#0F172A] border-[#CBD5E1] hover:bg-[#F8FAFC] hover:border-[#94A3B8]',
    ghost: 'bg-transparent text-[#334155] hover:bg-[#F1F5F9] border-transparent',
    destructive: 'bg-[#DC2626] text-white hover:bg-[#B91C1C] border-transparent',
    link: 'bg-transparent text-[#0F766E] hover:underline border-transparent px-0 py-0 h-auto',
};

const SIZE_CLASSES = {
    sm: 'h-9 px-3 text-sm rounded-lg',
    md: 'h-10 px-4 text-sm rounded-lg',
    lg: 'h-11 px-5 text-base rounded-xl',
};

export default function Button({
    type = 'button',
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    fullWidth = false,
    className = '',
    children,
    ...props
}) {
    const variantCls = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;
    const sizeCls = variant === 'link' ? '' : SIZE_CLASSES[size] || SIZE_CLASSES.md;
    const widthCls = fullWidth ? 'w-full' : '';

    return (
        <button
            type={type}
            disabled={disabled || loading}
            className={`inline-flex items-center justify-center gap-2 border font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 ${variantCls} ${sizeCls} ${widthCls} ${className}`}
            {...props}
        >
            {loading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            {children}
        </button>
    );
}
