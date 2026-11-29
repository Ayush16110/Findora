const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email) {
    const normalized = typeof email === 'string' ? email.trim() : '';
    if (!normalized) return 'Email is required';
    if (!EMAIL_REGEX.test(normalized)) return 'Enter a valid email address';
    return '';
}

export function validateName(name) {
    const trimmed = typeof name === 'string' ? name.trim() : '';
    if (!trimmed) return 'Name is required';
    if (trimmed.length < 2 || trimmed.length > 80) {
        return 'Name must be between 2 and 80 characters';
    }
    return '';
}

export function validatePassword(password, { checkComplexity = false } = {}) {
    if (typeof password !== 'string' || !password) {
        return 'Password is required';
    }
    if (checkComplexity) {
        if (password.length < 8 || password.length > 128) {
            return 'Password must be between 8 and 128 characters';
        }
        if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
            return 'Password must contain at least one letter and one number';
        }
    }
    return '';
}

export function validateHttpUrl(value) {
    const trimmed = typeof value === 'string' ? value.trim() : '';
    if (!trimmed) return '';
    if (trimmed.length > 500) {
        return 'URL cannot exceed 500 characters';
    }
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            return 'URL must start with http:// or https://';
        }
        return '';
    } catch {
        return 'Enter a valid URL (e.g. https://example.com/avatar.png)';
    }
}

export function mapApiFieldErrors(err) {
    const fieldErrors = {};
    if (Array.isArray(err?.errors)) {
        err.errors.forEach((item) => {
            if (item?.field && item?.message && !fieldErrors[item.field]) {
                fieldErrors[item.field] = item.message;
            }
        });
    }
    return fieldErrors;
}
