import {
  Store,
  resetDemoData,
  groupLogsByWeeks,
  formatDisplayDate,
  extractBullets,
  processUploadedImage,
} from './store.js';
import { exportLogbookPDF } from './pdf-export.js';

const state = {
  user: null,
  users: [],
  departments: [],
  logs: [],

  // Interactive Showcase step (0..3)
  showcaseStep: 0,

  // Student filters
  logFilters: { from: '', to: '', status: '', query: '' },

  // Supervisor filters
  supervisorFilter: 'pending',
  supervisorInternId: '',

  // Admin filters
  adminSearch: '',
  adminDeptId: '',

  // Drawer inspector
  inspector: {
    open: false,
    weeks: [],
    weekIndex: 0,
    intern: null,
    rejectOpen: false,
  },
};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function deptName(deptId) {
  return state.departments.find((d) => d.id === deptId)?.name || 'Not Assigned';
}

function userName(userId) {
  return state.users.find((u) => u.id === userId)?.name || 'Unassigned';
}

function shortDisplayName(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/);
  if (parts.length > 1 && /^(en\.?|pn\.?|dr\.?|ts\.?|ir\.?)$/i.test(parts[0])) {
    return parts[1];
  }
  return parts[0] || 'Account';
}

function showToast(message, type = 'success') {
  const stack = document.getElementById('toastStack');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'all 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 3400);
}

async function refreshData() {
  state.user = await Store.getCurrentUser();
  state.departments = await Store.getDepartments();
  state.users = await Store.getUsers();

  if (state.user) {
    state.logs = state.user.role === 'intern'
      ? await Store.getLogs(state.user.id)
      : await Store.getLogs();
  } else {
    state.logs = await Store.getLogs('user-intern-1');
  }

  renderAll();
}

function renderAll() {
  renderNavbar();
  renderHero();
  renderWorkspace();
  if (state.inspector.open) {
    refreshOpenInspector();
  }
}

// =========================================================================
// 1. NAVBAR
// =========================================================================
function renderNavbar() {
  const navLinks = document.getElementById('navLinks');
  const btnAccount = document.getElementById('btnAccountMenu');
  const btnPrimary = document.getElementById('btnNavPrimary');
  const role = state.user?.role || 'guest';

  if (role === 'intern') {
    navLinks.innerHTML = `
      <a class="nav-link" href="#hero">Home</a>
      <a class="nav-link" href="#feature-showcase">Overview</a>
      <a class="nav-link" href="#workspace-main">Weekly Logs</a>
      <a class="nav-link" href="#all-logs-section">All Entries</a>
      <button class="nav-link" id="navTrainingBtn">Training Info</button>
    `;
    btnAccount.textContent = `${shortDisplayName(state.user.name)} · Student`;
    btnPrimary.textContent = '+ New Log';
    btnPrimary.onclick = () => openLogFormModal();
  } else if (role === 'supervisor') {
    navLinks.innerHTML = `
      <a class="nav-link" href="#hero">Home</a>
      <a class="nav-link" href="#workspace-main">Pending Reviews</a>
      <a class="nav-link" href="#supervised-interns">My Interns</a>
      <a class="nav-link" href="#hours-analytics">Analytics</a>
    `;
    btnAccount.textContent = `${shortDisplayName(state.user.name)} · Supervisor`;
    btnPrimary.textContent = 'Review Queue';
    btnPrimary.onclick = () => document.getElementById('workspace-main')?.scrollIntoView({ behavior: 'smooth' });
  } else if (role === 'admin') {
    navLinks.innerHTML = `
      <a class="nav-link" href="#hero">Home</a>
      <a class="nav-link" href="#workspace-main">Directory</a>
      <a class="nav-link" href="#admin-departments">Departments</a>
    `;
    btnAccount.textContent = 'Admin · Staff';
    btnPrimary.textContent = 'Manage Users';
    btnPrimary.onclick = () => document.getElementById('workspace-main')?.scrollIntoView({ behavior: 'smooth' });
  } else {
    navLinks.innerHTML = `
      <a class="nav-link" href="#hero">Home</a>
      <a class="nav-link" href="#feature-showcase">Features</a>
      <a class="nav-link" href="#workspace-main">Preview</a>
      <button class="nav-link" data-open-auth="supervisor">Supervisor</button>
      <button class="nav-link" data-open-auth="admin">Staff</button>
    `;
    btnAccount.textContent = 'Sign In';
    btnPrimary.textContent = 'Sign Up';
    btnPrimary.onclick = () => openAuthModal('register', 'intern');
  }

  navLinks.querySelector('#navTrainingBtn')?.addEventListener('click', openTrainingInfoModal);
  navLinks.querySelectorAll('[data-open-auth]').forEach((b) => {
    b.addEventListener('click', () => openAuthModal('login', b.dataset.openAuth));
  });
}

// =========================================================================
// 2. MONUMENTAL HERO + LIVE PHONE SPARKLINE MOCKUP
// =========================================================================
function buildSparklineSVG(values) {
  const pts = values.length ? values : [32, 40, 32, 40, 32, 40, 40];
  const max = Math.max(44, ...pts);
  const w = 240;
  const h = 96;
  const step = pts.length > 1 ? w / (pts.length - 1) : w;
  const coords = pts.map((v, i) => [
    Math.round(i * step),
    Math.round(h - (v / max) * (h - 14) - 6),
  ]);
  const d = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c[0]},${c[1]}`).join(' ');
  const last = coords[coords.length - 1];
  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" fill="none">
      <line x1="0" y1="${Math.round(h * 0.35)}" x2="${w}" y2="${Math.round(h * 0.35)}" stroke="rgba(239,224,200,0.18)" stroke-dasharray="3 3" />
      <line x1="0" y1="${Math.round(h * 0.72)}" x2="${w}" y2="${Math.round(h * 0.72)}" stroke="rgba(239,224,200,0.18)" stroke-dasharray="3 3" />
      <path d="${d}" stroke="#CF801A" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="${last[0]}" cy="${last[1]}" r="4.5" fill="#CF801A" />
    </svg>
  `;
}

function renderHero() {
  const titleEl = document.getElementById('heroMegaTitle');
  const switcherEl = document.getElementById('heroRoleSwitcher');
  const phoneEl = document.getElementById('heroPhoneCard');
  const role = state.user?.role || 'guest';

  if (role === 'supervisor') {
    titleEl.innerHTML = `<span class="line-1">REVIEW</span><span class="line-2">INTO THE</span><span class="line-3">FUTURE</span>`;
  } else if (role === 'admin') {
    titleEl.innerHTML = `<span class="line-1">MANAGE</span><span class="line-2">INTO THE</span><span class="line-3">FUTURE</span>`;
  } else {
    titleEl.innerHTML = `<span class="line-1">LOGBOOK</span><span class="line-2">INTO THE</span><span class="line-3">FUTURE</span>`;
  }

  switcherEl.innerHTML = `
    <button class="role-chip ${role === 'intern' ? 'active' : ''}" data-switch-role="intern">Student</button>
    <button class="role-chip ${role === 'supervisor' ? 'active' : ''}" data-switch-role="supervisor">Supervisor</button>
    <button class="role-chip ${role === 'admin' ? 'active' : ''}" data-switch-role="admin">Admin</button>
  `;
  switcherEl.querySelectorAll('[data-switch-role]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await Store.quickSwitchRole(btn.dataset.switchRole);
      await refreshData();
      showToast(`Switched to ${btn.textContent} portal`, 'success');
    });
  });

  // Live phone data
  const activeIntern = role === 'intern'
    ? state.user
    : state.users.find((u) => u.id === 'user-intern-1') || state.users.find((u) => u.role === 'intern');
  const internLogs = activeIntern ? state.logs.filter((l) => l.userId === activeIntern.id) : state.logs;
  const weeks = groupLogsByWeeks(internLogs, activeIntern?.trainingStart);
  const totalHours = internLogs.reduce((s, l) => s + Number(l.hours || 0), 0);
  const latestWk = weeks[weeks.length - 1];
  const approvedCount = weeks.filter((w) => w.status === 'approved').length;

  phoneEl.innerHTML = `
    <div class="phone-notch"></div>
    <div class="phone-top-row">
      <div>
        <div class="phone-ticker">${esc(activeIntern ? shortDisplayName(activeIntern.name).toUpperCase() : 'INTERN')} · LOG</div>
        <div class="phone-sub">${esc(activeIntern?.organizationName?.split('(')[0].trim() || 'Practical Training')}</div>
      </div>
      <span class="lime-badge" style="font-size:11px;padding:3px 8px;">WK ${pad2(weeks.length || 1)}</span>
    </div>
    <div class="phone-tabs">
      <span class="active">Summary</span>
      <span>Weekly</span>
      <span>PDF</span>
    </div>
    <div class="phone-big-stat">${totalHours.toFixed(1)} hrs</div>
    <div class="phone-delta">+${latestWk ? latestWk.totalHours.toFixed(1) : '0.0'} hrs · ${approvedCount}/${weeks.length} weeks verified</div>
    <div class="phone-chart-wrap">${buildSparklineSVG(weeks.map((w) => w.totalHours))}</div>
    <div class="phone-periods">
      ${weeks.slice(-6).map((w, idx, arr) => `<span class="${idx === arr.length - 1 ? 'active' : ''}">W${w.weekNum}</span>`).join('')}
    </div>
    <button class="phone-cta" id="btnHeroPhoneAction">
      ${role === 'intern' ? '+ Log Daily Work' : role === 'supervisor' ? 'Review Pending Weeks' : role === 'admin' ? 'Open User Directory' : 'Sign In to Start'}
    </button>
  `;

  document.getElementById('btnHeroPhoneAction').addEventListener('click', () => {
    if (role === 'intern') openLogFormModal();
    else if (role === 'supervisor' || role === 'admin') {
      document.getElementById('workspace-main')?.scrollIntoView({ behavior: 'smooth' });
    } else openAuthModal('login', 'intern');
  });
}

// =========================================================================
// 3. INTERACTIVE SHOWCASE + 1-2-3-4 + 2x2 METRICS + BLACK CHART + WORKSPACE
// =========================================================================
const SHOWCASE_STEPS = [
  {
    title: 'LOG DAILY TASKS',
    desc: 'Record daily industrial training tasks, logged hours (0–24h), and photo evidence cleanly in seconds.',
  },
  {
    title: 'WEEKLY FOLIOS',
    desc: 'Daily entries are automatically organized into 7-day training weeks anchored on your internship start date.',
  },
  {
    title: 'SUPERVISOR APPROVAL',
    desc: 'Industrial supervisors review an entire week at once — approve in one click or return clear feedback.',
  },
  {
    title: 'OFFICIAL PDF EXPORT',
    desc: 'Generate a ready-to-submit A4 Practical Training Logbook PDF complete with cover page, photos, and signature boxes.',
  },
];

function renderShowcasePhone(stepIdx, weeks) {
  if (stepIdx === 0) {
    return `
      <div class="phone-notch"></div>
      <div class="phone-top-row">
        <div><div class="phone-ticker">DAILY ENTRY</div><div class="phone-sub">MIS Department</div></div>
        <span style="font-size:11px;color:var(--lime);">8.0 HRS</span>
      </div>
      <div class="phone-list-item"><span>RAM Upgrade (Desktop PC)</span><span style="color:var(--lime);">✓</span></div>
      <div class="phone-list-item"><span>Unlock Staff Domain Accounts</span><span style="color:var(--lime);">✓</span></div>
      <div class="phone-list-item"><span>Printer Queue Diagnostics</span><span style="color:var(--lime);">✓</span></div>
      <div class="phone-list-item"><span>Photo Evidence Attached</span><span style="color:#aaa;">JPG</span></div>
      <button class="phone-cta" style="margin-top:10px;" data-showcase-cta="log">+ Submit Today's Log</button>
    `;
  }
  if (stepIdx === 1) {
    return `
      <div class="phone-notch"></div>
      <div class="phone-top-row">
        <div><div class="phone-ticker">WEEKLY TRACKER</div><div class="phone-sub">${weeks.length} Training Weeks</div></div>
      </div>
      <div class="phone-chart-wrap" style="height:130px;">${buildSparklineSVG(weeks.map((w) => w.totalHours))}</div>
      <div class="phone-list-item"><span>Latest Week</span><span style="color:var(--lime);">WEEK ${pad2(weeks.length || 1)}</span></div>
      <button class="phone-cta" style="margin-top:8px;" data-showcase-cta="weeks">Browse All Weeks</button>
    `;
  }
  if (stepIdx === 2) {
    return `
      <div class="phone-notch"></div>
      <div class="phone-top-row">
        <div><div class="phone-ticker">WEEKLY REVIEWS</div><div class="phone-sub">Supervisor Sign-Off</div></div>
      </div>
      ${weeks.slice(-3).reverse().map((w) => `
        <div class="phone-list-item">
          <div>
            <div style="font-weight:600;">Week ${pad2(w.weekNum)}</div>
            <div style="font-size:10px;color:#888;">${w.totalHours.toFixed(1)} hrs · ${w.daysCount} days</div>
          </div>
          <span style="color:${w.status === 'approved' ? '#a9c673' : w.status === 'rejected' ? '#f8a59b' : '#CF801A'};font-weight:700;font-size:10.5px;">
            ${w.status.toUpperCase()}
          </span>
        </div>
      `).join('')}
      <button class="phone-cta" style="margin-top:8px;" data-showcase-cta="supervisor">Open Supervisor Desk</button>
    `;
  }
  return `
    <div class="phone-notch"></div>
    <div class="phone-top-row">
      <div><div class="phone-ticker">A4 PDF LOGBOOK</div><div class="phone-sub">UiTM Practical Training Format</div></div>
    </div>
    <div style="background:#1c1c1c;border-radius:12px;padding:14px;margin:10px 0 14px;text-align:center;">
      <div style="font-size:10px;letter-spacing:1px;color:#888;">UNIVERSITI TEKNOLOGI MARA</div>
      <div style="font-family:var(--heading);font-size:15px;font-weight:700;color:var(--lime);margin:6px 0;">PRACTICAL TRAINING LOGBOOK</div>
      <div style="font-size:11px;color:#aaa;">Cover Page · ${weeks.length} Weekly Sheets · Signature Boxes</div>
    </div>
    <button class="phone-cta" data-showcase-cta="pdf">Export Official PDF</button>
  `;
}

function buildDarkGrowthChartSVG(weeks) {
  const pts = weeks.length ? weeks : [{ weekNum: 1, totalHours: 40 }, { weekNum: 2, totalHours: 32 }];
  let cumulative = 0;
  const cumPoints = pts.map((w) => {
    cumulative += w.totalHours;
    return { weekNum: w.weekNum, cum: cumulative, hrs: w.totalHours };
  });
  const maxCum = Math.max(80, cumulative * 1.15);
  const w = 960;
  const h = 210;
  const padX = 24;
  const stepX = cumPoints.length > 1 ? (w - padX * 2) / (cumPoints.length - 1) : 0;

  const coords = cumPoints.map((p, i) => [
    Math.round(padX + i * stepX),
    Math.round(h - 24 - (p.cum / maxCum) * (h - 56)),
  ]);
  const weeklyCoords = cumPoints.map((p, i) => [
    Math.round(padX + i * stepX),
    Math.round(h - 24 - (p.hrs / 48) * (h - 90)),
  ]);

  const toPath = (arr) => arr.map((c, i) => `${i === 0 ? 'M' : 'L'}${c[0]},${c[1]}`).join(' ');
  const last = coords[coords.length - 1];

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="none" fill="none">
      <line x1="0" y1="68" x2="${w}" y2="68" stroke="rgba(239,224,200,0.18)" stroke-dasharray="5 5" />
      <line x1="0" y1="138" x2="${w}" y2="138" stroke="rgba(239,224,200,0.12)" stroke-dasharray="5 5" />
      <line x1="0" y1="${h - 22}" x2="${w}" y2="${h - 22}" stroke="rgba(239,224,200,0.28)" />
      <path d="${toPath(weeklyCoords)}" stroke="#607A35" stroke-width="2.4" />
      <path d="${toPath(coords)}" stroke="#CF801A" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
      ${coords.map((c, i) => `
        <circle cx="${c[0]}" cy="${c[1]}" r="${i === coords.length - 1 ? 6 : 3.5}" fill="#CF801A" />
        <text x="${c[0]}" y="${h - 4}" text-anchor="middle" fill="#d3bea1" font-size="11" font-family="Inter, sans-serif">WK ${pad2(cumPoints[i].weekNum)}</text>
      `).join('')}
      <rect x="${Math.max(10, last[0] - 96)}" y="${Math.max(8, last[1] - 36)}" width="92" height="26" rx="7" fill="#CF801A" />
      <text x="${Math.max(10, last[0] - 96) + 46}" y="${Math.max(8, last[1] - 36) + 17}" text-anchor="middle" fill="#FAF4EA" font-size="12" font-weight="700" font-family="Space Grotesk, sans-serif">${cumulative.toFixed(0)} HRS</text>
    </svg>
  `;
}

function renderWorkspace() {
  const root = document.getElementById('workspaceContainer');
  const role = state.user?.role || 'guest';

  if (role === 'supervisor') {
    renderSupervisorWorkspace(root);
    return;
  }
  if (role === 'admin') {
    renderAdminWorkspace(root);
    return;
  }

  const isGuest = role === 'guest';
  const intern = !isGuest
    ? state.user
    : state.users.find((u) => u.id === 'user-intern-1') || {
      name: 'Alif Isykandar',
      departmentId: 'dept-mis',
      organizationName: 'CTRM (Composites Technology Research Malaysia)',
      trainingStart: '2026-09-07',
    };

  const weeks = groupLogsByWeeks(state.logs, intern.trainingStart);
  const totalHours = state.logs.reduce((s, l) => s + Number(l.hours || 0), 0);
  const approvedWeeks = weeks.filter((w) => w.status === 'approved').length;
  const pendingWeeks = weeks.filter((w) => w.status === 'pending').length;
  const completionPct = weeks.length ? Math.round((approvedWeeks / weeks.length) * 100) : 0;

  const filteredLogs = state.logs.filter((l) => {
    if (state.logFilters.from && l.logDate < state.logFilters.from) return false;
    if (state.logFilters.to && l.logDate > state.logFilters.to) return false;
    if (state.logFilters.status && l.status !== state.logFilters.status) return false;
    if (state.logFilters.query) {
      const q = state.logFilters.query.toLowerCase();
      if (!l.taskDescription.toLowerCase().includes(q) && !l.logDate.includes(q)) return false;
    }
    return true;
  });

  root.innerHTML = `
    <!-- WHITE ROUNDED INTERACTIVE FEATURE SHOWCASE (Mirrors 00:01 - 00:08) -->
    <section class="page-section" id="feature-showcase">
      <div class="showcase-card">
        <div class="showcase-steps">
          ${SHOWCASE_STEPS.map((st, idx) => `
            <div class="showcase-step ${state.showcaseStep === idx ? 'active' : ''}" data-showcase-step="${idx}">
              <h3>${st.title}</h3>
              <p>${st.desc}</p>
            </div>
          `).join('')}
        </div>
        <div class="phone-mockup" id="showcasePhone">
          ${renderShowcasePhone(state.showcaseStep, weeks)}
        </div>
      </div>
    </section>

    <!-- MONUMENTAL 1 2 3 4 WORKFLOW STRIP (Mirrors 00:09 - 00:10) -->
    <section class="page-section">
      <div class="steps-4-grid">
        <div class="step-col">
          <div class="step-big-num">1</div>
          <h4>Daily Logs</h4>
          <p>Record each workday's activities, hours worked, and key learnings in clean bullet points.</p>
        </div>
        <div class="step-col">
          <div class="step-big-num">2</div>
          <h4>Photo Proof</h4>
          <p>Attach weekly photo evidence directly from your laptop or phone for your supervisor.</p>
        </div>
        <div class="step-col">
          <div class="step-big-num">3</div>
          <h4>Weekly Sign-Off</h4>
          <p>Your industrial supervisor reviews and approves each complete week with instant status updates.</p>
        </div>
        <div class="step-col">
          <div class="step-big-num">4</div>
          <h4>Official PDF</h4>
          <p>Export your formatted UiTM Practical Training Logbook cover page and weekly sheets anytime.</p>
        </div>
      </div>
    </section>

    <!-- 2x2 PURE WHITE ACHIEVEMENTS / LIVE METRICS GRID (Mirrors 00:11 - 00:13) -->
    <section class="page-section">
      <h2 class="section-label-caps">Training Overview</h2>
      <div class="metrics-2x2">
        <div class="metric-tile">
          <div class="metric-tile-top">Total Logged Hours</div>
          <div class="metric-tile-mid">
            <svg class="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>
            <div class="metric-big-val">${totalHours.toFixed(0)}h</div>
          </div>
          <div class="metric-tile-desc">Cumulative industrial training hours recorded across ${state.logs.length} daily entries.</div>
        </div>
        <div class="metric-tile">
          <div class="metric-tile-top">Training Weeks</div>
          <div class="metric-tile-mid">
            <svg class="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            <div class="metric-big-val">${pad2(weeks.length)}</div>
          </div>
          <div class="metric-tile-desc">Organized into 7-day folios starting ${intern.trainingStart ? formatDisplayDate(intern.trainingStart) : 'from your first log'}.</div>
        </div>
        <div class="metric-tile">
          <div class="metric-tile-top">Pending Review</div>
          <div class="metric-tile-mid">
            <svg class="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            <div class="metric-big-val">${pad2(pendingWeeks)}</div>
          </div>
          <div class="metric-tile-desc">Weeks awaiting sign-off by ${esc(userName(intern.supervisorId))}.</div>
        </div>
        <div class="metric-tile">
          <div class="metric-tile-top">Verified Progress</div>
          <div class="metric-tile-mid">
            <svg class="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 5-5"/></svg>
            <div class="metric-big-val">${completionPct}%</div>
          </div>
          <div class="metric-tile-desc">${approvedWeeks} of ${weeks.length} logged weeks officially approved by your supervisor.</div>
        </div>
      </div>
    </section>

    <!-- MATTE-BLACK HOURS GROWTH ANALYTICS CARD (Mirrors 00:14 - 00:15) -->
    <section class="page-section" id="hours-analytics">
      <div class="dark-chart-card">
        <div class="dark-chart-head">
          <h2>YOUR CUMULATIVE INTERNSHIP HOURS &amp; WEEKLY CONSISTENCY AT A GLANCE</h2>
          <p>Track how your weekly logged hours build over your practical training period at ${esc(intern.organizationName || 'your host organization')}. Every approved week moves you closer to your final submission.</p>
        </div>
        <div class="dark-chart-canvas">
          ${buildDarkGrowthChartSVG(weeks)}
        </div>
      </div>
    </section>

    <!-- STUDENT WEEKLY FOLIOS WORKSPACE -->
    <section class="page-section" id="workspace-main">
      <div class="workspace-card">
        <div class="workspace-header">
          <div>
            <h2 class="workspace-title">Weekly Logbook Folios</h2>
            <p class="workspace-sub">${esc(intern.name)} &middot; ${esc(deptName(intern.departmentId))} &middot; Click any week to inspect daily entries</p>
          </div>
          <div class="workspace-actions">
            ${!isGuest ? `
              <button class="btn btn-lime" id="btnNewLogMain">+ Submit Work Log</button>
              <button class="btn btn-outline" id="btnTrainingInfoMain">My Training Info</button>
              <button class="btn btn-dark" id="btnExportPdfMain">Export PDF</button>
            ` : `
              <button class="btn btn-lime" id="btnGuestLoginMain">Sign In to Log Work</button>
            `}
          </div>
        </div>

        ${weeks.length === 0 ? `
          <div class="empty-state">
            <h3>No work logs yet</h3>
            <p>Submit your first daily log to create Week 01.</p>
          </div>
        ` : `
          <div class="weeks-grid">
            ${weeks.slice().reverse().map((wk) => {
              const realIdx = weeks.findIndex((x) => x.weekNum === wk.weekNum);
              return `
                <article class="week-card" data-open-week="${realIdx}">
                  <div class="week-card-top">
                    <span class="week-num-pill">WEEK ${pad2(wk.weekNum)}</span>
                    <span class="status-pill status-${wk.status}">${wk.status}</span>
                  </div>
                  ${wk.image ? `<div class="week-card-thumb"><img src="${esc(wk.image)}" alt="Week ${wk.weekNum} photo" loading="lazy" /></div>` : ''}
                  <div class="week-card-range">${esc(wk.formattedRange)}</div>
                  <p class="week-card-preview">${esc(wk.preview)}</p>
                  <div class="week-card-foot">
                    <span>${wk.totalHours.toFixed(1)} hrs &middot; ${wk.daysCount} days</span>
                    <span>Inspect &rarr;</span>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        `}
      </div>

      <!-- ALL DAILY WORK LOGS TABLE -->
      <div class="workspace-card" id="all-logs-section">
        <div class="workspace-header" style="margin-bottom:20px;">
          <div>
            <h2 class="workspace-title">Daily Work Logs</h2>
            <p class="workspace-sub">Filter by date range, status, or search keywords across all entries</p>
          </div>
          ${!isGuest ? `<button class="btn btn-lime btn-sm" id="btnNewLogTable">+ Add Entry</button>` : ''}
        </div>

        <div class="filter-bar">
          <div class="field-group" style="flex:1.6;">
            <label class="field-label" for="fltQuery">Search Tasks</label>
            <input class="input" id="fltQuery" type="text" placeholder="Search activity or date..." value="${esc(state.logFilters.query)}" />
          </div>
          <div class="field-group">
            <label class="field-label" for="fltFrom">From Date</label>
            <input class="input" id="fltFrom" type="date" value="${esc(state.logFilters.from)}" />
          </div>
          <div class="field-group">
            <label class="field-label" for="fltTo">To Date</label>
            <input class="input" id="fltTo" type="date" value="${esc(state.logFilters.to)}" />
          </div>
          <div class="field-group">
            <label class="field-label" for="fltStatus">Status</label>
            <select class="select" id="fltStatus">
              <option value="">All Statuses</option>
              <option value="pending" ${state.logFilters.status === 'pending' ? 'selected' : ''}>Pending</option>
              <option value="approved" ${state.logFilters.status === 'approved' ? 'selected' : ''}>Approved</option>
              <option value="rejected" ${state.logFilters.status === 'rejected' ? 'selected' : ''}>Rejected</option>
            </select>
          </div>
          ${(state.logFilters.from || state.logFilters.to || state.logFilters.status || state.logFilters.query)
            ? `<button class="btn btn-subtle btn-sm" id="btnClearFilters">Clear</button>` : ''}
        </div>

        <div class="table-wrap">
          <table class="clean-table">
            <thead>
              <tr>
                <th>Date</th>
                <th style="width:46%;">Task Description</th>
                <th>Photo</th>
                <th>Hours</th>
                <th>Status</th>
                ${!isGuest ? '<th>Actions</th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${filteredLogs.length === 0 ? `
                <tr><td colspan="${isGuest ? 5 : 6}" style="text-align:center;color:var(--muted);padding:28px;">No matching work logs found.</td></tr>
              ` : filteredLogs.map((log) => `
                <tr>
                  <td style="white-space:nowrap;font-weight:600;">${formatDisplayDate(log.logDate)}</td>
                  <td>
                    <ul style="margin:0;padding-left:18px;color:var(--ink-soft);">
                      ${extractBullets(log.taskDescription).map((b) => `<li style="margin-bottom:3px;">${esc(b)}</li>`).join('')}
                    </ul>
                  </td>
                  <td>
                    ${log.imagePath
                      ? `<img src="${esc(log.imagePath)}" alt="Evidence" class="table-thumb" data-lightbox-src="${esc(log.imagePath)}" data-lightbox-cap="${formatDisplayDate(log.logDate)}" />`
                      : `<span style="font-size:12px;color:var(--muted);">No Photo</span>`}
                  </td>
                  <td style="white-space:nowrap;font-weight:600;">${Number(log.hours).toFixed(1)}h</td>
                  <td>
                    <span class="status-pill status-${log.status}">${log.status}</span>
                    ${log.status === 'rejected' && log.comment ? `
                      <div class="feedback-box"><strong>Feedback:</strong> ${esc(log.comment)}</div>
                    ` : ''}
                  </td>
                  ${!isGuest ? `
                    <td style="white-space:nowrap;">
                      <button class="inline-action-btn" data-edit-log="${esc(log.id)}">Edit</button>
                      <button class="inline-action-btn danger" data-delete-log="${esc(log.id)}">Delete</button>
                    </td>
                  ` : ''}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `;

  // Bind Showcase step interactions
  root.querySelectorAll('[data-showcase-step]').forEach((el) => {
    el.addEventListener('click', () => {
      state.showcaseStep = Number(el.dataset.showcaseStep);
      renderWorkspace();
    });
  });

  root.querySelector('[data-showcase-cta]')?.addEventListener('click', async (e) => {
    const action = e.currentTarget.dataset.showcaseCta;
    if (action === 'log') openLogFormModal();
    else if (action === 'weeks') document.getElementById('workspace-main')?.scrollIntoView({ behavior: 'smooth' });
    else if (action === 'supervisor') {
      await Store.quickSwitchRole('supervisor');
      await refreshData();
      showToast('Switched to Supervisor Desk', 'success');
    } else if (action === 'pdf') handleExportPDF();
  });

  // Workspace bindings
  root.querySelector('#btnNewLogMain')?.addEventListener('click', () => openLogFormModal());
  root.querySelector('#btnNewLogTable')?.addEventListener('click', () => openLogFormModal());
  root.querySelector('#btnTrainingInfoMain')?.addEventListener('click', openTrainingInfoModal);
  root.querySelector('#btnExportPdfMain')?.addEventListener('click', () => handleExportPDF());
  root.querySelector('#btnGuestLoginMain')?.addEventListener('click', () => openAuthModal('login', 'intern'));

  root.querySelectorAll('[data-open-week]').forEach((card) => {
    card.addEventListener('click', () => openWeekInspector(weeks, Number(card.dataset.openWeek), intern));
  });

  const bindFilter = (id, key) => {
    const el = root.querySelector(id);
    if (!el) return;
    el.addEventListener(key === 'query' ? 'input' : 'change', () => {
      state.logFilters[key] = el.value;
      renderWorkspace();
      if (key === 'query') {
        const nextEl = document.getElementById('fltQuery');
        nextEl?.focus();
        nextEl?.setSelectionRange(nextEl.value.length, nextEl.value.length);
      }
    });
  };
  bindFilter('#fltQuery', 'query');
  bindFilter('#fltFrom', 'from');
  bindFilter('#fltTo', 'to');
  bindFilter('#fltStatus', 'status');

  root.querySelector('#btnClearFilters')?.addEventListener('click', () => {
    state.logFilters = { from: '', to: '', status: '', query: '' };
    renderWorkspace();
  });

  root.querySelectorAll('[data-edit-log]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const log = state.logs.find((l) => l.id === btn.dataset.editLog);
      if (log) openLogFormModal(log);
    });
  });

  root.querySelectorAll('[data-delete-log]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this work log permanently?')) return;
      await Store.deleteLog(btn.dataset.deleteLog);
      showToast('Work log deleted.', 'success');
      await refreshData();
    });
  });

  root.querySelectorAll('[data-lightbox-src]').forEach((img) => {
    img.addEventListener('click', () => openLightboxModal(img.dataset.lightboxSrc, img.dataset.lightboxCap));
  });
}

// =========================================================================
// SUPERVISOR WORKSPACE
// =========================================================================
function collectSupervisorWeeks(statusFilter = 'all', internIdFilter = '') {
  const myInterns = state.users.filter((u) => u.role === 'intern' && u.supervisorId === state.user?.id);
  const items = [];
  for (const intern of myInterns) {
    if (internIdFilter && intern.id !== internIdFilter) continue;
    const internLogs = state.logs.filter((l) => l.userId === intern.id);
    const weeks = groupLogsByWeeks(internLogs, intern.trainingStart);
    for (const wk of weeks) {
      if (statusFilter !== 'all' && wk.status !== statusFilter) continue;
      items.push({ intern, week: wk, allWeeks: weeks });
    }
  }
  return items.sort((a, b) => b.week.startDate.localeCompare(a.week.startDate));
}

function renderSupervisorWorkspace(root) {
  const myInterns = state.users.filter((u) => u.role === 'intern' && u.supervisorId === state.user.id);
  const pendingCount = collectSupervisorWeeks('pending').length;
  const approvedCount = collectSupervisorWeeks('approved').length;
  const rejectedCount = collectSupervisorWeeks('rejected').length;
  const displayed = collectSupervisorWeeks(state.supervisorFilter, state.supervisorInternId);

  root.innerHTML = `
    <section class="page-section">
      <h2 class="section-label-caps">Supervisor Overview</h2>
      <div class="metrics-2x2">
        <div class="metric-tile">
          <div class="metric-tile-top">Pending Weekly Reviews</div>
          <div class="metric-tile-mid">
            <svg class="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>
            <div class="metric-big-val">${pad2(pendingCount)}</div>
          </div>
          <div class="metric-tile-desc">Weekly logbooks waiting for your verification and sign-off.</div>
        </div>
        <div class="metric-tile">
          <div class="metric-tile-top">Approved Weeks</div>
          <div class="metric-tile-mid">
            <svg class="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 5-5"/></svg>
            <div class="metric-big-val">${pad2(approvedCount)}</div>
          </div>
          <div class="metric-tile-desc">Verified training weeks across your assigned interns.</div>
        </div>
        <div class="metric-tile">
          <div class="metric-tile-top">Returned for Revision</div>
          <div class="metric-tile-mid">
            <svg class="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
            <div class="metric-big-val">${pad2(rejectedCount)}</div>
          </div>
          <div class="metric-tile-desc">Weeks sent back to students with revision comments.</div>
        </div>
        <div class="metric-tile">
          <div class="metric-tile-top">Assigned Interns</div>
          <div class="metric-tile-mid">
            <svg class="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            <div class="metric-big-val">${pad2(myInterns.length)}</div>
          </div>
          <div class="metric-tile-desc">${esc(deptName(state.user.departmentId))}</div>
        </div>
      </div>
    </section>

    <section class="page-section" id="workspace-main">
      <div class="workspace-card">
        <div class="workspace-header">
          <div>
            <h2 class="workspace-title">Weekly Log Reviews</h2>
            <p class="workspace-sub">Approve or return an entire training week per intern</p>
          </div>
          <div class="workspace-actions">
            <div class="tab-strip">
              ${['pending', 'approved', 'rejected', 'all'].map((t) => `
                <button class="tab-btn ${state.supervisorFilter === t ? 'active' : ''}" data-sup-tab="${t}">
                  ${t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              `).join('')}
            </div>
            <select class="select" id="supInternFilter" style="width:auto;min-width:185px;">
              <option value="">All Assigned Interns</option>
              ${myInterns.map((i) => `<option value="${esc(i.id)}" ${state.supervisorInternId === i.id ? 'selected' : ''}>${esc(i.name)}</option>`).join('')}
            </select>
          </div>
        </div>

        ${displayed.length === 0 ? `
          <div class="empty-state">
            <h3>All caught up</h3>
            <p>No ${state.supervisorFilter === 'all' ? '' : state.supervisorFilter} weekly logbooks found.</p>
          </div>
        ` : `
          <div class="review-grid">
            ${displayed.map(({ intern, week }) => `
              <article class="review-card">
                <div class="review-card-top">
                  <div>
                    <strong style="font-family:var(--heading);font-size:20px;">${esc(intern.name)}</strong>
                    <div style="font-size:12.5px;color:var(--muted);">
                      ${esc(deptName(intern.departmentId))} &middot; ID: ${esc(intern.studentId || '—')} &middot; ${week.totalHours.toFixed(1)} hrs
                    </div>
                  </div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <span class="week-num-pill">WEEK ${pad2(week.weekNum)} (${esc(week.formattedRange)})</span>
                    <span class="status-pill status-${week.status}">${week.status}</span>
                    <button class="btn btn-outline btn-sm" data-sup-inspect="${esc(intern.id)}|${week.weekNum}">Inspect</button>
                  </div>
                </div>

                <div class="review-body-grid">
                  <div>
                    ${week.daysList.map((day) => `
                      <div style="margin-bottom:12px;">
                        <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;color:var(--ink);margin-bottom:3px;">
                          ${esc(day.header.short)}
                        </div>
                        <ul style="margin:0;padding-left:18px;font-size:13.5px;color:var(--ink-soft);">
                          ${day.entries.flatMap((e) => extractBullets(e.taskDescription)).map((b) => `<li style="margin-bottom:2px;">${esc(b)}</li>`).join('')}
                        </ul>
                      </div>
                    `).join('')}
                  </div>

                  <div>
                    <div class="field-label" style="margin-bottom:8px;">Weekly Photo</div>
                    ${week.image ? `
                      <img src="${esc(week.image)}" alt="Weekly evidence" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:10px;border:1px solid var(--border);cursor:zoom-in;" data-lightbox-src="${esc(week.image)}" data-lightbox-cap="${esc(intern.name)} · Week ${week.weekNum}" />
                    ` : `
                      <div style="padding:24px 12px;text-align:center;border:1px dashed #cfcfc9;border-radius:10px;font-size:12px;color:var(--muted);">No photo attached</div>
                    `}
                  </div>
                </div>

                ${week.feedback ? `<div class="feedback-box"><strong>Previous Feedback:</strong> ${esc(week.feedback)}</div>` : ''}

                <div class="review-actions-bar">
                  <button class="btn btn-lime" data-sup-approve="${esc(intern.id)}|${week.startDate}|${week.endDate}|${week.weekNum}">
                    Approve Week ✓
                  </button>
                  <form class="sup-reject-form" data-sup-reject="${esc(intern.id)}|${week.startDate}|${week.endDate}|${week.weekNum}" style="display:flex;gap:8px;flex:1;min-width:240px;align-items:center;flex-wrap:wrap;">
                    <input class="input" type="text" name="reason" required placeholder="Reason for rejecting this week..." style="flex:1;min-width:190px;" />
                    <button type="submit" class="btn btn-danger">Reject Week ✗</button>
                  </form>
                </div>
              </article>
            `).join('')}
          </div>
        `}
      </div>

      <div class="workspace-card" id="supervised-interns">
        <div class="workspace-header" style="margin-bottom:18px;">
          <div>
            <h2 class="workspace-title">My Assigned Interns</h2>
            <p class="workspace-sub">Students currently supervised under your department</p>
          </div>
        </div>
        <div class="table-wrap">
          <table class="clean-table">
            <thead>
              <tr><th>Student</th><th>Student ID</th><th>Email</th><th>Organization</th><th>Total Hours</th><th>Training Period</th></tr>
            </thead>
            <tbody>
              ${myInterns.length === 0 ? `<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:24px;">No interns assigned yet.</td></tr>` : myInterns.map((intern) => {
                const hrs = state.logs.filter((l) => l.userId === intern.id).reduce((s, l) => s + Number(l.hours || 0), 0);
                return `
                  <tr>
                    <td style="font-weight:600;">${esc(intern.name)}</td>
                    <td>${esc(intern.studentId || '—')}</td>
                    <td style="color:var(--muted);">${esc(intern.email)}</td>
                    <td>${esc(intern.organizationName || '—')}</td>
                    <td style="font-weight:600;">${hrs.toFixed(1)} hrs</td>
                    <td style="white-space:nowrap;">${intern.trainingStart ? `${formatDisplayDate(intern.trainingStart)} — ${formatDisplayDate(intern.trainingEnd)}` : '—'}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `;

  root.querySelectorAll('[data-sup-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.supervisorFilter = btn.dataset.supTab;
      renderWorkspace();
    });
  });

  root.querySelector('#supInternFilter')?.addEventListener('change', (e) => {
    state.supervisorInternId = e.target.value;
    renderWorkspace();
  });

  root.querySelectorAll('[data-sup-inspect]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [internId, wkNumStr] = btn.dataset.supInspect.split('|');
      const intern = state.users.find((u) => u.id === internId);
      const weeks = groupLogsByWeeks(state.logs.filter((l) => l.userId === internId), intern.trainingStart);
      const idx = weeks.findIndex((w) => w.weekNum === Number(wkNumStr));
      openWeekInspector(weeks, Math.max(0, idx), intern);
    });
  });

  root.querySelectorAll('[data-sup-approve]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const [internId, start, end, wkNum] = btn.dataset.supApprove.split('|');
      if (!confirm(`Approve all work logs in Week ${wkNum}?`)) return;
      await Store.approveWeek(internId, start, end);
      showToast(`Week ${wkNum} approved!`, 'success');
      await refreshData();
    });
  });

  root.querySelectorAll('.sup-reject-form').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const [internId, start, end, wkNum] = form.dataset.supReject.split('|');
      const reason = form.querySelector('input[name="reason"]').value;
      await Store.rejectWeek(internId, start, end, reason);
      showToast(`Week ${wkNum} returned with feedback.`, 'success');
      await refreshData();
    });
  });

  root.querySelectorAll('[data-lightbox-src]').forEach((img) => {
    img.addEventListener('click', () => openLightboxModal(img.dataset.lightboxSrc, img.dataset.lightboxCap));
  });
}

// =========================================================================
// SYSTEM ADMINISTRATOR WORKSPACE (Clean — ZERO hosting/cloud UI)
// =========================================================================
function renderAdminWorkspace(root) {
  const allInterns = state.users.filter((u) => u.role === 'intern');
  const allSupervisors = state.users.filter((u) => u.role === 'supervisor');

  const filterUser = (u) => {
    if (state.adminDeptId && u.departmentId !== state.adminDeptId) return false;
    if (state.adminSearch) {
      const q = state.adminSearch.toLowerCase();
      if (!u.name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
    }
    return true;
  };

  const interns = allInterns.filter(filterUser);
  const supervisors = allSupervisors.filter(filterUser);
  const totalHours = state.logs.reduce((s, l) => s + Number(l.hours || 0), 0);

  root.innerHTML = `
    <section class="page-section">
      <h2 class="section-label-caps">System Overview</h2>
      <div class="metrics-2x2">
        <div class="metric-tile">
          <div class="metric-tile-top">Registered Students</div>
          <div class="metric-tile-mid">
            <svg class="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
            <div class="metric-big-val">${pad2(allInterns.length)}</div>
          </div>
          <div class="metric-tile-desc">Active student accounts logging daily practical training.</div>
        </div>
        <div class="metric-tile">
          <div class="metric-tile-top">Supervisors</div>
          <div class="metric-tile-mid">
            <svg class="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>
            <div class="metric-big-val">${pad2(allSupervisors.length)}</div>
          </div>
          <div class="metric-tile-desc">Industrial supervisors verifying weekly submissions.</div>
        </div>
        <div class="metric-tile">
          <div class="metric-tile-top">Total Work Logs</div>
          <div class="metric-tile-mid">
            <svg class="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            <div class="metric-big-val">${state.logs.length}</div>
          </div>
          <div class="metric-tile-desc">${totalHours.toFixed(1)} cumulative training hours across all students.</div>
        </div>
        <div class="metric-tile">
          <div class="metric-tile-top">Departments</div>
          <div class="metric-tile-mid">
            <svg class="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
            <div class="metric-big-val">${pad2(state.departments.length)}</div>
          </div>
          <div class="metric-tile-desc">Active organizational departments configured in the directory.</div>
        </div>
      </div>
    </section>

    <section class="page-section" id="workspace-main">
      <div class="workspace-card">
        <div class="workspace-header" style="margin-bottom:20px;">
          <div>
            <h2 class="workspace-title">User Directory</h2>
            <p class="workspace-sub">Search accounts, assign departments &amp; supervisors, or remove users</p>
          </div>
        </div>

        <div class="filter-bar">
          <div class="field-group" style="flex:2;">
            <label class="field-label" for="admSearch">Search Name or Email</label>
            <input class="input" id="admSearch" type="text" placeholder="e.g. Alif or alif@gmail.com" value="${esc(state.adminSearch)}" />
          </div>
          <div class="field-group">
            <label class="field-label" for="admDept">Department</label>
            <select class="select" id="admDept">
              <option value="">All Departments</option>
              ${state.departments.map((d) => `<option value="${esc(d.id)}" ${state.adminDeptId === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
            </select>
          </div>
          ${(state.adminSearch || state.adminDeptId) ? `<button class="btn btn-subtle btn-sm" id="btnAdmClear">Clear</button>` : ''}
        </div>

        <h3 style="font-family:var(--heading);font-size:20px;margin:26px 0 12px;text-transform:uppercase;">Manage Students (Interns)</h3>
        <div class="table-wrap" style="margin-bottom:34px;">
          <table class="clean-table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Department</th><th>Assigned Supervisor</th><th>Joined</th><th>Action</th></tr>
            </thead>
            <tbody>
              ${interns.length === 0 ? `<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:24px;">No matching students found.</td></tr>` : interns.map((u) => `
                <tr>
                  <td>
                    <div style="font-weight:600;">${esc(u.name)}</div>
                    <div style="font-size:11.5px;color:var(--muted);">${esc(u.studentId || 'No ID')}</div>
                  </td>
                  <td style="color:var(--muted);">${esc(u.email)}</td>
                  <td>
                    <select class="select" style="padding:7px 10px;font-size:12.5px;" data-assign-dept="${esc(u.id)}">
                      <option value="">Not Assigned</option>
                      ${state.departments.map((d) => `<option value="${esc(d.id)}" ${u.departmentId === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
                    </select>
                  </td>
                  <td>
                    <select class="select" style="padding:7px 10px;font-size:12.5px;" data-assign-sup="${esc(u.id)}">
                      <option value="">Unassigned</option>
                      ${allSupervisors.map((s) => `<option value="${esc(s.id)}" ${u.supervisorId === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
                    </select>
                  </td>
                  <td style="white-space:nowrap;color:var(--muted);">${formatDisplayDate((u.createdAt || '').slice(0, 10))}</td>
                  <td>
                    <button class="btn btn-danger btn-sm" data-del-user="${esc(u.id)}" data-del-name="${esc(u.name)}">Delete</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <h3 style="font-family:var(--heading);font-size:20px;margin:0 0 12px;text-transform:uppercase;">Manage Supervisors</h3>
        <div class="table-wrap">
          <table class="clean-table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Department</th><th>Interns</th><th>Joined</th><th>Action</th></tr>
            </thead>
            <tbody>
              ${supervisors.length === 0 ? `<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:24px;">No matching supervisors found.</td></tr>` : supervisors.map((u) => {
                const count = allInterns.filter((i) => i.supervisorId === u.id).length;
                return `
                  <tr>
                    <td style="font-weight:600;">${esc(u.name)}</td>
                    <td style="color:var(--muted);">${esc(u.email)}</td>
                    <td>
                      <select class="select" style="padding:7px 10px;font-size:12.5px;" data-assign-dept="${esc(u.id)}">
                        <option value="">Not Assigned</option>
                        ${state.departments.map((d) => `<option value="${esc(d.id)}" ${u.departmentId === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
                      </select>
                    </td>
                    <td>${count} student${count === 1 ? '' : 's'}</td>
                    <td style="white-space:nowrap;color:var(--muted);">${formatDisplayDate((u.createdAt || '').slice(0, 10))}</td>
                    <td>
                      <button class="btn btn-danger btn-sm" data-del-user="${esc(u.id)}" data-del-name="${esc(u.name)}">Delete</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="workspace-card" id="admin-departments">
        <div class="workspace-header" style="margin-bottom:18px;">
          <div>
            <h2 class="workspace-title">Departments</h2>
            <p class="workspace-sub">Add departments for student and supervisor placement</p>
          </div>
        </div>
        <form id="addDeptForm" class="filter-bar" style="max-width:600px;">
          <div class="field-group">
            <label class="field-label" for="newDeptName">New Department Name</label>
            <input class="input" id="newDeptName" type="text" required placeholder="e.g. Software Engineering" />
          </div>
          <button type="submit" class="btn btn-lime">+ Add Department</button>
        </form>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
          ${state.departments.map((d) => `<span class="role-chip" style="cursor:default;">${esc(d.name)}</span>`).join('')}
        </div>
      </div>
    </section>
  `;

  const searchInput = root.querySelector('#admSearch');
  searchInput?.addEventListener('input', () => {
    state.adminSearch = searchInput.value;
    renderWorkspace();
    const next = document.getElementById('admSearch');
    next?.focus();
    next?.setSelectionRange(next.value.length, next.value.length);
  });

  root.querySelector('#admDept')?.addEventListener('change', (e) => {
    state.adminDeptId = e.target.value;
    renderWorkspace();
  });

  root.querySelector('#btnAdmClear')?.addEventListener('click', () => {
    state.adminSearch = '';
    state.adminDeptId = '';
    renderWorkspace();
  });

  root.querySelectorAll('[data-assign-dept]').forEach((sel) => {
    sel.addEventListener('change', async () => {
      const uid = sel.dataset.assignDept;
      const u = state.users.find((x) => x.id === uid);
      await Store.updateUserAssignment(uid, { departmentId: sel.value, supervisorId: u?.supervisorId });
      showToast('Department updated.', 'success');
      await refreshData();
    });
  });

  root.querySelectorAll('[data-assign-sup]').forEach((sel) => {
    sel.addEventListener('change', async () => {
      const uid = sel.dataset.assignSup;
      const u = state.users.find((x) => x.id === uid);
      await Store.updateUserAssignment(uid, { departmentId: u?.departmentId, supervisorId: sel.value });
      showToast('Supervisor assignment updated.', 'success');
      await refreshData();
    });
  });

  root.querySelectorAll('[data-del-user]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const name = btn.dataset.delName;
      if (!confirm(`WARNING: Permanently delete ${name} and all their logs?`)) return;
      await Store.deleteUser(btn.dataset.delUser);
      showToast(`Deleted user ${name}.`, 'success');
      await refreshData();
    });
  });

  root.querySelector('#addDeptForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await Store.addDepartment(root.querySelector('#newDeptName').value);
      showToast('Department added.', 'success');
      await refreshData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// =========================================================================
// WEEK INSPECTOR DRAWER
// =========================================================================
function openWeekInspector(weeks, weekIndex, intern) {
  state.inspector = {
    open: true,
    weeks,
    weekIndex: Math.max(0, Math.min(weeks.length - 1, weekIndex)),
    intern,
    rejectOpen: false,
  };
  renderInspector();
  const el = document.getElementById('weekInspector');
  el.classList.add('open');
  el.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeWeekInspector() {
  state.inspector.open = false;
  const el = document.getElementById('weekInspector');
  el.classList.remove('open');
  el.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

function refreshOpenInspector() {
  const intern = state.users.find((u) => u.id === state.inspector.intern?.id) || state.inspector.intern;
  if (!intern) return closeWeekInspector();
  const weeks = groupLogsByWeeks(state.logs.filter((l) => l.userId === intern.id), intern.trainingStart);
  if (!weeks.length) return closeWeekInspector();
  state.inspector.weeks = weeks;
  state.inspector.intern = intern;
  state.inspector.weekIndex = Math.min(state.inspector.weekIndex, weeks.length - 1);
  renderInspector();
}

function renderInspector() {
  const { weeks, weekIndex, intern, rejectOpen } = state.inspector;
  const week = weeks[weekIndex];
  if (!week) return closeWeekInspector();

  const isOwnIntern = state.user?.role === 'intern' && state.user.id === intern.id;
  const isSupervisor = state.user?.role === 'supervisor' && intern.supervisorId === state.user.id;

  const drawer = document.getElementById('weekInspectorContent');
  drawer.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
      <button class="btn btn-subtle btn-sm" id="btnInspClose">&larr; Back</button>
      <div style="display:flex;gap:8px;align-items:center;">
        <button class="btn btn-outline btn-sm" id="btnInspPrev" ${weekIndex === 0 ? 'disabled' : ''}>&larr; Prev</button>
        <button class="btn btn-outline btn-sm" id="btnInspNext" ${weekIndex >= weeks.length - 1 ? 'disabled' : ''}>Next &rarr;</button>
      </div>
    </div>

    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
      <span class="week-num-pill">WEEK ${pad2(week.weekNum)}</span>
      <span class="status-pill status-${week.status}">${week.status}</span>
    </div>

    <h2 style="font-family:var(--heading);font-size:32px;margin:4px 0 4px;">${esc(week.formattedRange)}</h2>
    <p style="font-size:13px;color:var(--muted);margin:0 0 18px;">
      ${esc(intern.name)} &middot; ${esc(deptName(intern.departmentId))} &middot; <strong>${week.totalHours.toFixed(1)} hrs</strong> (${week.daysCount} days)
    </p>

    ${week.image ? `
      <div style="margin-bottom:20px;">
        <img src="${esc(week.image)}" alt="Weekly photo evidence" style="width:100%;max-height:240px;object-fit:cover;border-radius:14px;border:1px solid var(--border);cursor:zoom-in;" id="inspPhoto" />
      </div>
    ` : ''}

    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:24px;">
      ${isOwnIntern ? `
        <button class="btn btn-lime" id="btnInspAddLog">+ Add Log in Week ${pad2(week.weekNum)}</button>
        <button class="btn btn-dark" id="btnInspPdf">Export Week PDF</button>
      ` : isSupervisor ? `
        <button class="btn btn-lime" id="btnInspApprove">Approve Week ${pad2(week.weekNum)} ✓</button>
        <button class="btn btn-danger" id="btnInspRejectToggle">Reject Week ✗</button>
      ` : ''}
    </div>

    ${isSupervisor && rejectOpen ? `
      <form id="inspRejectForm" class="day-entry-box" style="border-color:#fecdd3;background:#fff1f2;">
        <label class="field-label" for="inspRejectText">Feedback for ${esc(intern.name)}</label>
        <textarea class="textarea" id="inspRejectText" required placeholder="Explain what should be revised..." style="margin:8px 0 10px;"></textarea>
        <div style="display:flex;gap:8px;">
          <button type="submit" class="btn btn-danger btn-sm">Confirm Reject</button>
          <button type="button" class="btn btn-subtle btn-sm" id="btnInspRejectCancel">Cancel</button>
        </div>
      </form>
    ` : ''}

    ${week.feedback ? `<div class="feedback-box" style="margin-bottom:18px;"><strong>Supervisor Feedback:</strong> ${esc(week.feedback)}</div>` : ''}

    <h3 style="font-family:var(--heading);font-size:15px;text-transform:uppercase;margin:0 0 12px;">Daily Entries</h3>
    ${week.daysList.map((day) => {
      const dayHrs = day.entries.reduce((s, e) => s + Number(e.hours || 0), 0);
      return `
        <div class="day-entry-box">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-size:12.5px;text-transform:uppercase;">${esc(day.header.full)}</strong>
            <div style="display:flex;align-items:center;gap:8px;">
              <span style="font-size:12px;color:var(--muted);font-weight:600;">${dayHrs.toFixed(1)}h</span>
              ${isOwnIntern && day.entries.length === 1 ? `
                <button class="inline-action-btn" data-insp-edit="${esc(day.entries[0].id)}">Edit</button>
                <button class="inline-action-btn danger" data-insp-del="${esc(day.entries[0].id)}">Delete</button>
              ` : ''}
            </div>
          </div>
          <ul style="margin:0;padding-left:18px;font-size:13.5px;color:var(--ink-soft);">
            ${day.entries.flatMap((e) => extractBullets(e.taskDescription)).map((b) => `<li style="margin-bottom:3px;">${esc(b)}</li>`).join('')}
          </ul>
        </div>
      `;
    }).join('')}
  `;

  drawer.querySelector('#btnInspClose').addEventListener('click', closeWeekInspector);
  drawer.querySelector('#btnInspPrev').addEventListener('click', () => {
    if (state.inspector.weekIndex > 0) {
      state.inspector.weekIndex--;
      state.inspector.rejectOpen = false;
      renderInspector();
    }
  });
  drawer.querySelector('#btnInspNext').addEventListener('click', () => {
    if (state.inspector.weekIndex < weeks.length - 1) {
      state.inspector.weekIndex++;
      state.inspector.rejectOpen = false;
      renderInspector();
    }
  });
  drawer.querySelector('#inspPhoto')?.addEventListener('click', () => openLightboxModal(week.image, `Week ${pad2(week.weekNum)}`));
  drawer.querySelector('#btnInspAddLog')?.addEventListener('click', () => openLogFormModal(null, week.startDate));
  drawer.querySelector('#btnInspPdf')?.addEventListener('click', () => handleExportPDF(week.weekNum));
  drawer.querySelector('#btnInspApprove')?.addEventListener('click', async () => {
    if (!confirm(`Approve all logs in Week ${week.weekNum}?`)) return;
    await Store.approveWeek(intern.id, week.startDate, week.endDate);
    showToast(`Week ${week.weekNum} approved!`, 'success');
    await refreshData();
  });
  drawer.querySelector('#btnInspRejectToggle')?.addEventListener('click', () => {
    state.inspector.rejectOpen = !state.inspector.rejectOpen;
    renderInspector();
  });
  drawer.querySelector('#btnInspRejectCancel')?.addEventListener('click', () => {
    state.inspector.rejectOpen = false;
    renderInspector();
  });
  drawer.querySelector('#inspRejectForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    await Store.rejectWeek(intern.id, week.startDate, week.endDate, drawer.querySelector('#inspRejectText').value);
    state.inspector.rejectOpen = false;
    showToast(`Week ${week.weekNum} rejected with feedback.`, 'success');
    await refreshData();
  });
  drawer.querySelectorAll('[data-insp-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const log = state.logs.find((l) => l.id === btn.dataset.inspEdit);
      if (log) openLogFormModal(log);
    });
  });
  drawer.querySelectorAll('[data-insp-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this work log?')) return;
      await Store.deleteLog(btn.dataset.inspDel);
      showToast('Work log deleted.', 'success');
      await refreshData();
    });
  });
}

// =========================================================================
// MODALS (New/Edit Log, Training Info, Auth, Account, Lightbox)
// =========================================================================
function openModal(html, { wide = false } = {}) {
  const backdrop = document.getElementById('modalBackdrop');
  const card = document.getElementById('modalCard');
  card.classList.toggle('wide', wide);
  document.getElementById('modalBody').innerHTML = html;
  backdrop.classList.add('open');
  backdrop.setAttribute('aria-hidden', 'false');
}

function closeModal() {
  const backdrop = document.getElementById('modalBackdrop');
  backdrop.classList.remove('open');
  backdrop.setAttribute('aria-hidden', 'true');
}

function openLogFormModal(existingLog = null, defaultDate = null) {
  if (!state.user || state.user.role !== 'intern') {
    openAuthModal('login', 'intern');
    return;
  }

  const dateVal = existingLog?.logDate || defaultDate || new Date().toISOString().slice(0, 10);
  const hoursVal = existingLog ? existingLog.hours : 8;
  const descVal = existingLog?.taskDescription || '';
  let uploadedImage = existingLog?.imagePath || null;
  let imageChanged = false;

  openModal(`
    <h2 class="modal-title">${existingLog ? 'Edit Work Log' : 'Submit Work Log'}</h2>
    <p class="modal-sub">Enter one task per line — each line formats automatically as a bullet point.</p>
    <form id="modalLogForm" class="form-stack">
      <div class="form-row-2">
        <div class="field-group">
          <label class="field-label" for="mlDate">Date</label>
          <input class="input" id="mlDate" type="date" required value="${esc(dateVal)}" />
        </div>
        <div class="field-group">
          <label class="field-label" for="mlHours">Hours Worked (0 – 24)</label>
          <input class="input" id="mlHours" type="number" step="0.5" min="0" max="24" required value="${esc(hoursVal)}" />
        </div>
      </div>
      <div class="field-group">
        <label class="field-label" for="mlDesc">Task Description</label>
        <textarea class="textarea" id="mlDesc" rows="5" required placeholder="Describe tasks completed today...">${esc(descVal)}</textarea>
      </div>
      <div class="field-group">
        <label class="field-label">Photo Evidence (Optional)</label>
        <label class="upload-zone" for="mlFile">
          <div style="font-size:13px;font-weight:600;">Click to upload JPG / PNG photo</div>
          <input type="file" id="mlFile" accept="image/jpeg,image/png,image/webp" style="display:none;" />
          <div id="mlPreviewWrap">${uploadedImage ? `<img src="${esc(uploadedImage)}" class="upload-preview" alt="Preview" />` : ''}</div>
        </label>
        ${uploadedImage ? `<button type="button" class="inline-action-btn danger" id="btnRemoveImg" style="align-self:flex-start;">Remove photo</button>` : ''}
      </div>
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:6px;">
        <button type="button" class="btn btn-subtle" id="btnCancelLog">Cancel</button>
        <button type="submit" class="btn btn-lime">${existingLog ? 'Save Changes' : 'Submit Log'}</button>
      </div>
    </form>
  `);

  const fileInput = document.getElementById('mlFile');
  const previewWrap = document.getElementById('mlPreviewWrap');
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    try {
      uploadedImage = await processUploadedImage(file);
      imageChanged = true;
      previewWrap.innerHTML = `<img src="${esc(uploadedImage)}" class="upload-preview" alt="Preview" />`;
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('btnRemoveImg')?.addEventListener('click', () => {
    uploadedImage = null;
    imageChanged = true;
    previewWrap.innerHTML = '';
    document.getElementById('btnRemoveImg')?.remove();
  });

  document.getElementById('btnCancelLog').addEventListener('click', closeModal);
  document.getElementById('modalLogForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const logDate = document.getElementById('mlDate').value;
    const hours = parseFloat(document.getElementById('mlHours').value);
    const taskDescription = document.getElementById('mlDesc').value;
    try {
      if (existingLog) {
        await Store.updateLog(existingLog.id, { logDate, hours, taskDescription, imagePath: uploadedImage, keepExistingImage: !imageChanged });
        showToast('Work log updated!', 'success');
      } else {
        await Store.createLog(state.user.id, { logDate, hours, taskDescription, imagePath: uploadedImage });
        showToast('Work log submitted!', 'success');
      }
      closeModal();
      await refreshData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function openTrainingInfoModal() {
  if (!state.user || state.user.role !== 'intern') return;
  const u = state.user;
  openModal(`
    <h2 class="modal-title">My Training Info</h2>
    <p class="modal-sub">Used on the cover page of your exported Practical Training Logbook PDF.</p>
    <form id="trainingInfoForm" class="form-stack">
      <div class="field-group">
        <label class="field-label" for="tiStudentId">Student ID</label>
        <input class="input" id="tiStudentId" type="text" required value="${esc(u.studentId || '')}" placeholder="e.g. 2024229426" />
      </div>
      <div class="field-group">
        <label class="field-label" for="tiOrgName">Organization Name</label>
        <input class="input" id="tiOrgName" type="text" required value="${esc(u.organizationName || '')}" placeholder="e.g. CTRM" />
      </div>
      <div class="field-group">
        <label class="field-label" for="tiOrgAddr">Organization Address</label>
        <input class="input" id="tiOrgAddr" type="text" required value="${esc(u.organizationAddress || '')}" placeholder="Street, postcode, city" />
      </div>
      <div class="form-row-2">
        <div class="field-group">
          <label class="field-label" for="tiStart">Training Start</label>
          <input class="input" id="tiStart" type="date" required value="${esc(u.trainingStart || '')}" />
        </div>
        <div class="field-group">
          <label class="field-label" for="tiEnd">Training End</label>
          <input class="input" id="tiEnd" type="date" required value="${esc(u.trainingEnd || '')}" />
        </div>
      </div>
      <details style="border:1px solid var(--border);border-radius:10px;padding:10px 12px;background:#f8f8f5;">
        <summary style="cursor:pointer;font-size:12px;font-weight:700;text-transform:uppercase;">University / Campus Cover Header</summary>
        <div class="form-stack" style="margin-top:10px;">
          <input class="input" id="tiInst1" type="text" value="${esc(u.institutionLine1 || 'UNIVERSITI TEKNOLOGI MARA')}" />
          <input class="input" id="tiInst2" type="text" value="${esc(u.institutionLine2 || 'CAWANGAN MELAKA')}" />
          <input class="input" id="tiInst3" type="text" value="${esc(u.institutionLine3 || 'KAMPUS JASIN')}" />
        </div>
      </details>
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:6px;">
        <button type="button" class="btn btn-subtle" id="btnCancelTI">Cancel</button>
        <button type="submit" class="btn btn-lime">Save Details</button>
      </div>
    </form>
  `);

  document.getElementById('btnCancelTI').addEventListener('click', closeModal);
  document.getElementById('trainingInfoForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    await Store.updateTrainingInfo(state.user.id, {
      studentId: document.getElementById('tiStudentId').value,
      organizationName: document.getElementById('tiOrgName').value,
      organizationAddress: document.getElementById('tiOrgAddr').value,
      trainingStart: document.getElementById('tiStart').value,
      trainingEnd: document.getElementById('tiEnd').value,
      institutionLine1: document.getElementById('tiInst1').value,
      institutionLine2: document.getElementById('tiInst2').value,
      institutionLine3: document.getElementById('tiInst3').value,
    });
    closeModal();
    showToast('Training info saved!', 'success');
    await refreshData();
  });
}

function openAuthModal(tab = 'login', role = 'intern') {
  const isAdmin = role === 'admin';
  const effectiveTab = isAdmin && tab === 'register' ? 'login' : tab;
  const supervisors = state.users.filter((u) => u.role === 'supervisor');

  openModal(`
    <h2 class="modal-title">${effectiveTab === 'register' ? 'Create Account' : effectiveTab === 'forgot' ? 'Reset Password' : 'Portal Sign In'}</h2>
    <p class="modal-sub">Select your role to continue.</p>

    <div style="display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap;">
      ${['intern', 'supervisor', 'admin'].map((r) => `
        <button type="button" class="role-chip ${role === r ? 'active' : ''}" data-auth-role="${r}">
          ${r === 'intern' ? 'Student' : r === 'supervisor' ? 'Supervisor' : 'Staff / Admin'}
        </button>
      `).join('')}
    </div>

    ${!isAdmin ? `
      <div class="tab-strip" style="margin-bottom:20px;">
        <button type="button" class="tab-btn ${effectiveTab === 'login' ? 'active' : ''}" data-auth-tab="login">Sign In</button>
        <button type="button" class="tab-btn ${effectiveTab === 'register' ? 'active' : ''}" data-auth-tab="register">Register</button>
        <button type="button" class="tab-btn ${effectiveTab === 'forgot' ? 'active' : ''}" data-auth-tab="forgot">Forgot Password</button>
      </div>
    ` : ''}

    ${effectiveTab === 'login' ? `
      <form id="authLoginForm" class="form-stack">
        <div class="field-group">
          <label class="field-label" for="authEmail">Email Address</label>
          <input class="input" id="authEmail" type="email" required placeholder="${role === 'admin' ? 'admin@logbook.my' : role === 'supervisor' ? 'supervisor@logbook.my' : 'alif.isykandar@gmail.com'}" />
        </div>
        <div class="field-group">
          <label class="field-label" for="authPass">Password</label>
          <input class="input" id="authPass" type="password" required placeholder="Enter password" />
        </div>
        <button type="submit" class="btn btn-lime" style="margin-top:4px;">Sign In</button>
      </form>
      <div style="margin-top:16px;padding:12px 14px;border-radius:10px;background:#f7f7f4;border:1px solid var(--border);font-size:12px;color:var(--muted);">
        <strong style="color:var(--ink);">Sample Accounts:</strong><br/>
        Student: <code>alif.isykandar@gmail.com</code> / <code>student123</code><br/>
        Supervisor: <code>supervisor@logbook.my</code> / <code>supervisor123</code><br/>
        Admin: <code>admin@logbook.my</code> / <code>admin123</code>
      </div>
    ` : effectiveTab === 'register' ? `
      <form id="authRegForm" class="form-stack">
        <div class="field-group">
          <label class="field-label" for="regName">Full Name</label>
          <input class="input" id="regName" type="text" required placeholder="Enter full name" />
        </div>
        <div class="field-group">
          <label class="field-label" for="regEmail">Email Address</label>
          <input class="input" id="regEmail" type="email" required placeholder="you@example.com" />
        </div>
        <div class="field-group">
          <label class="field-label" for="regPass">Password (min 6 chars)</label>
          <input class="input" id="regPass" type="password" minlength="6" required placeholder="Create password" />
        </div>
        <div class="field-group">
          <label class="field-label" for="regDept">Department</label>
          <select class="select" id="regDept">
            ${state.departments.map((d) => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('')}
          </select>
        </div>
        ${role === 'intern' && supervisors.length ? `
          <div class="field-group">
            <label class="field-label" for="regSup">Supervisor</label>
            <select class="select" id="regSup">
              ${supervisors.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}
            </select>
          </div>
        ` : ''}
        <button type="submit" class="btn btn-lime">Create Account</button>
      </form>
    ` : `
      <form id="authForgotForm" class="form-stack">
        <div class="field-group">
          <label class="field-label" for="fpEmail">Registered Email</label>
          <input class="input" id="fpEmail" type="email" required placeholder="example@gmail.com" />
        </div>
        <button type="submit" class="btn btn-lime">Generate Reset Code</button>
      </form>
      <div id="fpResetBox" style="margin-top:14px;"></div>
    `}
  `);

  document.querySelectorAll('[data-auth-role]').forEach((b) => {
    b.addEventListener('click', () => openAuthModal(effectiveTab, b.dataset.authRole));
  });
  document.querySelectorAll('[data-auth-tab]').forEach((b) => {
    b.addEventListener('click', () => openAuthModal(b.dataset.authTab, role));
  });

  document.getElementById('authLoginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const user = await Store.login(document.getElementById('authEmail').value, document.getElementById('authPass').value, role);
      closeModal();
      showToast(`Welcome, ${user.name}!`, 'success');
      await refreshData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('authRegForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const user = await Store.register({
        name: document.getElementById('regName').value,
        email: document.getElementById('regEmail').value,
        password: document.getElementById('regPass').value,
        role,
        departmentId: document.getElementById('regDept')?.value,
        supervisorId: document.getElementById('regSup')?.value,
      });
      closeModal();
      showToast(`Account created for ${user.name}!`, 'success');
      await refreshData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('authForgotForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await Store.requestPasswordReset(document.getElementById('fpEmail').value, role);
    const box = document.getElementById('fpResetBox');
    box.innerHTML = `
      <div style="padding:12px;border-radius:10px;background:#f7f7f4;border:1px solid var(--border);font-size:12.5px;margin-bottom:10px;">
        If an account exists for that email &amp; role, a reset code was issued.${res.token ? ` <strong>Reset Code: ${esc(res.token)}</strong>` : ''}
      </div>
      <form id="completeResetForm" class="form-stack">
        <input class="input" id="resetTokenInput" placeholder="Enter 6-char reset code" value="${esc(res.token || '')}" required />
        <input class="input" id="resetNewPass" type="password" minlength="6" placeholder="New password (min 6 chars)" required />
        <button type="submit" class="btn btn-dark">Update Password</button>
      </form>
    `;
    document.getElementById('completeResetForm').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      try {
        await Store.completePasswordReset(document.getElementById('resetTokenInput').value, document.getElementById('resetNewPass').value);
        showToast('Password updated! Please sign in.', 'success');
        openAuthModal('login', role);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

function openAccountModal() {
  if (!state.user) return openAuthModal('login', 'intern');
  const u = state.user;
  openModal(`
    <h2 class="modal-title">${esc(u.name)}</h2>
    <p class="modal-sub">${esc(u.email)} &middot; ${u.role.toUpperCase()} &middot; ${esc(deptName(u.departmentId))}</p>
    <div class="form-stack">
      ${u.role === 'intern' ? `
        <button class="btn btn-outline" id="accTrainingBtn">My Training Info</button>
        <button class="btn btn-lime" id="accExportBtn">Export Official PDF Logbook</button>
      ` : ''}
      <button class="btn btn-danger" id="accLogoutBtn">Sign Out</button>
    </div>
    <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border);">
      <div class="field-label" style="margin-bottom:10px;">Quick Portal Switch</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="role-chip ${u.role === 'intern' ? 'active' : ''}" data-acc-role="intern">Student</button>
        <button class="role-chip ${u.role === 'supervisor' ? 'active' : ''}" data-acc-role="supervisor">Supervisor</button>
        <button class="role-chip ${u.role === 'admin' ? 'active' : ''}" data-acc-role="admin">Admin</button>
      </div>
    </div>
  `);

  document.getElementById('accTrainingBtn')?.addEventListener('click', openTrainingInfoModal);
  document.getElementById('accExportBtn')?.addEventListener('click', () => { closeModal(); handleExportPDF(); });
  document.getElementById('accLogoutBtn')?.addEventListener('click', async () => {
    await Store.logout();
    closeModal();
    showToast('Signed out.', 'success');
    await refreshData();
  });
  document.querySelectorAll('[data-acc-role]').forEach((b) => {
    b.addEventListener('click', async () => {
      await Store.quickSwitchRole(b.dataset.accRole);
      closeModal();
      await refreshData();
    });
  });
}

function openLightboxModal(src, caption = '') {
  openModal(`
    <div style="text-align:center;">
      <img src="${esc(src)}" alt="${esc(caption)}" style="max-height:68vh;margin:0 auto 12px;border-radius:12px;border:1px solid var(--border);" />
      <div style="font-size:13px;color:var(--muted);">${esc(caption)}</div>
    </div>
  `, { wide: true });
}

async function handleExportPDF(singleWeekNum = null) {
  if (!state.user || state.user.role !== 'intern') {
    showToast('Sign in as a Student to export your PDF logbook.', 'error');
    return;
  }
  try {
    showToast('Generating Practical Training Logbook PDF...', 'success');
    await exportLogbookPDF(state.user, state.logs, singleWeekNum);
    showToast('PDF downloaded!', 'success');
  } catch (err) {
    if (err.message === 'MISSING_TRAINING_INFO') {
      showToast('Please complete My Training Info first.', 'error');
      openTrainingInfoModal();
    } else {
      showToast(err.message, 'error');
    }
  }
}

// =========================================================================
// BOOTSTRAP
// =========================================================================
async function boot() {
  await Store.init();
  await refreshData();

  document.getElementById('btnAccountMenu').addEventListener('click', openAccountModal);
  document.getElementById('btnFooterLog').addEventListener('click', () => openLogFormModal());
  document.getElementById('btnFooterTraining').addEventListener('click', openTrainingInfoModal);
  document.getElementById('btnFooterExport').addEventListener('click', () => handleExportPDF());
  document.getElementById('btnFooterAccount').addEventListener('click', openAccountModal);
  document.getElementById('btnFooterReset').addEventListener('click', async () => {
    if (!confirm('Reset all sample accounts and logs to the initial 7-week dataset?')) return;
    resetDemoData();
    await refreshData();
    showToast('Sample data reset.', 'success');
  });

  document.querySelectorAll('[data-footer-role]').forEach((b) => {
    b.addEventListener('click', async () => {
      await Store.quickSwitchRole(b.dataset.footerRole);
      await refreshData();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
  document.getElementById('modalBackdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modalBackdrop') closeModal();
  });
  document.getElementById('weekInspector').addEventListener('click', (e) => {
    if (e.target.id === 'weekInspector') closeWeekInspector();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (document.getElementById('modalBackdrop').classList.contains('open')) closeModal();
      else if (state.inspector.open) closeWeekInspector();
    }
  });
}

boot();
