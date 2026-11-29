import { useState } from 'react';
import { ArrowRight, CheckCircle2, FileSearch, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { Card } from '../components/ui/Card';

const HOW_IT_WORKS = [
    {
        step: '01',
        title: 'Publish a structured report',
        description:
            'Share clear item details, category, descriptive location, and date instead of burying posts in group chats.',
        Icon: FileSearch,
    },
    {
        step: '02',
        title: 'Review AI-assisted suggestions',
        description:
            'Request advisory candidate matches comparing your active lost report against eligible found listings.',
        Icon: Sparkles,
    },
    {
        step: '03',
        title: 'Verify ownership & recover',
        description:
            'Submit a verification message to the finder, track claim decisions, and confirm safe handover.',
        Icon: CheckCircle2,
    },
];

const TRUST_PILLARS = [
    {
        title: 'Privacy-first listings',
        description:
            'Personal email addresses and verification messages are never exposed on public item pages.',
    },
    {
        title: 'Advisory AI matching',
        description:
            'Match suggestions explain why two reports look similar—never auto-claiming or replacing human review.',
    },
    {
        title: 'Controlled claim lifecycle',
        description:
            'Only listing owners can accept or reject pending claims, preventing duplicate or unauthorized handovers.',
    },
];

export default function Home() {
    const [quickQuery, setQuickQuery] = useState('');
    const navigate = useNavigate();

    function handleQuickSearch(e) {
        e.preventDefault();
        const trimmed = quickQuery.trim();
        navigate(trimmed ? `/browse?q=${encodeURIComponent(trimmed)}` : '/browse');
    }

    return (
        <div className="space-y-14 pb-6">
            {/* Hero Section */}
            <section className="grid items-center gap-8 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-10 lg:grid-cols-12">
                <div className="space-y-5 lg:col-span-7">
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#99F6E4] bg-[#E6F4F1] px-3 py-1 text-xs font-semibold text-[#0F766E]">
                        <Sparkles size={14} aria-hidden="true" />
                        Campus Lost &amp; Found Recovery
                    </span>

                    <h1 className="text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
                        Find lost belongings faster with structured reports and verified claims.
                    </h1>

                    <p className="max-w-xl text-base leading-relaxed text-[#475569]">
                        Findora brings scattered lost-and-found notices into one searchable portal,
                        surfaces potential matches with AI assistance, and protects ownership
                        verification.
                    </p>

                    <form
                        onSubmit={handleQuickSearch}
                        role="search"
                        aria-label="Quick item search"
                        className="flex max-w-xl flex-col gap-2.5 sm:flex-row"
                    >
                        <div className="relative flex flex-1 items-center">
                            <Search
                                size={16}
                                className="pointer-events-none absolute left-3.5 text-[#64748B]"
                                aria-hidden="true"
                            />
                            <label htmlFor="home-quick-search" className="sr-only">
                                Search lost and found items
                            </label>
                            <input
                                id="home-quick-search"
                                type="search"
                                value={quickQuery}
                                onChange={(e) => setQuickQuery(e.target.value)}
                                placeholder="Search keys, ID card, laptop charger, library..."
                                className="block h-11 w-full rounded-xl border border-[#CBD5E1] bg-white py-2 pl-10 pr-3.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] hover:border-[#94A3B8] focus:border-[#0F766E]"
                            />
                        </div>
                        <Button type="submit" size="lg" className="shrink-0">
                            Search Items
                        </Button>
                    </form>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                        <Link
                            to="/report/lost"
                            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#115E59]"
                        >
                            Report Lost Item
                            <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                        <Link
                            to="/browse?type=found"
                            className="inline-flex h-11 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
                        >
                            Browse Found Items
                        </Link>
                        <Link
                            to="/report/found"
                            className="inline-flex h-11 items-center justify-center px-2 text-sm font-semibold text-[#0F766E] hover:underline"
                        >
                            Report Found Item
                        </Link>
                    </div>
                </div>

                {/* Illustrative Product Preview (explicitly labeled as sample preview) */}
                <div className="lg:col-span-5">
                    <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5">
                        <div className="mb-3 flex items-center justify-between">
                            <span className="text-xs font-semibold tracking-wide text-[#64748B] uppercase">
                                Sample Workflow Preview
                            </span>
                            <Badge status="potential-match" label="Advisory Match" />
                        </div>

                        <div className="space-y-3">
                            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                                <div className="mb-1.5 flex items-center justify-between gap-2">
                                    <p className="text-sm font-semibold text-[#0F172A]">
                                        Black Wireless Earbuds Case
                                    </p>
                                    <Badge status="found" />
                                </div>
                                <p className="text-xs text-[#475569]">
                                    Central Library • 2nd Floor Study Zone
                                </p>
                            </div>

                            <div className="rounded-xl border border-[#99F6E4] bg-[#E6F4F1] p-4">
                                <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
                                    <Sparkles size={14} aria-hidden="true" />
                                    Why Findora flagged this suggestion
                                </div>
                                <p className="text-xs leading-relaxed text-[#134E4A]">
                                    Matches your Electronics lost report by item type, dark finish,
                                    and library location reported on the same afternoon.
                                </p>
                            </div>

                            <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-xs">
                                <span className="font-medium text-[#334155]">
                                    Verification claim status
                                </span>
                                <Badge status="pending" />
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* How It Works */}
            <section id="how-it-works" className="space-y-6">
                <div className="max-w-2xl">
                    <h2 className="text-2xl font-bold tracking-tight text-[#0F172A]">
                        How Findora works
                    </h2>
                    <p className="mt-1.5 text-sm text-[#475569] sm:text-base">
                        A clear three-step recovery path built for campus communities.
                    </p>
                </div>

                <div className="grid gap-5 md:grid-cols-3">
                    {HOW_IT_WORKS.map(({ step, title, description, Icon }) => (
                        <Card key={step} className="flex flex-col justify-between">
                            <div>
                                <div className="mb-4 flex items-center justify-between">
                                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F4F1] text-[#0F766E]">
                                        <Icon size={20} aria-hidden="true" />
                                    </span>
                                    <span className="text-xs font-bold text-[#64748B]">{step}</span>
                                </div>
                                <h3 className="text-base font-semibold text-[#0F172A]">{title}</h3>
                                <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                                    {description}
                                </p>
                            </div>
                        </Card>
                    ))}
                </div>
            </section>

            {/* Trust & Safety */}
            <section className="rounded-2xl border border-[#E2E8F0] bg-[#E6F4F1]/60 p-6 sm:p-8">
                <div className="mb-6 flex items-center gap-2.5">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#0F766E] text-white">
                        <ShieldCheck size={18} aria-hidden="true" />
                    </span>
                    <div>
                        <h2 className="text-xl font-bold tracking-tight text-[#0F172A]">
                            Built for trust &amp; privacy
                        </h2>
                        <p className="text-sm text-[#475569]">
                            Practical safeguards so students can recover items safely.
                        </p>
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                    {TRUST_PILLARS.map((pillar) => (
                        <div
                            key={pillar.title}
                            className="rounded-xl border border-[#CBD5E1]/70 bg-white p-5"
                        >
                            <h3 className="text-sm font-semibold text-[#0F172A]">{pillar.title}</h3>
                            <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                                {pillar.description}
                            </p>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}
