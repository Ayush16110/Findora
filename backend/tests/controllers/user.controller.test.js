import { jest } from '@jest/globals';

const mockUserModel = {
    findByIdAndUpdate: jest.fn(),
};

const mockItemModel = {
    find: jest.fn(),
    countDocuments: jest.fn(),
};

const mockClaimModel = {
    find: jest.fn(),
    countDocuments: jest.fn(),
};

jest.unstable_mockModule('../../src/models/user.model.js', () => ({
    default: mockUserModel,
}));

jest.unstable_mockModule('../../src/models/item.model.js', () => ({
    default: mockItemModel,
}));

jest.unstable_mockModule('../../src/models/claim.model.js', () => ({
    default: mockClaimModel,
}));

const { getProfile, updateProfile, getMyItems, getMyClaims } =
    await import('../../src/controllers/user.controller.js');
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

function mockItemQueryChain(result) {
    const chain = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(result),
    };
    return chain;
}

function mockClaimQueryChain(result) {
    const chain = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(result),
    };
    return chain;
}

describe('user.controller', () => {
    const authUser = {
        id: '507f1f77bcf86cd799439011',
        name: 'Ayush',
        email: 'ayush@example.com',
        role: 'user',
        profileImageUrl: null,
        accountStatus: 'active',
    };

    describe('getProfile', () => {
        it('forwards 401 ApiError when req.user is missing', async () => {
            const req = {};
            const res = createMockRes();
            const next = jest.fn();

            await getProfile(req, res, next);

            expect(next).toHaveBeenCalledTimes(1);
            const err = next.mock.calls[0][0];
            expect(err).toBeInstanceOf(ApiError);
            expect(err.statusCode).toBe(401);
        });

        it('returns 200 ApiResponse with current user profile', async () => {
            const req = { user: authUser };
            const res = createMockRes();
            const next = jest.fn();

            await getProfile(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.body).toBeInstanceOf(ApiResponse);
            expect(res.body.data).toEqual({ user: authUser });
        });
    });

    describe('updateProfile', () => {
        it('forwards 401 ApiError when req.user is missing', async () => {
            const req = { validatedBody: { name: 'Updated' } };
            const res = createMockRes();
            const next = jest.fn();

            await updateProfile(req, res, next);

            expect(next).toHaveBeenCalledTimes(1);
            const err = next.mock.calls[0][0];
            expect(err).toBeInstanceOf(ApiError);
            expect(err.statusCode).toBe(401);
        });

        it('forwards 400 ApiError when no permitted fields are provided', async () => {
            const req = { user: authUser, validatedBody: {} };
            const res = createMockRes();
            const next = jest.fn();

            await updateProfile(req, res, next);

            expect(mockUserModel.findByIdAndUpdate).not.toHaveBeenCalled();
            expect(next).toHaveBeenCalledTimes(1);
            const err = next.mock.calls[0][0];
            expect(err).toBeInstanceOf(ApiError);
            expect(err.statusCode).toBe(400);
        });

        it('forwards 404 ApiError when user record is not found', async () => {
            mockUserModel.findByIdAndUpdate.mockResolvedValue(null);

            const req = {
                user: authUser,
                validatedBody: { name: 'Updated Name' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await updateProfile(req, res, next);

            expect(next).toHaveBeenCalledTimes(1);
            const err = next.mock.calls[0][0];
            expect(err).toBeInstanceOf(ApiError);
            expect(err.statusCode).toBe(404);
        });

        it('updates permitted profile fields and returns 200 ApiResponse', async () => {
            const updatedSafeUser = {
                ...authUser,
                name: 'Ayush Sharma',
                profileImageUrl: 'https://example.com/avatar.png',
            };
            mockUserModel.findByIdAndUpdate.mockResolvedValue({
                toSafeObject: jest.fn().mockReturnValue(updatedSafeUser),
            });

            const req = {
                user: authUser,
                validatedBody: {
                    name: 'Ayush Sharma',
                    profileImageUrl: 'https://example.com/avatar.png',
                },
            };
            const res = createMockRes();
            const next = jest.fn();

            await updateProfile(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(mockUserModel.findByIdAndUpdate).toHaveBeenCalledWith(
                authUser.id,
                {
                    $set: {
                        name: 'Ayush Sharma',
                        profileImageUrl: 'https://example.com/avatar.png',
                    },
                },
                { new: true, runValidators: true }
            );
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.body).toBeInstanceOf(ApiResponse);
            expect(res.body.data).toEqual({ user: updatedSafeUser });
        });

        it('allows clearing profileImageUrl with null', async () => {
            const updatedSafeUser = { ...authUser, profileImageUrl: null };
            mockUserModel.findByIdAndUpdate.mockResolvedValue({
                toSafeObject: jest.fn().mockReturnValue(updatedSafeUser),
            });

            const req = {
                user: authUser,
                validatedBody: { profileImageUrl: null },
            };
            const res = createMockRes();
            const next = jest.fn();

            await updateProfile(req, res, next);

            expect(mockUserModel.findByIdAndUpdate).toHaveBeenCalledWith(
                authUser.id,
                { $set: { profileImageUrl: null } },
                { new: true, runValidators: true }
            );
            expect(res.status).toHaveBeenCalledWith(200);
        });
    });

    describe('getMyItems', () => {
        it('forwards 401 ApiError when req.user is missing', async () => {
            const req = { validatedQuery: {} };
            const res = createMockRes();
            const next = jest.fn();

            await getMyItems(req, res, next);

            expect(next).toHaveBeenCalledTimes(1);
            expect(next.mock.calls[0][0].statusCode).toBe(401);
        });

        it('queries own non-deleted items with filters and pagination', async () => {
            const sampleItems = [{ _id: 'item1', title: 'Lost Keys', type: 'lost' }];
            const chain = mockItemQueryChain(sampleItems);
            mockItemModel.find.mockReturnValue(chain);
            mockItemModel.countDocuments.mockResolvedValue(15);

            const req = {
                user: authUser,
                validatedQuery: { type: 'lost', status: 'active', page: 2, limit: 5 },
            };
            const res = createMockRes();
            const next = jest.fn();

            await getMyItems(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(mockItemModel.find).toHaveBeenCalledWith({
                userId: authUser.id,
                deletedAt: null,
                type: 'lost',
                status: 'active',
            });
            expect(chain.sort).toHaveBeenCalledWith({ createdAt: -1 });
            expect(chain.skip).toHaveBeenCalledWith(5);
            expect(chain.limit).toHaveBeenCalledWith(5);
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.body).toBeInstanceOf(ApiResponse);
            expect(res.body.data).toEqual({
                items: sampleItems,
                pagination: { page: 2, limit: 5, total: 15, pages: 3 },
            });
        });
    });

    describe('getMyClaims', () => {
        it('forwards 401 ApiError when req.user is missing', async () => {
            const req = { validatedQuery: {} };
            const res = createMockRes();
            const next = jest.fn();

            await getMyClaims(req, res, next);

            expect(next).toHaveBeenCalledTimes(1);
            expect(next.mock.calls[0][0].statusCode).toBe(401);
        });

        it('queries claims where user is claimant or owner when role defaults to all', async () => {
            const sampleClaims = [{ _id: 'claim1', status: 'pending' }];
            const chain = mockClaimQueryChain(sampleClaims);
            mockClaimModel.find.mockReturnValue(chain);
            mockClaimModel.countDocuments.mockResolvedValue(1);

            const req = {
                user: authUser,
                validatedQuery: {},
            };
            const res = createMockRes();
            const next = jest.fn();

            await getMyClaims(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(mockClaimModel.find).toHaveBeenCalledWith({
                $or: [{ claimantId: authUser.id }, { ownerId: authUser.id }],
            });
            expect(chain.populate).toHaveBeenCalledWith(
                'itemId',
                'title type status category location eventDate imageUrl'
            );
            expect(chain.populate).toHaveBeenCalledWith('claimantId', 'name');
            expect(chain.populate).toHaveBeenCalledWith('ownerId', 'name');
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.body.data).toEqual({
                claims: sampleClaims,
                pagination: { page: 1, limit: 10, total: 1, pages: 1 },
            });
        });

        it('filters claims by claimant role and status', async () => {
            const chain = mockClaimQueryChain([]);
            mockClaimModel.find.mockReturnValue(chain);
            mockClaimModel.countDocuments.mockResolvedValue(0);

            const req = {
                user: authUser,
                validatedQuery: { role: 'claimant', status: 'pending', page: 1, limit: 10 },
            };
            const res = createMockRes();
            const next = jest.fn();

            await getMyClaims(req, res, next);

            expect(mockClaimModel.find).toHaveBeenCalledWith({
                claimantId: authUser.id,
                status: 'pending',
            });
            expect(res.body.data.pagination).toEqual({
                page: 1,
                limit: 10,
                total: 0,
                pages: 0,
            });
        });

        it('filters claims by owner role', async () => {
            const chain = mockClaimQueryChain([]);
            mockClaimModel.find.mockReturnValue(chain);
            mockClaimModel.countDocuments.mockResolvedValue(0);

            const req = {
                user: authUser,
                validatedQuery: { role: 'owner' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await getMyClaims(req, res, next);

            expect(mockClaimModel.find).toHaveBeenCalledWith({
                ownerId: authUser.id,
            });
            expect(res.status).toHaveBeenCalledWith(200);
        });
    });
});
