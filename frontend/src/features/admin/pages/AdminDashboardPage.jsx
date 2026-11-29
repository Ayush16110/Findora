import { useState } from 'react';
import { PackageSearch, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../../auth/hooks/useAuth';
import AdminItemsSection from '../components/AdminItemsSection';
import AdminOverviewCards from '../components/AdminOverviewCards';
import AdminUsersSection from '../components/AdminUsersSection';

export default function AdminDashboardPage() {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState('items');

    return (
        <section className="space-y-6">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
                <div className="flex items-start gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F4F1] text-[#0F766E]">
                        <ShieldCheck size={20} aria-hidden="true" />
                    </span>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                            Admin Moderation Console
                        </h1>
                        <p className="mt-1 text-sm text-[#475569]">
                            Review lost and found listings across moderation states and manage user
                            account access.
                        </p>
                    </div>
                </div>
            </div>

            <AdminOverviewCards />

            <div className="space-y-5">
                <div
                    role="tablist"
                    aria-label="Admin moderation sections"
                    className="inline-flex rounded-xl border border-[#E2E8F0] bg-white p-1 shadow-xs"
                >
                    <button
                        type="button"
                        role="tab"
                        id="admin-tab-items"
                        aria-selected={activeTab === 'items'}
                        aria-controls="admin-panel-items"
                        onClick={() => setActiveTab('items')}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                            activeTab === 'items'
                                ? 'bg-[#0F766E] text-white'
                                : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                        }`}
                    >
                        <PackageSearch size={16} aria-hidden="true" />
                        Listings Moderation
                    </button>
                    <button
                        type="button"
                        role="tab"
                        id="admin-tab-users"
                        aria-selected={activeTab === 'users'}
                        aria-controls="admin-panel-users"
                        onClick={() => setActiveTab('users')}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                            activeTab === 'users'
                                ? 'bg-[#0F766E] text-white'
                                : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                        }`}
                    >
                        <Users size={16} aria-hidden="true" />
                        User Accounts
                    </button>
                </div>

                {activeTab === 'items' ? (
                    <div id="admin-panel-items" role="tabpanel" aria-labelledby="admin-tab-items">
                        <AdminItemsSection />
                    </div>
                ) : (
                    <div id="admin-panel-users" role="tabpanel" aria-labelledby="admin-tab-users">
                        <AdminUsersSection currentUser={user} />
                    </div>
                )}
            </div>
        </section>
    );
}
