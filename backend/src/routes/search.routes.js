import { Router } from 'express';
import * as searchController from '../controllers/search.controller.js';
import { requireDb } from '../middleware/db.middleware.js';
import { validateQuery } from '../middleware/validate.middleware.js';
import { searchItemsQueryValidator } from '../validators/search.validator.js';

const router = Router();

router.get(
    '/',
    searchItemsQueryValidator,
    validateQuery,
    requireDb,
    searchController.searchListings
);

export default router;
