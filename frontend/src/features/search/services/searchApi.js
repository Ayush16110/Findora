import { apiRequest, buildQueryString } from '../../../lib/api/apiClient';

export const searchApi = {
    searchItems(params = {}) {
        return apiRequest(`/search${buildQueryString(params)}`);
    },
};
