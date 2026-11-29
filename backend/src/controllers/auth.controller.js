import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const BCRYPT_SALT_ROUNDS = 10;
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const BASE_COOKIE_OPTIONS = {
    httpOnly: true,
    sameSite: env.cookieSameSite,
    secure: env.nodeEnv === 'production' || env.cookieSameSite === 'none',
    path: '/',
};

const COOKIE_OPTIONS = {
    ...BASE_COOKIE_OPTIONS,
    maxAge: SESSION_MAX_AGE_MS,
};

function signSessionToken(user) {
    return jwt.sign(
        {
            sub: user._id.toString(),
            role: user.role,
        },
        env.jwtSecret,
        { expiresIn: env.jwtExpiresIn }
    );
}

export const register = asyncHandler(async (req, res) => {
    const { name, email, password } = req.validatedBody || {};
    if (!name || !email || !password) {
        throw new ApiError(400, 'Name, email, and password are required');
    }

    const existingUser = await User.findOne({ email }).lean();
    if (existingUser) {
        throw new ApiError(409, 'An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    const user = await User.create({
        name,
        email,
        passwordHash,
        role: 'user',
        accountStatus: 'active',
    }).catch((err) => {
        if (err.code === 11000) {
            throw new ApiError(409, 'An account with this email already exists');
        }
        throw err;
    });

    const token = signSessionToken(user);
    res.cookie(env.cookieName, token, COOKIE_OPTIONS);

    return res
        .status(201)
        .json(
            new ApiResponse(201, { user: user.toSafeObject() }, 'Account registered successfully')
        );
});

export const login = asyncHandler(async (req, res) => {
    const { email, password } = req.validatedBody || {};
    if (!email || !password) {
        throw new ApiError(400, 'Email and password are required');
    }

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
        throw new ApiError(401, 'Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
        throw new ApiError(401, 'Invalid email or password');
    }

    if (user.accountStatus === 'suspended') {
        throw new ApiError(403, 'Account is suspended');
    }

    const token = signSessionToken(user);
    res.cookie(env.cookieName, token, COOKIE_OPTIONS);

    return res
        .status(200)
        .json(new ApiResponse(200, { user: user.toSafeObject() }, 'Logged in successfully'));
});

export const logout = asyncHandler(async (req, res) => {
    res.clearCookie(env.cookieName, BASE_COOKIE_OPTIONS);

    return res.status(200).json(new ApiResponse(200, {}, 'Logged out successfully'));
});

export const getMe = asyncHandler(async (req, res) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    return res.status(200).json(new ApiResponse(200, { user: req.user }, 'Current user fetched'));
});
