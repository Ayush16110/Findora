import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';

const inMemoryUsers = [];
const inMemoryItems = [];
const inMemoryClaims = [];

const adminUser = {
    _id: '507f1f77bcf86cd799439099',
    name: 'Campus Admin',
    email: 'admin@example.com',
    role: 'admin',
    profileImageUrl: null,
    accountStatus: 'active',
    createdAt: new Date('2026-11-20'),
    toSafeObject() {
        return {
            id: this._id,
            name: this.name,
            email: this.email,
            role: this.role,
            profileImageUrl: this.profileImageUrl,
            accountStatus: this.accountStatus,
        };
    },
};

function wrapUserDoc(doc) {
    return {
        ...doc,
        toSafeObject() {
            return {
                id: doc._id,
                name: doc.name,
                email: doc.email,
                role: doc.role,
                profileImageUrl: doc.profileImageUrl,
                accountStatus: doc.accountStatus,
            };
        },
        async save() {
            doc.accountStatus = this.accountStatus;
            doc.updatedAt = new Date();
            return this;
        },
    };
}

function wrapItemDoc(doc) {
    const user = inMemoryUsers.find((u) => u._id === doc.userId);
    return {
        ...doc,
        async save() {
            doc.status = this.status;
            doc.deletedAt = this.deletedAt;
            doc.updatedAt = new Date();
            return this;
        },
        async populate() {
            this.userId = user
                ? {
                      _id: user._id,
                      name: user.name,
                      email: user.email,
                      accountStatus: user.accountStatus,
                  }
                : doc.userId;
            return this;
        },
    };
}

const mockUserModel = {
    findById: jest.fn((id) => {
        const match = inMemoryUsers.find((u) => u._id === id) || null;
        return Promise.resolve(match ? wrapUserDoc(match) : null);
    }),
    find: jest.fn((filter = {}) => {
        const results = inMemoryUsers
            .filter((u) => {
                if (filter.role && u.role !== filter.role) return false;
                if (filter.accountStatus && u.accountStatus !== filter.accountStatus) return false;
                return true;
            })
            .map(({ passwordHash: _ignored, ...safe }) => ({ ...safe }));

        return {
            select: jest.fn().mockReturnThis(),
            sort: jest.fn().mockReturnThis(),
            skip: jest.fn().mockReturnThis(),
            limit: jest.fn().mockReturnThis(),
            lean: jest.fn().mockResolvedValue(results),
        };
    }),
    countDocuments: jest.fn(async (filter = {}) => {
        return inMemoryUsers.filter((u) => {
            if (filter.role && u.role !== filter.role) return false;
            if (filter.accountStatus && u.accountStatus !== filter.accountStatus) return false;
            return true;
        }).length;
    }),
};

const mockItemModel = {
    find: jest.fn((filter = {}) => {
        const results = inMemoryItems
            .filter((item) => {
                if (filter.deletedAt === null && item.deletedAt !== null) return false;
                if (filter.deletedAt && filter.deletedAt.$ne === null && item.deletedAt === null) {
                    return false;
                }
                if (filter.type && item.type !== filter.type) return false;
                if (filter.status && item.status !== filter.status) return false;
                return true;
            })
            .map((item) => {
                const owner = inMemoryUsers.find((u) => u._id === item.userId);
                return {
                    ...item,
                    userId: owner
                        ? {
                              _id: owner._id,
                              name: owner.name,
                              email: owner.email,
                              accountStatus: owner.accountStatus,
                          }
                        : item.userId,
                };
            });

        return {
            populate: jest.fn().mockReturnThis(),
            sort: jest.fn().mockReturnThis(),
            skip: jest.fn().mockReturnThis(),
            limit: jest.fn().mockReturnThis(),
            lean: jest.fn().mockResolvedValue(results),
        };
    }),
    findById: jest.fn(async (id) => {
        const match = inMemoryItems.find((i) => i._id === id) || null;
        return match ? wrapItemDoc(match) : null;
    }),
    countDocuments: jest.fn(async (filter = {}) => {
        return inMemoryItems.filter((item) => {
            if (filter.deletedAt === null && item.deletedAt !== null) return false;
            if (filter.deletedAt && filter.deletedAt.$ne === null && item.deletedAt === null) {
                return false;
            }
            if (filter.type && item.type !== filter.type) return false;
            if (filter.status && item.status !== filter.status) return false;
            return true;
        }).length;
    }),
};

const mockClaimModel = {
    exists: jest.fn(async ({ itemId }) => {
        const match = inMemoryClaims.find((c) => c.itemId === itemId);
        return match ? { _id: match._id } : null;
    }),
    countDocuments: jest.fn(async (filter = {}) => {
        return inMemoryClaims.filter((c) => !filter.status || c.status === filter.status).length;
    }),
    updateMany: jest.fn(async (filter, { $set }) => {
        let modifiedCount = 0;
        inMemoryClaims.forEach((c) => {
            if (c.itemId === filter.itemId && c.status === filter.status) {
                Object.assign(c, $set);
                modifiedCount += 1;
            }
        });
        return { modifiedCount };
    }),
};

jest.unstable_mockModule('mongoose', () => ({
    default: {
        isValidObjectId: (val) => /^[a-f\d]{24}$/i.test(String(val)),
        connection: { readyState: 1 },
        Schema: class {
            static Types = { ObjectId: String };
        },
        model: jest.fn(),
    },
}));

jest.unstable_mockModule('../../src/models/user.model.js', () => ({ default: mockUserModel }));
jest.unstable_mockModule('../../src/models/item.model.js', () => ({ default: mockItemModel }));
jest.unstable_mockModule('../../src/models/claim.model.js', () => ({ default: mockClaimModel }));

const { default: app } = await import('../../src/app.js');
const { env } = await import('../../src/config/env.js');

describe('Admin Routes End-to-End Flow', () => {
    let server;
    let baseUrl;
    let adminCookie;
    let userCookie;
    const memberId = '507f1f77bcf86cd799439011';
    const itemId = '507f1f77bcf86cd799439044';

    beforeAll(async () => {
        adminCookie = `${env.cookieName}=${jwt.sign({ sub: adminUser._id, role: 'admin' }, env.jwtSecret)}`;
        userCookie = `${env.cookieName}=${jwt.sign({ sub: memberId, role: 'user' }, env.jwtSecret)}`;

        await new Promise((resolve) => {
            server = app.listen(0, () => {
                const { port } = server.address();
                baseUrl = `http://127.0.0.1:${port}/api/v1`;
                resolve();
            });
        });
    });

    afterAll(async () => {
        await new Promise((resolve) => server.close(resolve));
    });

    beforeEach(() => {
        inMemoryUsers.length = 0;
        inMemoryItems.length = 0;
        inMemoryClaims.length = 0;

        inMemoryUsers.push(
            {
                _id: adminUser._id,
                name: adminUser.name,
                email: adminUser.email,
                role: 'admin',
                profileImageUrl: null,
                accountStatus: 'active',
                createdAt: new Date(),
            },
            {
                _id: memberId,
                name: 'Campus Member',
                email: 'member@example.com',
                role: 'user',
                profileImageUrl: null,
                accountStatus: 'active',
                createdAt: new Date(),
            }
        );

        inMemoryItems.push({
            _id: itemId,
            userId: memberId,
            type: 'found',
            title: 'Found Backpack',
            description: 'Black backpack found outside Hall 2',
            category: 'Wallets & Bags',
            location: 'Hall 2',
            eventDate: new Date('2026-11-28'),
            imageUrl: null,
            status: 'active',
            deletedAt: null,
            createdAt: new Date(),
        });

        inMemoryClaims.push({
            _id: '507f1f77bcf86cd799439055',
            itemId,
            claimantId: '507f1f77bcf86cd799439066',
            ownerId: memberId,
            status: 'pending',
        });
    });

    it('blocks guests (401) and non-admin users (403) from admin endpoints', async () => {
        const guestRes = await fetch(`${baseUrl}/admin/users`);
        expect(guestRes.status).toBe(401);

        const nonAdminRes = await fetch(`${baseUrl}/admin/users`, {
            headers: { Cookie: userCookie },
        });
        expect(nonAdminRes.status).toBe(403);
    });

    it('rejects malformed ObjectIds and invalid status payloads cleanly', async () => {
        const badUserRes = await fetch(`${baseUrl}/admin/users/bad-id/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Cookie: adminCookie,
            },
            body: JSON.stringify({ accountStatus: 'suspended' }),
        });
        expect(badUserRes.status).toBe(400);

        const badStatusRes = await fetch(`${baseUrl}/admin/users/${memberId}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Cookie: adminCookie,
            },
            body: JSON.stringify({ accountStatus: 'banned' }),
        });
        expect(badStatusRes.status).toBe(400);

        const badItemRes = await fetch(`${baseUrl}/admin/items/not-an-id`, {
            method: 'DELETE',
            headers: { Cookie: adminCookie },
        });
        expect(badItemRes.status).toBe(400);
    });

    it('allows admin to fetch overview, list users, suspend & restore account, and moderate items', async () => {
        const overviewRes = await fetch(`${baseUrl}/admin/overview`, {
            headers: { Cookie: adminCookie },
        });
        const overviewBody = await overviewRes.json();
        expect(overviewRes.status).toBe(200);
        expect(overviewBody.data.stats.users.total).toBe(2);
        expect(overviewBody.data.stats.items.total).toBe(1);
        expect(overviewBody.data.stats.claims.pending).toBe(1);

        // Suspend regular user
        const suspendRes = await fetch(`${baseUrl}/admin/users/${memberId}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Cookie: adminCookie,
            },
            body: JSON.stringify({ accountStatus: 'suspended' }),
        });
        const suspendBody = await suspendRes.json();
        expect(suspendRes.status).toBe(200);
        expect(suspendBody.data.user.accountStatus).toBe('suspended');

        // Suspended user cannot access protected routes
        const suspendedAccessRes = await fetch(`${baseUrl}/auth/me`, {
            headers: { Cookie: userCookie },
        });
        expect(suspendedAccessRes.status).toBe(403);

        // Restore user
        const restoreRes = await fetch(`${baseUrl}/admin/users/${memberId}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Cookie: adminCookie,
            },
            body: JSON.stringify({ accountStatus: 'active' }),
        });
        expect(restoreRes.status).toBe(200);

        // Remove listing via moderation endpoint and confirm pending claim is rejected
        const removeRes = await fetch(`${baseUrl}/admin/items/${itemId}`, {
            method: 'DELETE',
            headers: { Cookie: adminCookie },
        });
        const removeBody = await removeRes.json();
        expect(removeRes.status).toBe(200);
        expect(removeBody.data.item.status).toBe('closed');
        expect(removeBody.data.item.deletedAt).toBeTruthy();
        expect(inMemoryClaims[0].status).toBe('rejected');

        // List removed items only
        const removedListRes = await fetch(`${baseUrl}/admin/items?moderation=removed`, {
            headers: { Cookie: adminCookie },
        });
        const removedListBody = await removedListRes.json();
        expect(removedListRes.status).toBe(200);
        expect(removedListBody.data.items).toHaveLength(1);
    });
});
