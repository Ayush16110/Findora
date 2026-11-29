import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import BrandLogo from '../../../components/common/BrandLogo';
import Button from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ErrorBanner } from '../../../components/ui/FeedbackStates';
import Input from '../../../components/ui/Input';
import PasswordInput from '../../../components/ui/PasswordInput';
import {
    applyServerFieldErrors,
    emailRules,
    loginPasswordRules,
} from '../../../validation/authValidation';
import { useAuth } from '../hooks/useAuth';

export default function LoginPage() {
    const { isAuthenticated, loginMutation } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const from = location.state?.from;
    const redirectTo = from ? `${from.pathname}${from.search || ''}` : '/dashboard';

    const [serverError, setServerError] = useState('');

    const {
        register,
        handleSubmit,
        setError,
        formState: { errors },
    } = useForm({
        defaultValues: { email: '', password: '' },
    });

    if (isAuthenticated) {
        return <Navigate to={redirectTo} replace />;
    }

    async function onSubmit(values) {
        setServerError('');
        try {
            await loginMutation.mutateAsync({
                email: values.email.trim(),
                password: values.password,
            });
            navigate(redirectTo, { replace: true });
        } catch (err) {
            applyServerFieldErrors(err, setError);
            setServerError(err.message || 'Unable to log in');
        }
    }

    return (
        <section className="mx-auto max-w-md py-6">
            <Card className="p-6 sm:p-8">
                <div className="mb-6 space-y-2">
                    <BrandLogo size="sm" />
                    <h1 className="pt-2 text-2xl font-bold tracking-tight text-[#0F172A]">
                        Log in to Findora
                    </h1>
                    <p className="text-sm text-[#475569]">
                        Access your lost &amp; found reports, matches, and claims.
                    </p>
                </div>

                <ErrorBanner message={serverError} />

                <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                    <Input
                        id="login-email"
                        label="Email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@campus.edu"
                        required
                        error={errors.email?.message}
                        {...register('email', emailRules)}
                    />

                    <PasswordInput
                        id="login-password"
                        label="Password"
                        autoComplete="current-password"
                        error={errors.password?.message}
                        {...register('password', loginPasswordRules)}
                    />

                    <Button
                        type="submit"
                        fullWidth
                        size="lg"
                        loading={loginMutation.isPending}
                        className="mt-2"
                    >
                        {loginMutation.isPending ? 'Logging in...' : 'Log in'}
                    </Button>
                </form>

                <p className="mt-6 border-t border-[#E2E8F0] pt-4 text-center text-sm text-[#475569]">
                    Need an account?{' '}
                    <Link to="/register" className="font-semibold text-[#0F766E] hover:underline">
                        Sign up
                    </Link>
                </p>
            </Card>
        </section>
    );
}
