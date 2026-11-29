import mongoose from 'mongoose';
import { ITEM_CATEGORIES, ITEM_STATUSES, ITEM_TYPES } from '../utils/constants.js';

const itemSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Owner userId is required'],
        },
        type: {
            type: String,
            enum: ITEM_TYPES,
            required: [true, 'Item type is required'],
        },
        title: {
            type: String,
            required: [true, 'Title is required'],
            trim: true,
            minlength: [3, 'Title must be at least 3 characters'],
            maxlength: [120, 'Title cannot exceed 120 characters'],
        },
        description: {
            type: String,
            required: [true, 'Description is required'],
            trim: true,
            minlength: [10, 'Description must be at least 10 characters'],
            maxlength: [2000, 'Description cannot exceed 2000 characters'],
        },
        category: {
            type: String,
            enum: ITEM_CATEGORIES,
            required: [true, 'Category is required'],
        },
        location: {
            type: String,
            required: [true, 'Location is required'],
            trim: true,
            minlength: [2, 'Location must be at least 2 characters'],
            maxlength: [150, 'Location cannot exceed 150 characters'],
        },
        eventDate: {
            type: Date,
            required: [true, 'Event date is required'],
        },
        imageUrl: {
            type: String,
            default: null,
        },
        status: {
            type: String,
            enum: ITEM_STATUSES,
            default: 'active',
        },
        deletedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

itemSchema.index({ type: 1, status: 1, category: 1, eventDate: -1 });
itemSchema.index({ deletedAt: 1, status: 1, createdAt: -1 });
itemSchema.index({ category: 1, deletedAt: 1, status: 1 });
itemSchema.index({ userId: 1, createdAt: -1 });
itemSchema.index({ title: 'text', description: 'text', location: 'text' });

const Item = mongoose.model('Item', itemSchema);

export default Item;
