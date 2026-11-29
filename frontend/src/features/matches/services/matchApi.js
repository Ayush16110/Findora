import { apiRequest } from '../../../lib/api/apiClient';

export const matchApi = {
    findMatchesForLostItem(lostItemId) {
        return apiRequest(`/matches/${lostItemId}`, {
            method: 'POST',
        });
    },
};
