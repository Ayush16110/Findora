import { jest } from '@jest/globals';

const mockUserModel = {
    find: jest.fn(),
    findById: jest.fn(),
    countDocuments: jest.fn(),
};

const mockItemModel = {
    find: jest.fn(),
    findById: jest.fn(),
    countDocuments: jest.fn(),
};

const mockClaimModel = {
    exists: jest.fn(),
    countDocuments: jest.fn(),
    updateMany: jest.fn(),
};

const mockDeleteItemImage = jest.fn();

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
        it('forwards 404 when item does not exist', async () => {
            mockItemModel.findById.mockResolvedValue(null);

            const req = { user: adminUser, params: { id: targetItemId } };
            const res = createMockRes();
            const next = jest.fn();

            await removeAdminItem(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(404);
        });

        it('forwards 409 when item listing is already removed', async () => {
            mockItemModel.findById.mockResolvedValue({
                _id: targetItemId,
                deletedAt: new Date(),
            });

            const req = { user: adminUser, params: { id: targetItemId } };
            const res = createMockRes();
            const next = jest.fn();

            await removeAdminItem(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(409);
        });

        it('soft-deletes listing, closes active item, rejects pending claims, and deletes unreferenced image', async () => {
            const itemDoc = {
                _id: targetItemId,
                status: 'active',
                imageUrl: '/uploads/items/sample.png',
                deletedAt: null,
                save: jest.fn().mockResolvedValue(true),
                populate: jest.fn().mockResolvedValue(true),
            };
            mockItemModel.findById.mockResolvedValue(itemDoc);
            mockClaimModel.exists.mockResolvedValue(null);
            mockClaimModel.updateMany.mockResolvedValue({ modifiedCount: 1 });

            const req = { user: adminUser, params: { id: targetItemId } };
            const res = createMockRes();
            const next = jest.fn();

            await removeAdminItem(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(itemDoc.deletedAt).toBeInstanceOf(Date);
            expect(itemDoc.status).toBe('closed');
            expect(itemDoc.save).toHaveBeenCalled();
            expect(mockClaimModel.updateMany).toHaveBeenCalledWith(
                { itemId: targetItemId, status: 'pending' },
                expect.objectContaining({
                    $set: expect.objectContaining({ status: 'rejected' }),
                })
            );
            expect(mockDeleteItemImage).toHaveBeenCalledWith('/uploads/items/sample.png');
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it('preserves image when claim history exists on moderated item', async () => {
            const itemDoc = {
                _id: targetItemId,
                status: 'claimed',
                imageUrl: '/uploads/items/claimed.png',
                deletedAt: null,
                save: jest.fn().mockResolvedValue(true),
                populate: jest.fn().mockResolvedValue(true),
            };
            mockItemModel.findById.mockResolvedValue(itemDoc);
            mockClaimModel.exists.mockResolvedValue({ _id: '507f1f77bcf86cd799439055' });
            mockClaimModel.updateMany.mockResolvedValue({ modifiedCount: 0 });

            const req = { user: adminUser, params: { id: targetItemId } };
            const res = createMockRes();
            const next = jest.fn();

            await removeAdminItem(req, res, next);

            expect(itemDoc.status).toBe('claimed');
            expect(mockDeleteItemImage).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
        });
    });
});
