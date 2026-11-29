import { DEFAULT_LIMIT, DEFAULT_PAGE, MAX_LIMIT } from './constants.js';

export function getPaginationParams(query = {}) {
    const parsedPage = Number.parseInt(query.page, 10);
    const parsedLimit = Number.parseInt(query.limit, 10);

    const page = Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : DEFAULT_PAGE;
    const rawLimit =
        Number.isInteger(parsedLimit) && parsedLimit >= 1 ? parsedLimit : DEFAULT_LIMIT;
    const limit = Math.min(rawLimit, MAX_LIMIT);
    const skip = (page - 1) * limit;

    return { page, limit, skip };
}

export function buildPaginationMeta(total, page, limit) {
    return {
        page,
        limit,
        total,
        pages: total === 0 ? 0 : Math.ceil(total / limit),
    };
}
