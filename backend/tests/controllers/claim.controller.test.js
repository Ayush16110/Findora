import { jest } from '@jest/globals';

const mockClaimModel = {
    findOne: jest.fn(),
    create: jest.fn(),
    findById: jest.fn(),
    find: jest.fn(),
    countDocuments: jest.fn(),
    findOneAndUpdate: jest.fn(),
    updateMany: jest.fn(),
};

const mockItemModel = {
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn(),
};

jest.unstable_mockModule('../../src/models/claim.model.js', () => ({
    default: mockClaimModel,
}));

jest.unstable_mockModule('../../src/models/item.model.js', () => ({
    default: mockItemModel,
}));

const { createClaim, getClaimById, getClaimsByItem, decideClaimStatus, cancelClaim } =
    await import('../../src/controllers/claim.controller.js');
const { ApiError } = await import('../../src/utils/ApiError.js');
const { ApiResponse } = await import('../../src/utils/ApiResponse.js');

function createMockRes() {
    const res = {
        statusCode: null,
        body: null,
        status: jest.fn((code) => {
            res.statusCode = code;
            return res;
        }),
        json: jest.fn((payload) => {
            res.body = payload;
            return res;
        }),
    };
    return res;
}

describe('claim.controller', () => {
    const claimantUser = { id: '507f1f77bcf86cd799439011', name: 'Claimant', role: 'user' };
    const ownerUser = { id: '507f1f77bcf86cd799439022', name: 'Owner', role: 'user' };
    const thirdUser = { id: '507f1f77bcf86cd799439033', name: 'Stranger', role: 'user' };
    const adminUser = { id: '507f1f77bcf86cd799439099', name: 'Admin', role: 'admin' };
    const itemId = '507f1f77bcf86cd799439044';
    const claimId = '507f1f77bcf86cd799439055';

    describe('createClaim', () => {
        it('forwards 404 when target item does not exist', async () => {
            mockItemModel.findOne.mockResolvedValue(null);

            const req = {
                user: claimantUser,
                validatedBody: { itemId, message: 'It has a sticker on the back cover.' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await createClaim(req, res, next);

            expect(next.mock.calls[0][0]).toBeInstanceOf(ApiError);
            expect(next.mock.calls[0][0].statusCode).toBe(404);
        });

        it('forwards 400 when target item is lost instead of found', async () => {
            mockItemModel.findOne.mockResolvedValue({
                _id: itemId,
                type: 'lost',
                status: 'active',
                userId: { toString: () => ownerUser.id },
            });

            const req = {
                user: claimantUser,
                validatedBody: { itemId, message: 'It has a sticker on the back cover.' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await createClaim(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(400);
        });

        it('forwards 409 when found item is not active', async () => {
            mockItemModel.findOne.mockResolvedValue({
                _id: itemId,
                type: 'found',
                status: 'claimed',
                userId: { toString: () => ownerUser.id },
            });

            const req = {
                user: claimantUser,
                validatedBody: { itemId, message: 'It has a sticker on the back cover.' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await createClaim(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(409);
        });

        it('forwards 400 when listing owner tries to claim their own item', async () => {
            mockItemModel.findOne.mockResolvedValue({
                _id: itemId,
                type: 'found',
                status: 'active',
                userId: { toString: () => ownerUser.id },
            });

            const req = {
                user: ownerUser,
                validatedBody: { itemId, message: 'It has a sticker on the back cover.' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await createClaim(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(400);
        });

        it('forwards 409 when claimant already has a pending claim for this item', async () => {
            mockItemModel.findOne.mockResolvedValue({
                _id: itemId,
                type: 'found',
                status: 'active',
                userId: { toString: () => ownerUser.id },
            });
            mockClaimModel.findOne.mockReturnValue({
                lean: jest.fn().mockResolvedValue({ _id: claimId, status: 'pending' }),
            });

            const req = {
                user: claimantUser,
                validatedBody: { itemId, message: 'It has a sticker on the back cover.' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await createClaim(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(409);
        });

        it('creates pending claim with server-assigned ownerId and returns 201 ApiResponse', async () => {
            const populateMock = jest.fn().mockResolvedValue(true);
            const createdClaim = {
                _id: claimId,
                itemId,
                claimantId: claimantUser.id,
                ownerId: ownerUser.id,
                status: 'pending',
                populate: populateMock,
            };

            mockItemModel.findOne.mockResolvedValue({
                _id: itemId,
                type: 'found',
                status: 'active',
                userId: { toString: () => ownerUser.id },
            });
            mockClaimModel.findOne.mockReturnValue({
                lean: jest.fn().mockResolvedValue(null),
            });
            mockClaimModel.create.mockResolvedValue(createdClaim);

            const req = {
                user: claimantUser,
                validatedBody: { itemId, message: 'Blue casing with initials AG engraved.' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await createClaim(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(mockClaimModel.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    itemId,
                    claimantId: claimantUser.id,
                    status: 'pending',
                })
            );
            expect(populateMock).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.body).toBeInstanceOf(ApiResponse);
            expect(res.body.data.claim).toBe(createdClaim);
        });
    });

    describe('getClaimById', () => {
        it('forwards 403 when user is neither claimant, owner, nor admin', async () => {
            mockClaimModel.findById.mockReturnValue({
                populate: jest.fn().mockReturnThis(),
                lean: jest.fn().mockResolvedValue({
                    _id: claimId,
                    claimantId: { _id: claimantUser.id, name: 'Claimant' },
                    ownerId: { _id: ownerUser.id, name: 'Owner' },
                }),
            });

            const req = { user: thirdUser, params: { id: claimId } };
            const res = createMockRes();
            const next = jest.fn();

            await getClaimById(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(403);
        });

        it('returns 200 ApiResponse for claimant, owner, or admin', async () => {
            const claimDoc = {
                _id: claimId,
                claimantId: { _id: claimantUser.id, name: 'Claimant' },
                ownerId: { _id: ownerUser.id, name: 'Owner' },
                message: 'Secret verification clue',
            };
            mockClaimModel.findById.mockReturnValue({
                populate: jest.fn().mockReturnThis(),
                lean: jest.fn().mockResolvedValue(claimDoc),
            });

            const req = { user: claimantUser, params: { id: claimId } };
            const res = createMockRes();
            const next = jest.fn();

            await getClaimById(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.body.data.claim).toEqual(claimDoc);
        });
    });

    describe('getClaimsByItem', () => {
        it('forwards 403 when caller is not listing owner or admin', async () => {
            mockItemModel.findOne.mockReturnValue({
                lean: jest.fn().mockResolvedValue({
                    _id: itemId,
                    userId: { toString: () => ownerUser.id },
                }),
            });

            const req = {
                user: claimantUser,
                params: { itemId },
                validatedQuery: {},
            };
            const res = createMockRes();
            const next = jest.fn();

            await getClaimsByItem(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(403);
        });

        it('returns paginated claims for listing owner', async () => {
            mockItemModel.findOne.mockReturnValue({
                lean: jest.fn().mockResolvedValue({
                    _id: itemId,
                    userId: { toString: () => ownerUser.id },
                }),
            });
            const chain = {
                populate: jest.fn().mockReturnThis(),
                sort: jest.fn().mockReturnThis(),
                skip: jest.fn().mockReturnThis(),
                limit: jest.fn().mockReturnThis(),
                lean: jest.fn().mockResolvedValue([{ _id: claimId, status: 'pending' }]),
            };
            mockClaimModel.find.mockReturnValue(chain);
            mockClaimModel.countDocuments.mockResolvedValue(1);

            const req = {
                user: ownerUser,
                params: { itemId },
                validatedQuery: { status: 'pending', page: 1, limit: 10 },
            };
            const res = createMockRes();
            const next = jest.fn();

            await getClaimsByItem(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(mockClaimModel.find).toHaveBeenCalledWith({
                itemId,
                status: 'pending',
            });
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.body.data.pagination).toEqual({ page: 1, limit: 10, total: 1, pages: 1 });
        });
    });

    describe('decideClaimStatus', () => {
        it('forwards 403 when claimant tries to accept their own claim', async () => {
            mockClaimModel.findById.mockResolvedValue({
                _id: claimId,
                itemId,
                ownerId: { toString: () => ownerUser.id },
                status: 'pending',
            });

            const req = {
                user: claimantUser,
                params: { id: claimId },
                validatedBody: { status: 'accepted' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await decideClaimStatus(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(403);
        });

        it('forwards 409 when claim is not pending', async () => {
            mockClaimModel.findById.mockResolvedValue({
                _id: claimId,
                itemId,
                ownerId: { toString: () => ownerUser.id },
                status: 'cancelled',
            });

            const req = {
                user: ownerUser,
                params: { id: claimId },
                validatedBody: { status: 'accepted' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await decideClaimStatus(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(409);
        });

        it('rejects a pending claim and returns 200 ApiResponse', async () => {
            const rejectedDoc = {
                _id: claimId,
                status: 'rejected',
                populate: jest.fn().mockResolvedValue(true),
            };
            mockClaimModel.findById.mockResolvedValue({
                _id: claimId,
                itemId,
                ownerId: { toString: () => ownerUser.id },
                status: 'pending',
            });
            mockClaimModel.findOneAndUpdate.mockResolvedValue(rejectedDoc);

            const req = {
                user: ownerUser,
                params: { id: claimId },
                validatedBody: { status: 'rejected' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await decideClaimStatus(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.body.data.claim.status).toBe('rejected');
        });

        it('rolls back item status if claim ceased to be pending during acceptance', async () => {
            mockClaimModel.findById.mockResolvedValue({
                _id: claimId,
                itemId,
                ownerId: { toString: () => ownerUser.id },
                status: 'pending',
            });
            mockItemModel.findOne.mockReturnValue({
                lean: jest.fn().mockResolvedValue({
                    _id: itemId,
                    type: 'found',
                    status: 'active',
                }),
            });
            mockItemModel.findOneAndUpdate
                .mockResolvedValueOnce({ _id: itemId, status: 'claimed' })
                .mockResolvedValueOnce({ _id: itemId, status: 'active' });
            mockClaimModel.findOneAndUpdate.mockResolvedValue(null);

            const req = {
                user: ownerUser,
                params: { id: claimId },
                validatedBody: { status: 'accepted' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await decideClaimStatus(req, res, next);

            expect(mockItemModel.findOneAndUpdate).toHaveBeenNthCalledWith(
                2,
                { _id: itemId, status: 'claimed' },
                { $set: { status: 'active' } }
            );
            expect(next.mock.calls[0][0].statusCode).toBe(409);
        });

        it('accepts claim, marks item claimed, rejects other pending claims, and allows admin', async () => {
            const acceptedDoc = {
                _id: claimId,
                itemId,
                status: 'accepted',
                populate: jest.fn().mockResolvedValue(true),
            };
            const claimedItem = { _id: itemId, status: 'claimed' };

            mockClaimModel.findById.mockResolvedValue({
                _id: claimId,
                itemId,
                ownerId: { toString: () => ownerUser.id },
                status: 'pending',
            });
            mockItemModel.findOne.mockReturnValue({
                lean: jest.fn().mockResolvedValue({
                    _id: itemId,
                    type: 'found',
                    status: 'active',
                }),
            });
            mockItemModel.findOneAndUpdate.mockResolvedValue(claimedItem);
            mockClaimModel.findOneAndUpdate.mockResolvedValue(acceptedDoc);
            mockClaimModel.updateMany.mockResolvedValue({ modifiedCount: 2 });

            const req = {
                user: adminUser,
                params: { id: claimId },
                validatedBody: { status: 'accepted' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await decideClaimStatus(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(mockClaimModel.updateMany).toHaveBeenCalledWith(
                {
                    itemId,
                    _id: { $ne: claimId },
                    status: 'pending',
                },
                expect.objectContaining({
                    $set: expect.objectContaining({ status: 'rejected' }),
                })
            );
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.body.data).toEqual({ claim: acceptedDoc, item: claimedItem });
        });
    });

    describe('cancelClaim', () => {
        it('forwards 403 when non-claimant attempts cancellation', async () => {
            mockClaimModel.findById.mockResolvedValue({
                _id: claimId,
                claimantId: { toString: () => claimantUser.id },
                status: 'pending',
            });

            const req = { user: ownerUser, params: { id: claimId } };
            const res = createMockRes();
            const next = jest.fn();

            await cancelClaim(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(403);
        });

        it('forwards 409 when claim is already in terminal state', async () => {
            mockClaimModel.findById.mockResolvedValue({
                _id: claimId,
                claimantId: { toString: () => claimantUser.id },
                status: 'accepted',
            });

            const req = { user: claimantUser, params: { id: claimId } };
            const res = createMockRes();
            const next = jest.fn();

            await cancelClaim(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(409);
        });

        it('cancels pending claim for claimant and returns 200 ApiResponse', async () => {
            const cancelledDoc = {
                _id: claimId,
                status: 'cancelled',
                populate: jest.fn().mockResolvedValue(true),
            };
            mockClaimModel.findById.mockResolvedValue({
                _id: claimId,
                claimantId: { toString: () => claimantUser.id },
                status: 'pending',
            });
            mockClaimModel.findOneAndUpdate.mockResolvedValue(cancelledDoc);

            const req = { user: claimantUser, params: { id: claimId } };
            const res = createMockRes();
            const next = jest.fn();

            await cancelClaim(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.body.data.claim.status).toBe('cancelled');
        });
    });
});
