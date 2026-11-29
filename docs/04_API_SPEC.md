# Findora — REST API Contract
**Version:** 1.0 | **Base path:** `/api/v1` | **Format:** JSON except image upload

## 1. API Conventions
- REST, JSON and HTTP status codes.
- Base URL in development: `http://localhost:5000/api/v1`.
- Authentication via server-managed JWT/session cookie (HttpOnly, Secure in production, appropriate SameSite); cookie-based auth must include CSRF protections for state-changing requests.
- All privileged access is enforced on backend, not frontend.
- Request validation and rate limiting are required.
- IDs are MongoDB ObjectIds.
- Public endpoints do not expose private user data.

### Response envelope
Success:
```json
{ "success": true, "message": "Success", "data": {} }
```
Failure:
```json
{ "success": false, "message": "Error message", "errors": [] }
```

## 2. Access Roles
- **Public:** guests and authenticated users.
- **Authenticated:** logged-in active user.
- **Owner:** authenticated user who owns the target resource.
- **Listing owner:** user who authored the found-item listing.
- **Admin:** user with server-verified admin role.

## 3. Auth
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register account |
| POST | `/auth/login` | Public | Login |
| POST | `/auth/logout` | Authenticated | Logout/clear session |
| GET | `/auth/me` | Authenticated | Current user |

### POST `/auth/register`
Body: `{ "name": "...", "email": "...", "password": "..." }`
- Server normalizes email and hashes password.
- Role defaults to `user`; never accept role from registration payload.
- Duplicate email: `409`.
- Success: `201`.

### POST `/auth/login`
Body: `{ "email": "...", "password": "..." }`
- Invalid credentials: `401`.
- Suspended account: reject.
- Success: `200`, cookie/session set.

### POST `/auth/logout`
- Clears/invalidate authentication session as applicable.
- Success: `200`.

### GET `/auth/me`
- Access: authenticated.
- Returns safe user fields, never password hash.

## 4. User/Profile
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/users/profile` | Authenticated | Get current profile |
| PATCH | `/users/profile` | Authenticated | Update current profile |
| GET | `/users/my-items` | Authenticated | Current user's reports |
| GET | `/users/my-claims` | Authenticated | Claims where current user is claimant or owner |

### PATCH `/users/profile`
Permitted fields only: `name`, `profileImageUrl` (if implemented). Email/password changes are out of MVP unless separately designed. Server ignores/rejects role/accountStatus fields.

### GET `/users/my-items`
Query: `type`, `status`, `page`, `limit`.

### GET `/users/my-claims`
Query: `role` (`claimant`/`owner`/`all`), `status`, `page`, `limit`.

## 5. Items
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/items` | Authenticated | Create lost or found report |
| GET | `/items` | Public | Browse/search/filter |
| GET | `/items/:id` | Public | Item detail |
| PATCH | `/items/:id` | Owner/Admin | Update report |
| DELETE | `/items/:id` | Owner/Admin | Delete/soft-delete report |
| PATCH | `/items/:id/status` | Owner/Admin | Status update |

### POST `/items`
Multipart form fields:
- `type`: `lost` or `found`
- `title`
- `description`
- `category`
- `location`
- `eventDate`
- `image`: optional file

Server sets `userId` and initial `status=active`. Clients cannot set owner or status.

### GET `/items`
Query parameters:
- `q`: keyword.
- `type`: `lost` or `found`.
- `category`: selected category.
- `location`: text filter.
- `status`: allowed statuses; public default should be active.
- `page`: positive integer, default 1.
- `limit`: default 10, maximum 50.
- `sort`: allowed values such as `newest`; no arbitrary sort fields.

Example:
`GET /items?type=found&category=Electronics&location=library&page=1&limit=10`

Response should include items and pagination metadata:
```json
{
  "success": true,
  "data": {
    "items": [],
    "pagination": { "page": 1, "limit": 10, "total": 0, "pages": 0 }
  }
}
```

### GET `/items/:id`
- Public, but response projection must not reveal sensitive fields.
- Return `404` for missing or non-public/deleted resources as appropriate.

### PATCH `/items/:id`
- Owner/Admin.
- Permitted fields: title, description, category, location, eventDate, image (subject to implementation).
- Type and owner are not changed by ordinary update.
- Status changes use the status endpoint.

### DELETE `/items/:id`
- Owner/Admin.
- Prefer soft deletion if claims/history exist.
- Prevent destructive action where it would break accepted/pending claim integrity.

### PATCH `/items/:id/status`
Body: `{ "status": "closed" }` or valid transition.
- Server validates transition and owner permission.
- Clients cannot bypass lifecycle rules.

## 6. Matching
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/matches/:lostItemId` | Lost-report owner | Compute potential found matches |

### POST `/matches/:lostItemId`
- Source lost report must exist, be `active`, be `type=lost`, not deleted, and owned by the authenticated caller (`403` for non-owners, `400` for found items or invalid ObjectId, `404` when missing, `409` when inactive).
- Candidate set: active `found` reports (`deletedAt=null`, excluding caller's own listings), prioritized by same category + keyword/location/timeline compatibility with controlled category broadening up to `AI_MATCH_CANDIDATE_LIMIT` (default `20`, max `30`).
- Short-circuits with empty matches (`candidateCount: 0, matches: []`) without calling AI if no eligible candidates exist.
- AI output is strictly **advisory**: returns structured matches (`itemId`, `score` `25..100`, server-derived `confidence`, bounded `reason`, `matchingAttributes`, `contradictions`, and public candidate `item` summary).
- Revalidates returned candidate IDs in DB post-AI to exclude claimed/closed/deleted items; discards fabricated or duplicate IDs.
- No match persistence required for MVP.
- Rate limited per authenticated user (`10` requests per `15` minutes -> `429`), with controlled `503` on provider timeout or unavailability.

Example:
```json
{
  "success": true,
  "message": "Potential matches retrieved successfully",
  "data": {
    "sourceItemId": "LOST_ITEM_ID",
    "candidateCount": 8,
    "matches": [
      {
        "itemId": "FOUND_ITEM_ID",
        "score": 87,
        "confidence": "high",
        "reason": "Matching item type, color details, and library location.",
        "matchingAttributes": ["category", "description", "location"],
        "contradictions": [],
        "item": {
          "_id": "FOUND_ITEM_ID",
          "type": "found",
          "title": "Found wallet",
          "location": "Library",
          "eventDate": "2026-11-24T00:00:00.000Z",
          "status": "active",
          "userId": { "_id": "USER_ID", "name": "Finder" }
        }
      }
    ]
  }
}
```
Score (`0..100`, results `< 25` omitted) is a heuristic similarity score (`>= 75` high, `>= 45` moderate, `>= 25` low), not a probability of ownership.

## 7. Claims
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/claims` | Authenticated | Submit claim |
| GET | `/claims/:id` | Claimant/owner/Admin | View claim |
| GET | `/claims/item/:itemId` | Listing owner/Admin | Claims for found report |
| PATCH | `/claims/:id/status` | Listing owner/Admin | Accept/reject pending claim |
| PATCH | `/claims/:id/cancel` | Claimant | Cancel own pending claim |

### POST `/claims`
Body: `{ "itemId": "…", "message": "…" }`
- Target must be active found item.
- Claimant cannot be owner.
- Duplicate pending claim is rejected (`409`).
- Status assigned as `pending`.
- OwnerId derived server-side.

### GET `/claims/:id`
- Claimant, listing owner or admin only.
- Sensitive message not publicly accessible.

### GET `/claims/item/:itemId`
- Listing owner or admin.
- Paginated pending/recent claims.

### PATCH `/claims/:id/status`
Body: `{ "status": "accepted" }` or `{ "status": "rejected" }`.
- Listing owner/admin only.
- Only pending claim may be decided.
- Acceptance requires item still active.
- Acceptance must coordinate claim and item updates atomically or through guarded updates.
- Accepted claim moves item to `claimed`; other claims must become non-actionable.

### PATCH `/claims/:id/cancel`
- Claimant may cancel own pending claim.
- Terminal claims cannot be cancelled.

## 8. Admin
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/admin/users` | Admin | List users |
| PATCH | `/admin/users/:id/status` | Admin | Suspend/restore user |
| GET | `/admin/items` | Admin | List items including moderated states |
| DELETE | `/admin/items/:id` | Admin | Remove listing |
| GET | `/admin/reports` | Admin | Review reports (only if report feature implemented) |

Admin endpoints must use server-side role verification. Admin role cannot be assigned through public API.

## 9. Status Codes
| Code | Meaning |
|---|---|
| 200 | Successful read/update |
| 201 | Created |
| 400 | Invalid request |
| 401 | Unauthenticated |
| 403 | Forbidden |
| 404 | Not found |
| 409 | Conflict/duplicate/state conflict |
| 422 | Validation failure (optional convention) |
| 429 | Rate limited |
| 500 | Internal error |
| 503 | External service unavailable |

## 10. Endpoint Access Matrix
| Function | Guest | User | Owner | Admin |
|---|---:|---:|---:|---:|
| Browse/search items | Yes | Yes | Yes | Yes |
| View public item detail | Yes | Yes | Yes | Yes |
| Register/login | Yes | — | — | — |
| Create report | No | Yes | Yes | Yes |
| Edit own report | No | — | Yes | Yes |
| Edit another user's report | No | No | No | Yes |
| View own matches | No | — | Yes | Yes (moderation access only, not routine user feature) |
| Submit claim | No | Yes | Yes | Yes (subject to admin policy) |
| View claim | No | Limited | Claimant/owner | Yes |
| Accept/reject claim | No | No | Listing owner | Yes |
| Admin moderation | No | No | No | Yes |

## 11. Endpoint Security Checklist
- [ ] Auth middleware on all protected routes.
- [ ] Ownership verification on item update/delete/status.
- [ ] Ownership verification on matching endpoint.
- [ ] Listing-owner verification on claim decision.
- [ ] Claimant verification on cancellation.
- [ ] Admin role middleware.
- [ ] Validation on params/query/body/files.
- [ ] Rate limits for auth, matching and uploads.
- [ ] CORS allowlist.
- [ ] Cookie settings and CSRF protection where cookies are used.
- [ ] No secret or stack trace leakage.
- [ ] AI result validation and candidate revalidation.
