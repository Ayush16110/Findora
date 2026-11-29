import { validateEnv, DEFAULT_DEV_JWT_SECRET } from '../../src/config/env.js';

describe('env configuration validation', () => {
    const strongSecret = '0123456789abcdef0123456789abcdef';

    it('provides safe defaults for development when optional vars are omitted', () => {
        const result = validateEnv({});

        expect(result).toEqual({
            port: 5000,
            nodeEnv: 'development',
            clientUrl: 'http://localhost:5173',
            mongodbUri: '',
            jwtSecret: DEFAULT_DEV_JWT_SECRET,
            jwtExpiresIn: '7d',
            cookieName: 'findora_token',
        });
    });

    it('accepts valid production configuration', () => {
        const result = validateEnv({
            NODE_ENV: 'production',
            PORT: '8080',
            CLIENT_URL: 'https://findora.campus.edu',
            MONGODB_URI: 'mongodb+srv://cluster.example.com/findora',
            JWT_SECRET: strongSecret,
            JWT_EXPIRES_IN: '12h',
        });

        expect(result.port).toBe(8080);
        expect(result.nodeEnv).toBe('production');
        expect(result.clientUrl).toBe('https://findora.campus.edu');
    });

    it('rejects missing or weak secrets and missing URL/URI in production', () => {
        expect(() =>
            validateEnv({
                NODE_ENV: 'production',
                CLIENT_URL: 'https://findora.example.com',
                JWT_SECRET: strongSecret,
            })
        ).toThrow('MONGODB_URI');

        expect(() =>
            validateEnv({
                NODE_ENV: 'production',
                MONGODB_URI: 'mongodb://localhost:27017/findora',
                CLIENT_URL: 'https://findora.example.com',
            })
        ).toThrow('JWT_SECRET');

        expect(() =>
            validateEnv({
                NODE_ENV: 'production',
                MONGODB_URI: 'mongodb://localhost:27017/findora',
                CLIENT_URL: 'https://findora.example.com',
                JWT_SECRET: 'replace-with-a-strong-secret',
            })
        ).toThrow('placeholder');

        expect(() =>
            validateEnv({
                NODE_ENV: 'production',
                MONGODB_URI: 'mongodb://localhost:27017/findora',
                CLIENT_URL: 'https://findora.example.com',
                JWT_SECRET: 'too-short',
            })
        ).toThrow('at least 32 characters');

        expect(() =>
            validateEnv({
                NODE_ENV: 'production',
                MONGODB_URI: 'mongodb://localhost:27017/findora',
                JWT_SECRET: strongSecret,
            })
        ).toThrow('CLIENT_URL');
    });

    it('rejects invalid NODE_ENV, PORT, MONGODB_URI scheme, CLIENT_URL, and JWT_EXPIRES_IN', () => {
        expect(() => validateEnv({ NODE_ENV: 'staging' })).toThrow('NODE_ENV');
        expect(() => validateEnv({ PORT: 'not-a-port' })).toThrow('PORT');
        expect(() => validateEnv({ PORT: '70000' })).toThrow('PORT');
        expect(() => validateEnv({ MONGODB_URI: 'http://localhost:27017' })).toThrow('MONGODB_URI');
        expect(() => validateEnv({ CLIENT_URL: 'ftp://findora.example.com' })).toThrow(
            'CLIENT_URL'
        );
        expect(() => validateEnv({ JWT_SECRET: '   ' })).toThrow('JWT_SECRET');
        expect(() => validateEnv({ JWT_EXPIRES_IN: 'forever' })).toThrow('JWT_EXPIRES_IN');
    });
});
