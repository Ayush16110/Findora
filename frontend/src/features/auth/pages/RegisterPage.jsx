import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import BrandLogo from '../../../components/common/BrandLogo';
import Button from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ErrorBanner } from '../../../components/ui/FeedbackStates';
import Input from '../../../components/ui/Input';
import PasswordInput from '../../../components/ui/PasswordInput';
import {
    applyServerFieldErrors,
    emailRules,
    nameRules,
    registerPasswordRules,
} from '../../../validation/authValidation';
import { useAuth } from '../hooks/useAuth';

export default function RegisterPage() {
    const { isAuthenticated, registerMutation } = useAuth();
    const navigate = useNavigate();
    const [serverError, setServerError] = useState('');

    const {
        register,
        handleSubmit,
        setError,
        formState: { errors },
    } = useForm({
        defaultValues: { name: '', email: '', password: '' },
    });

    if (isAuthenticated) {
        return <Navigate to="/dashboard" replace />;
    }

    async function onSubmit(values) {
        setServerError('');
        try {
            await registerMutation.mutateAsync({
                name: values.name.trim(),
                email: values.email.trim(),
                password: values.password,
            });
            navigate('/dashboard', { replace: true });
        } catch (err) {
            applyServerFieldErrors(err, setError);
            setServerError(err.message || 'Unable to register account');
        }
    }

    return (
        <section className="mx-auto max-w-md py-6">
            <Card className="p-6 sm:p-8">
                <div className="mb-6 space-y-2">
                    <BrandLogo size="sm" />
                    <h1 className="pt-2 text-2xl font-bold tracking-tight text-[#0F172A]">
                        Create your account
                    </h1>
                    <p className="text-sm text-[#475569]">
                        Join Findora to report lost or found items and manage claims.
                    </p>
                </div>

                <ErrorBanner message={serverError} />

                <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                    <Input
                        id="register-name"
                        label="Full Name"
                        type="text"
                        autoComplete="name"
                        placeholder="Ayush Gupta"
                        required
                        error={errors.name?.message}
                        {...register('name', nameRules)}
                    />

                    <Input
                        id="register-email"
                        label="Email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@campus.edu"
                        required
                        error={errors.email?.message}
                        {...register('email', emailRules)}
                    />

                    <PasswordInput
                        id="register-password"
                        label="Password"
                        autoComplete="new-password"
                        hint="8-128 characters, including at least one letter and one number."
                        error={errors.password?.message}
                        {...register('password', registerPasswordRules)}
                    />

                    <Button
                        type="submit"
                        fullWidth
                        size="lg"
                        loading={registerMutation.isPending}
                        className="mt-2"
                    >
                        {registerMutation.isPending ? 'Creating account...' : 'Create Account'}
                    </Button>
                </form>

                <p className="mt-6 border-t border-[#E2E8F0] pt-4 text-center text-sm text-[#475569]">
                    Already registered?{' '}
                    <Link to="/login" className="font-semibold text-[#0F766E] hover:underline">
                        Log in
                    </Link>
                </p>
            </Card>
        </section>
    );
}
