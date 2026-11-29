import { apiRequest, buildQueryString } from '../../../lib/api/apiClient';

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
