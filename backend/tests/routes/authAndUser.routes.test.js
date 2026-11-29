import { jest } from '@jest/globals';

const inMemoryUsers = [];
let mockReadyState = 1;

function wrapUserDoc(doc) {
    return {
        ...doc,
        toSafeObject() {
            return {
                id: doc._id.toString(),
                name: doc.name,
                email: doc.email,
                role: doc.role,
                profileImageUrl: doc.profileImageUrl,
                accountStatus: doc.accountStatus,
                createdAt: doc.createdAt,
                updatedAt: doc.updatedAt,
            };
        },
    };
}

const mockUserModel = {
    findOne: jest.fn(({ email }) => {
        const match = inMemoryUsers.find((u) => u.email === email) || null;
        return {
            lean: jest.fn().mockResolvedValue(match ? { ...match } : null),
            select: jest.fn().mockResolvedValue(match ? wrapUserDoc(match) : null),
        };
    }),
    create: jest.fn(async ({ name, email, passwordHash, role, accountStatus }) => {
        const now = new Date();
        const doc = {
            _id: '507f1f77bcf86cd799439011',
            name,
            email,
            passwordHash,
            role: role || 'user',
            profileImageUrl: null,
            accountStatus: accountStatus || 'active',
            createdAt: now,
            updatedAt: now,
        };
        inMemoryUsers.push(doc);
        return wrapUserDoc(doc);
    }),
    findById: jest.fn(async (id) => {
        const match = inMemoryUsers.find((u) => u._id === id) || null;
        return match ? wrapUserDoc(match) : null;
    }),
    findByIdAndUpdate: jest.fn(async (id, { $set }) => {
        const match = inMemoryUsers.find((u) => u._id === id);
        if (!match) return null;
        Object.assign(match, $set, { updatedAt: new Date() });
        return wrapUserDoc(match);
    }),
};

const mockItemModel = {
    find: jest.fn(() => ({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([
            {
                _id: 'item1',
                userId: '507f1f77bcf86cd799439011',
                type: 'lost',
                title: 'Lost Backpack',
                status: 'active',
            },
        ]),
    })),
    countDocuments: jest.fn().mockResolvedValue(1),
};

const mockClaimModel = {
    find: jest.fn(() => ({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([]),
    })),
    countDocuments: jest.fn().mockResolvedValue(0),
};

jest.unstable_mockModule('mongoose', () => ({
    default: {
        isValidObjectId: (val) => /^[a-f\d]{24}$/i.test(String(val)),
        connection: {
            get readyState() {
                return mockReadyState;
            },
        },
        Schema: class {},
        model: jest.fn(),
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

const { default: app } = await import('../../src/app.js');

describe('Auth & Users End-to-End Route Flow', () => {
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
        inMemoryUsers.length = 0;
        mockReadyState = 1;
    });

    it('returns 503 immediately when DB is disconnected on valid register request', async () => {
        mockReadyState = 0;

        const res = await fetch(`${baseUrl}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'Ayush',
                email: 'ayush@example.com',
                password: 'Password1',
            }),
        });
        const body = await res.json();

        expect(res.status).toBe(503);
        expect(body.success).toBe(false);
    });

    it('completes register -> me -> profile -> updateProfile -> my-items -> my-claims -> logout -> login', async () => {
        // 1. Register (attempts to inject role: 'admin' should be stripped)
        const regRes = await fetch(`${baseUrl}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'Ayush',
                email: 'AYUSH@example.com',
                password: 'Password1',
                role: 'admin',
            }),
        });
        const regBody = await regRes.json();
        expect(regRes.status).toBe(201);
        expect(regBody.data.user.email).toBe('ayush@example.com');
        expect(regBody.data.user.role).toBe('user');
        expect(regBody.data.user.passwordHash).toBeUndefined();

        const setCookie = regRes.headers.get('set-cookie');
        expect(setCookie).toContain('findora_token=');
        const cookieHeader = setCookie.split(';')[0];

        // 2. Get current user (/auth/me)
        const meRes = await fetch(`${baseUrl}/auth/me`, {
            headers: { Cookie: cookieHeader },
        });
        const meBody = await meRes.json();
        expect(meRes.status).toBe(200);
        expect(meBody.data.user.email).toBe('ayush@example.com');

        // 3. Get profile (/users/profile)
        const profileRes = await fetch(`${baseUrl}/users/profile`, {
            headers: { Cookie: cookieHeader },
        });
        expect(profileRes.status).toBe(200);

        // 4. Update profile (/users/profile) with name & profileImageUrl
        const updateRes = await fetch(`${baseUrl}/users/profile`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Cookie: cookieHeader,
            },
            body: JSON.stringify({
                name: 'Ayush Updated',
                profileImageUrl: 'https://example.com/avatar.png',
                role: 'admin',
            }),
        });
        const updateBody = await updateRes.json();
        expect(updateRes.status).toBe(200);
        expect(updateBody.data.user.name).toBe('Ayush Updated');
        expect(updateBody.data.user.profileImageUrl).toBe('https://example.com/avatar.png');
        expect(updateBody.data.user.role).toBe('user');

        // 5. Get my items (/users/my-items)
        const itemsRes = await fetch(`${baseUrl}/users/my-items?type=lost&page=1&limit=10`, {
            headers: { Cookie: cookieHeader },
        });
        const itemsBody = await itemsRes.json();
        expect(itemsRes.status).toBe(200);
        expect(itemsBody.data.items).toHaveLength(1);
        expect(itemsBody.data.pagination.total).toBe(1);

        // 6. Get my claims (/users/my-claims)
        const claimsRes = await fetch(`${baseUrl}/users/my-claims?role=all`, {
            headers: { Cookie: cookieHeader },
        });
        const claimsBody = await claimsRes.json();
        expect(claimsRes.status).toBe(200);
        expect(claimsBody.data.claims).toEqual([]);

        // 7. Logout (/auth/logout)
        const logoutRes = await fetch(`${baseUrl}/auth/logout`, {
            method: 'POST',
            headers: { Cookie: cookieHeader },
        });
        expect(logoutRes.status).toBe(200);

        // 8. Login (/auth/login)
        const loginRes = await fetch(`${baseUrl}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'ayush@example.com',
                password: 'Password1',
            }),
        });
        const loginBody = await loginRes.json();
        expect(loginRes.status).toBe(200);
        expect(loginBody.data.user.name).toBe('Ayush Updated');
    });
});
