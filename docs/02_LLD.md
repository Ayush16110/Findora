# Findora — Low-Level Design (LLD)
**Version:** 1.0 | Covers MVP component responsibilities and implementation contracts.

## 1. Backend Layering
Recommended flow:
`Route → Middleware → Controller → Service → Model/External Adapter`

- **Route:** maps HTTP method/path and middleware.
- **Middleware:** authentication, role checks, request validation, upload processing.
- **Controller:** translates HTTP request into service call and response.
- **Service:** business rules, authorization invariants where appropriate, workflows and orchestration.
- **Model:** persistence/schema/index definitions.
- **Adapter:** external provider interface (AI/image).

Controllers should remain thin. Business rules belong in services, not UI or route handlers.

## 2. Backend Modules
### Auth
- `register`: validate inputs, normalize email, check uniqueness, hash password, create user.
- `login`: compare password, issue token/cookie.
- `logout`: clear cookie/invalidate session as supported.
- `getCurrentUser`: return safe user fields.
- Never return password hash.

### Users
- `getProfile`: return current user safe profile.
- `updateProfile`: update allowed fields only.
- `getMyItems`: query items owned by current user.
- `getMyClaims`: query claims where user is claimant or owner, with access-aware projections.

### Items
- `createItem`: validate type and required fields, process optional image, create record with owner and active status.
- `getItems`: public query with validated filters and pagination.
- `getItemById`: public detail with safe owner projection.
- `updateItem`: owner/admin checks, validate editable fields, enforce lifecycle rules.
- `deleteItem`: owner/admin checks and deletion policy. Prefer soft-delete or controlled deletion when claim history exists; implementation choice must be consistent.
- `updateStatus`: owner/admin check and transition validation.

### Search
- Search only active listings by default.
- Query parameters: `q`, `type`, `category`, `location`, `status`, `page`, `limit`, `sort`.
- Validate page/limit and impose a maximum limit.
- Use MongoDB indexes and text search/regex strategy appropriate to the MVP; do not accept raw MongoDB operators from clients.

### Matching (`POST /api/v1/matches/:lostItemId`)
1. Authenticate user and apply per-user rate limiting (`matchingRateLimiter`).
2. Validate `lostItemId` ObjectId and fetch source lost report (`deletedAt: null`).
3. Verify `type === 'lost'`, `userId === req.user.id` (`403` otherwise), and `status === 'active'` (`409` otherwise).
4. Deterministically retrieve bounded active found candidates (`deletedAt: null`, excluding own listings), prioritizing same-category + keyword/location/date compatibility with bounded cross-category broadening (`AI_MATCH_CANDIDATE_LIMIT`).
5. Short-circuit cleanly (`matches: []`) when candidate pool is empty.
6. Build sanitized minimal payload (`itemId`, `type`, `title`, `description`, `category`, `location`, `eventDate`; zero emails, IDs, or secrets).
7. Call Gemini provider adapter (`matching.provider.js`) with separated `systemInstruction` (prompt-injection defense), `x-goog-api-key` header, `AbortController` timeout (`AI_REQUEST_TIMEOUT`), and strict `responseSchema`.
8. Re-check returned candidate IDs in DB (`type: 'found', status: 'active', deletedAt: null`) so concurrently claimed/closed/deleted items are excluded.
9. Validate, deduplicate, omit `< 25` noise, deterministically compute `confidence` (`high >= 75`, `moderate >= 45`, `low >= 25`), sort descending, and limit to `AI_MATCH_RESULT_LIMIT`.
10. Return stateless suggestions without mutating any listing or claim records.

### Claims
- Create only against active found items.
- Claimant cannot be listing owner.
- Duplicate pending claim per claimant/item is blocked.
- Owner may accept/reject only claims for their own found listing.
- Claimant may cancel their own pending claim.
- Acceptance should be transactionally coordinated where supported: accepted claim status and item status must not diverge. If transactions are unavailable, implement a guarded update strategy and rollback/compensation.
- On acceptance, prevent other pending claims from remaining actionable.

### Admin
- Admin middleware verifies role from server-trusted identity.
- Admin endpoints must not rely on client role flags.
- Moderation operations should retain audit-friendly timestamps and actor IDs where practical.

## 3. Frontend Components
### Pages
- Home
- BrowseItems
- ItemDetails
- Login
- Register
- ReportLost
- ReportFound
- Dashboard
- MyItems
- MyClaims
- AdminDashboard

### Reusable components
- Navbar / Footer
- ItemCard / ItemGrid
- SearchBar
- FilterControls
- Pagination
- ItemForm
- ImageUploader
- StatusBadge
- ClaimForm / ClaimReviewPanel
- MatchList / MatchCard
- Loading, Error and EmptyState
- ProtectedRoute / RoleGuard

### Frontend state
- Auth state: current user and authenticated state.
- Page-local state: forms, filters and pagination.
- API data: fetched and refreshed from server; do not assume client state is authoritative.
- Match state: loading, success, empty, provider failure.
- Claim state: pending/review/decision feedback.

## 4. Middleware
- `authenticate`: read token/session, verify, set trusted user context.
- `requireRole('admin')`: verify role.
- `validateRequest`: validate body/query/params using schema.
- `uploadImage`: enforce file type/size and upload policy.
- `errorHandler`: standardized error response; never leak stack traces in production.
- `rateLimit`: auth, AI matching and uploads as appropriate.

## 5. Validation Rules (baseline)
### User
- Name: required, trimmed, bounded length.
- Email: normalized, valid format, unique.
- Password: minimum length and reasonable complexity; never echoed.

### Item
- Type: `lost` or `found`.
- Title: required, bounded length.
- Description: required, bounded length.
- Category: enum or controlled category list.
- Location: required, bounded length; no precise GPS in MVP.
- Date: valid date, not unreasonably future-dated for lost/found event.
- Image: optional, accepted image formats and configured size limit.
- Status: server-controlled enum; client cannot set arbitrary status during creation.

### Claim
- Item ID: valid ObjectId.
- Message: required, bounded length; avoid exposing sensitive verification details publicly.
- Status: server-controlled; only owner actions can decide status.

## 6. Error Handling
Use a consistent API envelope:
```json
{ "success": true, "message": "…", "data": {} }
```
or
```json
{ "success": false, "message": "…", "errors": [] }
```
No raw stack traces or secrets in production responses.

## 7. Concurrency and Integrity
- Claim acceptance must guard against multiple claims being accepted for one found item.
- Use atomic conditional updates or transactions.
- Recheck item status at claim submission and decision time.
- Avoid trusting a match result that may be stale.
- Use unique/indexed constraints for email and suitable claim uniqueness strategy.

## 8. Suggested Code Layout
```text
backend/src/
  config/
  controllers/
  middleware/
  models/
  routes/
  services/
  validators/
  adapters/       # ai, image storage
  utils/
  app.js
  server.js

frontend/src/
  components/
  pages/
  features/
  services/api.js
  hooks/
  layouts/
  utils/
  App.jsx
  main.jsx
```

## 9. Definition of Component Completion
A module is complete when its route, validation, service rules, model interactions, success/error response, access checks and relevant tests are implemented—not merely when the frontend screen exists.
