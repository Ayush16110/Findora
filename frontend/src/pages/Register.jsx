import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ErrorBanner } from '../components/FeedbackStates';
import PasswordInput from '../components/PasswordInput';
import { useAuth } from '../hooks/useAuth';
import {
    mapApiFieldErrors,
    validateEmail,
    validateName,
    validatePassword,
} from '../utils/validation';

export default function Register() {
    const { isAuthenticated, register } = useAuth();
    const navigate = useNavigate();

    const [form, setForm] = useState({ name: '', email: '', password: '' });
    const [fieldErrors, setFieldErrors] = useState({});
    const [formError, setFormError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    if (isAuthenticated) {
        return <Navigate to="/dashboard" replace />;
    }

    function handleChange(e) {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        setFieldErrors((prev) => ({ ...prev, [name]: '' }));
        setFormError('');
    }

    async function handleSubmit(e) {
        e.preventDefault();

        const nextErrors = {
            name: validateName(form.name),
            email: validateEmail(form.email),
            password: validatePassword(form.password, { checkComplexity: true }),
        };
        if (nextErrors.name || nextErrors.email || nextErrors.password) {
            setFieldErrors(nextErrors);
            return;
        }

        setSubmitting(true);
        setFormError('');
        try {
            await register({
                name: form.name.trim(),
                email: form.email.trim(),
                password: form.password,
            });
            navigate('/dashboard', { replace: true });
        } catch (err) {
            setFieldErrors(mapApiFieldErrors(err));
            setFormError(err.message || 'Unable to register account');
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="auth-container">
            <div className="card">
                <h1>Create an account</h1>
                <p className="card-subtitle">
                    Register to report lost or found items and manage claims.
                </p>

                <ErrorBanner message={formError} />

                <form onSubmit={handleSubmit} noValidate>
                    <div className="form-field">
                        <label htmlFor="register-name">
                            Full Name <span className="required-text">(required)</span>
                        </label>
                        <input
                            id="register-name"
                            name="name"
                            type="text"
                            value={form.name}
                            onChange={handleChange}
                            autoComplete="name"
                            aria-invalid={Boolean(fieldErrors.name)}
                            aria-describedby={fieldErrors.name ? 'register-name-error' : undefined}
                        />
                        {fieldErrors.name && (
                            <p id="register-name-error" className="field-error" role="alert">
                                {fieldErrors.name}
                            </p>
                        )}
                    </div>

                    <div className="form-field">
                        <label htmlFor="register-email">
                            Email <span className="required-text">(required)</span>
                        </label>
                        <input
                            id="register-email"
                            name="email"
                            type="email"
                            value={form.email}
                            onChange={handleChange}
                            autoComplete="email"
                            aria-invalid={Boolean(fieldErrors.email)}
                            aria-describedby={
                                fieldErrors.email ? 'register-email-error' : undefined
                            }
                        />
                        {fieldErrors.email && (
                            <p id="register-email-error" className="field-error" role="alert">
                                {fieldErrors.email}
                            </p>
                        )}
                    </div>

                    <PasswordInput
                        id="register-password"
                        name="password"
                        label="Password"
                        value={form.password}
                        onChange={handleChange}
                        error={fieldErrors.password}
                        autoComplete="new-password"
                        hint="8-128 characters, including at least one letter and one number."
                    />

                    <button
                        type="submit"
                        className="btn btn-primary btn-block"
                        disabled={submitting}
                    >
                        {submitting ? 'Creating account...' : 'Register'}
                    </button>
                </form>

                <p className="auth-footer">
                    Already registered? <Link to="/login">Log in</Link>
                </p>
            </div>
        </section>
    );
}
