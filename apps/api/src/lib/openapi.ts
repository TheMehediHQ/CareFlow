export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "CareFlow API",
    version: "1.0.0",
    description:
      "REST API for the CareFlow multi-branch healthcare & diagnostic center platform. Features atomic double-booking-free scheduling, real-time SSE queue updates, lab report workflow state machine, billing, notifications, and audit logging.",
  },
  servers: [{ url: "http://localhost:4000", description: "Local development server" }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
  },
  paths: {
    "/api/health": {
      get: {
        summary: "API health check",
        tags: ["System"],
        responses: { "200": { description: "Healthy" } },
      },
    },
    "/api/auth/register": {
      post: {
        summary: "Register a unified patient account (links existing walk-in by phone)",
        tags: ["Auth"],
        responses: {
          "201": { description: "Created" },
          "409": { description: "Email/phone exists" },
        },
      },
    },
    "/api/auth/login": {
      post: {
        summary: "Authenticate user and return JWT",
        tags: ["Auth"],
        responses: {
          "200": { description: "Authenticated" },
          "401": { description: "Invalid credentials" },
        },
      },
    },
    "/api/auth/me": {
      get: {
        summary: "Get current authenticated user profile",
        tags: ["Auth"],
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "User profile" } },
      },
    },
    "/api/branches": {
      get: {
        summary: "List active CareFlow branches",
        tags: ["Directory"],
        responses: { "200": { description: "Branch list" } },
      },
    },
    "/api/doctors": {
      get: {
        summary: "List doctors (filter by branchId, specialty)",
        tags: ["Directory"],
        responses: { "200": { description: "Doctor list" } },
      },
    },
    "/api/doctors/{id}/slots": {
      get: {
        summary: "List available time slots for a doctor",
        tags: ["Directory"],
        responses: { "200": { description: "Slot list" } },
      },
    },
    "/api/appointments": {
      get: {
        summary: "List appointments scoped by user role",
        tags: ["Appointments"],
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "Appointments" } },
      },
      post: {
        summary:
          "Atomically book appointment (prevents double-booking, creates queue serial + invoice)",
        tags: ["Appointments"],
        security: [{ bearerAuth: [] }],
        responses: { "201": { description: "Booked" }, "409": { description: "Slot unavailable" } },
      },
    },
    "/api/appointments/{id}/cancel": {
      post: {
        summary: "Cancel appointment with optimistic lock & patient notification",
        tags: ["Appointments"],
        security: [{ bearerAuth: [] }],
        responses: {
          "200": { description: "Cancelled" },
          "409": { description: "Version conflict" },
        },
      },
    },
    "/api/queue": {
      get: {
        summary: "Get queue board with patients ahead & estimated wait time",
        tags: ["Queue"],
        responses: { "200": { description: "Queue board" } },
      },
    },
    "/api/queue/stream": {
      get: {
        summary: "Server-Sent Events (SSE) real-time queue stream",
        tags: ["Queue"],
        responses: { "200": { description: "text/event-stream" } },
      },
    },
    "/api/queue/{id}/status": {
      patch: {
        summary: "Advance queue entry status (DOCTOR/RECEPTIONIST/ADMIN)",
        tags: ["Queue"],
        security: [{ bearerAuth: [] }],
        responses: {
          "200": { description: "Updated" },
          "409": { description: "Version conflict" },
        },
      },
    },
    "/api/lab/tests": {
      get: {
        summary: "List diagnostic test catalog",
        tags: ["Diagnostics"],
        responses: { "200": { description: "Test catalog" } },
      },
    },
    "/api/lab/orders": {
      get: {
        summary: "List lab orders scoped by role",
        tags: ["Diagnostics"],
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "Lab orders" } },
      },
      post: {
        summary: "Create lab order and auto-generate invoice",
        tags: ["Diagnostics"],
        security: [{ bearerAuth: [] }],
        responses: { "201": { description: "Created" } },
      },
    },
    "/api/lab/orders/{id}/status": {
      patch: {
        summary: "Transition lab order state machine (PUBLISHED requires DOCTOR/ADMIN)",
        tags: ["Diagnostics"],
        security: [{ bearerAuth: [] }],
        responses: {
          "200": { description: "Updated" },
          "400": { description: "Invalid transition" },
          "403": { description: "Approval required" },
        },
      },
    },
    "/api/billing/invoices": {
      get: {
        summary: "List invoices and payment history",
        tags: ["Billing"],
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "Invoices" } },
      },
    },
    "/api/billing/invoices/{id}/payments": {
      post: {
        summary: "Atomically record payment or refund on invoice",
        tags: ["Billing"],
        security: [{ bearerAuth: [] }],
        responses: {
          "201": { description: "Recorded" },
          "409": { description: "Version conflict" },
        },
      },
    },
    "/api/notifications": {
      get: {
        summary: "Get authenticated user notifications",
        tags: ["Notifications"],
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "Notifications" } },
      },
    },
    "/api/notifications/{id}/read": {
      patch: {
        summary: "Mark notification as read",
        tags: ["Notifications"],
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "Marked read" } },
      },
    },
    "/api/admin/dashboard": {
      get: {
        summary: "Branch-wise operational & financial dashboard (ADMIN only)",
        tags: ["Admin"],
        security: [{ bearerAuth: [] }],
        responses: {
          "200": { description: "Dashboard metrics" },
          "403": { description: "Forbidden" },
        },
      },
    },
    "/api/admin/audit-logs": {
      get: {
        summary: "List immutable audit trail (ADMIN only)",
        tags: ["Admin"],
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "Audit logs" }, "403": { description: "Forbidden" } },
      },
    },
  },
};

export const swaggerHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>CareFlow API Docs</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.ui = SwaggerUIBundle({ url: "/api/docs.json", dom_id: "#swagger-ui" });
    </script>
  </body>
</html>`;
