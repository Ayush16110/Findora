import { jest } from '@jest/globals';

const mockItemModel = {
    find: jest.fn(),
    countDocuments: jest.fn(),
};

jest.unstable_mockModule('../../src/models/item.model.js', () => ({
    default: mockItemModel,
}));

const { buildItemSearchFilter, searchItems, SEARCH_SORT_MAP } =
    await import('../../src/services/search.service.js');

describe('search.service', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('buildItemSearchFilter', () => {
        it('defaults to non-deleted active listings', () => {
            expect(buildItemSearchFilter({})).toEqual({
                deletedAt: null,
                status: 'active',
            });
        });

        it('builds escaped regex filters, date bounds, and allowed enum filters', () => {
            const dateFrom = new Date('2026-11-01T00:00:00.000Z');
            const dateTo = new Date('2026-11-30T23:59:59.999Z');

            const filter = buildItemSearchFilter({
                q: 'Keys (blue)+',
                type: 'lost',
                category: 'Keys',
                location: 'Block [A]',
                status: 'closed',
                dateFrom,
                dateTo,
            });

            expect(filter).toEqual({
                deletedAt: null,
                status: 'closed',
                type: 'lost',
                category: 'Keys',
                location: { $regex: 'Block \\[A\\]', $options: 'i' },
                eventDate: {
                    $gte: dateFrom,
                    $lte: dateTo,
                },
                $or: [
                    { title: { $regex: 'Keys \\(blue\\)\\+', $options: 'i' } },
                    { description: { $regex: 'Keys \\(blue\\)\\+', $options: 'i' } },
                    { location: { $regex: 'Keys \\(blue\\)\\+', $options: 'i' } },
                ],
            });
        });
    });

    describe('searchItems', () => {
        it('queries items with safe owner projection, allowlisted sort, and pagination metadata', async () => {
            const chain = {
                populate: jest.fn().mockReturnThis(),
                sort: jest.fn().mockReturnThis(),
                skip: jest.fn().mockReturnThis(),
                limit: jest.fn().mockReturnThis(),
                lean: jest.fn().mockResolvedValue([{ _id: 'item1', title: 'Passport' }]),
            };
            mockItemModel.find.mockReturnValue(chain);
            mockItemModel.countDocuments.mockResolvedValue(21);

            const result = await searchItems({
                sort: 'eventDate_asc',
                page: 2,
                limit: 10,
            });

            expect(chain.populate).toHaveBeenCalledWith('userId', 'name');
            expect(chain.sort).toHaveBeenCalledWith(SEARCH_SORT_MAP.eventDate_asc);
            expect(chain.skip).toHaveBeenCalledWith(10);
            expect(chain.limit).toHaveBeenCalledWith(10);
            expect(result).toEqual({
                items: [{ _id: 'item1', title: 'Passport' }],
                pagination: { page: 2, limit: 10, total: 21, pages: 3 },
            });
        });

        it('falls back to newest sort when an unrecognized sort key is passed', async () => {
            const chain = {
                populate: jest.fn().mockReturnThis(),
                sort: jest.fn().mockReturnThis(),
                skip: jest.fn().mockReturnThis(),
                limit: jest.fn().mockReturnThis(),
                lean: jest.fn().mockResolvedValue([]),
            };
            mockItemModel.find.mockReturnValue(chain);
            mockItemModel.countDocuments.mockResolvedValue(0);

            await searchItems({ sort: '$where' });

            expect(chain.sort).toHaveBeenCalledWith({ createdAt: -1 });
        });
    });
});
