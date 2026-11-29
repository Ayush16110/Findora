import { matchingProvider } from '../adapters/ai/matching.provider.js';
import {
    ALLOWED_MATCH_ATTRIBUTES,
    CONFIDENCE_THRESHOLDS,
    MAX_CONTRADICTION_LENGTH,
    MAX_CONTRADICTIONS_PER_MATCH,
    MAX_MATCH_SCORE,
    MAX_REASON_LENGTH,
    MIN_MATCH_SCORE,
} from '../config/ai.js';
import { env } from '../config/env.js';
import Item from '../models/item.model.js';
import { ApiError } from '../utils/ApiError.js';

const CANDIDATE_SELECT_FIELDS =
    '_id type title description category location eventDate imageUrl status userId createdAt';
const ALLOWED_ATTRIBUTE_SET = new Set(ALLOWED_MATCH_ATTRIBUTES);
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function extractOwnerId(item) {
    if (!item?.userId) return '';
    if (typeof item.userId === 'object' && item.userId._id) {
        return item.userId._id.toString();
    }
    return item.userId.toString();
}

function tokenizeText(value) {
    if (typeof value !== 'string') return new Set();
    const words = value.toLowerCase().match(/[a-z0-9]{3,}/g) || [];
    return new Set(words);
}

function countIntersection(setA, setB) {
    let matches = 0;
    for (const token of setA) {
        if (setB.has(token)) {
            matches += 1;
        }
    }
    return matches;
}

function scoreCandidateHeuristic(lostItem, candidate, lostTokens, lostLocationTokens) {
    let score = 0;

    if (candidate.category === lostItem.category) {
        score += 50;
    }

    const candidateTextTokens = tokenizeText(
        `${candidate.title || ''} ${candidate.description || ''}`
    );
    score += Math.min(30, countIntersection(lostTokens, candidateTextTokens) * 6);

    const candidateLocationTokens = tokenizeText(candidate.location || '');
    score += Math.min(20, countIntersection(lostLocationTokens, candidateLocationTokens) * 10);

    if (lostItem.eventDate && candidate.eventDate) {
        const lostMs = new Date(lostItem.eventDate).getTime();
        const foundMs = new Date(candidate.eventDate).getTime();
        const diffDays = (foundMs - lostMs) / MS_PER_DAY;
        if (diffDays >= -3 && diffDays <= 30) {
            score += 15;
        }
    }

    return score;
}

export function sanitizeItemForAI(item) {
    return {
        itemId: item._id.toString(),
        type: item.type,
        title: String(item.title || '').slice(0, 120),
        description: String(item.description || '').slice(0, 1000),
        category: item.category,
        location: String(item.location || '').slice(0, 150),
        eventDate: item.eventDate ? new Date(item.eventDate).toISOString().slice(0, 10) : null,
    };
}

export function deriveConfidence(score) {
    if (score >= CONFIDENCE_THRESHOLDS.high) {
        return 'high';
    }
    if (score >= CONFIDENCE_THRESHOLDS.moderate) {
        return 'moderate';
    }
    return 'low';
}

function formatPublicCandidate(candidate) {
    return {
        _id: candidate._id.toString(),
        type: candidate.type,
        title: candidate.title,
        description: candidate.description,
        category: candidate.category,
        location: candidate.location,
        eventDate: candidate.eventDate,
        imageUrl: candidate.imageUrl || null,
        status: candidate.status,
        userId:
            candidate.userId && typeof candidate.userId === 'object'
                ? {
                      _id: candidate.userId._id?.toString?.() || candidate.userId._id,
                      name: candidate.userId.name,
                  }
                : candidate.userId,
    };
}

export async function retrieveFoundCandidates(
    lostItem,
    { candidateLimit = env.aiMatchCandidateLimit } = {}
) {
    const baseFilter = {
        _id: { $ne: lostItem._id },
        userId: { $ne: lostItem.userId },
        type: 'found',
        status: 'active',
        deletedAt: null,
    };

    const fetchWindow = Math.min(Math.max(candidateLimit * 2, candidateLimit), 40);

    const primaryPool = await Item.find({
        ...baseFilter,
        category: lostItem.category,
    })
        .select(CANDIDATE_SELECT_FIELDS)
        .populate('userId', 'name')
        .sort({ eventDate: -1, createdAt: -1 })
        .limit(fetchWindow)
        .lean();

    let combinedPool = Array.isArray(primaryPool) ? [...primaryPool] : [];

    // Controlled broadening when same-category candidates are fewer than candidateLimit
    if (combinedPool.length < candidateLimit) {
        const remainingFetch = fetchWindow - combinedPool.length;
        const secondaryPool = await Item.find({
            ...baseFilter,
            category: { $ne: lostItem.category },
        })
            .select(CANDIDATE_SELECT_FIELDS)
            .populate('userId', 'name')
            .sort({ eventDate: -1, createdAt: -1 })
            .limit(remainingFetch)
            .lean();

        if (Array.isArray(secondaryPool) && secondaryPool.length > 0) {
            combinedPool = [...combinedPool, ...secondaryPool];
        }
    }

    if (combinedPool.length === 0) {
        return [];
    }

    const lostTokens = tokenizeText(`${lostItem.title || ''} ${lostItem.description || ''}`);
    const lostLocationTokens = tokenizeText(lostItem.location || '');

    return combinedPool
        .map((candidate) => ({
            candidate,
            heuristicScore: scoreCandidateHeuristic(
                lostItem,
                candidate,
                lostTokens,
                lostLocationTokens
            ),
        }))
        .sort((a, b) => {
            if (b.heuristicScore !== a.heuristicScore) {
                return b.heuristicScore - a.heuristicScore;
            }
            return new Date(b.candidate.eventDate || 0) - new Date(a.candidate.eventDate || 0);
        })
        .slice(0, candidateLimit)
        .map((entry) => entry.candidate);
}

export function validateAndRankMatches(
    rawResult,
    eligibleCandidates,
    { resultLimit = env.aiMatchResultLimit } = {}
) {
    if (!rawResult || typeof rawResult !== 'object' || !Array.isArray(rawResult.matches)) {
        throw new ApiError(503, 'AI matching provider returned an unexpected response structure.');
    }

    const candidateMap = new Map(eligibleCandidates.map((item) => [item._id.toString(), item]));
    const bestByItemId = new Map();

    for (const entry of rawResult.matches) {
        if (!entry || typeof entry !== 'object') continue;

        const itemId = typeof entry.itemId === 'string' ? entry.itemId.trim() : '';
        if (!itemId || !candidateMap.has(itemId)) {
            continue;
        }

        if (typeof entry.score !== 'number' || !Number.isFinite(entry.score)) {
            continue;
        }
        if (entry.score < 0 || entry.score > MAX_MATCH_SCORE) {
            continue;
        }

        const score = Math.round(entry.score);
        if (score < MIN_MATCH_SCORE) {
            continue;
        }

        const reason = typeof entry.reason === 'string' ? entry.reason.trim() : '';
        if (!reason) {
            continue;
        }

        const normalizedAttributes = Array.isArray(entry.matchingAttributes)
            ? Array.from(
                  new Set(
                      entry.matchingAttributes
                          .filter((attr) => typeof attr === 'string')
                          .map((attr) => attr.trim().toLowerCase())
                          .filter((attr) => ALLOWED_ATTRIBUTE_SET.has(attr))
                  )
              )
            : [];

        const normalizedContradictions = Array.isArray(entry.contradictions)
            ? entry.contradictions
                  .filter((item) => typeof item === 'string')
                  .map((item) => item.trim())
                  .filter(Boolean)
                  .slice(0, MAX_CONTRADICTIONS_PER_MATCH)
                  .map((item) => item.slice(0, MAX_CONTRADICTION_LENGTH))
            : [];

        const sanitizedMatch = {
            itemId,
            score,
            confidence: deriveConfidence(score),
            reason: reason.slice(0, MAX_REASON_LENGTH),
            matchingAttributes: normalizedAttributes,
            contradictions: normalizedContradictions,
            item: formatPublicCandidate(candidateMap.get(itemId)),
        };

        const existing = bestByItemId.get(itemId);
        if (!existing || sanitizedMatch.score > existing.score) {
            bestByItemId.set(itemId, sanitizedMatch);
        }
    }

    return Array.from(bestByItemId.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, resultLimit);
}

export async function findMatchesForLostItem({
    lostItemId,
    userId,
    provider = matchingProvider,
    candidateLimit = env.aiMatchCandidateLimit,
    resultLimit = env.aiMatchResultLimit,
}) {
    const lostItem = await Item.findOne({ _id: lostItemId, deletedAt: null }).lean();
    if (!lostItem) {
        throw new ApiError(404, 'Lost item report not found');
    }

    if (lostItem.type !== 'lost') {
        throw new ApiError(400, 'AI matching is only available for lost item reports');
    }

    if (extractOwnerId(lostItem) !== userId) {
        throw new ApiError(403, 'You can only request matches for your own lost item report');
    }

    if (lostItem.status !== 'active') {
        throw new ApiError(409, 'AI matching is only available for active lost item reports');
    }

    const candidates = await retrieveFoundCandidates(lostItem, { candidateLimit });
    if (candidates.length === 0) {
        return {
            sourceItemId: lostItem._id.toString(),
            candidateCount: 0,
            matches: [],
        };
    }

    const sanitizedLost = sanitizeItemForAI(lostItem);
    const sanitizedCandidates = candidates.map(sanitizeItemForAI);

    const rawAiResponse = await provider.compareItems({
        lostItem: sanitizedLost,
        foundCandidates: sanitizedCandidates,
    });

    if (
        !rawAiResponse ||
        typeof rawAiResponse !== 'object' ||
        !Array.isArray(rawAiResponse.matches)
    ) {
        throw new ApiError(503, 'AI matching provider returned an unexpected response structure.');
    }

    const eligibleIdSet = new Set(candidates.map((c) => c._id.toString()));
    const returnedEligibleIds = Array.from(
        new Set(
            rawAiResponse.matches
                .map((m) => (typeof m?.itemId === 'string' ? m.itemId.trim() : ''))
                .filter((id) => eligibleIdSet.has(id))
        )
    );

    let revalidatedCandidates = [];
    if (returnedEligibleIds.length > 0) {
        revalidatedCandidates = await Item.find({
            _id: { $in: returnedEligibleIds },
            type: 'found',
            status: 'active',
            deletedAt: null,
        })
            .select(CANDIDATE_SELECT_FIELDS)
            .populate('userId', 'name')
            .lean();
    }

    const matches = validateAndRankMatches(rawAiResponse, revalidatedCandidates, {
        resultLimit,
    });

    return {
        sourceItemId: lostItem._id.toString(),
        candidateCount: candidates.length,
        matches,
    };
}
