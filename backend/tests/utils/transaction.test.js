import { jest } from '@jest/globals';

const mockSession = {
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    abortTransaction: jest.fn(),
    endSession: jest.fn(),
    inTransaction: jest.fn(() => true),
};

const mockMongoose = {
    startSession: jest.fn(async () => mockSession),
};

jest.unstable_mockModule('mongoose', () => ({
    default: mockMongoose,
}));

const { runInTransaction } = await import('../../src/utils/transaction.js');
const { ApiError } = await import('../../src/utils/ApiError.js');

describe('runInTransaction', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockSession.inTransaction.mockReturnValue(true);
        mockSession.commitTransaction.mockResolvedValue();
        mockSession.abortTransaction.mockResolvedValue();
        mockSession.endSession.mockResolvedValue();
    });

    it('starts, commits, and ends the session on success', async () => {
        const result = await runInTransaction(async (session) => {
            expect(session).toBe(mockSession);
            return { ok: true };
        });

        expect(result).toEqual({ ok: true });
        expect(mockSession.startTransaction).toHaveBeenCalledTimes(1);
        expect(mockSession.commitTransaction).toHaveBeenCalledTimes(1);
        expect(mockSession.abortTransaction).not.toHaveBeenCalled();
        expect(mockSession.endSession).toHaveBeenCalledTimes(1);
    });

    it('aborts, ends session, and rethrows original error on failure', async () => {
        const failure = new Error('Write failure');

        await expect(
            runInTransaction(async () => {
                throw failure;
            })
        ).rejects.toBe(failure);

        expect(mockSession.commitTransaction).not.toHaveBeenCalled();
        expect(mockSession.abortTransaction).toHaveBeenCalledTimes(1);
        expect(mockSession.endSession).toHaveBeenCalledTimes(1);
    });

    it('preserves original error if abortTransaction fails', async () => {
        const originalError = new Error('Primary DB error');
        mockSession.abortTransaction.mockRejectedValue(new Error('Abort failed'));

        await expect(
            runInTransaction(async () => {
                throw originalError;
            })
        ).rejects.toBe(originalError);

        expect(mockSession.endSession).toHaveBeenCalledTimes(1);
    });

    it('maps MongoDB WriteConflict (code 112) to 409 ApiError when conflictMessage is provided', async () => {
        const writeConflict = Object.assign(new Error('WriteConflict'), {
            code: 112,
            errorLabels: ['TransientTransactionError'],
        });

        await expect(
            runInTransaction(
                async () => {
                    throw writeConflict;
                },
                { conflictMessage: 'Concurrent modification conflict' }
            )
        ).rejects.toMatchObject({
            name: 'ApiError',
            statusCode: 409,
            message: 'Concurrent modification conflict',
        });

        expect(mockSession.abortTransaction).toHaveBeenCalledTimes(1);
        expect(mockSession.endSession).toHaveBeenCalledTimes(1);
    });
});
