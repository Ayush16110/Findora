export const PROFILE_URL_MAX_LENGTH = 500;

export function isValidHttpUrl(value) {
    const trimmed = typeof value === 'string' ? value.trim() : '';
    if (!trimmed) return true;
    if (trimmed.length > PROFILE_URL_MAX_LENGTH) return false;
    try {
        const parsed = new URL(trimmed);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

export const profileImageUrlRules = {
    validate: (value) => {
        const trimmed = typeof value === 'string' ? value.trim() : '';
        if (!trimmed) return true;
        if (trimmed.length > PROFILE_URL_MAX_LENGTH) {
            return `URL cannot exceed ${PROFILE_URL_MAX_LENGTH} characters`;
        }
        if (!isValidHttpUrl(trimmed)) {
            return 'Enter a valid http:// or https:// URL';
        }
        return true;
    },
};
