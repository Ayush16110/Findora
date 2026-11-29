import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AdminDashboardPage from '../features/admin/pages/AdminDashboardPage';
import LoginPage from '../features/auth/pages/LoginPage';
import RegisterPage from '../features/auth/pages/RegisterPage';
import MyClaimsPage from '../features/claims/pages/MyClaimsPage';
import DashboardPage from '../features/dashboard/pages/DashboardPage';
import ProfilePage from '../features/dashboard/pages/ProfilePage';
import BrowseItemsPage from '../features/items/pages/BrowseItemsPage';
import EditItemPage from '../features/items/pages/EditItemPage';
import ItemDetailsPage from '../features/items/pages/ItemDetailsPage';
import MyReportsPage from '../features/items/pages/MyReportsPage';
import ReportItemPage from '../features/items/pages/ReportItemPage';
import MainLayout from '../layouts/MainLayout';
import Home from '../pages/Home';
import NotFoundPage from '../pages/NotFoundPage';
import AdminRoute from './AdminRoute';
import ProtectedRoute from './ProtectedRoute';

export default function AppRouter() {
    return (
        <BrowserRouter>
            <MainLayout>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/browse" element={<BrowseItemsPage />} />
                    <Route path="/items/:id" element={<ItemDetailsPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />

                    <Route
                        path="/report/lost"
                        element={
                            <ProtectedRoute>
                                <ReportItemPage itemType="lost" />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/report/found"
                        element={
                            <ProtectedRoute>
                                <ReportItemPage itemType="found" />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/items/:id/edit"
                        element={
                            <ProtectedRoute>
                                <EditItemPage />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/dashboard"
                        element={
                            <ProtectedRoute>
                                <DashboardPage />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/dashboard/reports"
                        element={
                            <ProtectedRoute>
                                <MyReportsPage />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/dashboard/claims"
                        element={
                            <ProtectedRoute>
                                <MyClaimsPage />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/dashboard/profile"
                        element={
                            <ProtectedRoute>
                                <ProfilePage />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/admin"
                        element={
                            <AdminRoute>
                                <AdminDashboardPage />
                            </AdminRoute>
                        }
                    />

                    {/* Backwards-compatible route aliases */}
                    <Route
                        path="/my-items"
                        element={<Navigate to="/dashboard/reports" replace />}
                    />
                    <Route
                        path="/my-claims"
                        element={<Navigate to="/dashboard/claims" replace />}
                    />

                    <Route path="*" element={<NotFoundPage />} />
                </Routes>
            </MainLayout>
        </BrowserRouter>
    );
}
