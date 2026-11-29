import { jest } from '@jest/globals';

const mockSession = {
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    abortTransaction: jest.fn(),
    endSession: jest.fn(),
    inTransaction: jest.fn(() => true),
};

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

jest.unstable_mockModule('mongoose', () => ({
    default: {
        startSession: jest.fn(async () => mockSession),
    },
}));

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

function queryReturning(resolvedValue) {
    return {
        session: jest.fn().mockResolvedValue(resolvedValue),
        lean: jest.fn().mockResolvedValue(resolvedValue),
        then: (resolve) => resolve(resolvedValue),
    };
}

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

    beforeEach(() => {
        jest.clearAllMocks();
        mockSession.inTransaction.mockReturnValue(true);
        mockSession.commitTransaction.mockResolvedValue();
        mockSession.abortTransaction.mockResolvedValue();
        mockSession.endSession.mockResolvedValue();
    });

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
        it('forwards 404 when claim is not found during acceptance and aborts transaction', async () => {
            mockClaimModel.findById.mockReturnValue(queryReturning(null));

            const req = {
                user: ownerUser,
                params: { id: claimId },
                validatedBody: { status: 'accepted' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await decideClaimStatus(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(404);
            expect(mockSession.abortTransaction).toHaveBeenCalledTimes(1);
            expect(mockSession.commitTransaction).not.toHaveBeenCalled();
        });

        it('forwards 403 when claimant tries to accept their own claim and aborts transaction', async () => {
            mockClaimModel.findById.mockReturnValue(
                queryReturning({
                    _id: claimId,
                    itemId,
                    ownerId: { toString: () => ownerUser.id },
                    status: 'pending',
                })
            );

            const req = {
                user: claimantUser,
                params: { id: claimId },
                validatedBody: { status: 'accepted' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await decideClaimStatus(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(403);
            expect(mockSession.abortTransaction).toHaveBeenCalledTimes(1);
        });

        it.each(['accepted', 'rejected', 'cancelled'])(
            'forwards 409 when claim is already %s and aborts transaction',
            async (existingStatus) => {
                mockClaimModel.findById.mockReturnValue(
                    queryReturning({
                        _id: claimId,
                        itemId,
                        ownerId: { toString: () => ownerUser.id },
                        status: existingStatus,
                    })
                );

                const req = {
                    user: ownerUser,
                    params: { id: claimId },
                    validatedBody: { status: 'accepted' },
                };
                const res = createMockRes();
                const next = jest.fn();

                await decideClaimStatus(req, res, next);

                expect(next.mock.calls[0][0].statusCode).toBe(409);
                expect(mockSession.abortTransaction).toHaveBeenCalledTimes(1);
            }
        );

        it('forwards 404 when associated item is missing and aborts transaction', async () => {
            mockClaimModel.findById.mockReturnValue(
                queryReturning({
                    _id: claimId,
                    itemId,
                    ownerId: { toString: () => ownerUser.id },
                    status: 'pending',
                })
            );
            mockItemModel.findOne.mockReturnValue(queryReturning(null));

            const req = {
                user: ownerUser,
                params: { id: claimId },
                validatedBody: { status: 'accepted' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await decideClaimStatus(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(404);
            expect(mockSession.abortTransaction).toHaveBeenCalledTimes(1);
        });

        it.each(['claimed', 'recovered', 'closed'])(
            'forwards 409 when found item is in %s state and aborts transaction',
            async (invalidItemStatus) => {
                mockClaimModel.findById.mockReturnValue(
                    queryReturning({
                        _id: claimId,
                        itemId,
                        ownerId: { toString: () => ownerUser.id },
                        status: 'pending',
                    })
                );
                mockItemModel.findOne.mockReturnValue(
                    queryReturning({
                        _id: itemId,
                        type: 'found',
                        status: invalidItemStatus,
                    })
                );

                const req = {
                    user: ownerUser,
                    params: { id: claimId },
                    validatedBody: { status: 'accepted' },
                };
                const res = createMockRes();
                const next = jest.fn();

                await decideClaimStatus(req, res, next);

                expect(next.mock.calls[0][0].statusCode).toBe(409);
                expect(mockSession.abortTransaction).toHaveBeenCalledTimes(1);
            }
        );

        it('rejects a pending claim atomically and returns 200 ApiResponse', async () => {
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

        it('aborts transaction without manual item compensation if claim update loses concurrency check', async () => {
            mockClaimModel.findById.mockReturnValue(
                queryReturning({
                    _id: claimId,
                    itemId,
                    ownerId: { toString: () => ownerUser.id },
                    status: 'pending',
                })
            );
            mockItemModel.findOne.mockReturnValue(
                queryReturning({
                    _id: itemId,
                    type: 'found',
                    status: 'active',
                })
            );
            mockItemModel.findOneAndUpdate.mockResolvedValueOnce({
                _id: itemId,
                status: 'claimed',
            });
            mockClaimModel.findOneAndUpdate.mockResolvedValue(null);

            const req = {
                user: ownerUser,
                params: { id: claimId },
                validatedBody: { status: 'accepted' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await decideClaimStatus(req, res, next);

            expect(mockItemModel.findOneAndUpdate).toHaveBeenCalledTimes(1);
            expect(mockSession.abortTransaction).toHaveBeenCalledTimes(1);
            expect(mockSession.commitTransaction).not.toHaveBeenCalled();
            expect(next.mock.calls[0][0].statusCode).toBe(409);
        });

        it('aborts transaction when updateMany fails mid-acceptance', async () => {
            const acceptedDoc = {
                _id: claimId,
                itemId,
                status: 'accepted',
                populate: jest.fn().mockResolvedValue(true),
            };
            mockClaimModel.findById.mockReturnValue(
                queryReturning({
                    _id: claimId,
                    itemId,
                    ownerId: { toString: () => ownerUser.id },
                    status: 'pending',
                })
            );
            mockItemModel.findOne.mockReturnValue(
                queryReturning({
                    _id: itemId,
                    type: 'found',
                    status: 'active',
                })
            );
            mockItemModel.findOneAndUpdate.mockResolvedValue({ _id: itemId, status: 'claimed' });
            mockClaimModel.findOneAndUpdate.mockResolvedValue(acceptedDoc);
            mockClaimModel.updateMany.mockRejectedValue(new Error('Database write error'));

            const req = {
                user: ownerUser,
                params: { id: claimId },
                validatedBody: { status: 'accepted' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await decideClaimStatus(req, res, next);

            expect(mockSession.abortTransaction).toHaveBeenCalledTimes(1);
            expect(mockSession.commitTransaction).not.toHaveBeenCalled();
            expect(acceptedDoc.populate).not.toHaveBeenCalled();
            expect(next.mock.calls[0][0].message).toBe('Database write error');
        });

        it('accepts claim within a transaction, passes session to all ops, and commits', async () => {
            const acceptedDoc = {
                _id: claimId,
                itemId,
                status: 'accepted',
                populate: jest.fn().mockResolvedValue(true),
            };
            const claimedItem = { _id: itemId, status: 'claimed' };

            mockClaimModel.findById.mockReturnValue(
                queryReturning({
                    _id: claimId,
                    itemId,
                    ownerId: { toString: () => ownerUser.id },
                    status: 'pending',
                })
            );
            mockItemModel.findOne.mockReturnValue(
                queryReturning({
                    _id: itemId,
                    type: 'found',
                    status: 'active',
                })
            );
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
            expect(mockItemModel.findOneAndUpdate).toHaveBeenCalledWith(
                { _id: itemId, deletedAt: null, type: 'found', status: 'active' },
                { $set: { status: 'claimed' } },
                { new: true, session: mockSession }
            );
            expect(mockClaimModel.findOneAndUpdate).toHaveBeenCalledWith(
                { _id: claimId, itemId, status: 'pending' },
                expect.objectContaining({
                    $set: expect.objectContaining({ status: 'accepted' }),
                }),
                { new: true, session: mockSession }
            );
            expect(mockClaimModel.updateMany).toHaveBeenCalledWith(
                {
                    itemId,
                    _id: { $ne: claimId },
                    status: 'pending',
                },
                expect.objectContaining({
                    $set: expect.objectContaining({ status: 'rejected' }),
                }),
                { session: mockSession }
            );
            expect(mockSession.commitTransaction).toHaveBeenCalledTimes(1);
            expect(mockSession.abortTransaction).not.toHaveBeenCalled();
            expect(mockSession.endSession).toHaveBeenCalledTimes(1);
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
