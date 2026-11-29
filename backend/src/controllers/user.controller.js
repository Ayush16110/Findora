import Claim from '../models/claim.model.js';
import Item from '../models/item.model.js';
import User from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildPaginationMeta, getPaginationParams } from '../utils/pagination.js';

export const getProfile = asyncHandler(async (req, res) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    return res.status(200).json(new ApiResponse(200, { user: req.user }, 'Profile fetched'));
});

export const updateProfile = asyncHandler(async (req, res) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    const { name, profileImageUrl } = req.validatedBody || {};
    const updates = {};

    if (name !== undefined) {
        updates.name = name;
    }
    if (profileImageUrl !== undefined) {
        updates.profileImageUrl = profileImageUrl;
    }

    if (Object.keys(updates).length === 0) {
        throw new ApiError(
            400,
            'At least one permitted profile field (name or profileImageUrl) is required'
        );
    }

    const updatedUser = await User.findByIdAndUpdate(
        req.user.id,
        { $set: updates },
        { new: true, runValidators: true }
    );

    if (!updatedUser) {
        throw new ApiError(404, 'User not found');
    }

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                { user: updatedUser.toSafeObject() },
                'Profile updated successfully'
            )
        );
});

export const getMyItems = asyncHandler(async (req, res) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    const query = req.validatedQuery || {};
    const { page, limit, skip } = getPaginationParams(query);

    const filter = {
        userId: req.user.id,
        deletedAt: null,
    };

    if (query.type) {
        filter.type = query.type;
    }
    if (query.status) {
        filter.status = query.status;
    }

    const [items, total] = await Promise.all([
        Item.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        Item.countDocuments(filter),
    ]);

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                items,
                pagination: buildPaginationMeta(total, page, limit),
            },
            'User items fetched'
        )
    );
});

export const getMyClaims = asyncHandler(async (req, res) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    const query = req.validatedQuery || {};
    const { page, limit, skip } = getPaginationParams(query);
    const role = query.role || 'all';

    let filter;
    if (role === 'claimant') {
        filter = { claimantId: req.user.id };
    } else if (role === 'owner') {
        filter = { ownerId: req.user.id };
    } else {
        filter = { $or: [{ claimantId: req.user.id }, { ownerId: req.user.id }] };
    }

    if (query.status) {
        filter.status = query.status;
    }

    const [claims, total] = await Promise.all([
        Claim.find(filter)
            .populate('itemId', 'title type status category location eventDate imageUrl')
            .populate('claimantId', 'name')
            .populate('ownerId', 'name')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        Claim.countDocuments(filter),
    ]);

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                claims,
                pagination: buildPaginationMeta(total, page, limit),
            },
            'User claims fetched'
        )
    );
});
