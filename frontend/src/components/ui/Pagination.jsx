import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from './Button';

export default function Pagination({ pagination, onPageChange }) {
    if (!pagination || pagination.pages <= 1) {
        return null;
    }

    const { page, pages, total } = pagination;

    return (
        <nav className="mt-6 flex items-center justify-between gap-4" aria-label="Pagination">
            <p className="text-sm text-[#475569]">
                Page <span className="font-semibold text-[#0F172A]">{page}</span> of{' '}
                <span className="font-semibold text-[#0F172A]">{pages}</span> ({total} total)
            </p>
            <div className="flex items-center gap-2">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onPageChange(page - 1)}
                    disabled={page <= 1}
                >
                    <ChevronLeft size={16} aria-hidden="true" />
                    Previous
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onPageChange(page + 1)}
                    disabled={page >= pages}
                >
                    Next
                    <ChevronRight size={16} aria-hidden="true" />
                </Button>
            </div>
        </nav>
    );
}
