import { jest } from '@jest/globals';

const mockItemModel = {
    create: jest.fn(),
    find: jest.fn(),
    countDocuments: jest.fn(),
    findOne: jest.fn(),
};

const mockClaimModel = {
    exists: jest.fn(),
};

const mockFileStorage = {
    saveItemImage: jest.fn(),
    deleteItemImage: jest.fn(),
};

jest.unstable_mockModule('../../src/models/item.model.js', () => ({
    default: mockItemModel,
}));

jest.unstable_mockModule('../../src/models/claim.model.js', () => ({
    default: mockClaimModel,
}));

jest.unstable_mockModule('../../src/utils/fileStorage.js', () => mockFileStorage);

const { createItem, getItems, getItemById, updateItem, deleteItem, updateItemStatus } =
    await import('../../src/controllers/item.controller.js');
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

describe('item.controller', () => {
    const ownerUser = { id: '507f1f77bcf86cd799439011', name: 'Ayush', role: 'user' };
    const otherUser = { id: '507f1f77bcf86cd799439022', name: 'Other', role: 'user' };
    const adminUser = { id: '507f1f77bcf86cd799439099', name: 'Admin', role: 'admin' };

    describe('createItem', () => {
        it('forwards 401 when req.user is missing', async () => {
            const req = { validatedBody: {} };
            const res = createMockRes();
            const next = jest.fn();

            await createItem(req, res, next);

            expect(next.mock.calls[0][0]).toBeInstanceOf(ApiError);
            expect(next.mock.calls[0][0].statusCode).toBe(401);
        });

        it('saves uploaded image, creates active item, and returns 201 ApiResponse', async () => {
            const populateMock = jest.fn().mockResolvedValue(true);
            const createdItem = {
                _id: 'item1',
                userId: ownerUser.id,
                type: 'lost',
                title: 'Lost Keys',
                status: 'active',
                imageUrl: '/uploads/items/test.png',
                populate: populateMock,
            };

            mockFileStorage.saveItemImage.mockResolvedValue('/uploads/items/test.png');
            mockItemModel.create.mockResolvedValue(createdItem);

            const req = {
                user: ownerUser,
                validatedBody: {
                    type: 'lost',
                    title: 'Lost Keys',
                    description: 'Bunch of three keys with blue tag',
                    category: 'Keys',
                    location: 'Main Library',
                    eventDate: new Date('2026-11-28'),
                },
                uploadedFile: {
                    buffer: Buffer.from('img'),
                    extension: 'png',
                },
            };
            const res = createMockRes();
            const next = jest.fn();

            await createItem(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(mockFileStorage.saveItemImage).toHaveBeenCalledWith(
                req.uploadedFile.buffer,
                'png'
            );
            expect(mockItemModel.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId: ownerUser.id,
                    type: 'lost',
                    status: 'active',
                    imageUrl: '/uploads/items/test.png',
                })
            );
            expect(populateMock).toHaveBeenCalledWith('userId', 'name');
            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.body).toBeInstanceOf(ApiResponse);
            expect(res.body.data.item).toBe(createdItem);
        });

        it('deletes uploaded image if Item.create fails', async () => {
            mockFileStorage.saveItemImage.mockResolvedValue('/uploads/items/orphan.png');
            mockFileStorage.deleteItemImage.mockResolvedValue();
            mockItemModel.create.mockRejectedValue(new Error('DB write failed'));

            const req = {
                user: ownerUser,
                validatedBody: {
                    type: 'lost',
                    title: 'Lost Keys',
                    description: 'Bunch of three keys with blue tag',
                    category: 'Keys',
                    location: 'Main Library',
                    eventDate: new Date('2026-11-28'),
                },
                uploadedFile: { buffer: Buffer.from('img'), extension: 'png' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await createItem(req, res, next);

            expect(mockFileStorage.deleteItemImage).toHaveBeenCalledWith(
                '/uploads/items/orphan.png'
            );
            expect(next).toHaveBeenCalledTimes(1);
        });
    });

    describe('getItems', () => {
        it('queries non-deleted active items with escaped search, filters, and pagination', async () => {
            const chain = {
                populate: jest.fn().mockReturnThis(),
                sort: jest.fn().mockReturnThis(),
                skip: jest.fn().mockReturnThis(),
                limit: jest.fn().mockReturnThis(),
                lean: jest.fn().mockResolvedValue([{ _id: 'item1', title: 'Watch' }]),
            };
            mockItemModel.find.mockReturnValue(chain);
            mockItemModel.countDocuments.mockResolvedValue(1);

            const req = {
                validatedQuery: {
                    q: 'Watch (silver)',
                    type: 'found',
                    category: 'Jewelry & Watches',
                    location: 'Cafeteria',
                    sort: 'oldest',
                    page: 1,
                    limit: 10,
                },
            };
            const res = createMockRes();
            const next = jest.fn();

            await getItems(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(mockItemModel.find).toHaveBeenCalledWith({
                deletedAt: null,
                status: 'active',
                type: 'found',
                category: 'Jewelry & Watches',
                location: { $regex: 'Cafeteria', $options: 'i' },
                $or: [
                    { title: { $regex: 'Watch \\(silver\\)', $options: 'i' } },
                    { description: { $regex: 'Watch \\(silver\\)', $options: 'i' } },
                    { location: { $regex: 'Watch \\(silver\\)', $options: 'i' } },
                ],
            });
            expect(chain.populate).toHaveBeenCalledWith('userId', 'name');
            expect(chain.sort).toHaveBeenCalledWith({ createdAt: 1 });
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.body.data.pagination).toEqual({ page: 1, limit: 10, total: 1, pages: 1 });
        });
    });

    describe('getItemById', () => {
        it('forwards 404 when item is missing or deleted', async () => {
            mockItemModel.findOne.mockReturnValue({
                populate: jest.fn().mockReturnThis(),
                lean: jest.fn().mockResolvedValue(null),
            });

            const req = { params: { id: '507f1f77bcf86cd799439011' } };
            const res = createMockRes();
            const next = jest.fn();

            await getItemById(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(404);
        });

        it('returns 200 ApiResponse when item exists', async () => {
            const sample = { _id: '507f1f77bcf86cd799439011', title: 'Found Phone' };
            mockItemModel.findOne.mockReturnValue({
                populate: jest.fn().mockReturnThis(),
                lean: jest.fn().mockResolvedValue(sample),
            });

            const req = { params: { id: '507f1f77bcf86cd799439011' } };
            const res = createMockRes();
            const next = jest.fn();

            await getItemById(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.body.data.item).toEqual(sample);
        });
    });

    describe('updateItem', () => {
        it('forwards 403 when non-owner non-admin attempts update', async () => {
            mockItemModel.findOne.mockResolvedValue({
                _id: 'item1',
                userId: { toString: () => ownerUser.id },
                status: 'active',
            });

            const req = {
                user: otherUser,
                params: { id: '507f1f77bcf86cd799439011' },
                validatedBody: { title: 'Updated' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await updateItem(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(403);
        });

        it('forwards 409 when item is recovered', async () => {
            mockItemModel.findOne.mockResolvedValue({
                _id: 'item1',
                userId: { toString: () => ownerUser.id },
                status: 'recovered',
            });

            const req = {
                user: ownerUser,
                params: { id: '507f1f77bcf86cd799439011' },
                validatedBody: { title: 'Updated' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await updateItem(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(409);
        });

        it('updates permitted fields, replaces old image, and allows admin override', async () => {
            const itemDoc = {
                _id: 'item1',
                userId: { toString: () => ownerUser.id },
                status: 'active',
                title: 'Old Title',
                imageUrl: '/uploads/items/old.png',
                save: jest.fn().mockResolvedValue(true),
                populate: jest.fn().mockResolvedValue(true),
            };
            mockItemModel.findOne.mockResolvedValue(itemDoc);
            mockFileStorage.saveItemImage.mockResolvedValue('/uploads/items/new.png');
            mockFileStorage.deleteItemImage.mockResolvedValue();

            const req = {
                user: adminUser,
                params: { id: '507f1f77bcf86cd799439011' },
                validatedBody: { title: 'New Title' },
                uploadedFile: { buffer: Buffer.from('img'), extension: 'png' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await updateItem(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(itemDoc.title).toBe('New Title');
            expect(itemDoc.imageUrl).toBe('/uploads/items/new.png');
            expect(mockFileStorage.deleteItemImage).toHaveBeenCalledWith('/uploads/items/old.png');
            expect(res.status).toHaveBeenCalledWith(200);
        });
    });

    describe('deleteItem', () => {
        it('forwards 409 when item has pending or accepted claims', async () => {
            mockItemModel.findOne.mockResolvedValue({
                _id: 'item1',
                userId: { toString: () => ownerUser.id },
                status: 'active',
            });
            mockClaimModel.exists.mockResolvedValue({ _id: 'claim1' });

            const req = {
                user: ownerUser,
                params: { id: '507f1f77bcf86cd799439011' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await deleteItem(req, res, next);

            expect(next.mock.calls[0][0].statusCode).toBe(409);
        });

        it('soft-deletes item and removes image when no claim history exists', async () => {
            const itemDoc = {
                _id: 'item1',
                userId: { toString: () => ownerUser.id },
                status: 'active',
                imageUrl: '/uploads/items/item1.png',
                deletedAt: null,
                save: jest.fn().mockResolvedValue(true),
            };
            mockItemModel.findOne.mockResolvedValue(itemDoc);
            mockClaimModel.exists.mockResolvedValueOnce(null).mockResolvedValueOnce(null);
            mockFileStorage.deleteItemImage.mockResolvedValue();

            const req = {
                user: ownerUser,
                params: { id: '507f1f77bcf86cd799439011' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await deleteItem(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(itemDoc.deletedAt).toBeInstanceOf(Date);
            expect(itemDoc.status).toBe('closed');
            expect(mockFileStorage.deleteItemImage).toHaveBeenCalledWith(
                '/uploads/items/item1.png'
            );
            expect(res.status).toHaveBeenCalledWith(200);
        });
    });

    describe('updateItemStatus', () => {
        it.each([
            ['lost', 'active', 'recovered'],
            ['lost', 'active', 'closed'],
            ['lost', 'closed', 'active'],
            ['found', 'active', 'closed'],
            ['found', 'claimed', 'recovered'],
            ['found', 'closed', 'active'],
        ])('allows valid transition: %s %s -> %s', async (type, fromStatus, toStatus) => {
            const itemDoc = {
                _id: 'item1',
                userId: { toString: () => ownerUser.id },
                type,
                status: fromStatus,
                save: jest.fn().mockResolvedValue(true),
                populate: jest.fn().mockResolvedValue(true),
            };
            mockItemModel.findOne.mockResolvedValue(itemDoc);

            const req = {
                user: ownerUser,
                params: { id: '507f1f77bcf86cd799439011' },
                validatedBody: { status: toStatus },
            };
            const res = createMockRes();
            const next = jest.fn();

            await updateItemStatus(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(itemDoc.status).toBe(toStatus);
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it.each([
            ['lost', 'active', 'claimed'],
            ['lost', 'recovered', 'active'],
            ['lost', 'recovered', 'closed'],
            ['lost', 'closed', 'recovered'],
            ['found', 'active', 'claimed'],
            ['found', 'active', 'recovered'],
            ['found', 'claimed', 'active'],
            ['found', 'claimed', 'closed'],
            ['found', 'recovered', 'active'],
            ['found', 'recovered', 'closed'],
            ['found', 'closed', 'claimed'],
            ['found', 'closed', 'recovered'],
        ])(
            'blocks invalid transition: %s %s -> %s with 409',
            async (type, fromStatus, toStatus) => {
                mockItemModel.findOne.mockResolvedValue({
                    _id: 'item1',
                    userId: { toString: () => ownerUser.id },
                    type,
                    status: fromStatus,
                });

                const req = {
                    user: ownerUser,
                    params: { id: '507f1f77bcf86cd799439011' },
                    validatedBody: { status: toStatus },
                };
                const res = createMockRes();
                const next = jest.fn();

                await updateItemStatus(req, res, next);

                expect(next.mock.calls[0][0].statusCode).toBe(409);
            }
        );
    });
});
