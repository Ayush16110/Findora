import { findMatchesForLostItem } from '../services/match.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const generateLostItemMatches = asyncHandler(async (req, res) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    const result = await findMatchesForLostItem({
        lostItemId: req.params.lostItemId,
        userId: req.user.id,
    });

    const message =
        result.matches.length > 0
            ? 'Potential matches retrieved successfully'
            : 'No potential matches identified for this lost report';

    return res.status(200).json(new ApiResponse(200, result, message));
});
