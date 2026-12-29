# CareFlow — Product Brief & Challenge Document

## Business Context: A Growing Healthcare & Diagnostic Center

A growing healthcare and diagnostic business started with a simple mission: making quality healthcare services more accessible, convenient, and affordable for everyone.

Initially, the business operated through a single diagnostic center with a small team of doctors, receptionists, laboratory technicians, and administrative staff. Most daily activities were managed manually through phone calls, spreadsheets, and handwritten records.

Over the past few years, the business has grown significantly. It now operates **multiple branches**, works with **dozens of doctors**, and serves **thousands of patients every month**. Patients regularly visit these centers to consult doctors, undergo diagnostic tests, collect medical reports, and receive follow-up treatment.

---

## Core Business Challenges

### 1. Appointments & Doctor Scheduling

- Patients struggle to find available doctors and schedule appointments; some travel long distances only to discover their preferred doctor is unavailable.
- Unexpectedly long waiting times occur even for confirmed appointments.
- **Double-booking:** Multiple patients have received appointments for the same available slot, creating confusion for both patients and staff.
- Doctors occasionally change schedules due to emergencies or personal commitments; these changes are not communicated on time, forcing receptionists to contact affected patients individually.

### 2. Waiting Area & Queue Management

- During busy hours, patients frequently approach the reception desk to ask about their current serial number, how many patients are waiting ahead of them, and their expected wait time.
- Patients who leave the waiting area temporarily miss their appointments because they have no convenient way to monitor queue progress.

### 3. Diagnostic & Laboratory Workflow

- Patients frequently contact the center to check whether their test reports are ready.
- Completed reports sometimes remain undelivered because patients are not notified.
- Patients have difficulty accessing previous reports and must physically visit the center to collect them again.
- Lab staff struggle to track individual sample progress, manage pending tests, and coordinate with authorized personnel responsible for reviewing and approving reports.

### 4. Concurrency, Data Integrity & Accountability

- When multiple employees work on the same information simultaneously, important records can be modified unintentionally.
- Management struggles to determine **who** made changes, **what** changed, and **why**.

### 5. Finance & Billing

- Challenges managing consultation fees, diagnostic charges, discounts, partial payments, outstanding balances, and refunds.
- Generating accurate financial reports requires significant manual effort.

### 6. Multi-Branch Consistency

- Maintaining consistent patient information across branches is difficult.
- Patients visiting different branches sometimes have to register again because previous records cannot be located.

### 7. Management Visibility & Analytics

- Leadership lacks clear insight into daily operations, patient activity, doctor availability, diagnostic performance, and branch-wise business performance without relying on manually prepared reports.

### 8. Privacy, Security & Scalability

- Growing concerns around patient privacy, unauthorized access to sensitive medical information, data accuracy, and the system's ability to handle future growth.

---

## The Challenge

This brief does **not** prescribe a fixed list of features, user roles, database schemas, or API endpoints. The goal is to demonstrate real-world problem solving:

- Analyze the business scenario, identify the problems that deserve the most attention, and prioritize them.
- Build a **focused, reliable, functional full-stack web application**—depth, reliability, and quality matter more than feature count.
- Think beyond basic CRUD and UI polish:
  - **Concurrency:** How the app behaves when multiple users act simultaneously (e.g., booking the same slot or updating the same record).
  - **Unexpected Changes:** How schedule changes, cancellations, or delays propagate to affected patients and staff.
  - **Partial Failures & Atomicity:** How halfway-failed operations (e.g., booking + payment, sample status updates) are handled safely.
  - **Real-Time Updates:** How users see immediate updates (queue progress, report readiness) without repeatedly refreshing.
  - **Time-Sensitive & Automated Workflows:** Notifications, reminders, and repetitive tasks.
  - **Cross-Department Consistency:** Reception, doctors, lab, billing, and management working off one accurate source of truth.
  - **Security & Accountability:** Protecting sensitive data, preventing unauthorized access, audit logging, and failure recovery.
- Make reasonable business assumptions where necessary, and clearly explain and justify every decision.

---

## Technical Requirements

| Area                | Requirements                           |
| ------------------- | -------------------------------------- |
| **Frontend**        | React.js / Next.js                     |
| **Backend**         | Node.js / Express.js / NestJS / Django |
| **Database**        | PostgreSQL / MySQL                     |
| **API**             | REST API / GraphQL                     |
| **Version Control** | Git & GitHub                           |
| **Deployment**      | Preferred hosting platform             |

### Technical Guidelines

- You may introduce additional libraries, frameworks, infrastructure, and patterns wherever they provide meaningful business value—every technical decision should have a clear purpose, benefits, limitations, and trade-offs.
- Must include a functional frontend, working backend, and persistent database.
- Core business logic, data validation, and access control **must** be enforced on the server side.
- Simulated third-party services (e.g., email/SMS notifications, payment gateway) and realistic sample data are acceptable. Paid external services are not required.
- All patient information, medical records, and diagnostic reports **must be fictional**.

---

## Engineering Practices

Maintain production-grade Git and GitHub practices throughout development:

- Meaningful and consistent commit history
- Clean, readable, maintainable code
- Clear project structure and separation of responsibilities
- Appropriate environment configuration (`.env.example`, no committed secrets)
- Proper error handling and validation
- Relevant automated tests for critical business logic (edge cases, concurrency, failures)
- Clear documentation and setup instructions

---

## Submission Checklist

**Deadline:** 29 December 2026

- [x] GitHub repository link(s) including both frontend and backend source code
- [x] Live, deployed version of the application
- [x] Local setup and run instructions
- [x] API documentation (Swagger / OpenAPI, Postman, or equivalent)
- [x] Demo credentials for each implemented user role
- [x] Database schema or Entity Relationship Diagram (ERD)
- [x] Instructions for running automated tests
- [ ] Short explanation document (Google Doc) covering: *(draft ready in [SUBMISSION.md](./SUBMISSION.md) — copy to Google Docs & share link)*
  - Understanding of the business challenges
  - Problems identified and prioritized
  - Proposed solution and reasoning
  - Important technical and architectural decisions
  - Business assumptions and trade-offs
  - How the solution addresses the selected business challenges
  - Known limitations and potential future improvements
