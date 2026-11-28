# Findora — Security, Accessibility and Verification Plan
**Version:** 1.0 | MVP companion specification

## 1. Security Controls
### Authentication
- Password hashing (bcrypt or a similarly appropriate secure hash).
- Token/session expiration and secure handling.
- HttpOnly cookie if cookie-based JWT is used.
- Production cookie Secure flag and appropriate SameSite policy.
- CSRF protection for state-changing cookie-authenticated requests.
- Rate limit login and registration.

### Authorization
- Backend-enforced user/admin roles.
- Ownership checks on every item mutation.
- Claimant and listing-owner checks for claim endpoints.
- Matching endpoint restricted to owner of the lost report.
- Admin role cannot be chosen by user registration.
- Suspended accounts blocked from normal operations.

### Input and API
- Validate and normalize inputs.
- Never accept arbitrary MongoDB operators or object keys.
- Restrict allowed sort/filter fields.
- Protect against injection and unsafe HTML rendering.
- CORS configured for approved frontend origins.
- Rate limits for uploads and AI matching.
- Standardized errors without stack traces in production.

### Image Upload
- Allowlist image formats.
- Enforce file size and dimensions where feasible.
- Do not trust filename or MIME metadata alone.
- Store outside application server.
- Use safe provider URLs.
- Handle provider failures.

### AI
- Provider keys stored in backend environment configuration.
- Bounded candidate set and prompt payload.
- Treat report descriptions as untrusted data, not instructions.
- Request structured output and validate schema.
- AI cannot decide claims or directly write database state.
- Recheck item status/IDs after AI response.
- Avoid sending personal/contact information to AI provider.

## 2. Privacy Requirements
- Public listing response does not include email, password hash or private claim data.
- Claim messages visible only to claimant, listing owner and administrator.
- Avoid collecting unnecessary personal information.
- Use descriptive location rather than exact GPS in MVP.
- Encourage users not to publish serial numbers, ID numbers or complete card details.
- Provide a clear policy for removal/closure of listings.

## 3. Accessibility Baseline
The MVP should follow practical WCAG 2.1 AA-oriented practices where feasible; this is a design target, not a formal conformance claim.

### Keyboard
- All interactive controls reachable via keyboard.
- Logical tab order.
- Visible focus indicator.
- No keyboard traps.
- Enter/Space activation for controls where expected.

### Forms
- Every input has a visible or programmatic label.
- Errors are associated with fields and described in text.
- Required fields are indicated in text, not color alone.
- Focus moves appropriately after form submission errors.
- Password visibility toggle has an accessible name.

### Visual
- Adequate text and control contrast.
- Status is not conveyed by color alone.
- Text can resize without clipping.
- Responsive layout supports zoom and narrow viewports.

### Images and media
- Meaningful alt text for item images when appropriate.
- Decorative images use empty alt.
- Avoid relying on images as the only source of item information.

### Dynamic feedback
- Loading, success and error messages are announced appropriately where feasible.
- Search results and match updates do not unexpectedly steal focus.
- Buttons have clear names and purposes.

## 4. Accessibility Acceptance Checklist
- [ ] Keyboard-only navigation through core workflows.
- [ ] Visible focus on interactive controls.
- [ ] Labels for inputs and buttons.
- [ ] Text-based validation messages.
- [ ] No color-only status indication.
- [ ] Contrast checked for main text and controls.
- [ ] Images have appropriate alt text.
- [ ] Mobile layout tested.
- [ ] Browser zoom tested.
- [ ] Screen-reader smoke test on forms and primary navigation (where available).

## 5. Verification/Test Plan
### Authentication
- Register valid user.
- Duplicate email.
- Invalid input.
- Login valid/invalid.
- Protected endpoint without auth.
- Suspended user access.
- Admin role not accepted during registration.

### Authorization
- User A edits User B item.
- User A deletes User B item.
- User A changes User B item status.
- User A requests matches for User B lost item.
- User A reviews User B claims.
- Non-admin accesses admin endpoint.

### Item reports
- Valid lost/found report.
- Missing required field.
- Invalid category/type/date.
- Optional image and upload failure.
- Edit and delete behavior with pending/accepted claims.
- Public listing excludes deleted/resolved items as configured.

### Search
- Keyword search.
- Category/type/status/location filter.
- Pagination and maximum page size.
- Empty results.
- Invalid query parameters.

### Matching
- Similar candidate report.
- Unrelated candidate.
- No candidates.
- AI timeout/provider outage.
- Malformed AI output.
- Stale candidate removed or resolved.
- User attempts to match another user's report.

### Claims
- Valid claim.
- Duplicate pending claim.
- Self-claim.
- Claim on inactive item.
- Claim cancellation by claimant.
- Accept/reject by listing owner.
- Unauthorized decision.
- Concurrent accept attempts.
- Other pending claims become non-actionable after acceptance.

### Admin
- Admin can moderate.
- User cannot moderate.
- Admin account provisioning is controlled.
- Account suspension blocks normal access.

## 6. Operational Readiness
- Environment variables documented in `.env.example`.
- No secrets committed to source control.
- Database indexes created.
- Frontend and backend deployment URLs configured.
- Production CORS configured.
- HTTPS enabled.
- Health endpoint may be implemented for hosting diagnostics.
- Logs avoid passwords, tokens, claim private messages and AI payloads containing sensitive data.
- README includes setup, test and deployment instructions.

## 7. Test Completion Criteria
- All critical workflows pass.
- Critical access-control failures are resolved.
- Claim/item state integrity is verified.
- AI outage does not break non-AI core functions.
- Responsive and accessibility smoke tests completed.
- No unresolved critical or high severity security issues known at MVP release.
