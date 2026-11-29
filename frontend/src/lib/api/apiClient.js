const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/+$/, '');

export function buildQueryString(params = {}) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            searchParams.set(key, String(value));
        }
    });
    const qs = searchParams.toString();
    return qs ? `?${qs}` : '';
}

export function resolveAssetUrl(assetPath) {
    if (!assetPath) return null;
    if (assetPath.startsWith('http://') || assetPath.startsWith('https://')) {
        return assetPath;
    }
    if (API_BASE_URL.startsWith('http://') || API_BASE_URL.startsWith('https://')) {
        try {
            const origin = new URL(API_BASE_URL).origin;
            return `${origin}${assetPath.startsWith('/') ? '' : '/'}${assetPath}`;
        } catch {
            return assetPath;
        }
    }
    return assetPath;
}

export async function apiRequest(path, options = {}) {
    const isFormData = options.body instanceof FormData;
    const headers = isFormData
        ? { ...options.headers }
        : { 'Content-Type': 'application/json', ...options.headers };

    let response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            credentials: 'include',
            ...options,
            headers,
        });
    } catch {
        const networkError = new Error(
            import.meta.env.DEV
                ? 'Unable to reach the backend server. Ensure the backend is running on port 5000.'
                : 'Unable to reach the server right now. Please try again in a moment.'
        );
        networkError.status = 0;
        networkError.errors = [];
        throw networkError;
    }

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
        const message =
            payload.message || `Server returned HTTP ${response.status}. Check backend status.`;
        const error = new Error(message);
        error.status = response.status;
        error.errors = Array.isArray(payload.errors) ? payload.errors : [];
        throw error;
    }

    return payload;
}

export function getHealth() {
    return apiRequest('/health');
}
