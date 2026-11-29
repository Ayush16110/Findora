import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';

const inMemoryItems = [];
const inMemoryClaims = [];

const lockedDocs = new Map();

function createSessionDouble() {
    const undoLog = [];
    const heldLocks = [];
    let active = false;

    const acquireDocLock = (collection, id) => {
        const key = `${collection}:${id}`;
        const currentOwner = lockedDocs.get(key);
        if (currentOwner && currentOwner !== sessionObj) {
            throw Object.assign(new Error('WriteConflict during concurrent transaction'), {
                code: 112,
                errorLabels: ['TransientTransactionError'],
            });
        }
        if (!currentOwner) {
            lockedDocs.set(key, sessionObj);
            heldLocks.push(key);
        }
    };

    const recordUndo = (target, previousSnapshot) => {
        undoLog.push({ target, previousSnapshot });
    };

    const releaseLocks = () => {
        heldLocks.forEach((key) => {
            if (lockedDocs.get(key) === sessionObj) {
                lockedDocs.delete(key);
            }
        });
        heldLocks.length = 0;
    };

    const sessionObj = {
        __acquireDocLock: acquireDocLock,
        __recordUndo: recordUndo,
        inTransaction: () => active,
        startTransaction: jest.fn(() => {
            active = true;
        }),
        commitTransaction: jest.fn(async () => {
            active = false;
            undoLog.length = 0;
            releaseLocks();
        }),
        abortTransaction: jest.fn(async () => {
            active = false;
            for (let i = undoLog.length - 1; i >= 0; i -= 1) {
                const { target, previousSnapshot } = undoLog[i];
                Object.keys(target).forEach((k) => delete target[k]);
                Object.assign(target, previousSnapshot);
            }
            undoLog.length = 0;
            releaseLocks();
        }),
        endSession: jest.fn(async () => {
            releaseLocks();
        }),
    };

    return sessionObj;
}

const ownerUser = {
    _id: '507f1f77bcf86cd799439011',
    name: 'Finder Owner',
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

const claimantUser = {
    _id: '507f1f77bcf86cd799439022',
    name: 'Claimant User',
    email: 'claimant@example.com',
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

const secondClaimantUser = {
    _id: '507f1f77bcf86cd799439077',
    name: 'Second Claimant',
    email: 'claimant2@example.com',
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

const strangerUser = {
    _id: '507f1f77bcf86cd799439033',
    name: 'Stranger',
    email: 'stranger@example.com',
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

function findUserName(id) {
    if (id === ownerUser._id) return ownerUser.name;
    if (id === claimantUser._id) return claimantUser.name;
    if (id === secondClaimantUser._id) return secondClaimantUser.name;
    if (id === strangerUser._id) return strangerUser.name;
    return 'Unknown';
}

function hydrateClaim(doc) {
    const item = inMemoryItems.find((i) => i._id === doc.itemId);
    return {
        ...doc,
        itemId: item
            ? {
                  _id: item._id,
                  title: item.title,
                  type: item.type,
                  status: item.status,
                  category: item.category,
                  location: item.location,
                  eventDate: item.eventDate,
                  imageUrl: item.imageUrl,
              }
            : doc.itemId,
        claimantId: { _id: doc.claimantId, name: findUserName(doc.claimantId) },
        ownerId: { _id: doc.ownerId, name: findUserName(doc.ownerId) },
    };
}

function wrapClaimDoc(doc) {
    return {
        ...doc,
        async populate() {
            const hydrated = hydrateClaim(doc);
            Object.assign(this, hydrated);
            return this;
        },
    };
}

const mockUserModel = {
    findById: jest.fn(async (id) => {
        if (id === ownerUser._id) return ownerUser;
        if (id === claimantUser._id) return claimantUser;
        if (id === secondClaimantUser._id) return secondClaimantUser;
        if (id === strangerUser._id) return strangerUser;
        return null;
    }),
};

const mockItemModel = {
    findOne: jest.fn(({ _id, deletedAt }) => {
        const match = inMemoryItems.find((i) => i._id === _id && i.deletedAt === deletedAt) || null;
        return {
            session: jest.fn(async () => (match ? { ...match } : null)),
            lean: jest.fn().mockResolvedValue(match ? { ...match } : null),
            then: (resolve) => resolve(match ? { ...match } : null),
        };
    }),
    findOneAndUpdate: jest.fn(async (filter, { $set }, options = {}) => {
        await Promise.resolve();
        const match = inMemoryItems.find(
            (i) =>
                i._id === filter._id &&
                i.deletedAt === filter.deletedAt &&
                i.type === filter.type &&
                i.status === filter.status
        );
        if (!match) return null;
        if (options.session) {
            options.session.__acquireDocLock('items', match._id);
            options.session.__recordUndo(match, { ...match });
        }
        Object.assign(match, $set);
        return { ...match };
    }),
};

let failNextUpdateMany = false;

const mockClaimModel = {
    findOne: jest.fn(({ itemId, claimantId, status }) => {
        const match =
            inMemoryClaims.find(
                (c) => c.itemId === itemId && c.claimantId === claimantId && c.status === status
            ) || null;
        return {
            lean: jest.fn().mockResolvedValue(match ? { ...match } : null),
        };
    }),
    create: jest.fn(async (payload) => {
        const idNum = inMemoryClaims.length + 1;
        const doc = {
            _id: `507f1f77bcf86cd7994390a${idNum}`,
            ...payload,
            decidedAt: null,
            createdAt: new Date(),
            updatedAt: new Date(),
        };
        inMemoryClaims.push(doc);
        return wrapClaimDoc(doc);
    }),
    findById: jest.fn((id) => {
        const match = inMemoryClaims.find((c) => c._id === id) || null;
        return {
            session: jest.fn(async () => (match ? { ...match } : null)),
            populate: jest.fn().mockReturnThis(),
            lean: jest.fn().mockResolvedValue(match ? hydrateClaim(match) : null),
            then: (resolve) => resolve(match ? { ...match } : null),
        };
    }),
    find: jest.fn((filter) => {
        const results = inMemoryClaims
            .filter(
                (c) => c.itemId === filter.itemId && (!filter.status || c.status === filter.status)
            )
            .map((c) => hydrateClaim(c));
        return {
            populate: jest.fn().mockReturnThis(),
            sort: jest.fn().mockReturnThis(),
            skip: jest.fn().mockReturnThis(),
            limit: jest.fn().mockReturnThis(),
            lean: jest.fn().mockResolvedValue(results),
        };
    }),
    countDocuments: jest.fn(async (filter) => {
        return inMemoryClaims.filter(
            (c) => c.itemId === filter.itemId && (!filter.status || c.status === filter.status)
        ).length;
    }),
    findOneAndUpdate: jest.fn(async (filter, { $set }, options = {}) => {
        await Promise.resolve();
        const match = inMemoryClaims.find(
            (c) =>
                c._id === filter._id &&
                c.status === filter.status &&
                (!filter.itemId || c.itemId === filter.itemId) &&
                (!filter.claimantId || c.claimantId === filter.claimantId)
        );
        if (!match) return null;
        if (options.session) {
            options.session.__acquireDocLock('claims', match._id);
            options.session.__recordUndo(match, { ...match });
        } else {
            const currentOwner = lockedDocs.get(`claims:${match._id}`);
            if (currentOwner) {
                return null;
            }
        }
        Object.assign(match, $set);
        return wrapClaimDoc(match);
    }),
    updateMany: jest.fn(async (filter, { $set }, options = {}) => {
        if (failNextUpdateMany) {
            failNextUpdateMany = false;
            throw new Error('Simulated failure rejecting competing claims');
        }
        let modifiedCount = 0;
        inMemoryClaims.forEach((c) => {
            if (
                c.itemId === filter.itemId &&
                c._id !== filter._id.$ne &&
                c.status === filter.status
            ) {
                if (options.session) {
                    options.session.__acquireDocLock('claims', c._id);
                    options.session.__recordUndo(c, { ...c });
                }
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
        startSession: jest.fn(async () => createSessionDouble()),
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
jest.unstable_mockModule('../../src/models/claim.model.js', () => ({ default: mockClaimModel }));

const { default: app } = await import('../../src/app.js');
const { env } = await import('../../src/config/env.js');

describe('Claims Routes End-to-End Flow', () => {
    let server;
    let baseUrl;
    let ownerCookie;
    let claimantCookie;
    let secondClaimantCookie;
    let strangerCookie;
    const foundItemId = '507f1f77bcf86cd799439044';

    beforeAll(async () => {
        ownerCookie = `${env.cookieName}=${jwt.sign({ sub: ownerUser._id, role: 'user' }, env.jwtSecret)}`;
        claimantCookie = `${env.cookieName}=${jwt.sign({ sub: claimantUser._id, role: 'user' }, env.jwtSecret)}`;
        secondClaimantCookie = `${env.cookieName}=${jwt.sign({ sub: secondClaimantUser._id, role: 'user' }, env.jwtSecret)}`;
        strangerCookie = `${env.cookieName}=${jwt.sign({ sub: strangerUser._id, role: 'user' }, env.jwtSecret)}`;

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
        inMemoryClaims.length = 0;
        lockedDocs.clear();
        failNextUpdateMany = false;
        inMemoryItems.push({
            _id: foundItemId,
            userId: ownerUser._id,
            type: 'found',
            title: 'Found Silver Watch',
            category: 'Jewelry & Watches',
            location: 'Library Desk',
            eventDate: new Date('2026-11-28'),
            imageUrl: null,
            status: 'active',
            deletedAt: null,
        });
    });

    it('rejects unauthenticated requests and malformed ObjectIds', async () => {
        const unauthRes = await fetch(`${baseUrl}/claims`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ itemId: foundItemId, message: 'It has my initials engraved.' }),
        });
        expect(unauthRes.status).toBe(401);

        const badIdRes = await fetch(`${baseUrl}/claims/bad-id`, {
            headers: { Cookie: claimantCookie },
        });
        expect(badIdRes.status).toBe(400);
    });

    it('completes submit -> duplicate block -> view guard -> owner accept -> rejects competing claim -> item claimed', async () => {
        const createRes = await fetch(`${baseUrl}/claims`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Cookie: claimantCookie,
            },
            body: JSON.stringify({
                itemId: foundItemId,
                message: 'Silver strap with scratch near the clasp.',
            }),
        });
        const createBody = await createRes.json();
        expect(createRes.status).toBe(201);
        expect(createBody.data.claim.status).toBe('pending');
        const claimId = createBody.data.claim._id;

        const createSecondRes = await fetch(`${baseUrl}/claims`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Cookie: secondClaimantCookie,
            },
            body: JSON.stringify({
                itemId: foundItemId,
                message: 'Second user claim on the same found watch.',
            }),
        });
        expect(createSecondRes.status).toBe(201);
        const secondClaimId = (await createSecondRes.json()).data.claim._id;

        // Duplicate pending claim rejected (409)
        const dupRes = await fetch(`${baseUrl}/claims`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Cookie: claimantCookie,
            },
            body: JSON.stringify({
                itemId: foundItemId,
                message: 'Trying to submit a second pending claim.',
            }),
        });
        expect(dupRes.status).toBe(409);

        // Stranger cannot view claim (403); claimant can (200)
        const strangerView = await fetch(`${baseUrl}/claims/${claimId}`, {
            headers: { Cookie: strangerCookie },
        });
        expect(strangerView.status).toBe(403);

        const claimantView = await fetch(`${baseUrl}/claims/${claimId}`, {
            headers: { Cookie: claimantCookie },
        });
        expect(claimantView.status).toBe(200);

        // Claimant cannot list item claims (403); owner can (200)
        const claimantItemClaims = await fetch(`${baseUrl}/claims/item/${foundItemId}`, {
            headers: { Cookie: claimantCookie },
        });
        expect(claimantItemClaims.status).toBe(403);

        const ownerItemClaims = await fetch(`${baseUrl}/claims/item/${foundItemId}`, {
            headers: { Cookie: ownerCookie },
        });
        const ownerItemClaimsBody = await ownerItemClaims.json();
        expect(ownerItemClaims.status).toBe(200);
        expect(ownerItemClaimsBody.data.claims).toHaveLength(2);

        // Claimant cannot decide claim (403); owner accepts (200) -> item becomes claimed, other rejected
        const claimantDecide = await fetch(`${baseUrl}/claims/${claimId}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Cookie: claimantCookie,
            },
            body: JSON.stringify({ status: 'accepted' }),
        });
        expect(claimantDecide.status).toBe(403);

        const ownerAccept = await fetch(`${baseUrl}/claims/${claimId}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Cookie: ownerCookie,
            },
            body: JSON.stringify({ status: 'accepted' }),
        });
        const ownerAcceptBody = await ownerAccept.json();
        expect(ownerAccept.status).toBe(200);
        expect(ownerAcceptBody.data.claim.status).toBe('accepted');
        expect(ownerAcceptBody.data.item.status).toBe('claimed');

        const secondClaim = inMemoryClaims.find((c) => c._id === secondClaimId);
        expect(secondClaim.status).toBe('rejected');

        // Accepted claim cannot be cancelled (409)
        const cancelAccepted = await fetch(`${baseUrl}/claims/${claimId}/cancel`, {
            method: 'PATCH',
            headers: { Cookie: claimantCookie },
        });
        expect(cancelAccepted.status).toBe(409);

        // Accepting an already-rejected competing claim fails (409)
        const acceptRejected = await fetch(`${baseUrl}/claims/${secondClaimId}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Cookie: ownerCookie,
            },
            body: JSON.stringify({ status: 'accepted' }),
        });
        expect(acceptRejected.status).toBe(409);
    });

    it('rolls back item and claim state atomically when acceptance fails midway', async () => {
        const createRes = await fetch(`${baseUrl}/claims`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Cookie: claimantCookie,
            },
            body: JSON.stringify({
                itemId: foundItemId,
                message: 'Black pouch containing library locker key.',
            }),
        });
        const {
            data: { claim },
        } = await createRes.json();

        failNextUpdateMany = true;

        const failedAcceptRes = await fetch(`${baseUrl}/claims/${claim._id}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Cookie: ownerCookie,
            },
            body: JSON.stringify({ status: 'accepted' }),
        });
        expect(failedAcceptRes.status).toBe(500);

        // Transaction rollback guarantees item remains active and claim remains pending
        expect(inMemoryItems[0].status).toBe('active');
        expect(inMemoryClaims[0].status).toBe('pending');
    });

    it('prevents double acceptance under concurrent requests for two different claims on the same item', async () => {
        const res1 = await fetch(`${baseUrl}/claims`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Cookie: claimantCookie },
            body: JSON.stringify({
                itemId: foundItemId,
                message: 'Claim one verification clue details.',
            }),
        });
        const res2 = await fetch(`${baseUrl}/claims`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Cookie: secondClaimantCookie },
            body: JSON.stringify({
                itemId: foundItemId,
                message: 'Claim two verification clue details.',
            }),
        });
        const claim1Id = (await res1.json()).data.claim._id;
        const claim2Id = (await res2.json()).data.claim._id;

        const [accept1, accept2] = await Promise.all([
            fetch(`${baseUrl}/claims/${claim1Id}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
                body: JSON.stringify({ status: 'accepted' }),
            }),
            fetch(`${baseUrl}/claims/${claim2Id}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
                body: JSON.stringify({ status: 'accepted' }),
            }),
        ]);

        const statuses = [accept1.status, accept2.status].sort();
        expect(statuses).toEqual([200, 409]);

        const acceptedCount = inMemoryClaims.filter((c) => c.status === 'accepted').length;
        expect(acceptedCount).toBe(1);
        expect(inMemoryItems[0].status).toBe('claimed');
    });

    it('prevents duplicate acceptance under concurrent requests on the exact same claim', async () => {
        const createRes = await fetch(`${baseUrl}/claims`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Cookie: claimantCookie },
            body: JSON.stringify({
                itemId: foundItemId,
                message: 'Verification detail for double click race test.',
            }),
        });
        const claimId = (await createRes.json()).data.claim._id;

        const [first, second] = await Promise.all([
            fetch(`${baseUrl}/claims/${claimId}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
                body: JSON.stringify({ status: 'accepted' }),
            }),
            fetch(`${baseUrl}/claims/${claimId}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
                body: JSON.stringify({ status: 'accepted' }),
            }),
        ]);

        expect([first.status, second.status].sort()).toEqual([200, 409]);
        expect(inMemoryItems[0].status).toBe('claimed');
        expect(inMemoryClaims[0].status).toBe('accepted');
    });

    it('keeps claim and item state consistent when cancel and accept race concurrently', async () => {
        const createRes = await fetch(`${baseUrl}/claims`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Cookie: claimantCookie },
            body: JSON.stringify({
                itemId: foundItemId,
                message: 'Verification clue for cancel vs accept race test.',
            }),
        });
        const claimId = (await createRes.json()).data.claim._id;

        const [cancelRes, acceptRes] = await Promise.all([
            fetch(`${baseUrl}/claims/${claimId}/cancel`, {
                method: 'PATCH',
                headers: { Cookie: claimantCookie },
            }),
            fetch(`${baseUrl}/claims/${claimId}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
                body: JSON.stringify({ status: 'accepted' }),
            }),
        ]);

        expect([cancelRes.status, acceptRes.status].sort()).toEqual([200, 409]);

        if (cancelRes.status === 200) {
            expect(inMemoryClaims[0].status).toBe('cancelled');
            expect(inMemoryItems[0].status).toBe('active');
        } else {
            expect(inMemoryClaims[0].status).toBe('accepted');
            expect(inMemoryItems[0].status).toBe('claimed');
        }
    });

    it('allows claimant to cancel own pending claim', async () => {
        const createRes = await fetch(`${baseUrl}/claims`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Cookie: claimantCookie,
            },
            body: JSON.stringify({
                itemId: foundItemId,
                message: 'I believe this watch belongs to me.',
            }),
        });
        const {
            data: { claim },
        } = await createRes.json();

        const cancelRes = await fetch(`${baseUrl}/claims/${claim._id}/cancel`, {
            method: 'PATCH',
            headers: { Cookie: claimantCookie },
        });
        const cancelBody = await cancelRes.json();

        expect(cancelRes.status).toBe(200);
        expect(cancelBody.data.claim.status).toBe('cancelled');
    });
});
