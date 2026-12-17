import { INITIAL_DEPARTMENTS, INITIAL_USERS, buildInitialLogs } from './seed.js';

const STORAGE_KEY = 'logbook_app_state_v2';
const SESSION_KEY = 'logbook_app_session_v2';

const INSTITUTION_DEFAULT = {
  line1: 'UNIVERSITI TEKNOLOGI MARA',
  line2: 'CAWANGAN MELAKA',
  line3: 'KAMPUS JASIN',
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.logs)) {
        return parsed;
      }
    }
  } catch {
    // fall through to fresh seed
  }
  const fresh = {
    departments: structuredClone(INITIAL_DEPARTMENTS),
    users: structuredClone(INITIAL_USERS),
    logs: buildInitialLogs(),
    resetTokens: {},
  };
  saveState(fresh);
  return fresh;
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetDemoData() {
  const fresh = {
    departments: structuredClone(INITIAL_DEPARTMENTS),
    users: structuredClone(INITIAL_USERS),
    logs: buildInitialLogs(),
    resetTokens: {},
  };
  saveState(fresh);
  localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: 'user-intern-1' }));
  return fresh;
}

function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

// Timezone-safe YYYY-MM-DD helpers
export function parseISODate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatISODate(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(isoStr) {
  if (!isoStr) return '—';
  const [y, m, d] = isoStr.split('-');
  return `${d}/${m}/${y}`;
}

export function formatDayHeader(isoStr) {
  const dt = parseISODate(isoStr);
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const shortDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return {
    full: `${formatDisplayDate(isoStr)} (${days[dt.getUTCDay()]})`,
    short: `${formatDisplayDate(isoStr)} (${shortDays[dt.getUTCDay()]})`,
    weekday: days[dt.getUTCDay()],
  };
}

export function extractBullets(text) {
  return String(text || '')
    .split(/\r\n|\r|\n/)
    .map((line) => line.replace(/^[-*•]\s*/, '').trim())
    .filter(Boolean);
}

/**
 * Group an intern's logs into 7-day weeks anchored on trainingStart (or earliest log).
 */
export function groupLogsByWeeks(logs, anchorDateStr = null) {
  if (!logs || logs.length === 0) return [];
  const sorted = [...logs].sort((a, b) => a.logDate.localeCompare(b.logDate) || a.id.localeCompare(b.id));
  const anchorStr = anchorDateStr || sorted[0].logDate;
  const anchorMs = parseISODate(anchorStr).getTime();
  const DAY_MS = 86400000;

  const weekMap = new Map();

  for (const log of sorted) {
    const logMs = parseISODate(log.logDate).getTime();
    const diffDays = Math.floor((logMs - anchorMs) / DAY_MS);
    const weekNum = Math.floor(Math.max(diffDays, 0) / 7) + 1;

    if (!weekMap.has(weekNum)) {
      const startDate = formatISODate(new Date(anchorMs + (weekNum - 1) * 7 * DAY_MS));
      const endDate = formatISODate(new Date(anchorMs + ((weekNum - 1) * 7 + 6) * DAY_MS));
      weekMap.set(weekNum, {
        weekNum,
        startDate,
        endDate,
        formattedRange: `${formatDisplayDate(startDate)} — ${formatDisplayDate(endDate)}`,
        logs: [],
        days: new Map(),
        images: [],
        image: null,
        totalHours: 0,
        bulletCount: 0,
      });
    }

    const wk = weekMap.get(weekNum);
    wk.logs.push(log);
    wk.totalHours = Math.round((wk.totalHours + Number(log.hours || 0)) * 100) / 100;
    wk.bulletCount += extractBullets(log.taskDescription).length;

    if (!wk.days.has(log.logDate)) {
      wk.days.set(log.logDate, []);
    }
    wk.days.get(log.logDate).push(log);

    if (log.imagePath) {
      if (!wk.image) wk.image = log.imagePath;
      if (!wk.images.includes(log.imagePath)) wk.images.push(log.imagePath);
    }
  }

  return Array.from(weekMap.values())
    .sort((a, b) => a.weekNum - b.weekNum)
    .map((wk) => {
      const statuses = wk.logs.map((l) => l.status);
      let status = 'pending';
      if (statuses.every((s) => s === 'approved')) status = 'approved';
      else if (statuses.some((s) => s === 'rejected')) status = 'rejected';

      const feedback = wk.logs.find((l) => l.status === 'rejected' && l.comment)?.comment || '';
      const daysCount = wk.days.size;
      const allBullets = wk.logs.flatMap((l) => extractBullets(l.taskDescription));
      const preview = allBullets.slice(0, 2).join(' · ') || 'Weekly industrial training activities.';

      return {
        ...wk,
        daysCount,
        status,
        feedback,
        preview: preview.length > 130 ? `${preview.slice(0, 127)}…` : preview,
        daysList: Array.from(wk.days.entries())
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([date, entries]) => ({ date, header: formatDayHeader(date), entries })),
      };
    });
}

export async function processUploadedImage(file) {
  if (!file) return null;
  if (!['image/jpeg', 'image/png', 'image/jpg', 'image/webp'].includes(file.type)) {
    throw new Error('Only JPG, PNG, or WEBP images are allowed.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxDim = 1000;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export const Store = {
  async init() {
    const state = loadState();
    if (!localStorage.getItem(SESSION_KEY)) {
      localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: 'user-intern-1' }));
    }
    return state;
  },

  async getCurrentUser() {
    const state = loadState();
    try {
      const sess = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      if (!sess?.userId) return null;
      return state.users.find((u) => u.id === sess.userId) || null;
    } catch {
      return null;
    }
  },

  async quickSwitchRole(role) {
    const state = loadState();
    const target = state.users.find((u) => u.role === role);
    if (!target) throw new Error(`No ${role} account found.`);
    localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: target.id }));
    return target;
  },

  async login(email, password, role) {
    const cleanEmail = email.trim().toLowerCase();
    const state = loadState();
    const user = state.users.find(
      (u) => u.email.toLowerCase() === cleanEmail && (!role || u.role === role)
    );
    if (!user) {
      throw new Error(role === 'admin'
        ? 'Access Denied: Unrecognized Admin Credentials.'
        : `No ${role || ''} account found with that email.`);
    }
    if (user.passwordHash !== password) {
      throw new Error('Invalid password. Please try again.');
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id }));
    return user;
  },

  async register({ name, email, password, role, departmentId, supervisorId }) {
    if (role !== 'intern' && role !== 'supervisor') {
      throw new Error('Public registration is only allowed for Students and Supervisors.');
    }
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    if (!cleanName || !cleanEmail || !password || password.length < 6) {
      throw new Error('Please fill all fields (password must be at least 6 characters).');
    }

    const state = loadState();
    const exists = state.users.some((u) => u.email.toLowerCase() === cleanEmail && u.role === role);
    if (exists) {
      throw new Error(`This email is already registered as a ${role}. Please sign in instead.`);
    }

    const newUser = {
      id: uid(`user-${role}`),
      name: cleanName,
      email: cleanEmail,
      passwordHash: password,
      role,
      departmentId: departmentId || state.departments[0]?.id || null,
      supervisorId: role === 'intern' ? (supervisorId || state.users.find((u) => u.role === 'supervisor')?.id || null) : null,
      studentId: '',
      institutionLine1: INSTITUTION_DEFAULT.line1,
      institutionLine2: INSTITUTION_DEFAULT.line2,
      institutionLine3: INSTITUTION_DEFAULT.line3,
      organizationName: '',
      organizationAddress: '',
      trainingStart: '',
      trainingEnd: '',
      createdAt: new Date().toISOString(),
    };
    state.users.push(newUser);
    saveState(state);
    localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: newUser.id }));
    return newUser;
  },

  async logout() {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: null }));
  },

  async requestPasswordReset(email, role) {
    const cleanEmail = email.trim().toLowerCase();
    const state = loadState();
    const user = state.users.find((u) => u.email.toLowerCase() === cleanEmail && u.role === role);
    if (!user) return { token: null };
    const token = Math.random().toString(36).slice(2, 8).toUpperCase();
    state.resetTokens = state.resetTokens || {};
    state.resetTokens[token] = { userId: user.id, expiresAt: Date.now() + 3600 * 1000 };
    saveState(state);
    return { token };
  },

  async completePasswordReset(token, newPassword) {
    if (!newPassword || newPassword.length < 6) {
      throw new Error('New password must be at least 6 characters.');
    }
    const state = loadState();
    const entry = state.resetTokens?.[token.trim().toUpperCase()];
    if (!entry || entry.expiresAt < Date.now()) {
      throw new Error('Reset code is invalid or expired.');
    }
    const user = state.users.find((u) => u.id === entry.userId);
    if (!user) throw new Error('Account not found.');
    user.passwordHash = newPassword;
    delete state.resetTokens[token.trim().toUpperCase()];
    saveState(state);
    return true;
  },

  async getDepartments() {
    return loadState().departments;
  },

  async addDepartment(name) {
    const clean = name.trim();
    if (!clean) throw new Error('Department name is required.');
    const state = loadState();
    if (state.departments.some((d) => d.name.toLowerCase() === clean.toLowerCase())) {
      throw new Error('That department already exists.');
    }
    const dept = { id: uid('dept'), name: clean };
    state.departments.push(dept);
    saveState(state);
    return dept;
  },

  async getUsers() {
    return loadState().users;
  },

  async updateTrainingInfo(userId, info) {
    const state = loadState();
    const user = state.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found.');
    Object.assign(user, {
      studentId: info.studentId.trim(),
      institutionLine1: (info.institutionLine1 || INSTITUTION_DEFAULT.line1).trim(),
      institutionLine2: (info.institutionLine2 || INSTITUTION_DEFAULT.line2).trim(),
      institutionLine3: (info.institutionLine3 || INSTITUTION_DEFAULT.line3).trim(),
      organizationName: info.organizationName.trim(),
      organizationAddress: info.organizationAddress.trim(),
      trainingStart: info.trainingStart,
      trainingEnd: info.trainingEnd,
    });
    saveState(state);
    return user;
  },

  async updateUserAssignment(userId, { departmentId, supervisorId }) {
    const state = loadState();
    const user = state.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found.');
    user.departmentId = departmentId || null;
    if (user.role === 'intern') {
      user.supervisorId = supervisorId || null;
    }
    saveState(state);
    return true;
  },

  async deleteUser(userId) {
    const state = loadState();
    const target = state.users.find((u) => u.id === userId);
    if (!target) throw new Error('User not found.');
    if (target.role === 'admin') throw new Error('Cannot delete system administrator account.');
    state.users = state.users.filter((u) => u.id !== userId);
    state.logs = state.logs.filter((l) => l.userId !== userId);
    for (const u of state.users) {
      if (u.supervisorId === userId) u.supervisorId = null;
    }
    saveState(state);
    return true;
  },

  async getLogs(userId = null) {
    const state = loadState();
    const list = userId ? state.logs.filter((l) => l.userId === userId) : state.logs;
    return [...list].sort((a, b) => b.logDate.localeCompare(a.logDate) || b.id.localeCompare(a.id));
  },

  async createLog(userId, { logDate, hours, taskDescription, imagePath }) {
    const numHours = Number(hours);
    if (Number.isNaN(numHours) || numHours < 0 || numHours > 24) {
      throw new Error('Hours worked must be between 0 and 24.');
    }
    if (!logDate || !taskDescription.trim()) {
      throw new Error('Date and task description are required.');
    }
    const state = loadState();
    const entry = {
      id: uid('log'),
      userId,
      logDate,
      hours: numHours,
      taskDescription: taskDescription.trim(),
      imagePath: imagePath || null,
      status: 'pending',
      comment: '',
      createdAt: new Date().toISOString(),
    };
    state.logs.push(entry);
    saveState(state);
    return entry;
  },

  async updateLog(logId, { logDate, hours, taskDescription, imagePath, keepExistingImage = true }) {
    const numHours = Number(hours);
    if (Number.isNaN(numHours) || numHours < 0 || numHours > 24) {
      throw new Error('Hours worked must be between 0 and 24.');
    }
    const state = loadState();
    const entry = state.logs.find((l) => l.id === logId);
    if (!entry) throw new Error('Log entry not found.');
    entry.logDate = logDate;
    entry.hours = numHours;
    entry.taskDescription = taskDescription.trim();
    if (!keepExistingImage || imagePath) {
      entry.imagePath = imagePath || null;
    }
    if (entry.status === 'rejected') {
      entry.status = 'pending';
      entry.comment = '';
    }
    saveState(state);
    return entry;
  },

  async deleteLog(logId) {
    const state = loadState();
    state.logs = state.logs.filter((l) => l.id !== logId);
    saveState(state);
    return true;
  },

  async approveWeek(internId, weekStart, weekEnd) {
    const state = loadState();
    let count = 0;
    for (const log of state.logs) {
      if (log.userId === internId && log.logDate >= weekStart && log.logDate <= weekEnd) {
        log.status = 'approved';
        log.comment = '';
        count++;
      }
    }
    saveState(state);
    return count;
  },

  async rejectWeek(internId, weekStart, weekEnd, comment) {
    const clean = (comment || '').trim();
    if (!clean) throw new Error('Please provide a reason for rejecting this week.');
    const state = loadState();
    let count = 0;
    for (const log of state.logs) {
      if (log.userId === internId && log.logDate >= weekStart && log.logDate <= weekEnd) {
        log.status = 'rejected';
        log.comment = clean;
        count++;
      }
    }
    saveState(state);
    return count;
  },
};
