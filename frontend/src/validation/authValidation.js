export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const nameRules = {
    required: 'Name is required',
    validate: (value) => {
        const trimmed = typeof value === 'string' ? value.trim() : '';
        if (!trimmed) return 'Name is required';
        if (trimmed.length < 2 || trimmed.length > 80) {
            return 'Name must be between 2 and 80 characters';
        }
        return true;
    },
};

export const emailRules = {
    required: 'Email is required',
    validate: (value) => {
        const trimmed = typeof value === 'string' ? value.trim() : '';
        if (!trimmed) return 'Email is required';
        if (!EMAIL_REGEX.test(trimmed)) return 'Enter a valid email address';
        return true;
    },
};

export const loginPasswordRules = {
    required: 'Password is required',
};

export const registerPasswordRules = {
    required: 'Password is required',
    validate: (value) => {
        if (typeof value !== 'string' || !value) return 'Password is required';
        if (value.length < 8 || value.length > 128) {
            return 'Password must be between 8 and 128 characters';
        }
        if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
            return 'Password must contain at least one letter and one number';
        }
        return true;
    },
};

export function applyServerFieldErrors(err, setError) {
    if (!Array.isArray(err?.errors)) return;
    err.errors.forEach((item) => {
        if (item?.field && item?.message) {
            setError(item.field, { type: 'server', message: item.message });
        }
    });
}
