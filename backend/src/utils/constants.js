export const ITEM_TYPES = ['lost', 'found'];

export const ITEM_STATUSES = ['active', 'claimed', 'recovered', 'closed'];

export const ITEM_SORT_OPTIONS = ['newest', 'oldest', 'eventDate_desc', 'eventDate_asc'];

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

export const CLAIM_STATUSES = ['pending', 'accepted', 'rejected', 'cancelled'];

export const CLAIM_ROLES = ['claimant', 'owner', 'all'];

export const USER_ROLES = ['user', 'admin'];

export const ACCOUNT_STATUSES = ['active', 'suspended'];

export const ADMIN_ITEM_MODERATION_FILTERS = ['all', 'live', 'removed'];

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 50;
export const MAX_IMAGE_SIZE_BYTES = 1 * 1024 * 1024;
export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
