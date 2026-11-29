import { jest } from '@jest/globals';

const mockItemModel = {
    findOne: jest.fn(),
    find: jest.fn(),
};

const mockProvider = {
    compareItems: jest.fn(),
};

jest.unstable_mockModule('../../src/models/item.model.js', () => ({
    default: mockItemModel,
}));

jest.unstable_mockModule('../../src/adapters/ai/matching.provider.js', () => ({
    matchingProvider: mockProvider,
}));

const {
    sanitizeItemForAI,
    deriveConfidence,
    retrieveFoundCandidates,
    validateAndRankMatches,
    findMatchesForLostItem,
} = await import('../../src/services/match.service.js');

function buildItemChain(resolved) {
    return {
        select: jest.fn().mockReturnThis(),
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(resolved),
    };
}

describe('match.service', () => {
    const ownerId = '507f1f77bcf86cd799439011';
    const otherUserId = '507f1f77bcf86cd799439022';
    const lostItemId = '507f1f77bcf86cd799439033';
    const foundId1 = '507f1f77bcf86cd799439044';
    const foundId2 = '507f1f77bcf86cd799439055';

    const sampleLostItem = {
        _id: lostItemId,
        userId: ownerId,
        type: 'lost',
        status: 'active',
        deletedAt: null,
        title: 'Lost Blue Backpack',
        description: 'North Face backpack with laptop sleeve and keychain',
        category: 'Wallets & Bags',
        location: 'Central Library',
        eventDate: new Date('2026-11-26'),
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('sanitizeItemForAI & deriveConfidence', () => {
        it('strips sensitive/internal fields and preserves comparison fields only', () => {
            const sanitized = sanitizeItemForAI({
                ...sampleLostItem,
                email: 'private@example.com',
                passwordHash: 'secret',
                imageUrl: '/uploads/items/a.png',
                deletedAt: null,
            });

            expect(sanitized).toEqual({
                itemId: lostItemId,
                type: 'lost',
                title: 'Lost Blue Backpack',
                description: 'North Face backpack with laptop sleeve and keychain',
                category: 'Wallets & Bags',
                location: 'Central Library',
                eventDate: '2026-11-26',
            });
            expect(sanitized.email).toBeUndefined();
            expect(sanitized.passwordHash).toBeUndefined();
            expect(sanitized.userId).toBeUndefined();
        });

        it('categorizes confidence deterministically from numeric score', () => {
            expect(deriveConfidence(90)).toBe('high');
            expect(deriveConfidence(75)).toBe('high');
            expect(deriveConfidence(74)).toBe('moderate');
            expect(deriveConfidence(45)).toBe('moderate');
            expect(deriveConfidence(44)).toBe('low');
            expect(deriveConfidence(25)).toBe('low');
        });
    });

    describe('retrieveFoundCandidates', () => {
        it('broadens beyond category cleanly and prioritizes better-matching bounded candidates', async () => {
            const primaryCandidates = [
                {
                    _id: foundId1,
                    userId: { _id: otherUserId, name: 'Finder 1' },
                    type: 'found',
                    status: 'active',
                    title: 'Found Blue Backpack with keychain',
                    description: 'North Face bag left near Central Library desk',
                    category: 'Wallets & Bags',
                    location: 'Central Library',
                    eventDate: new Date('2026-11-27'),
                },
            ];
            const secondaryCandidates = [
                {
                    _id: foundId2,
                    userId: { _id: otherUserId, name: 'Finder 2' },
                    type: 'found',
                    status: 'active',
                    title: 'Found Bag in Misc',
                    description: 'Blue bag with laptop compartment',
                    category: 'Other',
                    location: 'Auditorium',
                    eventDate: new Date('2026-11-27'),
                },
            ];

            mockItemModel.find
                .mockReturnValueOnce(buildItemChain(primaryCandidates))
                .mockReturnValueOnce(buildItemChain(secondaryCandidates));

            const candidates = await retrieveFoundCandidates(sampleLostItem, { candidateLimit: 5 });

            expect(mockItemModel.find).toHaveBeenNthCalledWith(1, {
                _id: { $ne: lostItemId },
                userId: { $ne: ownerId },
                type: 'found',
                status: 'active',
                deletedAt: null,
                category: 'Wallets & Bags',
            });
            expect(mockItemModel.find).toHaveBeenNthCalledWith(2, {
                _id: { $ne: lostItemId },
                userId: { $ne: ownerId },
                type: 'found',
                status: 'active',
                deletedAt: null,
                category: { $ne: 'Wallets & Bags' },
            });
            expect(candidates).toHaveLength(2);
            expect(candidates[0]._id).toBe(foundId1);
        });
    });

    describe('validateAndRankMatches', () => {
        const eligibleCandidates = [
            {
                _id: foundId1,
                type: 'found',
                status: 'active',
                title: 'Candidate One',
                description: 'Desc 1',
                category: 'Wallets & Bags',
                location: 'Library',
                eventDate: new Date('2026-11-27'),
                userId: { _id: otherUserId, name: 'Finder 1' },
            },
            {
                _id: foundId2,
                type: 'found',
                status: 'active',
                title: 'Candidate Two',
                description: 'Desc 2',
                category: 'Wallets & Bags',
                location: 'Hall',
                eventDate: new Date('2026-11-27'),
                userId: { _id: otherUserId, name: 'Finder 2' },
            },
        ];

        it('drops fabricated IDs, out-of-range scores, below-threshold noise, deduplicates, overrides fake confidence, and sorts descending', () => {
            const raw = {
                matches: [
                    {
                        itemId: '507f1f77bcf86cd799439999',
                        score: 99,
                        confidence: 'high',
                        reason: 'Fabricated ID',
                    },
                    {
                        itemId: foundId2,
                        score: 52.4,
                        confidence: 'high', // misleading label; should become 'moderate'
                        reason: 'Moderate partial match',
                        matchingAttributes: ['category', 'unknown_field', 'LOCATION'],
                        contradictions: ['Color differs slightly'],
                    },
                    {
                        itemId: foundId1,
                        score: 30,
                        confidence: 'low',
                        reason: 'Duplicate lower score',
                    },
                    {
                        itemId: foundId1,
                        score: 84,
                        confidence: 'low', // misleading label; should become 'high'
                        reason: 'Strong match details',
                        matchingAttributes: ['description', 'location'],
                        contradictions: [],
                    },
                    {
                        itemId: foundId2,
                        score: 150,
                        confidence: 'high',
                        reason: 'Invalid out of range score',
                    },
                ],
            };

            const ranked = validateAndRankMatches(raw, eligibleCandidates, { resultLimit: 5 });

            expect(ranked).toHaveLength(2);
            expect(ranked[0]).toMatchObject({
                itemId: foundId1,
                score: 84,
                confidence: 'high',
                reason: 'Strong match details',
                matchingAttributes: ['description', 'location'],
            });
            expect(ranked[1]).toMatchObject({
                itemId: foundId2,
                score: 52,
                confidence: 'moderate',
                matchingAttributes: ['category', 'location'],
                contradictions: ['Color differs slightly'],
            });
        });

        it('rejects non-object/non-array AI output with 503 ApiError', () => {
            expect(() => validateAndRankMatches({ matches: 'oops' }, eligibleCandidates)).toThrow(
                expect.objectContaining({ statusCode: 503 })
            );
        });
    });

    describe('findMatchesForLostItem', () => {
        it('enforces 404, 400 (found), 403 (non-owner), and 409 (inactive) before calling AI', async () => {
            mockItemModel.findOne.mockReturnValue({ lean: jest.fn().mockResolvedValue(null) });
            await expect(
                findMatchesForLostItem({ lostItemId, userId: ownerId, provider: mockProvider })
            ).rejects.toMatchObject({ statusCode: 404 });

            mockItemModel.findOne.mockReturnValue({
                lean: jest.fn().mockResolvedValue({ ...sampleLostItem, type: 'found' }),
            });
            await expect(
                findMatchesForLostItem({ lostItemId, userId: ownerId, provider: mockProvider })
            ).rejects.toMatchObject({ statusCode: 400 });

            mockItemModel.findOne.mockReturnValue({
                lean: jest.fn().mockResolvedValue({ ...sampleLostItem, userId: otherUserId }),
            });
            await expect(
                findMatchesForLostItem({ lostItemId, userId: ownerId, provider: mockProvider })
            ).rejects.toMatchObject({ statusCode: 403 });

            mockItemModel.findOne.mockReturnValue({
                lean: jest.fn().mockResolvedValue({ ...sampleLostItem, status: 'recovered' }),
            });
            await expect(
                findMatchesForLostItem({ lostItemId, userId: ownerId, provider: mockProvider })
            ).rejects.toMatchObject({ statusCode: 409 });

            expect(mockProvider.compareItems).not.toHaveBeenCalled();
        });

        it('skips AI provider call when zero active found candidates exist', async () => {
            mockItemModel.findOne.mockReturnValue({
                lean: jest.fn().mockResolvedValue(sampleLostItem),
            });
            mockItemModel.find
                .mockReturnValueOnce(buildItemChain([]))
                .mockReturnValueOnce(buildItemChain([]));

            const res = await findMatchesForLostItem({
                lostItemId,
                userId: ownerId,
                provider: mockProvider,
            });

            expect(res).toEqual({ sourceItemId: lostItemId, candidateCount: 0, matches: [] });
            expect(mockProvider.compareItems).not.toHaveBeenCalled();
        });

        it('re-validates AI candidates in DB after provider returns and filters out stale claimed/deleted items', async () => {
            const c1 = {
                _id: foundId1,
                userId: { _id: otherUserId, name: 'Finder 1' },
                type: 'found',
                status: 'active',
                title: 'Found Blue Backpack',
                description: 'North Face backpack',
                category: 'Wallets & Bags',
                location: 'Central Library',
                eventDate: new Date('2026-11-27'),
            };
            const c2 = {
                _id: foundId2,
                userId: { _id: otherUserId, name: 'Finder 2' },
                type: 'found',
                status: 'active',
                title: 'Claimed Before AI Returned',
                description: 'Also blue backpack',
                category: 'Wallets & Bags',
                location: 'Hall',
                eventDate: new Date('2026-11-27'),
            };

            mockItemModel.findOne.mockReturnValue({
                lean: jest.fn().mockResolvedValue(sampleLostItem),
            });
            // Pool retrieval (primary + secondary) -> post-AI DB revalidation returns ONLY c1
            mockItemModel.find
                .mockReturnValueOnce(buildItemChain([c1, c2]))
                .mockReturnValueOnce(buildItemChain([]))
                .mockReturnValueOnce(buildItemChain([c1]));

            mockProvider.compareItems.mockResolvedValue({
                matches: [
                    { itemId: foundId2, score: 91, reason: 'Was claimed during AI flight' },
                    { itemId: foundId1, score: 85, reason: 'Active verified match' },
                ],
            });

            const res = await findMatchesForLostItem({
                lostItemId,
                userId: ownerId,
                provider: mockProvider,
            });

            expect(res.candidateCount).toBe(2);
            expect(res.matches).toHaveLength(1);
            expect(res.matches[0].itemId).toBe(foundId1);
        });
    });
});
