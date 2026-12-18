# Entity Relationship Diagram (ERD) — LOGBOOK Practical Training System

Source of truth: `js/seed.js` (record shapes) and `js/store.js` (persistence + rules).
Data is persisted as one JSON document in browser `localStorage` (key `logbook_app_state_v2`), so every "table" below is a JSON array/object inside that document. Relationships are enforced in application code, not by a DBMS.

## 1. ERD — as implemented (current system)

```mermaid
erDiagram
    DEPARTMENT ||--o{ USER : "groups"
    USER ||--o{ USER : "supervises (supervisorId, interns only)"
    USER ||--o{ LOG_ENTRY : "writes (userId)"
    USER ||--o{ RESET_TOKEN : "requests (userId)"

    DEPARTMENT {
        string id PK "e.g. dept-mis"
        string name UK "case-insensitive unique"
    }

    USER {
        string id PK "user-intern-1, user-sup-1, user-admin-1"
        string name
        string email "unique per role"
        string passwordHash "plain text in demo build"
        enum   role "intern | supervisor | admin"
        string departmentId FK "nullable"
        string supervisorId FK "self-ref, interns only, nullable"
        string studentId "interns only"
        string institutionLine1 "default UNIVERSITI TEKNOLOGI MARA"
        string institutionLine2 "default CAWANGAN MELAKA"
        string institutionLine3 "default KAMPUS JASIN"
        string organizationName "host company"
        string organizationAddress
        date   trainingStart "anchor of Week 1"
        date   trainingEnd
        datetime createdAt
    }

    LOG_ENTRY {
        string id PK "log-N or log-base36-rand"
        string userId FK "the intern"
        date   logDate "YYYY-MM-DD"
        decimal hours "0..24"
        text   taskDescription "one task per line (bullets)"
        string imagePath "asset path or JPEG data-URL, nullable"
        enum   status "pending | approved | rejected"
        text   comment "supervisor feedback, required on reject"
        datetime createdAt
    }

    RESET_TOKEN {
        string token PK "uppercase reset code"
        string userId FK
        long   expiresAt "epoch ms"
    }
```

### Derived (not stored) entity — `WEEK`

Weeks are computed by `groupLogsByWeeks()` in `store.js`; they are never persisted.

```mermaid
erDiagram
    USER ||--o{ WEEK : "has (computed from trainingStart)"
    WEEK ||--|{ LOG_ENTRY : "contains (logDate within 7-day window)"
    WEEK {
        int    weekNum "floor((logDate - trainingStart)/7)+1"
        date   startDate
        date   endDate "startDate + 6 days"
        decimal totalHours "sum of LOG_ENTRY.hours"
        enum   status "approved if all approved; rejected if any rejected; else pending"
        string feedback "first rejected comment"
    }
```

## 2. Relationships and business rules

| # | Relationship | Cardinality | Rule (where enforced) |
|---|---|---|---|
| R1 | DEPARTMENT → USER | 1 : 0..N | `updateUserAssignment()` sets/clears `departmentId`. |
| R2 | USER (supervisor) → USER (intern) | 1 : 0..N | Only `role = intern` carries `supervisorId`. Deleting a supervisor sets their interns' `supervisorId` to `null`. |
| R3 | USER (intern) → LOG_ENTRY | 1 : 0..N | `deleteUser()` cascades and removes all of the intern's logs. |
| R4 | USER → RESET_TOKEN | 1 : 0..N | Token is single-use and expires; consumed on successful reset. |
| R5 | WEEK → LOG_ENTRY | 1 : 1..N | Week membership derived from date; `approveWeek` / `rejectWeek` update every log in the range. |

Integrity rules:
- `hours` must be a number in 0–24 (`createLog`, `updateLog`).
- `logDate` and a non-empty `taskDescription` are mandatory.
- Rejecting a week requires a non-empty `comment`.
- Editing a `rejected` log resets it to `pending` and clears the comment.
- Admin accounts cannot be deleted; public registration is limited to `intern` and `supervisor`.
- Department names must be unique (case-insensitive).
- Images: JPG/PNG/WEBP only, resized to max 1000 px and re-encoded as JPEG (quality 0.8) before storage.

## 3. Proposed normalized ERD — for a future server-side database

When the system moves from `localStorage` to a real backend (e.g. PostgreSQL), the wide `USER` record should be split so that role-specific data is not mixed. Images move to object storage.

```mermaid
erDiagram
    DEPARTMENT ||--o{ USER_ACCOUNT : has
    USER_ACCOUNT ||--o| STUDENT_PROFILE : "is a (role=intern)"
    USER_ACCOUNT ||--o{ STUDENT_PROFILE : "supervises"
    INSTITUTION ||--o{ STUDENT_PROFILE : "enrolled at"
    ORGANIZATION ||--o{ TRAINING_PLACEMENT : hosts
    STUDENT_PROFILE ||--o{ TRAINING_PLACEMENT : undertakes
    TRAINING_PLACEMENT ||--o{ LOG_ENTRY : records
    LOG_ENTRY ||--o{ LOG_ATTACHMENT : "has photos"
    USER_ACCOUNT ||--o{ WEEK_REVIEW : "reviews"
    TRAINING_PLACEMENT ||--o{ WEEK_REVIEW : "weekly decisions"
    USER_ACCOUNT ||--o{ PASSWORD_RESET : requests

    DEPARTMENT { uuid id PK
        string name UK }
    USER_ACCOUNT { uuid id PK
        string name
        string email UK
        string password_hash "bcrypt/argon2"
        enum role
        uuid department_id FK
        datetime created_at }
    INSTITUTION { uuid id PK
        string line1
        string line2
        string line3 }
    STUDENT_PROFILE { uuid user_id PK, FK
        string student_id UK
        uuid institution_id FK
        uuid supervisor_id FK }
    ORGANIZATION { uuid id PK
        string name
        string address }
    TRAINING_PLACEMENT { uuid id PK
        uuid student_id FK
        uuid organization_id FK
        date start_date
        date end_date }
    LOG_ENTRY { uuid id PK
        uuid placement_id FK
        date log_date
        decimal hours "CHECK 0..24"
        text task_description
        datetime created_at
        datetime updated_at }
    LOG_ATTACHMENT { uuid id PK
        uuid log_entry_id FK
        string storage_url
        string mime_type }
    WEEK_REVIEW { uuid id PK
        uuid placement_id FK
        int week_num
        uuid reviewer_id FK
        enum status "pending|approved|rejected"
        text comment
        datetime reviewed_at }
    PASSWORD_RESET { uuid id PK
        uuid user_id FK
        string token_hash
        datetime expires_at
        datetime used_at }
```

Notes on the normalized design:
- `status`/`comment` move from each log to `WEEK_REVIEW`, matching how supervisors actually decide per week (the current build copies the decision onto every log in the week).
- `UNIQUE (placement_id, week_num)` on `WEEK_REVIEW`; `CHECK (hours BETWEEN 0 AND 24)` on `LOG_ENTRY`.
- Passwords stored only as salted hashes; reset tokens stored hashed.
