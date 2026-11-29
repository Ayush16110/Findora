import { apiRequest, buildQueryString } from '../../../lib/api/apiClient';

export const itemApi = {
    getItems(params = {}) {
        return apiRequest(`/items${buildQueryString(params)}`);
    },
    getItemById(id) {
        return apiRequest(`/items/${id}`);
    },
    createItem(formData) {
        return apiRequest('/items', {
            method: 'POST',
            body: formData,
        });
    },
    updateItem({ id, data }) {
        const body = data instanceof FormData ? data : JSON.stringify(data);
        return apiRequest(`/items/${id}`, {
            method: 'PATCH',
            body,
        });
    },
    deleteItem(id) {
        return apiRequest(`/items/${id}`, {
            method: 'DELETE',
        });
    },
    updateItemStatus({ id, status }) {
        return apiRequest(`/items/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
        });
    },
};
