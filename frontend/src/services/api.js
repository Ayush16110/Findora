const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http:localhost:5000/api/v1';

function buildQueryString(params = {}) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            searchParams.set(key, String(value));
        }
    });
    const qs = searchParams.toString();
    return qs ? `?${qs}` : '';
}

export async function apiRequest(path, options = {}) {
    let response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
                ...options.headers,
            },
            ...options,
        });
    } catch {
        const networkError = new Error(
            'Unable to reach the backend server. Ensure the backend is running on port 5000.'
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

export const authApi = {
    register(data) {
        return apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },
    login(data) {
        return apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },
    logout() {
        return apiRequest('/auth/logout', {
            method: 'POST',
        });
    },
    getMe() {
        return apiRequest('/auth/me');
    },
};

export const userApi = {
    getProfile() {
        return apiRequest('/users/profile');
    },
    updateProfile(data) {
        return apiRequest('/users/profile', {
            method: 'PATCH',
            body: JSON.stringify(data),
        });
    },
    getMyItems(params = {}) {
        return apiRequest(`/users/my-items${buildQueryString(params)}`);
    },
    getMyClaims(params = {}) {
        return apiRequest(`/users/my-claims${buildQueryString(params)}`);
    },
};
