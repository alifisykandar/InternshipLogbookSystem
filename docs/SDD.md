# Software Design Document (SDD) — LOGBOOK Practical Training System

| Item | Value |
|---|---|
| Version | 1.0 |
| Author | Alif Isykandar |
| Repository | https://github.com/alifisykandar/InternshipLogbookSystem |
| Related documents | [SDP.md](SDP.md), [ERD.md](ERD.md) |
| Standard | Structure follows IEEE 1016 (Software Design Descriptions) |

## 1. Introduction

### 1.1 Purpose
This document describes the architecture, data design, component design and user-interface design of the LOGBOOK system — a web application that replaces the paper practical-training (internship) logbook used by students at UiTM Cawangan Melaka, Kampus Jasin.

### 1.2 Scope
LOGBOOK lets:
- **Students (interns)** record daily work, hours and photo evidence, track weekly progress, and export an official A4 PDF logbook.
- **Industrial supervisors** review each intern's week and approve or reject it with feedback.
- **System administrators** manage users, departments and supervisor assignments.

The current release is a **client-side only** single-page application. There is no server or database; state is kept in the browser's `localStorage`.

### 1.3 Definitions
| Term | Meaning |
|---|---|
| Intern / Student | A student undergoing practical training. Role value `intern`. |
| Supervisor | Industrial supervisor at the host organisation. Role `supervisor`. |
| Admin | System administrator. Role `admin`. |
| Week | A 7-day training week anchored on the intern's `trainingStart` date (Week 1 = start date … start + 6). |
| Folio | The weekly card shown to the student, summarising a week. |
| SPA | Single-Page Application. |

## 2. Requirements summary

### 2.1 Functional requirements
| ID | Requirement | Actor |
|---|---|---|
| FR-01 | Register (student/supervisor only), sign in, sign out, reset password with a time-limited code. | All |
| FR-02 | Create, edit and delete a daily log (date, hours 0–24, bulleted tasks, optional photo). | Student |
| FR-03 | View logs grouped into weekly folios with total hours and status. | Student |
| FR-04 | Search/filter logs by keyword, date range and status. | Student |
| FR-05 | Maintain training profile (student ID, organisation, address, start/end dates, institution lines). | Student |
| FR-06 | Export the full logbook or a single week as an A4 PDF. | Student |
| FR-07 | See a weekly review queue per assigned intern; approve a week or reject it with a mandatory comment. | Supervisor |
| FR-08 | View assigned interns and hours analytics. | Supervisor |
| FR-09 | Search/filter users; assign department and supervisor; add departments; delete users (not admins). | Admin |
| FR-10 | Restricted admin sign-in; public registration for admins is not allowed. | Admin |

### 2.2 Non-functional requirements
| ID | Requirement |
|---|---|
| NFR-01 | No build step; deployable as static files. |
| NFR-02 | Responsive layout (desktop and mobile). |
| NFR-03 | Page loads without a backend; data operations complete in under 100 ms for the seed dataset. |
| NFR-04 | Images are limited to JPG/PNG/WEBP and compressed to ≤ 1000 px to stay within the `localStorage` quota (~5 MB). |
| NFR-05 | PDF export falls back to a print-ready A4 HTML view if the jsPDF CDN is unreachable. |
| NFR-06 | Security (demo build): see section 9 for known limitations. |

## 3. System architecture

### 3.1 Architectural style
Client-side SPA with a layered, module-based structure (ES Modules, no framework, no bundler). A thin `Store` module acts as a **repository / data-access layer** that mimics an async API, so it can later be swapped for HTTP calls without changing the UI layer.

```mermaid
flowchart TB
    subgraph Browser
        UI["app.js<br/>UI rendering, portals, modals, drawer, event handlers"]
        STORE["store.js<br/>Store (async repository), validation,<br/>week grouping, image compression"]
        SEED["seed.js<br/>Initial departments, users, logs"]
        PDF["pdf-export.js<br/>A4 logbook generator"]
        LS[("localStorage<br/>logbook_app_state_v2<br/>logbook_app_session_v2")]
        CSS["styles.css<br/>theme and responsive layout"]
    end
    CDN["jsPDF 2.5.1<br/>cdn.jsdelivr.net"]
    HOST["Vercel static hosting<br/>vercel.json: cleanUrls + SPA rewrite"]

    HOST --> UI
    UI --> STORE
    UI --> PDF
    STORE --> SEED
    STORE <--> LS
    PDF -. "loaded via script tag" .-> CDN
    UI --> CSS
```

### 3.2 Technology stack
| Layer | Technology |
|---|---|
| Markup / style | HTML5, CSS3 (custom properties; earth-tone theme `#EFE0C8`, `#52310E`, `#CF801A`, `#607A35`) |
| Logic | Vanilla JavaScript (ES2022 modules) |
| Persistence | Browser `localStorage` (JSON) |
| PDF | jsPDF 2.5.1 (CDN) with print-view fallback |
| Hosting | Vercel (static) |

### 3.3 Source layout
| File | Responsibility |
|---|---|
| `index.html` | App shell: navbar, hero, workspace root, modal/drawer/lightbox mount points. |
| `js/app.js` | UI state object, all renderers (`renderNavbar`, `renderHero`, `renderWorkspace`, `renderSupervisorWorkspace`, `renderAdminWorkspace`, `renderInspector`, auth/log/training modals), event wiring. |
| `js/store.js` | `Store` API, `groupLogsByWeeks()`, date helpers, `processUploadedImage()`, `resetDemoData()`. |
| `js/seed.js` | `INITIAL_DEPARTMENTS`, `INITIAL_USERS`, `buildInitialLogs()` (7-week CTRM MIS dataset). |
| `js/pdf-export.js` | `exportLogbookPDF(student, logs, singleWeekNum)`. |
| `css/styles.css` | Theme, layout, components, responsive rules. |
| `vercel.json` | `cleanUrls` and catch-all rewrite to `index.html`. |

## 4. Data design
Full detail and diagrams are in [ERD.md](ERD.md). Summary:

| Entity | Key fields | Notes |
|---|---|---|
| `Department` | `id`, `name` | Name unique (case-insensitive). |
| `User` | `id`, `email`, `role`, `departmentId`, `supervisorId`, training profile fields | One record type with a `role` discriminator. |
| `LogEntry` | `id`, `userId`, `logDate`, `hours`, `taskDescription`, `imagePath`, `status`, `comment` | `status` ∈ pending / approved / rejected. |
| `ResetToken` | token → `{userId, expiresAt}` | Valid 1 hour. |
| `Week` (derived) | `weekNum`, `startDate`, `endDate`, `totalHours`, `status` | Computed, not stored. |

Stored JSON document (key `logbook_app_state_v2`):
```json
{ "departments": [], "users": [], "logs": [], "resetTokens": {} }
```
Session (key `logbook_app_session_v2`): `{ "userId": "<id>" }`.

Week status rule: `approved` if every log is approved; `rejected` if any log is rejected; otherwise `pending`.

## 5. Component design

### 5.1 Store API (`js/store.js`)
| Group | Methods |
|---|---|
| Session/auth | `init`, `getCurrentUser`, `login(email, password, role)`, `register(...)`, `logout`, `quickSwitchRole(role)` |
| Recovery | `requestPasswordReset(email, role)`, `completePasswordReset(token, newPassword)` |
| Users | `getUsers`, `updateTrainingInfo`, `updateUserAssignment`, `deleteUser` |
| Departments | `getDepartments`, `addDepartment` |
| Logs | `getLogs(userId?)`, `createLog`, `updateLog`, `deleteLog` |
| Review | `approveWeek(internId, weekStart, weekEnd)`, `rejectWeek(internId, weekStart, weekEnd, comment)` |
| Helpers | `groupLogsByWeeks`, `processUploadedImage`, `extractBullets`, `parseISODate`, `formatISODate`, `formatDisplayDate`, `formatDayHeader`, `resetDemoData` |

All methods are `async` and read/write the whole state document (`loadState` / `saveState`).

### 5.2 UI module (`js/app.js`)
- Holds a single mutable `state` object (current user, users, departments, logs, filters, inspector state).
- `renderAll()` re-renders navbar, hero and role-specific workspace after every mutation.
- Role switch in `renderWorkspace()`: guest preview, student workspace, `renderSupervisorWorkspace`, `renderAdminWorkspace`.
- Overlays: auth modal (sign in / register / reset), log form modal, training-info modal, week inspector drawer, photo lightbox.

### 5.3 PDF export (`js/pdf-export.js`)
Builds an A4 portrait document: cover page (institution lines, student and organisation details), weekly tables (date, hours, tasks), embedded photo evidence, supervisor signature boxes. If `window.jspdf` is missing it opens a print-optimised HTML page and calls `window.print()`.

## 6. Dynamic design

### 6.1 Use-case overview
```mermaid
flowchart LR
    S(("Student"))
    V(("Supervisor"))
    A(("Admin"))
    S --> U1["Register / sign in / reset password"]
    S --> U2["Manage daily logs and photos"]
    S --> U3["View weekly folios and analytics"]
    S --> U4["Edit training profile"]
    S --> U5["Export PDF logbook"]
    V --> U1
    V --> U6["Review queue: approve / reject week"]
    V --> U7["View assigned interns"]
    A --> U8["Admin sign-in"]
    A --> U9["Manage users and assignments"]
    A --> U10["Manage departments"]
```

### 6.2 Sequence — weekly submission and review
```mermaid
sequenceDiagram
    actor S as Student
    participant UI as app.js
    participant ST as Store
    participant LS as localStorage
    actor V as Supervisor

    S->>UI: Submit daily log form
    UI->>ST: processUploadedImage(file)
    ST-->>UI: compressed JPEG data-URL
    UI->>ST: createLog(userId, data)
    ST->>ST: validate hours 0-24, date, tasks
    ST->>LS: save state (status = pending)
    ST-->>UI: entry
    UI->>UI: renderAll()

    V->>UI: Open review queue
    UI->>ST: getLogs() / groupLogsByWeeks()
    V->>UI: Reject week + comment
    UI->>ST: rejectWeek(internId, start, end, comment)
    ST->>ST: require non-empty comment
    ST->>LS: set status = rejected on logs in range
    S->>UI: Edit rejected log
    UI->>ST: updateLog() (status back to pending, comment cleared)
    V->>UI: Approve week
    UI->>ST: approveWeek(...)
    ST->>LS: status = approved
```

### 6.3 State — log entry / week lifecycle
```mermaid
stateDiagram-v2
    [*] --> Pending : student creates log
    Pending --> Approved : supervisor approves week
    Pending --> Rejected : supervisor rejects week with comment
    Rejected --> Pending : student edits the log
    Approved --> Rejected : supervisor re-reviews
    Pending --> [*] : student deletes log
    Rejected --> [*] : student deletes log
```

### 6.4 Flow — authentication and password reset
```mermaid
flowchart TD
    A["Open auth modal"] --> B{"Action"}
    B -->|Sign in| C["Store.login(email, password, role)"]
    C -->|ok| D["Session saved, role workspace rendered"]
    C -->|fail| E["Show error message"]
    B -->|Register| F{"role is intern or supervisor?"}
    F -->|no| E
    F -->|yes, password at least 6 chars, email unique per role| G["Create user, start session"]
    B -->|Forgot password| H["requestPasswordReset: 6-char code, valid 1 hour"]
    H --> I["completePasswordReset(code, new password)"]
    I -->|valid and not expired| J["Password updated, code deleted"]
    I -->|invalid or expired| E
```

## 7. User-interface design

| Screen / element | Description |
|---|---|
| Navbar | Role-aware links and primary action (Student: `+ New Log`; Supervisor: `Review Queue`; Admin: `Manage Users`; Guest: `Sign Up`). |
| Hero | Role-specific headline, quick role chips, interactive 4-step feature showcase. |
| Student workspace | Weekly folio grid, cumulative-hours and consistency chart, all-entries table with filters. |
| Week inspector drawer | Daily breakdown for a week, photo thumbnails, per-week PDF export, supervisor feedback. |
| Supervisor workspace | Review queue grouped by intern and week, approve/reject buttons, interns table, analytics. |
| Admin workspace | User directory (search, department filter), assignment controls, department manager. |
| Modals | Sign in / register / reset, log form, training info, confirmation dialogs. |

Design language: warm "earthing" palette, card-based layout, status chips (Pending = amber, Approved = green, Rejected = red), keyboard-accessible controls.

## 8. Deployment design
- Static files only; no build command and no output directory.
- `vercel.json`: `cleanUrls: true` and a rewrite of every path to `/index.html`.
- External runtime dependency: jsPDF from `cdn.jsdelivr.net`.
- Demo accounts (seeded):

| Role | Email | Password |
|---|---|---|
| Student | `alif.isykandar@gmail.com` | `student123` |
| Student | `aisyah@student.uitm.edu.my` | `student123` |
| Supervisor | `supervisor@logbook.my` | `supervisor123` |
| Supervisor | `farah.eng@logbook.my` | `supervisor123` |
| Admin | `admin@logbook.my` | `admin123` |

## 9. Constraints, risks and known limitations
| # | Limitation | Impact | Recommended action |
|---|---|---|---|
| L1 | Data lives in one browser's `localStorage`. | No sharing between devices/users; clearing site data loses everything. A supervisor on another computer cannot see a student's logs. | Add a backend + database (see normalized ERD). |
| L2 | Passwords stored in plain text (`passwordHash` holds the raw password). | Unsuitable for real users. | Server-side auth with Argon2/bcrypt, sessions/JWT. |
| L3 | Reset code is generated client-side with `Math.random()` and returned to the UI (no email). | Demo only. | Email delivery of a cryptographically random, hashed, single-use token. |
| L4 | Authorisation is enforced only in UI logic. | Anyone can edit storage via dev tools. | Server-side role checks. |
| L5 | `localStorage` quota (~5 MB) vs. base64 images. | Many photos can exceed quota. | Move images to object storage. |
| L6 | `quickSwitchRole` lets any visitor switch role in the demo. | Intended for demonstration only. | Remove in production. |
| L7 | Week decision is copied onto each log. | Per-log inconsistency possible. | `WEEK_REVIEW` entity in normalized design. |

## 10. Future design (target architecture)
```mermaid
flowchart LR
    B["Browser SPA"] -->|"HTTPS REST/JSON"| API["API service<br/>auth, RBAC, validation"]
    API --> DB[("PostgreSQL")]
    API --> OBJ[("Object storage<br/>photos")]
    API --> MAIL["Email service<br/>reset and review notifications"]
```
The existing `Store` method signatures map directly to REST endpoints (e.g. `createLog` → `POST /logs`, `approveWeek` → `POST /interns/:id/weeks/:n/approve`).

## 11. Traceability
| Requirement | Design element |
|---|---|
| FR-01 | `Store.login/register/requestPasswordReset/completePasswordReset`, auth modal |
| FR-02, FR-04 | `Store.createLog/updateLog/deleteLog`, log modal, `state.logFilters` |
| FR-03 | `groupLogsByWeeks`, student workspace, inspector drawer |
| FR-05 | `Store.updateTrainingInfo`, training modal |
| FR-06 | `exportLogbookPDF` |
| FR-07, FR-08 | `Store.approveWeek/rejectWeek`, `renderSupervisorWorkspace` |
| FR-09, FR-10 | `Store.updateUserAssignment/deleteUser/addDepartment`, `renderAdminWorkspace`, restricted admin auth |
