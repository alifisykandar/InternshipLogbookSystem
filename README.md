# LOGBOOK — Practical Training System

A modern internship logbook web application for students, industrial supervisors, and administrators. Built with pure HTML, CSS, and ES Modules (zero build step required) with client-side persistence and official A4 PDF logbook export.

---

## Features

- **Student (Intern) Portal**
  - Interactive weekly logbook folios grouped into 7-day training weeks anchored on the internship start date
  - Cumulative hours & weekly consistency analytics chart
  - Create, edit, and delete daily work logs (date, 0–24 hours validation, bulleted task lines, JPG/PNG/WEBP photo evidence upload)
  - Filter and search all daily work logs by keyword, date range, and approval status (`Pending`, `Approved`, `Rejected`)
  - Slide-over Week Inspector drawer with full daily breakdown and photo lightbox
  - **My Training Info** profile (University/Campus cover header, Student ID, Organization Name & Address, Training Start & End)
  - **Official A4 PDF Export** (`js/pdf-export.js`) generating cover page, weekly log tables, embedded photo evidence, and supervisor signature boxes (full logbook or single week)
- **Industrial Supervisor Portal**
  - Weekly review queue grouped by assigned intern and week
  - One-click **Approve Week** or **Reject Week** with mandatory feedback comments visible to the student
  - Assigned interns overview table
- **System Administrator Portal**
  - Restricted Admin sign-in (public registration is limited to Students and Supervisors)
  - Search and filter users by name/email and department
  - Assign/reassign student departments and supervisors, manage departments, and remove user accounts
- **Authentication & Recovery**
  - Role-based Sign In, Student & Supervisor Registration, and Password Reset code flow

---

## Project Structure

```text
├── index.html               # Main application entry point
├── vercel.json              # Vercel static hosting & SPA rewrite config
├── css/
│   └── styles.css           # Earthing theme (#EFE0C8, #52310E, #CF801A, #607A35) & responsive layout
├── js/
│   ├── app.js               # UI rendering, portals, modals, drawer, and event handlers
│   ├── store.js             # LocalStorage state management, weekly grouping, image compression
│   ├── seed.js              # Pre-seeded 7-week CTRM MIS dataset, departments, and sample accounts
│   └── pdf-export.js        # Client-side A4 Practical Training Logbook PDF generator (jsPDF)
└── assets/
    ├── campus-archive.jpg   # Weekly evidence sample photo
    ├── hardware-lab.jpg     # Weekly evidence sample photo
    ├── sample-mis-desk.jpg  # Weekly evidence sample photo
    └── studio-desk.jpg      # Weekly evidence sample photo
```

---

## Sample Accounts (Pre-seeded in `js/seed.js`)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Student** | `alif.isykandar@gmail.com` | `student123` |
| **Supervisor** | `supervisor@logbook.my` | `supervisor123` |
| **Admin (Staff)** | `admin@logbook.my` | `admin123` |

---

## Running Locally

Start any static file server in this directory, for example with Python:

```powershell
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.
