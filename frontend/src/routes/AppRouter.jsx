import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import LoginPage from '../features/auth/pages/LoginPage';
import RegisterPage from '../features/auth/pages/RegisterPage';
import MyClaimsPage from '../features/claims/pages/MyClaimsPage';
import DashboardPage from '../features/dashboard/pages/DashboardPage';
import ProfilePage from '../features/dashboard/pages/ProfilePage';
import MyReportsPage from '../features/items/pages/MyReportsPage';
import MainLayout from '../layouts/MainLayout';
import Home from '../pages/Home';
import NotFoundPage from '../pages/NotFoundPage';
import ProtectedRoute from './ProtectedRoute';

export default function AppRouter() {
    return (
        <BrowserRouter>
            <MainLayout>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />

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
