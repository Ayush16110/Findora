import Claim from '../models/claim.model.js';
import Item from '../models/item.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { deleteItemImage, saveItemImage } from '../utils/fileStorage.js';
import { buildPaginationMeta, getPaginationParams } from '../utils/pagination.js';
import { escapeRegex } from '../utils/regex.js';

const SORT_MAP = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    eventDate_desc: { eventDate: -1, createdAt: -1 },
    eventDate_asc: { eventDate: 1, createdAt: -1 },
};

const ALLOWED_STATUS_TRANSITIONS = {
    lost: {
        active: ['recovered', 'closed'],
        closed: ['active'],
        claimed: [],
        recovered: [],
    },
    found: {
        active: ['closed'],
        claimed: ['recovered'],
        closed: ['active'],
        recovered: [],
    },
};

function assertCanManageItem(item, user) {
    if (item.userId.toString() !== user.id && user.role !== 'admin') {
        throw new ApiError(403, 'You do not have permission to modify this item');
    }
}

export const createItem = asyncHandler(async (req, res) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    const { type, title, description, category, location, eventDate } = req.validatedBody || {};
    if (!type || !title || !description || !category || !location || !eventDate) {
        throw new ApiError(400, 'Missing required item fields');
    }

    let imageUrl = null;
    if (req.uploadedFile) {
        imageUrl = await saveItemImage(req.uploadedFile.buffer, req.uploadedFile.extension);
    }

    const item = await Item.create({
        userId: req.user.id,
        type,
        title,
        description,
        category,
        location,
        eventDate,
        imageUrl,
        status: 'active',
    }).catch(async (err) => {
        if (imageUrl) {
            await deleteItemImage(imageUrl);
        }
        throw err;
    });

    await item.populate('userId', 'name');

    return res.status(201).json(new ApiResponse(201, { item }, 'Item report created successfully'));
});

export const getItems = asyncHandler(async (req, res) => {
    const query = req.validatedQuery || {};
    const { page, limit, skip } = getPaginationParams(query);
    const sortKey = query.sort || 'newest';

    const filter = {
        deletedAt: null,
        status: query.status || 'active',
    };

    if (query.type) {
        filter.type = query.type;
    }
    if (query.category) {
        filter.category = query.category;
    }
    if (query.location) {
        filter.location = { $regex: escapeRegex(query.location), $options: 'i' };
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
            .populate('userId', 'name')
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
            'Items fetched successfully'
        )
    );
});

export const getItemById = asyncHandler(async (req, res) => {
    const item = await Item.findOne({ _id: req.params.id, deletedAt: null })
        .populate('userId', 'name')
        .lean();

    if (!item) {
        throw new ApiError(404, 'Item not found');
    }

    return res.status(200).json(new ApiResponse(200, { item }, 'Item fetched successfully'));
});

export const updateItem = asyncHandler(async (req, res) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    const item = await Item.findOne({ _id: req.params.id, deletedAt: null });
    if (!item) {
        throw new ApiError(404, 'Item not found');
    }

    assertCanManageItem(item, req.user);

    if (item.status === 'recovered') {
        throw new ApiError(409, 'Recovered items cannot be edited');
    }

    const { title, description, category, location, eventDate, removeImage } =
        req.validatedBody || {};

    const updates = {};
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (category !== undefined) updates.category = category;
    if (location !== undefined) updates.location = location;
    if (eventDate !== undefined) updates.eventDate = eventDate;

    if (Object.keys(updates).length === 0 && !req.uploadedFile && !removeImage) {
        throw new ApiError(400, 'At least one updatable field or image is required');
    }

    const previousImageUrl = item.imageUrl;
    let newImageUrl = null;

    if (req.uploadedFile) {
        newImageUrl = await saveItemImage(req.uploadedFile.buffer, req.uploadedFile.extension);
        updates.imageUrl = newImageUrl;
    } else if (removeImage) {
        updates.imageUrl = null;
    }

    Object.assign(item, updates);

    await item.save().catch(async (err) => {
        if (newImageUrl) {
            await deleteItemImage(newImageUrl);
        }
        throw err;
    });

    if (previousImageUrl && (newImageUrl || removeImage)) {
        await deleteItemImage(previousImageUrl);
    }

    await item.populate('userId', 'name');

    return res.status(200).json(new ApiResponse(200, { item }, 'Item report updated successfully'));
});

export const deleteItem = asyncHandler(async (req, res) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    const item = await Item.findOne({ _id: req.params.id, deletedAt: null });
    if (!item) {
        throw new ApiError(404, 'Item not found');
    }

    assertCanManageItem(item, req.user);

    const hasBlockingClaims = await Claim.exists({
        itemId: item._id,
        status: { $in: ['pending', 'accepted'] },
    });
    if (hasBlockingClaims) {
        throw new ApiError(409, 'Cannot delete an item with pending or accepted claims');
    }

    const hasClaimHistory = await Claim.exists({ itemId: item._id });

    item.deletedAt = new Date();
    if (item.status === 'active') {
        item.status = 'closed';
    }
    await item.save();

    if (!hasClaimHistory && item.imageUrl) {
        await deleteItemImage(item.imageUrl);
    }

    return res.status(200).json(new ApiResponse(200, {}, 'Item report deleted successfully'));
});

export const updateItemStatus = asyncHandler(async (req, res) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    const item = await Item.findOne({ _id: req.params.id, deletedAt: null });
    if (!item) {
        throw new ApiError(404, 'Item not found');
    }

    assertCanManageItem(item, req.user);

    const { status: nextStatus } = req.validatedBody || {};
    if (!nextStatus) {
        throw new ApiError(400, 'Status is required');
    }

    if (item.status === nextStatus) {
        throw new ApiError(409, `Item is already ${nextStatus}`);
    }

    const allowedNext = ALLOWED_STATUS_TRANSITIONS[item.type]?.[item.status] || [];
    if (!allowedNext.includes(nextStatus)) {
        throw new ApiError(
            409,
            `Invalid status transition from ${item.status} to ${nextStatus} for ${item.type} item`
        );
    }

    item.status = nextStatus;
    await item.save();
    await item.populate('userId', 'name');

    return res.status(200).json(new ApiResponse(200, { item }, 'Item status updated successfully'));
});
