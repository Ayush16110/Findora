import { searchItems } from '../services/search.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const searchListings = asyncHandler(async (req, res) => {
    const query = req.validatedQuery || {};
    const { items, pagination } = await searchItems(query);

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                items,
                pagination,
            },
            'Search results fetched successfully'
        )
    );
});
