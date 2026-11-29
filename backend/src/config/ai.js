import { env } from './env.js';

export const GEMINI_API_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

export const MIN_MATCH_SCORE = 25;
export const MAX_MATCH_SCORE = 100;
export const MAX_REASON_LENGTH = 300;
export const MAX_CONTRADICTION_LENGTH = 150;
export const MAX_CONTRADICTIONS_PER_MATCH = 4;

export const ALLOWED_MATCH_ATTRIBUTES = ['category', 'title', 'description', 'location', 'date'];

export const CONFIDENCE_THRESHOLDS = {
    high: 75,
    moderate: 45,
};

export function isAiConfigured() {
    return Boolean(env.aiApiKey);
}
