export const ITEM_TYPES = [
    { value: 'lost', label: 'Lost' },
    { value: 'found', label: 'Found' },
];

export const ITEM_STATUSES = [
    { value: 'active', label: 'Active' },
    { value: 'claimed', label: 'Claimed' },
    { value: 'recovered', label: 'Recovered' },
    { value: 'closed', label: 'Closed' },
];

export const ITEM_CATEGORIES = [
    'Electronics',
    'Documents & IDs',
    'Keys',
    'Wallets & Bags',
    'Clothing & Accessories',
    'Books & Stationery',
    'Jewelry & Watches',
    'Other',
];

export const ITEM_SORT_OPTIONS = [
    { value: 'newest', label: 'Newest First' },
    { value: 'oldest', label: 'Oldest First' },
    { value: 'eventDate_desc', label: 'Event Date (Recent)' },
    { value: 'eventDate_asc', label: 'Event Date (Oldest)' },
];

export const MAX_IMAGE_SIZE_BYTES = 1 * 1024 * 1024;
export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
