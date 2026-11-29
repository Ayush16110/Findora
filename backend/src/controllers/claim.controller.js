import Claim from '../models/claim.model.js';
import Item from '../models/item.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildPaginationMeta, getPaginationParams } from '../utils/pagination.js';
import { runInTransaction } from '../utils/transaction.js';

const ITEM_SUMMARY_FIELDS = 'title type status category location eventDate imageUrl';

function extractRefId(ref) {
    if (!ref) return '';
    if (typeof ref === 'object' && ref._id) {
        return ref._id.toString();
    }
    return ref.toString();
}

async function populateClaimDetails(claimDoc) {
    return claimDoc.populate([
        { path: 'itemId', select: ITEM_SUMMARY_FIELDS },
        { path: 'claimantId', select: 'name' },
        { path: 'ownerId', select: 'name' },
    ]);
}

export const createClaim = asyncHandler(async (req, res) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    const { itemId, message } = req.validatedBody || {};
    if (!itemId || !message) {
        throw new ApiError(400, 'Item ID and verification message are required');
    }

    const item = await Item.findOne({ _id: itemId, deletedAt: null });
    if (!item) {
        throw new ApiError(404, 'Item not found');
    }

    if (item.type !== 'found') {
        throw new ApiError(400, 'Claims can only be submitted for found items');
    }

    if (item.status !== 'active') {
        throw new ApiError(409, 'Claims can only be submitted for active items');
    }

    if (item.userId.toString() === req.user.id) {
        throw new ApiError(400, 'You cannot submit a claim on your own listing');
    }

    const existingPendingClaim = await Claim.findOne({
        itemId: item._id,
        claimantId: req.user.id,
        status: 'pending',
    }).lean();

    if (existingPendingClaim) {
        throw new ApiError(409, 'You already have a pending claim for this item');
    }

    const claim = await Claim.create({
        itemId: item._id,
        claimantId: req.user.id,
        ownerId: item.userId,
        message,
        status: 'pending',
    }).catch((err) => {
        if (err.code === 11000) {
            throw new ApiError(409, 'You already have a pending claim for this item');
        }
        throw err;
    });

    await populateClaimDetails(claim);

    return res.status(201).json(new ApiResponse(201, { claim }, 'Claim submitted successfully'));
});

export const getClaimById = asyncHandler(async (req, res) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    const claim = await Claim.findById(req.params.id)
        .populate('itemId', ITEM_SUMMARY_FIELDS)
        .populate('claimantId', 'name')
        .populate('ownerId', 'name')
        .lean();

    if (!claim) {
        throw new ApiError(404, 'Claim not found');
    }

    const isClaimant = extractRefId(claim.claimantId) === req.user.id;
    const isOwner = extractRefId(claim.ownerId) === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isClaimant && !isOwner && !isAdmin) {
        throw new ApiError(403, 'You do not have permission to view this claim');
    }

    return res.status(200).json(new ApiResponse(200, { claim }, 'Claim fetched successfully'));
});

export const getClaimsByItem = asyncHandler(async (req, res) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    const item = await Item.findOne({ _id: req.params.itemId, deletedAt: null }).lean();
    if (!item) {
        throw new ApiError(404, 'Item not found');
    }

    const isOwner = item.userId.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
        throw new ApiError(403, 'Only the listing owner or an admin can view claims for this item');
    }

    const query = req.validatedQuery || {};
    const { page, limit, skip } = getPaginationParams(query);

    const filter = { itemId: item._id };
    if (query.status) {
        filter.status = query.status;
    }

    const [claims, total] = await Promise.all([
        Claim.find(filter)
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
            'Item claims fetched successfully'
        )
    );
});

export const decideClaimStatus = asyncHandler(async (req, res) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    const { status: nextStatus } = req.validatedBody || {};
    if (!nextStatus) {
        throw new ApiError(400, 'Status is required');
    }

    const decidedAt = new Date();

    if (nextStatus === 'rejected') {
        const claim = await Claim.findById(req.params.id);
        if (!claim) {
            throw new ApiError(404, 'Claim not found');
        }

        const isOwner = extractRefId(claim.ownerId) === req.user.id;
        const isAdmin = req.user.role === 'admin';
        if (!isOwner && !isAdmin) {
            throw new ApiError(403, 'Only the listing owner or an admin can decide this claim');
        }

        if (claim.status !== 'pending') {
            throw new ApiError(
                409,
                `Only pending claims can be decided; current status is ${claim.status}`
            );
        }

        const rejectedClaim = await Claim.findOneAndUpdate(
            { _id: claim._id, status: 'pending' },
            { $set: { status: 'rejected', decidedAt } },
            { new: true }
        );

        if (!rejectedClaim) {
            throw new ApiError(409, 'Claim was already decided');
        }

        await populateClaimDetails(rejectedClaim);

        return res
            .status(200)
            .json(new ApiResponse(200, { claim: rejectedClaim }, 'Claim rejected successfully'));
    }

    const { claim: acceptedClaim, item: claimedItem } = await runInTransaction(
        async (session) => {
            const claim = await Claim.findById(req.params.id).session(session);
            if (!claim) {
                throw new ApiError(404, 'Claim not found');
            }

            const isOwner = extractRefId(claim.ownerId) === req.user.id;
            const isAdmin = req.user.role === 'admin';
            if (!isOwner && !isAdmin) {
                throw new ApiError(403, 'Only the listing owner or an admin can decide this claim');
            }

            if (claim.status !== 'pending') {
                throw new ApiError(
                    409,
                    `Only pending claims can be decided; current status is ${claim.status}`
                );
            }

            const item = await Item.findOne({ _id: claim.itemId, deletedAt: null }).session(
                session
            );
            if (!item) {
                throw new ApiError(404, 'Associated item not found');
            }

            if (item.type !== 'found' || item.status !== 'active') {
                throw new ApiError(409, 'Item is no longer active for claim acceptance');
            }

            const updatedItem = await Item.findOneAndUpdate(
                { _id: item._id, deletedAt: null, type: 'found', status: 'active' },
                { $set: { status: 'claimed' } },
                { new: true, session }
            );

            if (!updatedItem) {
                throw new ApiError(409, 'Item is no longer active for claim acceptance');
            }

            const updatedClaim = await Claim.findOneAndUpdate(
                { _id: claim._id, itemId: item._id, status: 'pending' },
                { $set: { status: 'accepted', decidedAt } },
                { new: true, session }
            );

            if (!updatedClaim) {
                throw new ApiError(409, 'Claim is no longer pending');
            }

            await Claim.updateMany(
                {
                    itemId: item._id,
                    _id: { $ne: updatedClaim._id },
                    status: 'pending',
                },
                { $set: { status: 'rejected', decidedAt } },
                { session }
            );

            return { claim: updatedClaim, item: updatedItem };
        },
        {
            conflictMessage: 'Claim acceptance conflicted with a concurrent update. Please retry.',
        }
    );

    await populateClaimDetails(acceptedClaim);

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                { claim: acceptedClaim, item: claimedItem },
                'Claim accepted successfully'
            )
        );
});

export const cancelClaim = asyncHandler(async (req, res) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    const claim = await Claim.findById(req.params.id);
    if (!claim) {
        throw new ApiError(404, 'Claim not found');
    }

    if (extractRefId(claim.claimantId) !== req.user.id) {
        throw new ApiError(403, 'Only the claimant can cancel this claim');
    }

    if (claim.status !== 'pending') {
        throw new ApiError(
            409,
            `Only pending claims can be cancelled; current status is ${claim.status}`
        );
    }

    const cancelledClaim = await Claim.findOneAndUpdate(
        { _id: claim._id, claimantId: req.user.id, status: 'pending' },
        { $set: { status: 'cancelled', decidedAt: new Date() } },
        { new: true }
    );

    if (!cancelledClaim) {
        throw new ApiError(409, 'Claim is no longer pending');
    }

    await populateClaimDetails(cancelledClaim);

    return res
        .status(200)
        .json(new ApiResponse(200, { claim: cancelledClaim }, 'Claim cancelled successfully'));
});
