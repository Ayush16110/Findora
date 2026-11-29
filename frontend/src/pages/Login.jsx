import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ErrorBanner } from '../components/FeedbackStates';
import PasswordInput from '../components/PasswordInput';
import { useAuth } from '../hooks/useAuth';
import { mapApiFieldErrors, validateEmail, validatePassword } from '../utils/validation';

export default function Login() {
    const { isAuthenticated, login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const from = location.state?.from;
    const redirectTo = from ? `${from.pathname}${from.search || ''}` : '/dashboard';

    const [form, setForm] = useState({ email: '', password: '' });
    const [fieldErrors, setFieldErrors] = useState({});
    const [formError, setFormError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    if (isAuthenticated) {
        return <Navigate to={redirectTo} replace />;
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
            email: validateEmail(form.email),
            password: validatePassword(form.password),
        };
        if (nextErrors.email || nextErrors.password) {
            setFieldErrors(nextErrors);
            return;
        }

        setSubmitting(true);
        setFormError('');
        try {
            await login({ email: form.email.trim(), password: form.password });
            navigate(redirectTo, { replace: true });
        } catch (err) {
            setFieldErrors(mapApiFieldErrors(err));
            setFormError(err.message || 'Unable to log in');
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="auth-container">
            <div className="card">
                <h1>Log in to Findora</h1>
                <p className="card-subtitle">Access your reports, AI matches, and item claims.</p>

                <ErrorBanner message={formError} />

                <form onSubmit={handleSubmit} noValidate>
                    <div className="form-field">
                        <label htmlFor="login-email">
                            Email <span className="required-text">(required)</span>
                        </label>
                        <input
                            id="login-email"
                            name="email"
                            type="email"
                            value={form.email}
                            onChange={handleChange}
                            autoComplete="email"
                            aria-invalid={Boolean(fieldErrors.email)}
                            aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                        />
                        {fieldErrors.email && (
                            <p id="login-email-error" className="field-error" role="alert">
                                {fieldErrors.email}
                            </p>
                        )}
                    </div>

                    <PasswordInput
                        id="login-password"
                        name="password"
                        label="Password"
                        value={form.password}
                        onChange={handleChange}
                        error={fieldErrors.password}
                        autoComplete="current-password"
                    />

                    <button
                        type="submit"
                        className="btn btn-primary btn-block"
                        disabled={submitting}
                    >
                        {submitting ? 'Logging in...' : 'Log in'}
                    </button>
                </form>

                <p className="auth-footer">
                    Need an account? <Link to="/register">Register here</Link>
                </p>
            </div>
        </section>
    );
}
