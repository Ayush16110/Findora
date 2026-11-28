# Findora — High-Level Design (HLD)
**Version:** 1.0 | **Architecture:** Modular Monolith | **Stack:** MERN + AI-assisted matching

## 1. Architecture Summary
Findora is a client-server web application. The React client communicates with a Node.js/Express REST API. The backend is organized into feature modules but deployed as one service. MongoDB stores users, items and claims. Images are stored by an external image service. AI matching is accessed through a backend provider adapter.

## 2. Architecture Principles
- Modular monolith; no microservices for MVP.
- Backend is authoritative for validation, permissions and state transitions.
- Frontend is a presentation/client layer, not a security boundary.
- AI is advisory and cannot mutate application state directly.
- External service secrets remain on the backend.
- Keep the data model minimal: Users, Items, Claims.

## 3. Logical Components
### React Frontend
Pages, forms, item cards, filters, dashboards, protected routes, API client and UI state.

### REST API / Express
Request routing, validation, authentication, authorization, controllers, services and standardized response/error handling.

### Auth Module
Registration, login, cookie/session token handling, current user, logout and role checks.

### User Module
Profile retrieval/update and account administration support.

### Item Module
Lost/found report CRUD, ownership checks, status transitions, listing queries and image upload handling.

### Search Module
Keyword query, category/type/status/location filters, pagination and sorting.

### Matching Module
Authorization for lost report, candidate retrieval/filtering, AI prompt/request construction, provider invocation, response parsing and validation, candidate revalidation and result formatting.

### Claim Module
Claim creation, duplicate prevention, claim status transitions, owner review and item status coordination.

### Admin Module
Moderation listing, item removal and user/account management.

### Persistence
MongoDB/Mongoose models and indexes.

### Image Storage
Cloudinary or equivalent; backend validates and processes uploads, stores provider URL/metadata.

### AI Provider
An LLM API accessed through an isolated adapter. No provider-specific logic should leak into controllers or frontend.

## 4. Context Diagram
```mermaid
flowchart LR
  User[Guest / User / Admin] --> Web[React Web App]
  Web --> API[Findora REST API]
  API --> DB[(MongoDB)]
  API --> Storage[Image Storage]
  API --> AI[AI Provider]
```

## 5. Component Diagram
```mermaid
flowchart TD
  FE[React SPA] --> API[Express API]
  API --> Auth[Auth Module]
  API --> User[User Module]
  API --> Item[Item Module]
  API --> Search[Search Module]
  API --> Match[Matching Module]
  API --> Claim[Claim Module]
  API --> Admin[Admin Module]
  Auth --> DB[(MongoDB)]
  User --> DB
  Item --> DB
  Search --> DB
  Match --> DB
  Claim --> DB
  Admin --> DB
  Item --> IMG[Image Provider]
  Match --> AI[AI Provider Adapter]
```

## 6. Deployment View
- Browser: React app hosted on a static/frontend platform.
- API: Node.js/Express service on backend hosting.
- Database: MongoDB Atlas or equivalent managed MongoDB.
- Image provider: Cloudinary or equivalent.
- AI provider: external API, called only from server.
- HTTPS enabled in production.
- Environment configuration and secrets managed by deployment platform.

## 7. Data Flow
### Report creation
Client form → API → auth/validation → optional image upload → Item service → MongoDB → response.

### Search
Client query → API → query validation → database query/indexes → paginated response.

### Matching
Client requests matches for lost report → auth/ownership → retrieve report → filter candidate found items → AI adapter → parse/validate → revalidate candidate records → return suggestions.

### Claim
Client submits claim → auth → item eligibility → duplicate check → Claim service → MongoDB → listing owner reviews → status transition → item state update.

## 8. Architectural Decisions
| Decision | Choice | Reason |
|---|---|---|
| Architecture | Modular monolith | Mini-project simplicity and cohesion |
| API | REST/JSON | Familiar, testable and straightforward |
| DB | MongoDB | Flexible report data and rapid development |
| AI | LLM comparison over filtered candidates | Demonstrable AI feature without ML infrastructure |
| Image storage | External provider | Avoid storing large binary data in MongoDB |
| Collections | Users, Items, Claims | Minimum MVP data model |
| Authentication | JWT/session token in HttpOnly cookie (implementation must include CSRF strategy if cookie-based) | Avoid token exposure in JS storage |
| Matching persistence | On-demand in MVP | Avoid unnecessary match collection; results can be computed on request |
| Notifications | Dashboard state only | Dedicated notification infrastructure excluded |

## 9. Performance and Capacity Considerations
- Paginate listing endpoints; never return all listings by default.
- Index common filters and owner queries.
- Limit AI candidate count, payload length and output length.
- Avoid AI calls during item creation unless a later scope decision explicitly enables them.
- Add request rate limits to auth, upload and matching routes.
- Use image thumbnails/optimized assets where available.

## 10. Failure Handling
- MongoDB unavailable: return controlled server error; do not claim operation success.
- Image service failure: reject or allow report creation without image only if user can clearly proceed and request is configured for optional image.
- AI service failure: return a controlled matching-unavailable response; core report/search/claim features remain functional.
- Invalid AI output: discard, validate and log sanitized diagnostic information.
- Authentication failure: 401.
- Permission failure: 403.
- Missing resource: 404.

## 11. Future Growth (not MVP)
Vector/embedding matching, image similarity, maps/geospatial search, in-app chat, notifications, organization/campus scoping, analytics and mobile clients can be introduced later behind module boundaries.
