# CareFlow — Project Explanation & Submission Document

> Ready to copy directly into a Google Doc for final submission.

---

## 1. Understanding of the Business Challenges

As a healthcare and diagnostic center grows from a single clinic to multiple branches serving thousands of patients per month, manual workflows (phone calls, spreadsheets, paper records) break down in predictable ways:

1. **Scheduling failures & double-booking:** Patients cannot reliably see doctor availability, travel unnecessarily, or collide on the same appointment slot.
2. **Opaque waiting rooms:** Reception desks are overwhelmed by patients asking for their serial number, patients ahead, and expected wait times.
3. **Delayed emergency communication:** Doctor cancellations are not propagated quickly to affected patients.
4. **Disconnected diagnostics:** Lab staff struggle to track sample stages and approvals; patients must call or revisit the center to know if reports are ready.
5. **Concurrent edits & lack of accountability:** Simultaneous updates silently overwrite records with no trail of who changed what or why.
6. **Financial friction:** Partial payments, balances, and refunds require manual reconciliation.
7. **Fragmented multi-branch identity:** Patients visiting a second branch are often forced to register again.
8. **Limited operational visibility:** Leadership lacks live branch-wise metrics on appointments, lab backlogs, and revenue.

---

## 2. Problems Identified & Prioritized

Rather than building many shallow CRUD screens, I prioritized **reliability, data integrity, and cross-department coordination** across six core areas:

| Priority | Problem                                         | Solution                                                                                          |
| -------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **P0**   | Double-booking under concurrent requests        | Atomic PostgreSQL slot claim + `@unique` constraint on `Appointment.slotId`                       |
| **P0**   | Waiting-room uncertainty                        | Real-time **Server-Sent Events (SSE)** queue board with live serial, patients ahead & ETA         |
| **P0**   | Uncontrolled record overwrites & no audit trail | Optimistic locking (`version`) returning `409 VERSION_CONFLICT` + immutable `AuditLog`            |
| **P1**   | Unapproved/untracked lab reports                | Strict 5-stage state machine + RBAC segregation of duties (`PUBLISHED` requires `DOCTOR`/`ADMIN`) |
| **P1**   | Partial failures across booking & billing       | Single-transaction creation of Appointment + QueueEntry + Invoice + AuditLog + Notification       |
| **P1**   | Multi-branch patient duplication & visibility   | Unified `Patient` profile (`patientCode`, unique `phone`) + Admin branch analytics dashboard      |

---

## 3. Proposed Solution & Reasoning

**CareFlow** is a full-stack TypeScript monorepo connecting patients, receptionists, doctors, lab technicians, and administrators over a single PostgreSQL source of truth:

- **Unified Identity & RBAC:** One `Patient` profile works across all branches (`DHN`, `UTR`, `BNI`). Walk-in patients created by phone are automatically linked when they register online. Server-side JWT middleware enforces `ADMIN`, `RECEPTIONIST`, `DOCTOR`, `LAB_TECH`, and `PATIENT` permissions.
- **Transactional Appointment Booking:** `POST /api/appointments` atomically claims the `TimeSlot` (`status = 'AVAILABLE'`), creates the `Appointment`, assigns the next `QueueEntry` serial, generates the `Invoice` using the server-side doctor fee (never trusting client prices), writes an `AuditLog`, and dispatches an `IN_APP` notification.
- **Real-Time Queue (SSE):** `GET /api/queue/stream` pushes live snapshots whenever bookings, cancellations, or status updates occur—eliminating manual refresh and polling overhead.
- **Diagnostic Governance:** `LabOrder` follows `ORDERED → SAMPLE_COLLECTED → PROCESSING → PENDING_APPROVAL → PUBLISHED`. Invalid jumps return `400 INVALID_STATE_TRANSITION`. Only `DOCTOR` or `ADMIN` can approve and publish (`403 APPROVAL_REQUIRED` for `LAB_TECH`). Publishing automatically notifies the patient.
- **Atomic Billing:** `POST /api/billing/invoices/:id/payments` handles partial payments, full settlement, and refunds inside a transaction with overpayment checks and optimistic locking.

---

## 4. Key Technical & Architectural Decisions

| Decision                                                                                    | Benefit                                                                                       | Trade-off / Limitation                                                                 |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **Bun + Turborepo Monorepo** (`apps/web`, `apps/api`, `packages/shared`, `packages/config`) | Shared Zod schemas & strict TypeScript configs eliminate API/UI contract drift                | Slightly more initial setup than a single repo                                         |
| **PostgreSQL + Prisma ORM**                                                                 | ACID transactions, row-level locking, unique constraints, strong typing                       | Requires running Postgres for dev and integration tests                                |
| **Atomic conditional `UPDATE` + `@unique` constraint**                                      | Defense-in-depth guarantee against double-booking under parallel load                         | Requires handling `409` cleanly on the client                                          |
| **Server-Sent Events (SSE) over WebSockets**                                                | Unidirectional live updates over standard HTTP with automatic reconnect and zero extra broker | In-memory `EventEmitter` is single-instance; horizontal scaling requires Redis Pub/Sub |
| **Built-in OpenAPI 3.0.3 + Swagger UI**                                                     | Zero extra npm dependencies, always in sync with API routes                                   | Less feature-rich than full code-generated SDK pipelines                               |
| **Simulated Notifications (`Notification` table)**                                          | Auditable, instant, zero paid SMS/email provider required                                     | Does not send real SMS/emails yet                                                      |

---

## 5. Business Assumptions

1. All patient records, medical data, and diagnostic results in the seeded database are **100% fictional**.
2. Consultation fees and diagnostic test prices are authoritative on the server and snapshotted onto invoices at creation time.
3. A single doctor does not hold overlapping active appointments at multiple branches for the same slot.
4. Payment settlement is simulated (`CASH`, `CARD`, `MOBILE_BANKING`, `SIMULATED`) without charging real cards.
5. `IN_APP` notifications stand in for external SMS/email providers.

---

## 6. How Verification & Automated Tests Work

Run all checks from the repository root:

```bash
bun run build
bun run typecheck
bun run lint
bun run test
```

Key automated tests included:

- **`packages/shared/src/index.test.ts`** — Zod validation for auth, pagination, and health schemas.
- **`apps/api/src/middlewares/auth.middleware.test.ts`** — `401` missing/invalid token, `403` wrong role, `200` allowed role.
- **`apps/api/src/booking.concurrency.test.ts`** — Real PostgreSQL test firing **5 simultaneous `POST /api/appointments` requests** for the same slot (asserts **1 × `201`** + **4 × `409 SLOT_UNAVAILABLE`**) plus stale-version cancellation (**`409 VERSION_CONFLICT`**).
- **`apps/api/src/lab-billing.test.ts`** — Lab invalid state jump (`400`), `LAB_TECH` publish rejection (`403 APPROVAL_REQUIRED`), doctor publish (`200`), partial payment → overpayment rejection → full payment → refund atomicity, admin RBAC, and OpenAPI spec availability.

---

## 7. Known Limitations & Future Improvements

- **Horizontal SSE scaling:** Replace the in-memory `EventEmitter` with Redis Pub/Sub when running multiple API replicas.
- **External notification channels:** Integrate Twilio / Resend / AWS SES for real SMS and email reminders.
- **PDF report uploads:** Store signed diagnostic report PDFs in S3/R2 object storage with pre-signed expiring URLs.
- **Refresh tokens & MFA:** Add short-lived access tokens with HttpOnly refresh cookies and optional 2FA for staff roles.
- **Automated scheduling jobs:** Add cron/queue workers for appointment reminders 24h before visits and auto-flagging no-shows.
- **Full EHR & prescriptions:** Extend doctor consultation completion with structured clinical notes and e-prescriptions.

---

## 8. Submission Links & References

- **GitHub Repository:** https://github.com/TheMehediHQ/CareFlow
- **Demo Credentials:** `DEMO_CREDENTIALS.md` (all accounts use `Password123!`)
- **Database ERD:** `docs/ERD.md`
- **API Documentation (Swagger UI):** `https://api-production-6f59291e.up.railway.app/api/docs`
- **Live Frontend URL:** `https://careflow-web-beryl.vercel.app`
- **Live API URL:** `https://api-production-6f59291e.up.railway.app`
