import { apiRequest, buildQueryString } from '../../../lib/api/apiClient';

export const claimApi = {
    createClaim({ itemId, message }) {
        return apiRequest('/claims', {
            method: 'POST',
            body: JSON.stringify({ itemId, message }),
        });
    },
    getClaimById(id) {
        return apiRequest(`/claims/${id}`);
    },
    getClaimsByItem({ itemId, ...params }) {
        return apiRequest(`/claims/item/${itemId}${buildQueryString(params)}`);
    },
    decideClaimStatus({ id, status }) {
        return apiRequest(`/claims/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
        });
    },
    cancelClaim(id) {
        return apiRequest(`/claims/${id}/cancel`, {
            method: 'PATCH',
        });
    },
};
