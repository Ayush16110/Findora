import Item from '../models/item.model.js';
import { buildPaginationMeta, getPaginationParams } from '../utils/pagination.js';
import { escapeRegex } from '../utils/regex.js';

export const SEARCH_SORT_MAP = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    eventDate_desc: { eventDate: -1, createdAt: -1 },
    eventDate_asc: { eventDate: 1, createdAt: -1 },
};

export function buildItemSearchFilter(query = {}) {
    const filter = {
        deletedAt: null,
        status: query.status || 'active',
    };

    if (query.type) {
        filter.type = query.type;
    }
    if (query.category) {
        filter.category = query.category;
    }
    if (query.location) {
        filter.location = { $regex: escapeRegex(query.location), $options: 'i' };
    }
    if (query.dateFrom || query.dateTo) {
        filter.eventDate = {};
        if (query.dateFrom) {
            filter.eventDate.$gte = query.dateFrom;
        }
        if (query.dateTo) {
            filter.eventDate.$lte = query.dateTo;
        }
    }
    if (query.q) {
        const searchRegex = { $regex: escapeRegex(query.q), $options: 'i' };
        filter.$or = [
            { title: searchRegex },
            { description: searchRegex },
            { location: searchRegex },
        ];
    }

    return filter;
}

export async function searchItems(query = {}) {
    const { page, limit, skip } = getPaginationParams(query);
    const sortKey = query.sort || 'newest';
    const filter = buildItemSearchFilter(query);

    const [items, total] = await Promise.all([
        Item.find(filter)
            .populate('userId', 'name')
            .sort(SEARCH_SORT_MAP[sortKey] || SEARCH_SORT_MAP.newest)
            .skip(skip)
            .limit(limit)
            .lean(),
        Item.countDocuments(filter),
    ]);

    return {
        items,
        pagination: buildPaginationMeta(total, page, limit),
    };
}
