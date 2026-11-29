import { jest } from '@jest/globals';
import { compareItems, SYSTEM_INSTRUCTION } from '../../src/adapters/ai/matching.provider.js';
import { ApiError } from '../../src/utils/ApiError.js';

describe('matching.provider', () => {
    const baseConfig = {
        aiApiKey: 'test-secret-api-key',
        aiModel: 'gemini-3.1-flash-lite',
        aiRequestTimeout: 2000,
    };

    const samplePayload = {
        lostItem: {
            itemId: '507f1f77bcf86cd799439011',
            type: 'lost',
            title: 'Lost Black Wallet',
            description: 'Leather wallet with silver zipper',
            category: 'Wallets & Bags',
            location: 'Library',
            eventDate: '2026-11-28',
        },
        foundCandidates: [
            {
                itemId: '507f1f77bcf86cd799439022',
                type: 'found',
                title: 'Found Leather Wallet',
                description: 'Black wallet with silver zip',
                category: 'Wallets & Bags',
                location: 'Main Library',
                eventDate: '2026-11-28',
            },
        ],
    };

    it('rejects cleanly with 503 when AI_API_KEY is not configured', async () => {
        const fetchMock = jest.fn();

        await expect(
            compareItems(samplePayload, {
                fetchImpl: fetchMock,
                config: { ...baseConfig, aiApiKey: '' },
            })
        ).rejects.toMatchObject({
            statusCode: 503,
        });

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('calls Gemini API with header auth (not URL key), systemInstruction separation, and structured schema', async () => {
        const expectedMatches = {
            matches: [
                {
                    itemId: '507f1f77bcf86cd799439022',
                    score: 88,
                    confidence: 'high',
                    reason: 'Matching wallet color, zipper, and library location.',
                    matchingAttributes: ['category', 'title', 'location'],
                    contradictions: [],
                },
            ],
        };

        const fetchMock = jest.fn().mockResolvedValue({
            ok: true,
            json: async () => ({
                candidates: [
                    {
                        content: {
                            parts: [{ text: JSON.stringify(expectedMatches) }],
                        },
                    },
                ],
            }),
        });

        const result = await compareItems(samplePayload, {
            fetchImpl: fetchMock,
            config: baseConfig,
        });

        expect(result).toEqual(expectedMatches);
        expect(fetchMock).toHaveBeenCalledTimes(1);

        const [calledUrl, fetchOpts] = fetchMock.mock.calls[0];
        expect(calledUrl).not.toContain(baseConfig.aiApiKey);
        expect(fetchOpts.headers['x-goog-api-key']).toBe(baseConfig.aiApiKey);

        const parsedBody = JSON.parse(fetchOpts.body);
        expect(parsedBody.systemInstruction.parts[0].text).toBe(SYSTEM_INSTRUCTION);
        expect(parsedBody.generationConfig.responseMimeType).toBe('application/json');
        expect(parsedBody.generationConfig.responseSchema.required).toEqual(['matches']);
    });

    it('maps AbortError timeouts to 503 ApiError', async () => {
        const abortErr = Object.assign(new Error('Aborted'), { name: 'AbortError' });
        const fetchMock = jest.fn().mockRejectedValue(abortErr);

        await expect(
            compareItems(samplePayload, { fetchImpl: fetchMock, config: baseConfig })
        ).rejects.toMatchObject({
            statusCode: 503,
            message: expect.stringMatching(/timed out/i),
        });
    });

    it('maps network errors, 429 rate limits, and 401 credential failures safely to 503 without leaking secrets', async () => {
        const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

        const networkFetch = jest.fn().mockRejectedValue(new Error('ECONNREFUSED'));
        await expect(
            compareItems(samplePayload, { fetchImpl: networkFetch, config: baseConfig })
        ).rejects.toBeInstanceOf(ApiError);

        const rateLimitedFetch = jest.fn().mockResolvedValue({ ok: false, status: 429 });
        await expect(
            compareItems(samplePayload, { fetchImpl: rateLimitedFetch, config: baseConfig })
        ).rejects.toMatchObject({ statusCode: 503 });

        const authFailedFetch = jest.fn().mockResolvedValue({ ok: false, status: 401 });
        await expect(
            compareItems(samplePayload, { fetchImpl: authFailedFetch, config: baseConfig })
        ).rejects.toMatchObject({ statusCode: 503 });

        const modelNotFoundFetch = jest.fn().mockResolvedValue({
            ok: false,
            status: 404,
            json: async () => ({ error: { message: 'Model deprecated' } }),
        });
        await expect(
            compareItems(samplePayload, { fetchImpl: modelNotFoundFetch, config: baseConfig })
        ).rejects.toMatchObject({
            statusCode: 503,
            message: expect.stringMatching(/model is currently unavailable/i),
        });

        expect(consoleSpy).toHaveBeenCalledTimes(2);
        expect(JSON.stringify(consoleSpy.mock.calls)).not.toContain(baseConfig.aiApiKey);
        consoleSpy.mockRestore();
    });

    it('rejects malformed JSON and empty provider output with 503 ApiError', async () => {
        const malformedFetch = jest.fn().mockResolvedValue({
            ok: true,
            json: async () => ({
                candidates: [{ content: { parts: [{ text: '{not-valid-json' }] } }],
            }),
        });
        await expect(
            compareItems(samplePayload, { fetchImpl: malformedFetch, config: baseConfig })
        ).rejects.toMatchObject({ statusCode: 503 });

        const emptyFetch = jest.fn().mockResolvedValue({
            ok: true,
            json: async () => ({ candidates: [] }),
        });
        await expect(
            compareItems(samplePayload, { fetchImpl: emptyFetch, config: baseConfig })
        ).rejects.toMatchObject({ statusCode: 503 });
    });
});
