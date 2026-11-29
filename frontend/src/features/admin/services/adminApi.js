import { apiRequest, buildQueryString } from '../../../lib/api/apiClient';

export const adminApi = {
    getOverview: () => apiRequest('/admin/overview'),

    getUsers: (filters = {}) => apiRequest(`/admin/users${buildQueryString(filters)}`),

    updateUserStatus: ({ id, accountStatus }) =>
        apiRequest(`/admin/users/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ accountStatus }),
        }),

    getItems: (filters = {}) => apiRequest(`/admin/items${buildQueryString(filters)}`),

    removeItem: (id) =>
        apiRequest(`/admin/items/${id}`, {
            method: 'DELETE',
        }),
};
