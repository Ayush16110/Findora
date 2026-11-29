import dotenv from 'dotenv';

dotenv.config();

export const DEFAULT_DEV_JWT_SECRET = 'dev-insecure-secret-change-in-production';
export const MIN_PRODUCTION_JWT_SECRET_LENGTH = 32;

const KNOWN_PLACEHOLDER_SECRETS = new Set([
    DEFAULT_DEV_JWT_SECRET,
    'replace-with-a-strong-secret',
    'changeme',
    'secret',
]);
const ALLOWED_NODE_ENVS = new Set(['development', 'test', 'production']);
const ALLOWED_COOKIE_SAME_SITE = new Set(['lax', 'strict', 'none']);
const MIN_PORT = 1;
const MAX_PORT = 65535;
const DURATION_REGEX = /^\d+(ms|s|m|h|d|w|y)?$/i;

function parsePort(rawPort) {
    if (rawPort === undefined || rawPort === '') {
        return 5000;
    }

    const parsed = Number(rawPort);
    if (!Number.isInteger(parsed) || parsed < MIN_PORT || parsed > MAX_PORT) {
        throw new Error(
            `Invalid PORT environment variable: expected integer between ${MIN_PORT} and ${MAX_PORT}`
        );
    }
    return parsed;
}

function parseClientOrigins(rawUrl, nodeEnv) {
    const rawList = rawUrl === undefined ? '' : String(rawUrl).trim();
    if (!rawList) {
        if (nodeEnv === 'production') {
            throw new Error('Missing required environment variable: CLIENT_URL');
        }
        return ['http://localhost:5173'];
    }

    const entries = rawList
        .split(',')
        .map((entry) => entry.trim())
        .filter(Boolean);

    if (entries.length === 0) {
        throw new Error('Invalid CLIENT_URL environment variable: cannot be empty');
    }

    return entries.map((entry) => {
        let parsed;
        try {
            parsed = new URL(entry);
        } catch {
            throw new Error(
                'Invalid CLIENT_URL environment variable: must be a valid http/https URL'
            );
        }

        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            throw new Error(
                'Invalid CLIENT_URL environment variable: protocol must be http or https'
            );
        }

        return parsed.origin;
    });
}

function parseMongoUri(rawUri, nodeEnv) {
    const value = rawUri === undefined ? '' : String(rawUri).trim();
    if (!value) {
        if (nodeEnv === 'production') {
            throw new Error('Missing required environment variable: MONGODB_URI');
        }
        return '';
    }

    if (!value.startsWith('mongodb://') && !value.startsWith('mongodb+srv://')) {
        throw new Error(
            'Invalid MONGODB_URI environment variable: must start with mongodb:// or mongodb+srv://'
        );
    }

    return value;
}

function parseJwtSecret(rawSecret, nodeEnv) {
    const hasProvided = rawSecret !== undefined;
    const trimmed = hasProvided ? String(rawSecret).trim() : '';

    if (hasProvided && !trimmed) {
        throw new Error('Invalid JWT_SECRET environment variable: cannot be empty');
    }

    if (nodeEnv === 'production') {
        if (!trimmed) {
            throw new Error('Missing required environment variable: JWT_SECRET');
        }
        if (KNOWN_PLACEHOLDER_SECRETS.has(trimmed.toLowerCase())) {
            throw new Error(
                'Insecure JWT_SECRET in production: placeholder or development secret is not allowed'
            );
        }
        if (trimmed.length < MIN_PRODUCTION_JWT_SECRET_LENGTH) {
            throw new Error(
                `Weak JWT_SECRET in production: must be at least ${MIN_PRODUCTION_JWT_SECRET_LENGTH} characters`
            );
        }
        return trimmed;
    }

    return trimmed || DEFAULT_DEV_JWT_SECRET;
}

function parseJwtExpiresIn(rawExpires) {
    if (rawExpires === undefined || rawExpires === '') {
        return '7d';
    }

    const value = String(rawExpires).trim();
    if (!DURATION_REGEX.test(value)) {
        throw new Error(
            'Invalid JWT_EXPIRES_IN environment variable: expected a duration like 7d, 24h, or 3600'
        );
    }

    return value;
}

function parseCookieSameSite(rawSameSite, nodeEnv) {
    if (rawSameSite === undefined || String(rawSameSite).trim() === '') {
        return nodeEnv === 'production' ? 'none' : 'lax';
    }

    const normalized = String(rawSameSite).trim().toLowerCase();
    if (!ALLOWED_COOKIE_SAME_SITE.has(normalized)) {
        throw new Error(
            `Invalid COOKIE_SAME_SITE environment variable "${rawSameSite}": must be lax, strict, or none`
        );
    }

    return normalized;
}

export function validateEnv(rawEnv = process.env) {
    const nodeEnv = rawEnv.NODE_ENV ? String(rawEnv.NODE_ENV).trim() : 'development';
    if (!ALLOWED_NODE_ENVS.has(nodeEnv)) {
        throw new Error(
            `Invalid NODE_ENV environment variable "${nodeEnv}": must be development, test, or production`
        );
    }

    const corsOrigins = parseClientOrigins(rawEnv.CLIENT_URL, nodeEnv);

    return {
        port: parsePort(rawEnv.PORT),
        nodeEnv,
        clientUrl: corsOrigins[0],
        corsOrigins,
        mongodbUri: parseMongoUri(rawEnv.MONGODB_URI, nodeEnv),
        jwtSecret: parseJwtSecret(rawEnv.JWT_SECRET, nodeEnv),
        jwtExpiresIn: parseJwtExpiresIn(rawEnv.JWT_EXPIRES_IN),
        cookieName: 'findora_token',
        cookieSameSite: parseCookieSameSite(rawEnv.COOKIE_SAME_SITE, nodeEnv),
    };
}

export const env = validateEnv(process.env);
