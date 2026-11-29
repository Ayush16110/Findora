import { jest } from '@jest/globals';

const mockSession = {
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    abortTransaction: jest.fn(),
    endSession: jest.fn(),
    inTransaction: jest.fn(() => true),
};

const mockUserModel = {
    find: jest.fn(),
    findById: jest.fn(),
    countDocuments: jest.fn(),
};

const mockItemModel = {
    find: jest.fn(),
    findById: jest.fn(),
    findOneAndUpdate: jest.fn(),
    exists: jest.fn(),
    countDocuments: jest.fn(),
};

const mockClaimModel = {
    exists: jest.fn(),
    countDocuments: jest.fn(),
    updateMany: jest.fn(),
};

const mockDeleteItemImage = jest.fn();

jest.unstable_mockModule('mongoose', () => ({
    default: {
        startSession: jest.fn(async () => mockSession),
    },
}));

jest.unstable_mockModule('../../src/models/user.model.js', () => ({
    default: mockUserModel,
}));

jest.unstable_mockModule('../../src/models/item.model.js', () => ({
    default: mockItemModel,
}));

jest.unstable_mockModule('../../src/models/claim.model.js', () => ({
    default: mockClaimModel,
}));

jest.unstable_mockModule('../../src/utils/fileStorage.js', () => ({
    deleteItemImage: mockDeleteItemImage,
}));

const { getAdminOverview, getAdminUsers, updateUserStatus, getAdminItems, removeAdminItem } =
    await import('../../src/controllers/admin.controller.js');
const { ApiError } = await import('../../src/utils/ApiError.js');
const { ApiResponse } = await import('../../src/utils/ApiResponse.js');

function queryReturning(resolvedValue) {
    return {
        session: jest.fn().mockResolvedValue(resolvedValue),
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

describe('admin.controller', () => {
    const adminUser = { id: '507f1f77bcf86cd799439099', name: 'Admin', role: 'admin' };
    const targetUserId = '507f1f77bcf86cd799439011';
    const targetItemId = '507f1f77bcf86cd799439044';

    beforeEach(() => {
        jest.clearAllMocks();
        mockSession.inTransaction.mockReturnValue(true);
        mockSession.commitTransaction.mockResolvedValue();
        mockSession.abortTransaction.mockResolvedValue();
        mockSession.endSession.mockResolvedValue();
    });

    describe('getAdminOverview', () => {
        it('aggregates user, item, and claim counts into 200 ApiResponse', async () => {
            mockUserModel.countDocuments
                .mockResolvedValueOnce(12)
                .mockResolvedValueOnce(10)
                .mockResolvedValueOnce(2);
            mockItemModel.countDocuments
                .mockResolvedValueOnce(20)
                .mockResolvedValueOnce(14)
                .mockResolvedValueOnce(4)
                .mockResolvedValueOnce(2);
            mockClaimModel.countDocuments.mockResolvedValueOnce(8).mockResolvedValueOnce(3);

            const req = { user: adminUser };
            const res = createMockRes();
            const next = jest.fn();

            await getAdminOverview(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.body).toBeInstanceOf(ApiResponse);
            expect(res.body.data.stats).toEqual({
                users: { total: 12, active: 10, suspended: 2 },
                items: { total: 20, active: 14, recovered: 4, removed: 2 },
                claims: { total: 8, pending: 3 },
            });
        });
    });

    describe('getAdminUsers', () => {
        it('filters users without exposing passwordHash and returns pagination', async () => {
            const chain = {
                select: jest.fn().mockReturnThis(),
                sort: jest.fn().mockReturnThis(),
                skip: jest.fn().mockReturnThis(),
                limit: jest.fn().mockReturnThis(),
                lean: jest.fn().mockResolvedValue([
                    {
                        _id: targetUserId,
                        name: 'Student',
                        email: 'student@example.com',
                        role: 'user',
                        accountStatus: 'active',
                    },
                ]),
            };
            mockUserModel.find.mockReturnValue(chain);
            mockUserModel.countDocuments.mockResolvedValue(1);

            const req = {
                user: adminUser,
                validatedQuery: {
                    q: 'stud',
                    role: 'user',
                    accountStatus: 'active',
                    page: 1,
                    limit: 10,
                },
            };
            const res = createMockRes();
            const next = jest.fn();

            await getAdminUsers(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(mockUserModel.find).toHaveBeenCalledWith(
                expect.objectContaining({
                    role: 'user',
                    accountStatus: 'active',
                    $or: expect.any(Array),
                })
            );
            expect(chain.select).toHaveBeenCalledWith(expect.not.stringContaining('passwordHash'));
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.body.data.pagination).toEqual({ page: 1, limit: 10, total: 1, pages: 1 });
        });
    });

    describe('updateUserStatus', () => {
        it('forwards 404 when user does not exist', async () => {
            mockUserModel.findById.mockResolvedValue(null);

            const req = {
                user: adminUser,
                params: { id: targetUserId },
                validatedBody: { accountStatus: 'suspended' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await updateUserStatus(req, res, next);

            expect(next.mock.calls[0][0]).toBeInstanceOf(ApiError);
            expect(next.mock.calls[0][0].statusCode).toBe(404);
        });

        it('forwards 400 when admin attempts to change their own account status', async () => {
            mockUserModel.findById.mockResolvedValue({
                _id: { toString: () => adminUser.id },
                accountStatus: 'active',
            });

            const req = {
                user: adminUser,
                params: { id: adminUser.id },
                validatedBody: { accountStatus: 'suspended' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await updateUserStatus(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(400);
        });

        it('forwards 409 when user already has target status', async () => {
            mockUserModel.findById.mockResolvedValue({
                _id: { toString: () => targetUserId },
                accountStatus: 'suspended',
            });

            const req = {
                user: adminUser,
                params: { id: targetUserId },
                validatedBody: { accountStatus: 'suspended' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await updateUserStatus(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(409);
        });

        it('updates user account status and returns safe user object', async () => {
            const safeObj = { id: targetUserId, name: 'Member', accountStatus: 'suspended' };
            const userDoc = {
                _id: { toString: () => targetUserId },
                accountStatus: 'active',
                save: jest.fn().mockResolvedValue(true),
                toSafeObject: jest.fn(() => safeObj),
            };
            mockUserModel.findById.mockResolvedValue(userDoc);

            const req = {
                user: adminUser,
                params: { id: targetUserId },
                validatedBody: { accountStatus: 'suspended' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await updateUserStatus(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(userDoc.accountStatus).toBe('suspended');
            expect(userDoc.save).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.body.data.user).toEqual(safeObj);
        });
    });

    describe('getAdminItems', () => {
        it('supports moderation filter and populates owner fields', async () => {
            const chain = {
                populate: jest.fn().mockReturnThis(),
                sort: jest.fn().mockReturnThis(),
                skip: jest.fn().mockReturnThis(),
                limit: jest.fn().mockReturnThis(),
                lean: jest.fn().mockResolvedValue([{ _id: targetItemId, title: 'Mod Item' }]),
            };
            mockItemModel.find.mockReturnValue(chain);
            mockItemModel.countDocuments.mockResolvedValue(1);

            const req = {
                user: adminUser,
                validatedQuery: { moderation: 'removed', type: 'found', page: 1, limit: 10 },
            };
            const res = createMockRes();
            const next = jest.fn();

            await getAdminItems(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(mockItemModel.find).toHaveBeenCalledWith({
                deletedAt: { $ne: null },
                type: 'found',
            });
            expect(chain.populate).toHaveBeenCalledWith('userId', 'name email accountStatus');
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.body.data.items).toHaveLength(1);
        });
    });

    describe('removeAdminItem', () => {
        it('forwards 404 when item does not exist and aborts transaction', async () => {
            mockItemModel.findById.mockReturnValue(queryReturning(null));

            const req = { user: adminUser, params: { id: targetItemId } };
            const res = createMockRes();
            const next = jest.fn();

            await removeAdminItem(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(404);
            expect(mockSession.abortTransaction).toHaveBeenCalledTimes(1);
            expect(mockDeleteItemImage).not.toHaveBeenCalled();
        });

        it('forwards 409 when item listing is already removed and aborts transaction', async () => {
            mockItemModel.findById.mockReturnValue(
                queryReturning({
                    _id: targetItemId,
                    deletedAt: new Date(),
                })
            );

            const req = { user: adminUser, params: { id: targetItemId } };
            const res = createMockRes();
            const next = jest.fn();

            await removeAdminItem(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(409);
            expect(mockSession.abortTransaction).toHaveBeenCalledTimes(1);
            expect(mockDeleteItemImage).not.toHaveBeenCalled();
        });

        it('soft-deletes listing inside transaction, rejects pending claims, commits, and deletes unreferenced image post-commit', async () => {
            const moderatedDoc = {
                _id: targetItemId,
                status: 'closed',
                imageUrl: '/uploads/items/sample.png',
                deletedAt: new Date(),
                populate: jest.fn().mockResolvedValue(true),
            };
            mockItemModel.findById.mockReturnValue(
                queryReturning({
                    _id: targetItemId,
                    status: 'active',
                    imageUrl: '/uploads/items/sample.png',
                    deletedAt: null,
                })
            );
            mockClaimModel.exists.mockReturnValue(queryReturning(null));
            mockItemModel.exists.mockReturnValue(queryReturning(null));
            mockItemModel.findOneAndUpdate.mockResolvedValue(moderatedDoc);
            mockClaimModel.updateMany.mockResolvedValue({ modifiedCount: 1 });
            mockDeleteItemImage.mockResolvedValue();

            const req = { user: adminUser, params: { id: targetItemId } };
            const res = createMockRes();
            const next = jest.fn();

            await removeAdminItem(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(mockItemModel.findOneAndUpdate).toHaveBeenCalledWith(
                { _id: targetItemId, deletedAt: null, status: 'active' },
                expect.objectContaining({
                    $set: expect.objectContaining({ status: 'closed' }),
                }),
                { new: true, session: mockSession }
            );
            expect(mockClaimModel.updateMany).toHaveBeenCalledWith(
                { itemId: targetItemId, status: 'pending' },
                expect.objectContaining({
                    $set: expect.objectContaining({ status: 'rejected' }),
                }),
                { session: mockSession }
            );
            expect(mockSession.commitTransaction).toHaveBeenCalledTimes(1);
            expect(mockSession.commitTransaction.mock.invocationCallOrder[0]).toBeLessThan(
                mockDeleteItemImage.mock.invocationCallOrder[0]
            );
            expect(mockDeleteItemImage).toHaveBeenCalledWith('/uploads/items/sample.png');
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it('aborts transaction and skips filesystem deletion when pending claim update fails', async () => {
            const moderatedDoc = {
                _id: targetItemId,
                status: 'closed',
                imageUrl: '/uploads/items/sample.png',
                deletedAt: new Date(),
                populate: jest.fn().mockResolvedValue(true),
            };
            mockItemModel.findById.mockReturnValue(
                queryReturning({
                    _id: targetItemId,
                    status: 'active',
                    imageUrl: '/uploads/items/sample.png',
                    deletedAt: null,
                })
            );
            mockClaimModel.exists.mockReturnValue(queryReturning(null));
            mockItemModel.exists.mockReturnValue(queryReturning(null));
            mockItemModel.findOneAndUpdate.mockResolvedValue(moderatedDoc);
            mockClaimModel.updateMany.mockRejectedValue(new Error('Claims write failure'));

            const req = { user: adminUser, params: { id: targetItemId } };
            const res = createMockRes();
            const next = jest.fn();

            await removeAdminItem(req, res, next);

            expect(mockSession.abortTransaction).toHaveBeenCalledTimes(1);
            expect(mockSession.commitTransaction).not.toHaveBeenCalled();
            expect(mockDeleteItemImage).not.toHaveBeenCalled();
            expect(next.mock.calls[0][0].message).toBe('Claims write failure');
        });

        it('preserves image when claim history exists or image is shared by another record', async () => {
            const moderatedDoc = {
                _id: targetItemId,
                status: 'claimed',
                imageUrl: '/uploads/items/shared.png',
                deletedAt: new Date(),
                populate: jest.fn().mockResolvedValue(true),
            };
            mockItemModel.findById.mockReturnValue(
                queryReturning({
                    _id: targetItemId,
                    status: 'claimed',
                    imageUrl: '/uploads/items/shared.png',
                    deletedAt: null,
                })
            );
            mockClaimModel.exists.mockReturnValue(queryReturning(null));
            mockItemModel.exists.mockReturnValue(
                queryReturning({ _id: '507f1f77bcf86cd799439088' })
            );
            mockItemModel.findOneAndUpdate.mockResolvedValue(moderatedDoc);
            mockClaimModel.updateMany.mockResolvedValue({ modifiedCount: 0 });

            const req = { user: adminUser, params: { id: targetItemId } };
            const res = createMockRes();
            const next = jest.fn();

            await removeAdminItem(req, res, next);

            expect(mockSession.commitTransaction).toHaveBeenCalledTimes(1);
            expect(mockDeleteItemImage).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it('handles post-commit image deletion errors without reverting committed DB state', async () => {
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
            const moderatedDoc = {
                _id: targetItemId,
                status: 'closed',
                imageUrl: '/uploads/items/failing.png',
                deletedAt: new Date(),
                populate: jest.fn().mockResolvedValue(true),
            };
            mockItemModel.findById.mockReturnValue(
                queryReturning({
                    _id: targetItemId,
                    status: 'active',
                    imageUrl: '/uploads/items/failing.png',
                    deletedAt: null,
                })
            );
            mockClaimModel.exists.mockReturnValue(queryReturning(null));
            mockItemModel.exists.mockReturnValue(queryReturning(null));
            mockItemModel.findOneAndUpdate.mockResolvedValue(moderatedDoc);
            mockClaimModel.updateMany.mockResolvedValue({ modifiedCount: 0 });
            mockDeleteItemImage.mockRejectedValue(new Error('EACCES: permission denied'));

            const req = { user: adminUser, params: { id: targetItemId } };
            const res = createMockRes();
            const next = jest.fn();

            await removeAdminItem(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(mockSession.commitTransaction).toHaveBeenCalledTimes(1);
            expect(mockSession.abortTransaction).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
            consoleSpy.mockRestore();
        });
    });
});
