import { useState } from 'react';

export default function PasswordInput({
    id,
    name = 'password',
    label = 'Password',
    value,
    onChange,
    error,
    autoComplete = 'current-password',
    hint,
    required = true,
}) {
    const [visible, setVisible] = useState(false);
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;

    const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ');

    return (
        <div className="form-field">
            <label htmlFor={id}>
                {label} {required && <span className="required-text">(required)</span>}
            </label>
            <div className="password-wrapper">
                <input
                    id={id}
                    name={name}
                    type={visible ? 'text' : 'password'}
                    value={value}
                    onChange={onChange}
                    autoComplete={autoComplete}
                    aria-invalid={Boolean(error)}
                    aria-describedby={describedBy || undefined}
                />
                <button
                    type="button"
                    className="btn btn-secondary btn-sm password-toggle"
                    onClick={() => setVisible((prev) => !prev)}
                    aria-label={
                        visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`
                    }
                    aria-pressed={visible}
                >
                    {visible ? 'Hide' : 'Show'}
                </button>
            </div>
            {hint && (
                <p id={hintId} className="field-hint">
                    {hint}
                </p>
            )}
            {error && (
                <p id={errorId} className="field-error" role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}
