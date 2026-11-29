import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { deleteItemImage } from '../../src/utils/fileStorage.js';

const inMemoryItems = [];
const ownerUser = {
    _id: '507f1f77bcf86cd799439011',
    name: 'Ayush',
    email: 'ayush@example.com',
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

const otherUser = {
    _id: '507f1f77bcf86cd799439022',
    name: 'Other',
    email: 'other@example.com',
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

function wrapItemDoc(doc) {
    return {
        ...doc,
        async populate() {
            return {
                ...this,
                userId: { _id: doc.userId, name: ownerUser.name },
            };
        },
        async save() {
            const idx = inMemoryItems.findIndex((i) => i._id === doc._id);
            const updated = {
                ...doc,
                title: this.title,
                description: this.description,
                category: this.category,
                location: this.location,
                eventDate: this.eventDate,
                imageUrl: this.imageUrl,
                status: this.status,
                deletedAt: this.deletedAt,
                updatedAt: new Date(),
            };
            if (idx >= 0) {
                inMemoryItems[idx] = updated;
            }
            Object.assign(this, updated);
            return this;
        },
    };
}

const mockUserModel = {
    findById: jest.fn(async (id) => {
        if (id === ownerUser._id) return ownerUser;
        if (id === otherUser._id) return otherUser;
        return null;
    }),
};

const mockItemModel = {
    create: jest.fn(async (payload) => {
        const doc = {
            _id: '507f1f77bcf86cd799439033',
            ...payload,
            deletedAt: null,
            createdAt: new Date(),
            updatedAt: new Date(),
        };
        inMemoryItems.push(doc);
        return wrapItemDoc(doc);
    }),
    find: jest.fn((filter) => {
        const results = inMemoryItems
            .filter(
                (item) =>
                    item.deletedAt === null && (!filter.status || item.status === filter.status)
            )
            .map((item) => ({
                ...item,
                userId: { _id: item.userId, name: ownerUser.name },
            }));
        return {
            populate: jest.fn().mockReturnThis(),
            sort: jest.fn().mockReturnThis(),
            skip: jest.fn().mockReturnThis(),
            limit: jest.fn().mockReturnThis(),
            lean: jest.fn().mockResolvedValue(results),
        };
    }),
    countDocuments: jest.fn(async (filter) => {
        return inMemoryItems.filter(
            (item) => item.deletedAt === null && (!filter.status || item.status === filter.status)
        ).length;
    }),
    findOne: jest.fn(({ _id, deletedAt }) => {
        const match =
            inMemoryItems.find((item) => item._id === _id && item.deletedAt === deletedAt) || null;
        if (!match) {
            return {
                populate: jest.fn().mockReturnThis(),
                lean: jest.fn().mockResolvedValue(null),
                then: (resolve) => resolve(null),
            };
        }
        const wrapped = wrapItemDoc(match);
        return {
            populate: jest.fn().mockReturnThis(),
            lean: jest.fn().mockResolvedValue({
                ...match,
                userId: { _id: match.userId, name: ownerUser.name },
            }),
            then: (resolve) => resolve(wrapped),
        };
    }),
};

const mockClaimModel = {
    exists: jest.fn().mockResolvedValue(null),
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

const VALID_PNG_BYTES = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

describe('Items Routes End-to-End Flow', () => {
    let server;
    let baseOrigin;
    let ownerCookie;
    let otherCookie;
    let uploadedImageUrl;

    beforeAll(async () => {
        const ownerToken = jwt.sign({ sub: ownerUser._id, role: 'user' }, env.jwtSecret);
        const otherToken = jwt.sign({ sub: otherUser._id, role: 'user' }, env.jwtSecret);
        ownerCookie = `${env.cookieName}=${ownerToken}`;
        otherCookie = `${env.cookieName}=${otherToken}`;

        await new Promise((resolve) => {
            server = app.listen(0, () => {
                const { port } = server.address();
                baseOrigin = `http://127.0.0.1:${port}`;
                resolve();
            });
        });
    });

    afterAll(async () => {
        if (uploadedImageUrl) {
            await deleteItemImage(uploadedImageUrl);
        }
        await new Promise((resolve) => server.close(resolve));
    });

    it('rejects malformed ObjectId params with 400', async () => {
        const res = await fetch(`${baseOrigin}/api/v1/items/not-a-valid-id`);
        expect(res.status).toBe(400);
    });

    it('rejects uploads larger than 1 MB with 400', async () => {
        const formData = new FormData();
        formData.append('type', 'lost');
        formData.append('title', 'Oversized Photo Item');
        formData.append('description', 'Testing file size limit enforcement over 1 MB');
        formData.append('category', 'Electronics');
        formData.append('location', 'Lab 1');
        formData.append('eventDate', '2026-11-28');
        formData.append(
            'image',
            new Blob([Buffer.alloc(1024 * 1024 + 64, 0xff)], { type: 'image/jpeg' }),
            'huge.jpg'
        );

        const res = await fetch(`${baseOrigin}/api/v1/items`, {
            method: 'POST',
            headers: { Cookie: ownerCookie },
            body: formData,
        });
        const body = await res.json();

        expect(res.status).toBe(400);
        expect(body.message).toBe('Image size cannot exceed 1 MB');
    });

    it('rejects spoofed MIME type with non-image file bytes', async () => {
        const formData = new FormData();
        formData.append('type', 'lost');
        formData.append('title', 'Spoofed Image Item');
        formData.append('description', 'Testing magic byte validation against spoofed png');
        formData.append('category', 'Electronics');
        formData.append('location', 'Lab 1');
        formData.append('eventDate', '2026-11-28');
        formData.append(
            'image',
            new Blob([Buffer.from('<html>not-an-image</html>')], { type: 'image/png' }),
            'evil.png'
        );

        const res = await fetch(`${baseOrigin}/api/v1/items`, {
            method: 'POST',
            headers: { Cookie: ownerCookie },
            body: formData,
        });

        expect(res.status).toBe(400);
    });

    it('creates item with multer image upload, serves static file, updates, transitions status, and deletes cleanly', async () => {
        // 1. Create with multipart PNG under 1 MB
        const formData = new FormData();
        formData.append('type', 'lost');
        formData.append('title', 'Lost Calculator');
        formData.append('description', 'Scientific calculator left on desk 4 in Block B');
        formData.append('category', 'Electronics');
        formData.append('location', 'Block B Room 204');
        formData.append('eventDate', '2026-11-28');
        formData.append('image', new Blob([VALID_PNG_BYTES], { type: 'image/png' }), 'calc.png');

        const createRes = await fetch(`${baseOrigin}/api/v1/items`, {
            method: 'POST',
            headers: { Cookie: ownerCookie },
            body: formData,
        });
        const createBody = await createRes.json();

        expect(createRes.status).toBe(201);
        expect(createBody.data.item.imageUrl).toMatch(/^\/uploads\/items\/.+\.png$/);
        uploadedImageUrl = createBody.data.item.imageUrl;

        // 2. Static file served from backend/public/uploads/items
        const imgRes = await fetch(`${baseOrigin}${uploadedImageUrl}`);
        expect(imgRes.status).toBe(200);

        // 3. Public browse & detail
        const listRes = await fetch(`${baseOrigin}/api/v1/items?type=lost`);
        const listBody = await listRes.json();
        expect(listRes.status).toBe(200);
        expect(listBody.data.items).toHaveLength(1);

        const itemId = createBody.data.item._id;
        const detailRes = await fetch(`${baseOrigin}/api/v1/items/${itemId}`);
        expect(detailRes.status).toBe(200);

        // 4. Non-owner update blocked (403)
        const forbiddenRes = await fetch(`${baseOrigin}/api/v1/items/${itemId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Cookie: otherCookie,
            },
            body: JSON.stringify({ title: 'Hijacked' }),
        });
        expect(forbiddenRes.status).toBe(403);

        // 5. Owner update (200)
        const updateRes = await fetch(`${baseOrigin}/api/v1/items/${itemId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Cookie: ownerCookie,
            },
            body: JSON.stringify({ title: 'Lost Casio Calculator' }),
        });
        const updateBody = await updateRes.json();
        expect(updateRes.status).toBe(200);
        expect(updateBody.data.item.title).toBe('Lost Casio Calculator');

        // 6. Status transition (lost active -> closed -> active)
        const closeRes = await fetch(`${baseOrigin}/api/v1/items/${itemId}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Cookie: ownerCookie,
            },
            body: JSON.stringify({ status: 'closed' }),
        });
        expect(closeRes.status).toBe(200);

        // 7. Delete (soft-deletes and cleans up uploaded file)
        const deleteRes = await fetch(`${baseOrigin}/api/v1/items/${itemId}`, {
            method: 'DELETE',
            headers: { Cookie: ownerCookie },
        });
        expect(deleteRes.status).toBe(200);
        uploadedImageUrl = null;

        // 8. Deleted item returns 404 on public detail
        const afterDeleteRes = await fetch(`${baseOrigin}/api/v1/items/${itemId}`);
        expect(afterDeleteRes.status).toBe(404);
    });
});
