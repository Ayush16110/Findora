import { SearchCheck } from 'lucide-react';

export default function BrandLogo({ size = 'md', showTagline = false }) {
    const iconBox = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl';
    const iconSize = size === 'sm' ? 17 : 20;

    return (
        <span className="inline-flex items-center gap-2.5">
            <span
                className={`inline-flex ${iconBox} items-center justify-center bg-[#0F766E] text-white shadow-xs`}
                aria-hidden="true"
            >
                <SearchCheck size={iconSize} strokeWidth={2.25} />
            </span>
            <span className="flex flex-col leading-none">
                <span className="text-lg font-bold tracking-tight text-[#0F172A]">Findora</span>
                {showTagline && (
                    <span className="mt-0.5 text-[11px] font-medium text-[#64748B]">
                        Lost &amp; Found Portal
                    </span>
                )}
            </span>
        </span>
    );
}
