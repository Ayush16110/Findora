import { ArrowLeft, SearchX } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card';

export default function NotFoundPage() {
    return (
        <section className="mx-auto max-w-md py-10">
            <Card className="text-center">
                <div
                    className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#E6F4F1] text-[#0F766E]"
                    aria-hidden="true"
                >
                    <SearchX size={24} />
                </div>
                <h1 className="text-2xl font-bold text-[#0F172A]">Page not found</h1>
                <p className="mt-2 text-sm text-[#475569]">
                    The page you are looking for does not exist or may have been moved.
                </p>
                <div className="mt-6">
                    <Link
                        to="/"
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#115E59]"
                    >
                        <ArrowLeft size={16} aria-hidden="true" />
                        Back to Home
                    </Link>
                </div>
            </Card>
        </section>
    );
}
