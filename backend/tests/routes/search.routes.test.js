import { jest } from '@jest/globals';

const inMemoryItems = [];

const owner = {
    _id: '507f1f77bcf86cd799439011',
    name: 'Campus Finder',
    email: 'private@example.com',
    passwordHash: 'secret-hash',
};

function matchesRegex(value, regexSpec) {
    if (!regexSpec?.$regex) return true;
    const regex = new RegExp(regexSpec.$regex, regexSpec.$options || '');
    return regex.test(String(value || ''));
}

function applyFilter(items, filter) {
    return items.filter((item) => {
        if (filter.deletedAt === null && item.deletedAt !== null) return false;
        if (filter.status && item.status !== filter.status) return false;
        if (filter.type && item.type !== filter.type) return false;
        if (filter.category && item.category !== filter.category) return false;
        if (filter.location && !matchesRegex(item.location, filter.location)) return false;
        if (filter.eventDate?.$gte && item.eventDate < filter.eventDate.$gte) return false;
        if (filter.eventDate?.$lte && item.eventDate > filter.eventDate.$lte) return false;
        if (Array.isArray(filter.$or)) {
            const matchedAny = filter.$or.some((clause) => {
                const [field, spec] = Object.entries(clause)[0];
                return matchesRegex(item[field], spec);
            });
            if (!matchedAny) return false;
        }
        return true;
    });
}

function sortItems(items, sortSpec = { createdAt: -1 }) {
    const [field, dir] = Object.entries(sortSpec)[0];
    return [...items].sort((a, b) => (a[field] - b[field]) * dir);
}

const mockItemModel = {
    find: jest.fn((filter = {}) => {
        const filtered = applyFilter(inMemoryItems, filter);
        let stateSort = { createdAt: -1 };
        let stateSkip = 0;
        let stateLimit = filtered.length;

        const chain = {
            populate: jest.fn(() => chain),
            sort: jest.fn((spec) => {
                stateSort = spec;
                return chain;
            }),
            skip: jest.fn((val) => {
                stateSkip = val;
                return chain;
            }),
            limit: jest.fn((val) => {
                stateLimit = val;
                return chain;
            }),
            lean: jest.fn(async () => {
                return sortItems(filtered, stateSort)
                    .slice(stateSkip, stateSkip + stateLimit)
                    .map((item) => ({
                        ...item,
                        userId: { _id: owner._id, name: owner.name },
                    }));
            }),
        };
        return chain;
    }),
    countDocuments: jest.fn(async (filter = {}) => applyFilter(inMemoryItems, filter).length),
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

jest.unstable_mockModule('../../src/models/user.model.js', () => ({ default: {} }));
jest.unstable_mockModule('../../src/models/item.model.js', () => ({ default: mockItemModel }));
jest.unstable_mockModule('../../src/models/claim.model.js', () => ({ default: {} }));

const { default: app } = await import('../../src/app.js');

describe('Search Routes End-to-End Flow', () => {
    let server;
    let baseUrl;

    beforeAll(async () => {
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
        inMemoryItems.length = 0;
        inMemoryItems.push(
            {
                _id: '507f1f77bcf86cd799439101',
                userId: owner._id,
                type: 'found',
                title: 'Blue Leather Wallet',
                description: 'Found near Library Desk 3 with student ID',
                category: 'Wallets & Bags',
                location: 'Main Library',
                eventDate: new Date('2026-11-20T00:00:00.000Z'),
                status: 'active',
                deletedAt: null,
                createdAt: new Date('2026-11-20T10:00:00.000Z'),
            },
            {
                _id: '507f1f77bcf86cd799439102',
                userId: owner._id,
                type: 'lost',
                title: 'Silver MacBook Charger',
                description: 'USB-C 67W adapter left in Block C',
                category: 'Electronics',
                location: 'Block C Lab',
                eventDate: new Date('2026-11-25T00:00:00.000Z'),
                status: 'active',
                deletedAt: null,
                createdAt: new Date('2026-11-25T10:00:00.000Z'),
            },
            {
                _id: '507f1f77bcf86cd799439103',
                userId: owner._id,
                type: 'found',
                title: 'Recovered Calculator',
                description: 'Casio calculator already recovered',
                category: 'Electronics',
                location: 'Main Library',
                eventDate: new Date('2026-11-15T00:00:00.000Z'),
                status: 'recovered',
                deletedAt: null,
                createdAt: new Date('2026-11-15T10:00:00.000Z'),
            },
            {
                _id: '507f1f77bcf86cd799439104',
                userId: owner._id,
                type: 'found',
                title: 'Deleted Listing Wallet',
                description: 'Soft deleted spam listing',
                category: 'Wallets & Bags',
                location: 'Main Library',
                eventDate: new Date('2026-11-26T00:00:00.000Z'),
                status: 'active',
                deletedAt: new Date('2026-11-27T00:00:00.000Z'),
                createdAt: new Date('2026-11-26T10:00:00.000Z'),
            }
        );
    });

    it('defaults to non-deleted active listings sorted newest first without private user fields', async () => {
        const res = await fetch(`${baseUrl}/search`);
        const body = await res.json();

        expect(res.status).toBe(200);
        expect(body.data.items).toHaveLength(2);
        expect(body.data.items[0]._id).toBe('507f1f77bcf86cd799439102');
        expect(body.data.items[1]._id).toBe('507f1f77bcf86cd799439101');
        expect(body.data.items[0].userId).toEqual({ _id: owner._id, name: owner.name });
        expect(body.data.items[0].userId.email).toBeUndefined();
    });

    it('filters by keyword, category, type, location, date range, and status', async () => {
        const keywordRes = await fetch(
            `${baseUrl}/search?q=Library&type=found&category=Wallets%20%26%20Bags`
        );
        const keywordBody = await keywordRes.json();
        expect(keywordRes.status).toBe(200);
        expect(keywordBody.data.items).toHaveLength(1);
        expect(keywordBody.data.items[0]._id).toBe('507f1f77bcf86cd799439101');

        const dateRes = await fetch(`${baseUrl}/search?dateFrom=2026-11-22&dateTo=2026-11-28`);
        const dateBody = await dateRes.json();
        expect(dateRes.status).toBe(200);
        expect(dateBody.data.items).toHaveLength(1);
        expect(dateBody.data.items[0]._id).toBe('507f1f77bcf86cd799439102');

        const statusRes = await fetch(`${baseUrl}/search?status=recovered`);
        const statusBody = await statusRes.json();
        expect(statusRes.status).toBe(200);
        expect(statusBody.data.items).toHaveLength(1);
        expect(statusBody.data.items[0]._id).toBe('507f1f77bcf86cd799439103');
    });

    it('returns empty list cleanly when no listings match', async () => {
        const res = await fetch(`${baseUrl}/search?q=nonexistent-umbrella-item`);
        const body = await res.json();

        expect(res.status).toBe(200);
        expect(body.data.items).toEqual([]);
        expect(body.data.pagination).toEqual({ page: 1, limit: 10, total: 0, pages: 0 });
    });

    it('rejects oversized limits, invalid filters, inverted dates, and MongoDB operator injection', async () => {
        const badLimit = await fetch(`${baseUrl}/search?limit=51`);
        expect(badLimit.status).toBe(400);

        const badSort = await fetch(`${baseUrl}/search?sort=title`);
        expect(badSort.status).toBe(400);

        const badDateRange = await fetch(`${baseUrl}/search?dateFrom=2026-11-28&dateTo=2026-11-20`);
        expect(badDateRange.status).toBe(400);

        const operatorInjection = await fetch(`${baseUrl}/search?q[$ne]=wallet`);
        expect(operatorInjection.status).toBe(400);

        const typeInjection = await fetch(`${baseUrl}/items?type[$gt]=a`);
        expect(typeInjection.status).toBe(400);
    });
});
