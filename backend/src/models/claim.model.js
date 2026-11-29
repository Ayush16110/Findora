import mongoose from 'mongoose';
import { CLAIM_STATUSES } from '../utils/constants.js';

const claimSchema = new mongoose.Schema(
    {
        itemId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Item',
            required: [true, 'Item ID is required'],
        },
        claimantId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Claimant ID is required'],
        },
        ownerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Listing owner ID is required'],
        },
        message: {
            type: String,
            required: [true, 'Verification message is required'],
            trim: true,
            minlength: [10, 'Verification message must be at least 10 characters'],
            maxlength: [1000, 'Verification message cannot exceed 1000 characters'],
        },
        status: {
            type: String,
            enum: CLAIM_STATUSES,
            default: 'pending',
        },
        decidedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

claimSchema.index({ itemId: 1, status: 1 });
claimSchema.index({ claimantId: 1, createdAt: -1 });
claimSchema.index({ ownerId: 1, status: 1 });
claimSchema.index(
    { itemId: 1, claimantId: 1 },
    { unique: true, partialFilterExpression: { status: 'pending' } }
);

const Claim = mongoose.model('Claim', claimSchema);

export default Claim;
