import mongoose from 'mongoose';
import { ApiError } from './ApiError.js';

function isWriteConflictError(error) {
    if (!error) return false;
    if (error.code === 112) return true;
    if (
        Array.isArray(error.errorLabels) &&
        error.errorLabels.includes('TransientTransactionError')
    ) {
        return true;
    }
    return (
        typeof error.hasErrorLabel === 'function' &&
        error.hasErrorLabel('TransientTransactionError')
    );
}

/**
 * Execute an async database workflow inside a Mongoose ACID transaction.
 * Automatically commits on success, aborts on error, and ends the session.
 */
export async function runInTransaction(work, { conflictMessage } = {}) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const result = await work(session);
        await session.commitTransaction();
        return result;
    } catch (error) {
        try {
            if (typeof session.inTransaction !== 'function' || session.inTransaction()) {
                await session.abortTransaction();
            }
        } catch {
            // Preserve the originating failure rather than masking it with an abort error
        }

        if (conflictMessage && isWriteConflictError(error)) {
            throw new ApiError(409, conflictMessage);
        }

        throw error;
    } finally {
        await session.endSession();
    }
}
