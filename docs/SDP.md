# Software Development Plan (SDP) — LOGBOOK Practical Training System

| Item | Value |
|---|---|
| Version | 1.0 |
| Project owner / developer | Alif Isykandar |
| Repository | https://github.com/alifisykandar/InternshipLogbookSystem |
| Related documents | [SDD.md](SDD.md), [ERD.md](ERD.md) |

## 1. Project overview

### 1.1 Purpose
Digitise the UiTM practical-training logbook so students log daily work, supervisors approve weekly, and administrators manage accounts — replacing paper forms and the earlier PHP prototype.

### 1.2 Goals and success criteria
| Goal | Measure |
|---|---|
| Replace paper logbook | Student can produce an official A4 PDF (cover, weekly tables, photos, signature boxes). |
| Faster supervisor review | A week can be approved or rejected in one click. |
| Easy deployment | Zero-build static site, live on Vercel. |
| Data integrity | Hours limited to 0–24, mandatory reject comment, unique departments. |

### 1.3 In scope (Release 1.0 — current)
Student, supervisor and admin portals; authentication simulation; weekly grouping; filters; photo evidence; PDF export; seed data; static hosting.

### 1.4 Out of scope (Release 1.0)
Backend/database, real email delivery, multi-device data sharing, push notifications, native mobile apps, institution SSO.

## 2. Project organisation

| Role | Responsibility | Assigned to |
|---|---|---|
| Product owner / analyst | Requirements, acceptance | Alif Isykandar (with UiTM / supervisor input) |
| Designer | UI/UX, theme | Alif Isykandar |
| Developer | Implementation | Alif Isykandar |
| Tester | Test cases, UAT coordination | Alif Isykandar + 2 pilot students, 1 supervisor |
| Academic / industrial advisor | Review of logbook format | University supervisor, industrial supervisor |

## 3. Development approach
- **Lifecycle:** iterative / incremental (short sprints, one deliverable per iteration).
- **Branching:** `main` is production; feature branches merged through pull requests.
- **Tooling:** Git/GitHub, VS Code, browser DevTools, Vercel (hosting).
- **Coding standards:** ES modules, `const`/`let`, async data layer, no global state outside `app.js` `state`; HTML escaping on rendered user content.
- **Documentation:** README (usage), SDD, SDP, ERD in `docs/`.

## 4. Work breakdown structure and schedule

Planned schedule: 10 weeks. Status reflects the repository as of this document.

```mermaid
flowchart LR
    P1["1. Initiation and requirements<br/>Weeks 1-2"] --> P2["2. Design<br/>Weeks 2-3"]
    P2 --> P3["3. Core build<br/>Weeks 3-6"]
    P3 --> P4["4. Reporting and polish<br/>Weeks 6-8"]
    P4 --> P5["5. Testing and UAT<br/>Weeks 8-9"]
    P5 --> P6["6. Deployment and handover<br/>Week 10"]
    P6 --> P7["7. Backend migration<br/>Future release 2.0"]
```

| Phase | Task | Deliverable | Effort (days) | Status |
|---|---|---|---|---|
| 1 Initiation | Study paper logbook and PHP prototype | Requirements list (FR/NFR) | 4 | Done |
| 1 Initiation | Define roles and workflow | Use-case model | 2 | Done |
| 2 Design | Data model | ERD | 2 | Done |
| 2 Design | UI theme and layouts | `styles.css` theme | 3 | Done |
| 2 Design | Architecture and component design | SDD | 2 | Done |
| 3 Core build | Store layer, seed data, week grouping | `store.js`, `seed.js` | 5 | Done |
| 3 Core build | Auth: sign in, register, reset | Auth modal | 3 | Done |
| 3 Core build | Student portal: log CRUD, folios, filters, photos | Student workspace | 6 | Done |
| 3 Core build | Supervisor portal: review queue, approve/reject | Supervisor workspace | 4 | Done |
| 3 Core build | Admin portal: users, departments, assignments | Admin workspace | 4 | Done |
| 4 Polish | PDF export with fallback print view | `pdf-export.js` | 4 | Done |
| 4 Polish | Responsive layout, week inspector, lightbox | UI polish | 3 | Done |
| 5 Testing | Test plan, manual test execution, bug fixing | Test report | 5 | Planned |
| 5 Testing | User acceptance test (students, supervisor) | UAT sign-off | 3 | Planned |
| 6 Deployment | Vercel deployment, README, docs | Live URL, `docs/` | 2 | In progress |
| 7 Future | Backend API, DB, real auth, email, object storage | Release 2.0 | 25 | Backlog |

Milestones:
| Milestone | Target | Criteria |
|---|---|---|
| M1 Requirements and design baseline | End of week 3 | SDD and ERD approved |
| M2 Feature complete | End of week 6 | All FR-01 … FR-10 implemented |
| M3 Release candidate | End of week 8 | PDF export validated against official format |
| M4 UAT passed | End of week 9 | No open critical/high defects |
| M5 Production release | End of week 10 | Live URL, documentation delivered |

## 5. Resource plan
| Resource | Detail |
|---|---|
| People | 1 developer (part-time alongside the internship), 3 pilot users |
| Hardware | Developer laptop; test on Chrome, Edge, Firefox, Safari, Android/iOS browsers |
| Software | Git, GitHub, modern browser, Vercel account (free tier) |
| External | jsPDF 2.5.1 via jsDelivr CDN |
| Cost | Effectively zero (free hosting tier) |

## 6. Requirements management
- Requirements identified FR-01…FR-10 and NFR-01…NFR-06 (see SDD §2).
- Changes handled via GitHub Issues; each accepted change updates the SDD and README.
- Traceability matrix in SDD §11.

## 7. Risk management
| ID | Risk | Probability | Impact | Mitigation | Contingency |
|---|---|---|---|---|---|
| RK1 | Data lost when browser storage is cleared | High | High | Document limitation; add JSON export/backup; plan backend | Restore with `resetDemoData()` for demo |
| RK2 | Passwords in plain text, client-side auth | High (by design) | High for real use | Demo-only banner; do not use real passwords; server auth in 2.0 | Disable registration in production |
| RK3 | `localStorage` quota exceeded by photos | Medium | Medium | Resize to 1000 px, JPEG 0.8 | Clear old photos; object storage in 2.0 |
| RK4 | jsPDF CDN unavailable | Low | Medium | Print-view fallback | Bundle jsPDF locally |
| RK5 | Different PDF format from university requirement | Medium | High | Early review with advisor; format based on `export_logbook.php` | Adjust layout in `pdf-export.js` |
| RK6 | Single developer, limited time | Medium | Medium | Small iterations, prioritised backlog | Reduce scope (analytics) |
| RK7 | Cross-browser differences | Low | Low | Standard APIs only; test matrix | Polyfills / bug fixes |

## 8. Quality assurance and test plan

### 8.1 Test levels
| Level | Scope | Method |
|---|---|---|
| Unit | `groupLogsByWeeks`, date helpers, `extractBullets`, validation in `Store` | Console/Node tests (e.g. Vitest) |
| Functional | Each FR per role | Manual test cases |
| Usability / UAT | Real students and supervisor complete scripted tasks | Observation + feedback form |
| Compatibility | Latest 2 versions of major browsers, mobile viewport | Manual |
| Print/PDF | Compare exported PDF with official logbook | Visual review |

### 8.2 Key test cases
| ID | Scenario | Expected result |
|---|---|---|
| TC-01 | Student logs 8 h with 2 task lines and photo | Entry saved as `pending`; shown in correct week. |
| TC-02 | Hours = 25 or −1 | Error: hours must be between 0 and 24. |
| TC-03 | Upload a `.gif` / `.pdf` | Rejected: only JPG, PNG, WEBP. |
| TC-04 | Supervisor rejects week without comment | Error: reason required. |
| TC-05 | Supervisor rejects with comment | All logs in week `rejected`; student sees feedback. |
| TC-06 | Student edits rejected log | Status resets to `pending`, comment cleared. |
| TC-07 | Register as admin | Blocked. |
| TC-08 | Admin deletes a supervisor | Their interns' `supervisorId` becomes `null`. |
| TC-09 | Admin deletes an intern | Intern's logs are removed. |
| TC-10 | Admin tries to delete admin | Blocked. |
| TC-11 | Reset code used after 1 hour / reused | Error: invalid or expired. |
| TC-12 | Export full logbook and single week | Correct A4 PDF; fallback print view if CDN blocked. |
| TC-13 | Duplicate department name (different case) | Error: already exists. |
| TC-14 | Mobile viewport 375 px | No horizontal scroll; drawer and modals usable. |

### 8.3 Entry / exit criteria
- Entry: feature complete, seed data loads without console errors.
- Exit: 100 % of high-priority test cases pass; no open critical/high defects; UAT sign-off.

### 8.4 Defect severity
Critical (data loss/crash) · High (feature unusable) · Medium (workaround exists) · Low (cosmetic).

## 9. Configuration and release management
| Topic | Approach |
|---|---|
| Version control | Git; semantic versions (`v1.0.0`) tagged on `main`. |
| Environments | Local (open `index.html` through any static server), Preview (Vercel branch deploys), Production (Vercel `main`). |
| Build / deploy | No build; push to `main` triggers static deploy. `vercel.json` provides `cleanUrls` and SPA rewrite. |
| Data versioning | `localStorage` key suffix `_v2`; bump the suffix when the schema changes. |
| Rollback | Redeploy previous Vercel deployment. |

## 10. Deployment and operations plan
1. Link the GitHub repository to a Vercel project (framework preset: *Other*, no build command).
2. Deploy `main` to production; verify the live URL loads and seed accounts work.
3. Smoke test: sign in for each role, create a log, approve a week, export PDF.
4. Share the URL and demo credentials with pilot users.

Maintenance: fix defects via pull requests; review dependency (jsPDF) version once per semester.

## 11. Communication plan
| Audience | Channel | Frequency |
|---|---|---|
| University advisor | Progress report / meeting | Fortnightly |
| Industrial supervisor | Demo session | At M2 and M4 |
| Pilot users | Feedback form / chat | During UAT |

## 12. Release roadmap
| Release | Content |
|---|---|
| 1.0 (current) | Client-side SPA, three portals, PDF export, static hosting. |
| 1.1 | JSON backup/restore, bundled jsPDF, automated unit tests. |
| 2.0 | Backend API (Node/PostgreSQL), real authentication (hashed passwords, sessions), email reset and notifications, object storage for photos, per-week review table (see normalized ERD). |
| 2.1 | Analytics dashboards, institution reporting, multi-semester support. |

## 13. Assumptions and constraints
- Users have a modern browser with JavaScript and `localStorage` enabled.
- The demo build is not for sensitive data (see SDD §9).
- Logbook layout follows UiTM Cawangan Melaka Kampus Jasin format.
- Hosting must stay within free-tier limits.
