# Findora — Data Modeling and Lifecycle Specification
**Version:** 1.0 | MVP collections: Users, Items, Claims

## 1. Modeling Principles
- MongoDB ObjectId references.
- Keep public projections separate from sensitive user data.
- Server assigns ownership, roles and status.
- Use timestamps.
- Index common query patterns.
- AI match results are computed on-demand in MVP and are not a source of truth.

## 2. User
### Fields
| Field | Type | Rule |
|---|---|---|
| `_id` | ObjectId | MongoDB ID |
| `name` | String | Required, trimmed |
| `email` | String | Required, normalized, unique |
| `passwordHash` | String | Required, never exposed |
| `role` | String | `user` or `admin`; server-assigned |
| `profileImageUrl` | String | Optional |
| `accountStatus` | String | `active` or `suspended` |
| `createdAt` | Date | Timestamp |
| `updatedAt` | Date | Timestamp |

### Indexes
- Unique index on normalized `email`.

## 3. Item
### Fields
| Field | Type | Rule |
|---|---|---|
| `_id` | ObjectId | MongoDB ID |
| `userId` | ObjectId | Owner/finder/author reference |
| `type` | String | `lost` or `found` |
| `title` | String | Required |
| `description` | String | Required |
| `category` | String | Required controlled value |
| `location` | String | Required text location |
| `eventDate` | Date | Date lost/found |
| `imageUrl` | String | Optional |
| `status` | String | Server-managed lifecycle enum |
| `deletedAt` | Date/null | Optional soft-delete marker |
| `createdAt` | Date | Timestamp |
| `updatedAt` | Date | Timestamp |

### Item statuses
- `active`: report available for discovery.
- `claimed`: accepted claim/recovery process initiated for a found report.
- `recovered`: recovery confirmed.
- `closed`: report no longer active for other reason.

### Type-specific interpretation
- Lost report: active until owner confirms recovered or closes it.
- Found report: active until claim acceptance, recovered confirmation or closure.
- Claim acceptance is not necessarily proof of handover; `recovered` is the final confirmation.

### Suggested indexes
- `{ type: 1, status: 1, category: 1, eventDate: -1 }`
- `{ userId: 1, createdAt: -1 }`
- Text index on title/description if supported and selected.
- Location/category indexes as query workload requires.

## 4. Claim
### Fields
| Field | Type | Rule |
|---|---|---|
| `_id` | ObjectId | MongoDB ID |
| `itemId` | ObjectId | Found item reference |
| `claimantId` | ObjectId | Claiming user |
| `ownerId` | ObjectId | Listing owner snapshot/reference |
| `message` | String | Required claim/verification text |
| `status` | String | `pending`, `accepted`, `rejected`, `cancelled` |
| `decidedAt` | Date/null | Optional |
| `createdAt` | Date | Timestamp |
| `updatedAt` | Date | Timestamp |

### Suggested indexes
- `{ itemId: 1, status: 1 }`
- `{ claimantId: 1, createdAt: -1 }`
- `{ ownerId: 1, status: 1 }`
- Consider a unique/partial index to prevent multiple pending claims by same claimant for same item; application logic must also handle it.

## 5. Relationships
- User 1—many Items (`Item.userId`).
- User 1—many Claims as claimant (`Claim.claimantId`).
- User 1—many Claims as listing owner (`Claim.ownerId`).
- Item 1—many Claims (`Claim.itemId`).

## 6. ER Diagram
```mermaid
erDiagram
  USER ||--o{ ITEM : authors
  USER ||--o{ CLAIM : claimant
  USER ||--o{ CLAIM : owner
  ITEM ||--o{ CLAIM : receives

  USER {
    ObjectId id
    string name
    string email
    string passwordHash
    string role
    string accountStatus
  }
  ITEM {
    ObjectId id
    ObjectId userId
    string type
    string title
    string description
    string category
    string location
    date eventDate
    string imageUrl
    string status
  }
  CLAIM {
    ObjectId id
    ObjectId itemId
    ObjectId claimantId
    ObjectId ownerId
    string message
    string status
  }
```

## 7. Claim Rules
- Only authenticated active users may claim.
- Target item must be `type=found`, `status=active`, not deleted.
- Claimant must not equal item owner.
- Claimant must not have an existing pending claim for the same item.
- Listing owner is the only normal user permitted to accept/reject.
- Claimant can cancel their own pending claim.
- Claim acceptance must be guarded against concurrent acceptance.
- If accepted, item status changes to `claimed`; other pending claims become non-actionable (reject/cancel according to policy).
- After handover is confirmed, listing owner or permitted workflow participant can mark item `recovered`, according to final implementation rules.
- AI matching never creates or accepts a claim.

## 8. Item State Transitions
### Lost
- `active → recovered`
- `active → closed`
- `closed → active` (owner reopens, if implemented)
- Recovered is terminal in MVP.

### Found
- `active → claimed` (accepted claim)
- `active → closed`
- `claimed → recovered`
- `closed → active` (owner reopens, if implemented)
- Recovered is terminal in MVP.

## 9. Claim State Transitions
- `pending → accepted`
- `pending → rejected`
- `pending → cancelled`
- Terminal states are not editable except through an explicitly designed administrative correction process.

## 10. Soft Deletion and Retention
Prefer soft deletion for item reports with claim history so referential integrity and moderation context remain available. Public queries must exclude deleted records. The implementation may use hard deletion only for records without dependencies and only if explicitly justified. This is an MVP design decision to finalize during implementation.

## 11. Privacy
- Never return `passwordHash`.
- Public item responses should include only safe owner fields, if any.
- Avoid public contact details.
- Item descriptions should not encourage users to reveal sensitive serial numbers, identity numbers or full card details.
- Claim messages should be visible only to claimant, listing owner and authorized admin.
