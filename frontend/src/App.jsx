import { BrowserRouter, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './features/auth/AuthContext';
import MainLayout from './layouts/MainLayout';
import Dashboard from './pages/Dashboard';
import Home from './pages/Home';
import Login from './pages/Login';
import MyClaims from './pages/MyClaims';
import MyItems from './pages/MyItems';
import Register from './pages/Register';

export default function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <MainLayout>
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route
                            path="/dashboard"
                            element={
                                <ProtectedRoute>
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/my-items"
                            element={
                                <ProtectedRoute>
                                    <MyItems />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/my-claims"
                            element={
                                <ProtectedRoute>
                                    <MyClaims />
                                </ProtectedRoute>
                            }
                        />
                    </Routes>
                </MainLayout>
            </BrowserRouter>
        </AuthProvider>
    );
}
