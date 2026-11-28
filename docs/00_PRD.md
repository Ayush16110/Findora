# Findora — Product Requirements Document (PRD)
**Version:** 1.0 | **Status:** MVP baseline | **Product:** Findora

## 1. Product Summary
Findora is a web-based lost-and-found portal that helps people report lost belongings, publish found-item reports, discover relevant listings and initiate a structured recovery/claim workflow. Its MVP includes AI-assisted matching between lost reports and active found reports.

## 2. Problem
Lost-and-found information is fragmented across chats, social-media posts, notice boards and word-of-mouth. Reports are difficult to discover, descriptions vary, and there is no consistent process for a potential owner to contact the finder and verify ownership.

## 3. Product Goals
- Centralize lost and found reports.
- Make reports searchable and filterable.
- Suggest potentially related lost/found reports using AI-assisted text comparison.
- Provide a controlled claim workflow.
- Protect users and sensitive information while keeping the MVP simple.

## 4. MVP Users
- **Guest:** browse, search, filter and view public item reports.
- **Registered user:** all guest capabilities plus create/manage own reports, view matches for own lost reports, submit claims and review claims on found reports they own.
- **Administrator:** moderate listings and manage user accounts/content.

## 5. MVP Scope
### In scope
- Registration, login, logout and authenticated session.
- Profile retrieval and limited profile update.
- Lost and found report creation, editing and deletion (subject to lifecycle rules).
- Item images stored externally.
- Public item browsing, keyword search, category/type/status/location filters and pagination.
- AI-assisted matching for a user's own active lost report.
- Claim submission, review, acceptance/rejection and cancellation.
- User dashboard / own listings / claims.
- Basic administrator moderation and account status controls.
- Responsive interface, validation, errors and loading/empty states.

### Out of scope
- Real-time chat, SMS, push notifications and dedicated email notification infrastructure.
- GPS tracking, map-based geospatial search and live location.
- Mobile native applications.
- Automated image similarity or computer vision.
- Vector database, embeddings pipeline or trained model.
- Payments, rewards, analytics and reputation system.
- Multi-campus tenancy, SSO and enterprise features.
- AI chatbot.
- Complex moderation/reporting workflows beyond basic moderation.

## 6. Core User Journeys
### J1: Report a lost item
Register/login → Report Lost → enter title, description, category, location and date → optional image → submit → report appears in user's listings → user can request potential matches.

### J2: Report a found item
Register/login → Report Found → enter title, description, category, location and date → optional image → submit → found report becomes searchable.

### J3: Search
Browse → enter keyword and optional filters → view results → open item detail.

### J4: Review potential match
User opens their own active lost report → requests matches → server retrieves eligible active found candidates → AI compares descriptions/context → server validates result → user reviews suggested listings.

### J5: Claim a found item
Claimant opens active found report → submits verification message → finder/listing owner reviews claim → accepts or rejects → accepted claim moves item toward recovery and prevents further active claims.

## 7. Functional Requirements
- **FR-01 Authentication:** register, login, logout, current-user endpoint, secure password hashing, role-based access.
- **FR-02 Profile:** view/update permitted profile fields; see own listings and claims.
- **FR-03 Lost reports:** create, read, update and delete own lost reports.
- **FR-04 Found reports:** create, read, update and delete own found reports.
- **FR-05 Browse/search:** public listings, keyword search, filters, pagination and item details.
- **FR-06 AI matching:** produce candidate suggestions for an active lost report owned by the requester; results are advisory.
- **FR-07 Claims:** create claim, view authorized claims, accept/reject by listing owner, cancel own pending claim.
- **FR-08 Item lifecycle:** enforce valid statuses and transitions; resolved/closed reports are not active candidates.
- **FR-09 Dashboard:** show own items, claims and match entry points.
- **FR-10 Admin:** list/manage users and items; remove inappropriate listings and suspend/restore accounts.

## 8. Non-Functional Requirements
- **NFR-01 Performance:** typical non-AI API requests target ≤2 seconds under normal MVP conditions; exclude cold starts and provider/network variance.
- **NFR-02 AI latency:** matching target ≤10 seconds for a modest candidate set under normal provider conditions; not a hard guarantee.
- **NFR-03 Security:** hash passwords; validate all inputs; enforce authentication, authorization and ownership on the server; protect secrets.
- **NFR-04 Privacy:** never expose password hashes; avoid publishing contact details or sensitive ownership clues unnecessarily; limit AI payloads.
- **NFR-05 Reliability:** centralized error handling; graceful AI/image-service failure; no false success responses.
- **NFR-06 Usability:** clear forms, feedback, empty states and error messages; core workflows should be understandable without instruction.
- **NFR-07 Compatibility:** support recent desktop/mobile versions of Chrome, Edge and Firefox; Safari support where practical.
- **NFR-08 Responsive:** layouts usable at phone, tablet and desktop widths.
- **NFR-09 Maintainability:** modular backend and reusable frontend components; consistent API and naming conventions.
- **NFR-10 Data integrity:** enforce valid references, lifecycle transitions and claim uniqueness rules.
- **NFR-11 AI quality:** suggestions are explainable at a basic level and clearly labeled as possible matches, not ownership probabilities.
- **NFR-12 Accessibility:** keyboard-operable controls, labels, visible focus, adequate contrast, meaningful alt text and non-color-only status cues.
- **NFR-13 Extensibility:** separate AI provider adapter and modular feature boundaries.
- **NFR-14 File safety:** limit image formats/size and use external image storage; do not trust client-provided file metadata.

## 9. MVP Acceptance Criteria
- Users can register, log in and log out.
- Guest users can browse, search and view listings.
- Authenticated users can create lost/found reports with optional images.
- Owners can edit/delete eligible reports; other users cannot.
- Search and filters work and pagination is present.
- AI matching works for an eligible report and handles provider failure.
- Users can submit claims; owners can accept/reject; unauthorized actions are blocked.
- Item/claim states remain consistent.
- Admin moderation endpoints are protected.
- Core flows are manually/API-tested.
- App is demonstrable on desktop and mobile-sized viewports.

## 10. Assumptions and Decisions
- Item location is a user-entered descriptive location (not live GPS).
- The initial matching method is an LLM-assisted comparison over a small pre-filtered candidate set; no vector database or image recognition in MVP.
- Claims are initiated against found-item reports. A lost-item owner may use AI matches to discover a found report, then submit a claim against that found report.
- Admin creation is not exposed through public registration; admin role is provisioned securely.
- No in-app direct messaging in MVP; claim verification message is a structured one-time/request message field.
- The application uses a modular monolith and REST API.

## 11. Risks
- AI may produce false positives or miss matches; treat results as advisory.
- External AI or image storage outages; provide graceful errors and allow core reporting/search to remain usable.
- Public reports may expose sensitive clues; avoid full contact details and encourage claim verification.
- Duplicate or spam reports; basic validation and admin moderation are included.

## 12. Release Definition
MVP release is complete when acceptance criteria are met, core tests pass, deployment is available or locally demonstrable, and README/setup instructions are prepared.
