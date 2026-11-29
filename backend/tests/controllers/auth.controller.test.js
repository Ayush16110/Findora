import { jest } from '@jest/globals';

const mockBcrypt = {
    hash: jest.fn(),
    compare: jest.fn(),
};

const mockJwt = {
    sign: jest.fn(),
};

const mockUserModel = {
    findOne: jest.fn(),
    create: jest.fn(),
};

jest.unstable_mockModule('bcrypt', () => ({
    default: mockBcrypt,
}));

jest.unstable_mockModule('jsonwebtoken', () => ({
    default: mockJwt,
}));

jest.unstable_mockModule('../../src/models/user.model.js', () => ({
    default: mockUserModel,
}));

const { register, login, logout, getMe } = await import('../../src/controllers/auth.controller.js');
const { ApiError } = await import('../../src/utils/ApiError.js');
const { ApiResponse } = await import('../../src/utils/ApiResponse.js');
const { env } = await import('../../src/config/env.js');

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
        cookie: jest.fn(),
        clearCookie: jest.fn(),
    };
    return res;
}

describe('auth.controller', () => {
    describe('register', () => {
        it('forwards 400 ApiError when validatedBody is missing required fields', async () => {
            const req = { validatedBody: {} };
            const res = createMockRes();
            const next = jest.fn();

            await register(req, res, next);

            expect(next).toHaveBeenCalledTimes(1);
            const err = next.mock.calls[0][0];
            expect(err).toBeInstanceOf(ApiError);
            expect(err.statusCode).toBe(400);
            expect(err.message).toBe('Name, email, and password are required');
        });

        it('forwards 409 ApiError when email already exists', async () => {
            mockUserModel.findOne.mockReturnValue({
                lean: jest.fn().mockResolvedValue({ _id: 'existing-id' }),
            });

            const req = {
                validatedBody: {
                    name: 'Ayush',
                    email: 'ayush@example.com',
                    password: 'Password1',
                },
            };
            const res = createMockRes();
            const next = jest.fn();

            await register(req, res, next);

            expect(mockUserModel.findOne).toHaveBeenCalledWith({ email: 'ayush@example.com' });
            expect(mockBcrypt.hash).not.toHaveBeenCalled();
            expect(next).toHaveBeenCalledTimes(1);
            const err = next.mock.calls[0][0];
            expect(err).toBeInstanceOf(ApiError);
            expect(err.statusCode).toBe(409);
            expect(err.message).toBe('An account with this email already exists');
        });

        it('forwards 409 ApiError on MongoDB duplicate key error (11000)', async () => {
            mockUserModel.findOne.mockReturnValue({
                lean: jest.fn().mockResolvedValue(null),
            });
            mockBcrypt.hash.mockResolvedValue('hashed-pw');
            mockUserModel.create.mockRejectedValue({ code: 11000 });

            const req = {
                validatedBody: {
                    name: 'Ayush',
                    email: 'ayush@example.com',
                    password: 'Password1',
                },
            };
            const res = createMockRes();
            const next = jest.fn();

            await register(req, res, next);

            expect(next).toHaveBeenCalledTimes(1);
            const err = next.mock.calls[0][0];
            expect(err).toBeInstanceOf(ApiError);
            expect(err.statusCode).toBe(409);
        });

        it('hashes password, creates user, sets HttpOnly cookie, and returns 201 ApiResponse', async () => {
            const safeUser = {
                id: '507f1f77bcf86cd799439011',
                name: 'Ayush',
                email: 'ayush@example.com',
                role: 'user',
                accountStatus: 'active',
            };
            const createdUser = {
                _id: { toString: () => '507f1f77bcf86cd799439011' },
                role: 'user',
                toSafeObject: jest.fn().mockReturnValue(safeUser),
            };

            mockUserModel.findOne.mockReturnValue({
                lean: jest.fn().mockResolvedValue(null),
            });
            mockBcrypt.hash.mockResolvedValue('hashed-pw');
            mockUserModel.create.mockResolvedValue(createdUser);
            mockJwt.sign.mockReturnValue('signed-jwt-token');

            const req = {
                validatedBody: {
                    name: 'Ayush',
                    email: 'ayush@example.com',
                    password: 'Password1',
                },
            };
            const res = createMockRes();
            const next = jest.fn();

            await register(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(mockBcrypt.hash).toHaveBeenCalledWith('Password1', 10);
            expect(mockUserModel.create).toHaveBeenCalledWith({
                name: 'Ayush',
                email: 'ayush@example.com',
                passwordHash: 'hashed-pw',
                role: 'user',
                accountStatus: 'active',
            });
            expect(mockJwt.sign).toHaveBeenCalledWith(
                { sub: '507f1f77bcf86cd799439011', role: 'user' },
                env.jwtSecret,
                { expiresIn: env.jwtExpiresIn }
            );
            expect(res.cookie).toHaveBeenCalledWith(
                env.cookieName,
                'signed-jwt-token',
                expect.objectContaining({
                    httpOnly: true,
                    sameSite: 'lax',
                })
            );
            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.body).toBeInstanceOf(ApiResponse);
            expect(res.body.data).toEqual({ user: safeUser });
        });
    });

    describe('login', () => {
        it('forwards 400 ApiError when email or password is missing', async () => {
            const req = { validatedBody: {} };
            const res = createMockRes();
            const next = jest.fn();

            await login(req, res, next);

            expect(next).toHaveBeenCalledTimes(1);
            const err = next.mock.calls[0][0];
            expect(err).toBeInstanceOf(ApiError);
            expect(err.statusCode).toBe(400);
        });

        it('forwards 401 ApiError when user is not found', async () => {
            mockUserModel.findOne.mockReturnValue({
                select: jest.fn().mockResolvedValue(null),
            });

            const req = {
                validatedBody: { email: 'missing@example.com', password: 'Password1' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await login(req, res, next);

            expect(next).toHaveBeenCalledTimes(1);
            const err = next.mock.calls[0][0];
            expect(err).toBeInstanceOf(ApiError);
            expect(err.statusCode).toBe(401);
            expect(err.message).toBe('Invalid email or password');
        });

        it('forwards 401 ApiError when password does not match', async () => {
            mockUserModel.findOne.mockReturnValue({
                select: jest.fn().mockResolvedValue({
                    passwordHash: 'stored-hash',
                    accountStatus: 'active',
                }),
            });
            mockBcrypt.compare.mockResolvedValue(false);

            const req = {
                validatedBody: { email: 'ayush@example.com', password: 'WrongPassword1' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await login(req, res, next);

            expect(mockBcrypt.compare).toHaveBeenCalledWith('WrongPassword1', 'stored-hash');
            expect(next).toHaveBeenCalledTimes(1);
            const err = next.mock.calls[0][0];
            expect(err).toBeInstanceOf(ApiError);
            expect(err.statusCode).toBe(401);
        });

        it('forwards 403 ApiError when account is suspended', async () => {
            mockUserModel.findOne.mockReturnValue({
                select: jest.fn().mockResolvedValue({
                    passwordHash: 'stored-hash',
                    accountStatus: 'suspended',
                }),
            });
            mockBcrypt.compare.mockResolvedValue(true);

            const req = {
                validatedBody: { email: 'ayush@example.com', password: 'Password1' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await login(req, res, next);

            expect(next).toHaveBeenCalledTimes(1);
            const err = next.mock.calls[0][0];
            expect(err).toBeInstanceOf(ApiError);
            expect(err.statusCode).toBe(403);
            expect(err.message).toBe('Account is suspended');
        });

        it('sets HttpOnly cookie and returns 200 ApiResponse on valid login', async () => {
            const safeUser = {
                id: '507f1f77bcf86cd799439011',
                name: 'Ayush',
                email: 'ayush@example.com',
                role: 'user',
                accountStatus: 'active',
            };
            const foundUser = {
                _id: { toString: () => '507f1f77bcf86cd799439011' },
                role: 'user',
                passwordHash: 'stored-hash',
                accountStatus: 'active',
                toSafeObject: jest.fn().mockReturnValue(safeUser),
            };

            mockUserModel.findOne.mockReturnValue({
                select: jest.fn().mockResolvedValue(foundUser),
            });
            mockBcrypt.compare.mockResolvedValue(true);
            mockJwt.sign.mockReturnValue('login-jwt-token');

            const req = {
                validatedBody: { email: 'ayush@example.com', password: 'Password1' },
            };
            const res = createMockRes();
            const next = jest.fn();

            await login(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(res.cookie).toHaveBeenCalledWith(
                env.cookieName,
                'login-jwt-token',
                expect.objectContaining({
                    httpOnly: true,
                    sameSite: 'lax',
                })
            );
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.body).toBeInstanceOf(ApiResponse);
            expect(res.body.data).toEqual({ user: safeUser });
        });
    });

    describe('logout', () => {
        it('clears session cookie and returns 200 ApiResponse', async () => {
            const req = {};
            const res = createMockRes();
            const next = jest.fn();

            await logout(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(res.clearCookie).toHaveBeenCalledWith(
                env.cookieName,
                expect.objectContaining({
                    httpOnly: true,
                    sameSite: 'lax',
                })
            );
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.body).toBeInstanceOf(ApiResponse);
            expect(res.body.message).toBe('Logged out successfully');
        });
    });

    describe('getMe', () => {
        it('forwards 401 ApiError when req.user is missing', async () => {
            const req = {};
            const res = createMockRes();
            const next = jest.fn();

            await getMe(req, res, next);

            expect(next).toHaveBeenCalledTimes(1);
            const err = next.mock.calls[0][0];
            expect(err).toBeInstanceOf(ApiError);
            expect(err.statusCode).toBe(401);
        });

        it('returns 200 ApiResponse with req.user', async () => {
            const user = { id: '507f1f77bcf86cd799439011', name: 'Ayush', role: 'user' };
            const req = { user };
            const res = createMockRes();
            const next = jest.fn();

            await getMe(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.body).toBeInstanceOf(ApiResponse);
            expect(res.body.data).toEqual({ user });
        });
    });
});
