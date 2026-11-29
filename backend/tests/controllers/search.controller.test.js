import { jest } from '@jest/globals';

const mockSearchItems = jest.fn();

jest.unstable_mockModule('../../src/services/search.service.js', () => ({
    searchItems: mockSearchItems,
}));

const { searchListings } = await import('../../src/controllers/search.controller.js');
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

describe('search.controller', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('passes validatedQuery to searchItems and wraps results in ApiResponse', async () => {
        const mockData = {
            items: [{ _id: 'item1', title: 'Silver Watch' }],
            pagination: { page: 1, limit: 10, total: 1, pages: 1 },
        };
        mockSearchItems.mockResolvedValue(mockData);

        const req = { validatedQuery: { q: 'watch', type: 'found', page: 1, limit: 10 } };
        const res = createMockRes();
        const next = jest.fn();

        await searchListings(req, res, next);

        expect(next).not.toHaveBeenCalled();
        expect(mockSearchItems).toHaveBeenCalledWith(req.validatedQuery);
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.body).toBeInstanceOf(ApiResponse);
        expect(res.body.data).toEqual(mockData);
    });
});
