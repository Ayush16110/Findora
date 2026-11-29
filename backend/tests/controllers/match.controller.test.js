import { jest } from '@jest/globals';

const mockFindMatchesForLostItem = jest.fn();

jest.unstable_mockModule('../../src/services/match.service.js', () => ({
    findMatchesForLostItem: mockFindMatchesForLostItem,
}));

const { generateLostItemMatches } = await import('../../src/controllers/match.controller.js');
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

describe('match.controller', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('forwards 401 when req.user is missing', async () => {
        const req = { params: { lostItemId: '507f1f77bcf86cd799439033' } };
        const res = createMockRes();
        const next = jest.fn();

        await generateLostItemMatches(req, res, next);

        expect(next.mock.calls[0][0]).toBeInstanceOf(ApiError);
        expect(next.mock.calls[0][0].statusCode).toBe(401);
    });

    it('delegates to findMatchesForLostItem and returns 200 ApiResponse', async () => {
        const payload = {
            sourceItemId: '507f1f77bcf86cd799439033',
            candidateCount: 3,
            matches: [{ itemId: '507f1f77bcf86cd799439044', score: 86, confidence: 'high' }],
        };
        mockFindMatchesForLostItem.mockResolvedValue(payload);

        const req = {
            user: { id: '507f1f77bcf86cd799439011', role: 'user' },
            params: { lostItemId: '507f1f77bcf86cd799439033' },
        };
        const res = createMockRes();
        const next = jest.fn();

        await generateLostItemMatches(req, res, next);

        expect(next).not.toHaveBeenCalled();
        expect(mockFindMatchesForLostItem).toHaveBeenCalledWith({
            lostItemId: '507f1f77bcf86cd799439033',
            userId: '507f1f77bcf86cd799439011',
        });
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.body).toBeInstanceOf(ApiResponse);
        expect(res.body.data).toEqual(payload);
    });
});
