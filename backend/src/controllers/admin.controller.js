import Claim from '../models/claim.model.js';
import Item from '../models/item.model.js';
import User from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { deleteItemImage } from '../utils/fileStorage.js';
import { buildPaginationMeta, getPaginationParams } from '../utils/pagination.js';
import { escapeRegex } from '../utils/regex.js';

const SORT_MAP = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    eventDate_desc: { eventDate: -1, createdAt: -1 },
    eventDate_asc: { eventDate: 1, createdAt: -1 },
};

const SAFE_USER_FIELDS = '_id name email role profileImageUrl accountStatus createdAt updatedAt';

export const getAdminOverview = asyncHandler(async (req, res) => {
    const [
        totalUsers,
        activeUsers,
        suspendedUsers,
        totalItems,
        activeItems,
        recoveredItems,
        removedItems,
        totalClaims,
        pendingClaims,
    ] = await Promise.all([
        User.countDocuments({}),
        User.countDocuments({ accountStatus: 'active' }),
        User.countDocuments({ accountStatus: 'suspended' }),
        Item.countDocuments({}),
        Item.countDocuments({ deletedAt: null, status: 'active' }),
        Item.countDocuments({ deletedAt: null, status: 'recovered' }),
        Item.countDocuments({ deletedAt: { $ne: null } }),
        Claim.countDocuments({}),
        Claim.countDocuments({ status: 'pending' }),
    ]);

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                stats: {
                    users: { total: totalUsers, active: activeUsers, suspended: suspendedUsers },
                    items: {
                        total: totalItems,
                        active: activeItems,
                        recovered: recoveredItems,
                        removed: removedItems,
                    },
                    claims: { total: totalClaims, pending: pendingClaims },
                },
            },
            'Admin overview fetched successfully'
        )
    );
});

export const getAdminUsers = asyncHandler(async (req, res) => {
    const query = req.validatedQuery || {};
    const { page, limit, skip } = getPaginationParams(query);

    const filter = {};
    if (query.role) {
        filter.role = query.role;
    }
    if (query.accountStatus) {
        filter.accountStatus = query.accountStatus;
    }
    if (query.q) {
        const searchRegex = { $regex: escapeRegex(query.q), $options: 'i' };
        filter.$or = [{ name: searchRegex }, { email: searchRegex }];
    }

    const [users, total] = await Promise.all([
        User.find(filter)
            .select(SAFE_USER_FIELDS)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        User.countDocuments(filter),
    ]);

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                users,
                pagination: buildPaginationMeta(total, page, limit),
            },
            'Admin users fetched successfully'
        )
    );
});

export const updateUserStatus = asyncHandler(async (req, res) => {
    const { accountStatus: nextStatus } = req.validatedBody || {};
    if (!nextStatus) {
        throw new ApiError(400, 'Account status is required');
    }

    const user = await User.findById(req.params.id);
    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    if (user._id.toString() === req.user.id) {
        throw new ApiError(400, 'Administrators cannot change their own account status');
    }

    if (user.accountStatus === nextStatus) {
        throw new ApiError(409, `User account is already ${nextStatus}`);
    }

    user.accountStatus = nextStatus;
    await user.save();

    const safeUser = typeof user.toSafeObject === 'function' ? user.toSafeObject() : user;

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                { user: safeUser },
                `User account ${nextStatus === 'suspended' ? 'suspended' : 'restored'} successfully`
            )
        );
});

export const getAdminItems = asyncHandler(async (req, res) => {
    const query = req.validatedQuery || {};
    const { page, limit, skip } = getPaginationParams(query);
    const sortKey = query.sort || 'newest';
    const moderation = query.moderation || 'all';

    const filter = {};
    if (moderation === 'live') {
        filter.deletedAt = null;
    } else if (moderation === 'removed') {
        filter.deletedAt = { $ne: null };
    }

    if (query.type) {
        filter.type = query.type;
    }
    if (query.category) {
        filter.category = query.category;
    }
    if (query.status) {
        filter.status = query.status;
    }
    if (query.q) {
        const searchRegex = { $regex: escapeRegex(query.q), $options: 'i' };
        filter.$or = [
            { title: searchRegex },
            { description: searchRegex },
            { location: searchRegex },
        ];
    }

    const [items, total] = await Promise.all([
        Item.find(filter)
            .populate('userId', 'name email accountStatus')
            .sort(SORT_MAP[sortKey] || SORT_MAP.newest)
            .skip(skip)
            .limit(limit)
            .lean(),
        Item.countDocuments(filter),
    ]);

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                items,
                pagination: buildPaginationMeta(total, page, limit),
            },
            'Admin items fetched successfully'
        )
    );
});

export const removeAdminItem = asyncHandler(async (req, res) => {
    const item = await Item.findById(req.params.id);
    if (!item) {
        throw new ApiError(404, 'Item not found');
    }

    if (item.deletedAt) {
        throw new ApiError(409, 'Item listing has already been removed');
    }

    const hasClaimHistory = await Claim.exists({ itemId: item._id });
    const now = new Date();

    item.deletedAt = now;
    if (item.status === 'active') {
        item.status = 'closed';
    }
    await item.save();

    // Reject pending claims cleanly when a listing is removed by moderation
    await Claim.updateMany(
        { itemId: item._id, status: 'pending' },
        { $set: { status: 'rejected', decidedAt: now } }
    );

    if (!hasClaimHistory && item.imageUrl) {
        await deleteItemImage(item.imageUrl);
    }

    await item.populate('userId', 'name email accountStatus');

    return res
        .status(200)
        .json(new ApiResponse(200, { item }, 'Item listing removed successfully'));
});
