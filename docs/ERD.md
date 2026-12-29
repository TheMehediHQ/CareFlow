# CareFlow — Entity Relationship Diagram (ERD)

This ERD reflects the exact PostgreSQL schema defined in [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma).

```mermaid
erDiagram
    Branch ||--o{ User : employs
    Branch ||--o{ DoctorSchedule : hosts
    Branch ||--o{ TimeSlot : offers
    Branch ||--o{ Appointment : serves
    Branch ||--o{ QueueEntry : manages
    Branch ||--o{ LabOrder : processes
    Branch ||--o{ Invoice : bills

    User ||--o| Patient : "links to"
    User ||--o| Doctor : "links to"
    User ||--o{ LabOrder : "assignedTech"
    User ||--o{ LabOrder : "approvedBy"
    User ||--o{ Payment : "recordedBy"
    User ||--o{ Notification : receives
    User ||--o{ AuditLog : performs

    Doctor ||--o{ DoctorSchedule : defines
    Doctor ||--o{ TimeSlot : owns
    Doctor ||--o{ Appointment : conducts
    Doctor ||--o{ QueueEntry : serves

    Patient ||--o{ Appointment : books
    Patient ||--o{ LabOrder : orders
    Patient ||--o{ Invoice : billed_to

    TimeSlot ||--o| Appointment : "unique slotId (no double-booking)"
    Appointment ||--o| QueueEntry : "assigns serial"
    Appointment ||--o| Invoice : "generates"

    DiagnosticTest ||--o{ LabOrder : defines
    LabOrder ||--o| Invoice : "generates"

    Invoice ||--o{ Payment : tracks

    Branch {
        string id PK
        string code UK
        string name
        string address
        string phone
        boolean isActive
    }

    User {
        string id PK
        string email UK
        string passwordHash
        string fullName
        string phone
        Role role
        string branchId FK
        boolean isActive
    }

    Patient {
        string id PK
        string patientCode UK
        string userId FK
        string fullName
        string email
        string phone UK
        string bloodGroup
        int version "optimistic lock"
    }

    Doctor {
        string id PK
        string userId FK
        string specialty
        string qualification
        string registrationNo UK
        decimal consultationFee
        int avgConsultMins
    }

    DoctorSchedule {
        string id PK
        string doctorId FK
        string branchId FK
        int dayOfWeek
        int startMinute
        int endMinute
        int slotDuration
    }

    TimeSlot {
        string id PK
        string doctorId FK
        string branchId FK
        datetime startTime
        datetime endTime
        SlotStatus status
        int version "optimistic lock"
    }

    Appointment {
        string id PK
        string appointmentCode UK
        string patientId FK
        string doctorId FK
        string branchId FK
        string slotId FK "UNIQUE"
        AppointmentStatus status
        string cancellationReason
        int version "optimistic lock"
    }

    QueueEntry {
        string id PK
        string appointmentId FK "UNIQUE"
        string doctorId FK
        string branchId FK
        date queueDate
        int serialNumber
        QueueStatus status
        int version "optimistic lock"
    }

    DiagnosticTest {
        string id PK
        string code UK
        string name
        string category
        decimal price
        int turnaroundHours
        string sampleType
    }

    LabOrder {
        string id PK
        string orderCode UK
        string patientId FK
        string diagnosticTestId FK
        string branchId FK
        LabOrderStatus status
        string sampleBarcode UK
        string resultSummary
        string assignedTechId FK
        string approvedById FK
        int version "optimistic lock"
    }

    Invoice {
        string id PK
        string invoiceNumber UK
        string patientId FK
        string branchId FK
        string appointmentId FK "UNIQUE"
        string labOrderId FK "UNIQUE"
        decimal subtotal
        decimal discount
        decimal total
        decimal paidAmount
        InvoiceStatus status
        int version "optimistic lock"
    }

    Payment {
        string id PK
        string invoiceId FK
        decimal amount
        PaymentMethod method
        PaymentType type
        string reference
        string recordedById FK
    }

    Notification {
        string id PK
        string userId FK
        NotificationChannel channel
        string title
        string message
        datetime readAt
    }

    AuditLog {
        string id PK
        string actorId FK
        string action
        string entityType
        string entityId
        json before
        json after
        string reason
        string ipAddress
    }
```

## Key Integrity & Concurrency Constraints

1. **Zero Double-Booking:** `Appointment.slotId` is `@unique` **and** booking performs an atomic conditional `UPDATE` (`WHERE id = slotId AND status = 'AVAILABLE'`) inside a PostgreSQL transaction.
2. **Unified Patient Identity:** `Patient.phone` and `Patient.patientCode` are unique across all branches so patients never have to re-register when visiting another center.
3. **Unique Queue Serial:** Composite unique key `(doctorId, branchId, queueDate, serialNumber)`.
4. **Optimistic Locking:** `version` column on `Patient`, `TimeSlot`, `Appointment`, `QueueEntry`, `LabOrder`, and `Invoice` prevents silent overwrites (`409 VERSION_CONFLICT`).
5. **Segregation of Duties & Auditability:** Every sensitive write records an immutable `AuditLog` entry inside the same database transaction.
