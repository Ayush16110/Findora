import {
    ALLOWED_IMAGE_MIME_TYPES,
    ITEM_CATEGORIES,
    MAX_IMAGE_SIZE_BYTES,
} from '../constants/itemConstants';

const MIN_EVENT_YEAR = 2000;

export const itemTitleRules = {
    required: 'Title is required',
    validate: (value) => {
        const trimmed = typeof value === 'string' ? value.trim() : '';
        if (!trimmed) return 'Title is required';
        if (trimmed.length < 3 || trimmed.length > 120) {
            return 'Title must be between 3 and 120 characters';
        }
        return true;
    },
};

export const itemDescriptionRules = {
    required: 'Description is required',
    validate: (value) => {
        const trimmed = typeof value === 'string' ? value.trim() : '';
        if (!trimmed) return 'Description is required';
        if (trimmed.length < 10 || trimmed.length > 2000) {
            return 'Description must be between 10 and 2000 characters';
        }
        return true;
    },
};

export const itemCategoryRules = {
    required: 'Category is required',
    validate: (value) => {
        if (!ITEM_CATEGORIES.includes(value)) {
            return 'Please select a valid category';
        }
        return true;
    },
};

export const itemLocationRules = {
    required: 'Location is required',
    validate: (value) => {
        const trimmed = typeof value === 'string' ? value.trim() : '';
        if (!trimmed) return 'Location is required';
        if (trimmed.length < 2 || trimmed.length > 150) {
            return 'Location must be between 2 and 150 characters';
        }
        return true;
    },
};

export const itemEventDateRules = {
    required: 'Date is required',
    validate: (value) => {
        if (!value) return 'Date is required';
        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) {
            return 'Enter a valid date';
        }
        if (parsed.getUTCFullYear() < MIN_EVENT_YEAR) {
            return `Date cannot be before ${MIN_EVENT_YEAR}`;
        }
        const tomorrowEnd = Date.now() + 24 * 60 * 60 * 1000;
        if (parsed.getTime() > tomorrowEnd) {
            return 'Date cannot be in the future';
        }
        return true;
    },
};

export function validateItemImageFile(file) {
    if (!file) return '';
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type)) {
        return 'Only JPEG, PNG, and WebP images are allowed';
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
        return 'Image size cannot exceed 1 MB';
    }
    return '';
}
