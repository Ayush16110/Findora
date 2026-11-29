import { apiRequest } from '../../../lib/api/apiClient';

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
