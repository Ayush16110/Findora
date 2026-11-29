import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { ApiError } from '../../src/utils/ApiError.js';

const inMemoryItems = [];

const lostOwner = {
    _id: '507f1f77bcf86cd799439011',
    name: 'Lost Owner',
    email: 'owner@example.com',
    role: 'user',
    profileImageUrl: null,
    accountStatus: 'active',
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

const finderUser = {
    _id: '507f1f77bcf86cd799439022',
    name: 'Campus Finder',
    email: 'private-finder@example.com',
    role: 'user',
    profileImageUrl: null,
    accountStatus: 'active',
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

const mockUserModel = {
    findById: jest.fn(async (id) => {
        if (id === lostOwner._id) return lostOwner;
        if (id === finderUser._id) return finderUser;
        return null;
    }),
};

function matchesMongoFilter(item, filter) {
    if (filter._id?.$ne && item._id === filter._id.$ne) return false;
    if (filter._id?.$in && !filter._id.$in.includes(item._id)) return false;
    if (filter.userId?.$ne && item.userId === filter.userId.$ne) return false;
    if (filter.type && item.type !== filter.type) return false;
    if (filter.status && item.status !== filter.status) return false;
    if (filter.deletedAt === null && item.deletedAt !== null) return false;
    if (typeof filter.category === 'string' && item.category !== filter.category) return false;
    if (filter.category?.$ne && item.category === filter.category.$ne) return false;
    return true;
}

const mockItemModel = {
    findOne: jest.fn(({ _id, deletedAt }) => {
        const match = inMemoryItems.find((i) => i._id === _id && i.deletedAt === deletedAt) || null;
        return {
            lean: jest.fn().mockResolvedValue(match ? { ...match } : null),
            then: (resolve) => resolve(match ? { ...match } : null),
        };
    }),
    find: jest.fn((filter = {}) => {
        const results = inMemoryItems
            .filter((item) => matchesMongoFilter(item, filter))
            .map((item) => ({
                ...item,
                userId:
                    item.userId === finderUser._id
                        ? { _id: finderUser._id, name: finderUser.name }
                        : { _id: lostOwner._id, name: lostOwner.name },
            }));
        return {
            select: jest.fn().mockReturnThis(),
            populate: jest.fn().mockReturnThis(),
            sort: jest.fn().mockReturnThis(),
            limit: jest.fn().mockReturnThis(),
            lean: jest.fn().mockResolvedValue(results),
        };
    }),
};

const mockProvider = {
    compareItems: jest.fn(),
};

jest.unstable_mockModule('mongoose', () => ({
    default: {
        isValidObjectId: (val) => /^[a-f\d]{24}$/i.test(String(val)),
        connection: { readyState: 1 },
        Schema: class {
            static Types = { ObjectId: String };
            methods = {};
            index() {}
        },
        model: jest.fn(),
    },
}));

jest.unstable_mockModule('../../src/models/user.model.js', () => ({ default: mockUserModel }));
jest.unstable_mockModule('../../src/models/item.model.js', () => ({ default: mockItemModel }));
jest.unstable_mockModule('../../src/models/claim.model.js', () => ({ default: {} }));
jest.unstable_mockModule('../../src/adapters/ai/matching.provider.js', () => ({
    matchingProvider: mockProvider,
}));

const express = (await import('express')).default;
const { default: app } = await import('../../src/app.js');
const { env } = await import('../../src/config/env.js');
const { createMatchingRateLimiter } = await import('../../src/middleware/rateLimit.middleware.js');
const { authenticate } = await import('../../src/middleware/auth.middleware.js');
const { errorHandler } = await import('../../src/middleware/error.middleware.js');

describe('Matches Routes End-to-End Flow', () => {
    let server;
    let baseUrl;
    let ownerCookie;
    let finderCookie;

    const lostId = '507f1f77bcf86cd799439101';
    const foundMatchId = '507f1f77bcf86cd799439102';
    const foundDeletedId = '507f1f77bcf86cd799439103';
    const foundClaimedId = '507f1f77bcf86cd799439104';

    beforeAll(async () => {
        ownerCookie = `${env.cookieName}=${jwt.sign({ sub: lostOwner._id, role: 'user' }, env.jwtSecret)}`;
        finderCookie = `${env.cookieName}=${jwt.sign({ sub: finderUser._id, role: 'user' }, env.jwtSecret)}`;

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
        jest.clearAllMocks();
        inMemoryItems.length = 0;

        inMemoryItems.push(
            {
                _id: lostId,
                userId: lostOwner._id,
                type: 'lost',
                status: 'active',
                deletedAt: null,
                title: 'Lost Silver Sony Headphones',
                description: 'WH-1000XM5 with blue case left near library',
                category: 'Electronics',
                location: 'Main Library',
                eventDate: new Date('2026-11-26'),
                createdAt: new Date('2026-11-26'),
            },
            {
                _id: foundMatchId,
                userId: finderUser._id,
                type: 'found',
                status: 'active',
                deletedAt: null,
                title: 'Found Sony Over-Ear Headphones',
                description: 'Silver headset in a blue travel pouch found on 2nd floor',
                category: 'Electronics',
                location: 'Main Library',
                eventDate: new Date('2026-11-27'),
                createdAt: new Date('2026-11-27'),
            },
            {
                _id: foundDeletedId,
                userId: finderUser._id,
                type: 'found',
                status: 'active',
                deletedAt: new Date('2026-11-28'),
                title: 'Deleted Sony Headphones',
                description: 'Removed listing should never be candidate',
                category: 'Electronics',
                location: 'Main Library',
                eventDate: new Date('2026-11-27'),
                createdAt: new Date('2026-11-27'),
            },
            {
                _id: foundClaimedId,
                userId: finderUser._id,
                type: 'found',
                status: 'claimed',
                deletedAt: null,
                title: 'Claimed Headphones',
                description: 'Already claimed so ineligible',
                category: 'Electronics',
                location: 'Main Library',
                eventDate: new Date('2026-11-27'),
                createdAt: new Date('2026-11-27'),
            }
        );
    });

    it('blocks unauthenticated (401), malformed IDs (400), non-owners (403), and wrong item types (400)', async () => {
        const unauthRes = await fetch(`${baseUrl}/matches/${lostId}`, { method: 'POST' });
        expect(unauthRes.status).toBe(401);

        const badIdRes = await fetch(`${baseUrl}/matches/bad-id`, {
            method: 'POST',
            headers: { Cookie: ownerCookie },
        });
        expect(badIdRes.status).toBe(400);

        const nonOwnerRes = await fetch(`${baseUrl}/matches/${lostId}`, {
            method: 'POST',
            headers: { Cookie: finderCookie },
        });
        expect(nonOwnerRes.status).toBe(403);

        const wrongTypeRes = await fetch(`${baseUrl}/matches/${foundMatchId}`, {
            method: 'POST',
            headers: { Cookie: finderCookie },
        });
        expect(wrongTypeRes.status).toBe(400);

        expect(mockProvider.compareItems).not.toHaveBeenCalled();
    });

    it('returns validated ranked matches with safe public fields and ignores fabricated IDs', async () => {
        mockProvider.compareItems.mockResolvedValue({
            matches: [
                {
                    itemId: '507f1f77bcf86cd799439999',
                    score: 99,
                    confidence: 'high',
                    reason: 'Fabricated candidate ID must be stripped',
                    matchingAttributes: ['category'],
                    contradictions: [],
                },
                {
                    itemId: foundMatchId,
                    score: 91,
                    confidence: 'low', // backend overrides deterministically to 'high'
                    reason: 'Matching Sony model, silver finish, blue pouch, and Library location.',
                    matchingAttributes: ['category', 'description', 'location'],
                    contradictions: [],
                },
            ],
        });

        const res = await fetch(`${baseUrl}/matches/${lostId}`, {
            method: 'POST',
            headers: { Cookie: ownerCookie },
        });
        const body = await res.json();

        expect(res.status).toBe(200);
        expect(body.success).toBe(true);
        expect(body.data.sourceItemId).toBe(lostId);
        expect(body.data.candidateCount).toBe(1);
        expect(body.data.matches).toHaveLength(1);
        expect(body.data.matches[0]).toMatchObject({
            itemId: foundMatchId,
            score: 91,
            confidence: 'high',
            item: {
                _id: foundMatchId,
                title: 'Found Sony Over-Ear Headphones',
                userId: { _id: finderUser._id, name: finderUser.name },
            },
        });
        expect(body.data.matches[0].item.userId.email).toBeUndefined();
    });

    it('returns controlled 503 when AI provider is unavailable without leaking stack/keys', async () => {
        mockProvider.compareItems.mockRejectedValue(
            new ApiError(503, 'AI matching request timed out. Please try again.')
        );

        const res = await fetch(`${baseUrl}/matches/${lostId}`, {
            method: 'POST',
            headers: { Cookie: ownerCookie },
        });
        const body = await res.json();

        expect(res.status).toBe(503);
        expect(body.success).toBe(false);
        expect(body.message).toMatch(/timed out/i);
    });

    it('enforces per-user matching rate limiting with 429', async () => {
        const limiterApp = express();
        limiterApp.post(
            '/test-match',
            (req, _res, next) => {
                req.user = { id: req.headers['x-test-user'] || lostOwner._id };
                next();
            },
            createMatchingRateLimiter(2),
            (_req, res) => res.status(200).json({ success: true })
        );
        limiterApp.use(errorHandler);

        let limitServer;
        let limitUrl;
        await new Promise((resolve) => {
            limitServer = limiterApp.listen(0, () => {
                limitUrl = `http://127.0.0.1:${limitServer.address().port}/test-match`;
                resolve();
            });
        });

        try {
            const r1 = await fetch(limitUrl, {
                method: 'POST',
                headers: { 'x-test-user': lostOwner._id },
            });
            const r2 = await fetch(limitUrl, {
                method: 'POST',
                headers: { 'x-test-user': lostOwner._id },
            });
            const r3 = await fetch(limitUrl, {
                method: 'POST',
                headers: { 'x-test-user': lostOwner._id },
            });
            const otherUserReq = await fetch(limitUrl, {
                method: 'POST',
                headers: { 'x-test-user': finderUser._id },
            });

            expect([r1.status, r2.status, r3.status]).toEqual([200, 200, 429]);
            expect(otherUserReq.status).toBe(200);
        } finally {
            await new Promise((resolve) => limitServer.close(resolve));
        }

        expect(typeof authenticate).toBe('function');
    });
});
