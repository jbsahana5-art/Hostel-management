/* ========================================================
   SAHAYA - Main Application Controller & View Router
   ======================================================== */

// Global App State
let activeView = 'login';
let allComplaintsCache = [];
let staffListCache = [];
let speechRecognizer = null;
let isListening = false;
let autoSyncTimer = null;
let activeSelectedStudentId = null;

// Toast Helper
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let icon = 'ℹ️';
  if (type === 'success') icon = '✅';
  if (type === 'error') icon = '❌';
  if (type === 'warning') icon = '⚠️';

  toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// Format Date Helper
function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString(undefined, { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// Priority Badge Class Helper
function getPriorityClass(priority) {
  const p = priority ? priority.toLowerCase() : 'medium';
  return `priority-${p}`;
}

// Status Badge Helper
function getStatusBadge(status) {
  const s = status ? status.toLowerCase().replace(/\s+/g, '-') : 'pending';
  const labelKey = s === 'in-progress' ? 'inProgress' : s;
  return `<span class="badge badge-${s}">${t(labelKey)}</span>`;
}

// Start Auto Synchronization Poller (every 4 seconds)
function startAutoSync() {
  if (autoSyncTimer) clearInterval(autoSyncTimer);
  autoSyncTimer = setInterval(() => {
    const user = Auth.getUser();
    if (!user || !Auth.isLoggedIn()) return;
    
    if (user.role === 'student' && document.getElementById('studentComplaintsBody')) {
      loadStudentComplaints(true, activeSelectedStudentId);
    } else if (user.role === 'admin') {
      if (activeSelectedStudentId && document.getElementById('studentComplaintsBody')) {
        loadStudentComplaints(true, activeSelectedStudentId);
      } else if (document.getElementById('adminComplaintsBody')) {
        loadAdminData(true);
      }
    } else if (user.role === 'staff' && document.getElementById('staffComplaintsBody')) {
      loadStaffTasks(true);
    }
  }, 4000);
}

// Web Speech API Initialization (Multilingual Voice Input)
function initSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    console.warn("Web Speech API not supported in this browser.");
    return null;
  }

  const recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onstart = () => {
    isListening = true;
    const micBtn = document.getElementById('micBtn');
    if (micBtn) micBtn.classList.add('listening');
    showToast(t('speakingNow'), 'info');
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    const descField = document.getElementById('complaintDescription');
    const titleField = document.getElementById('complaintTitle');

    if (descField) {
      descField.value = descField.value ? `${descField.value} ${transcript}` : transcript;
    }
    if (titleField && !titleField.value) {
      titleField.value = transcript.length > 50 ? transcript.substring(0, 47) + '...' : transcript;
    }
    showToast('Voice transcription recorded!', 'success');
  };

  recognition.onerror = (event) => {
    console.error('Speech recognition error:', event.error);
    showToast(`Speech error: ${event.error}`, 'error');
    stopListening();
  };

  recognition.onend = () => {
    stopListening();
  };

  return recognition;
}

function toggleVoiceInput() {
  if (!speechRecognizer) {
    speechRecognizer = initSpeechRecognition();
  }
  if (!speechRecognizer) {
    showToast('Speech recognition is not supported in your browser.', 'warning');
    return;
  }

  if (isListening) {
    speechRecognizer.stop();
  } else {
    // Set language code based on current selection
    const langCode = speechLanguageCodes[currentLang] || 'en-IN';
    speechRecognizer.lang = langCode;
    speechRecognizer.start();
  }
}

function stopListening() {
  isListening = false;
  const micBtn = document.getElementById('micBtn');
  if (micBtn) micBtn.classList.remove('listening');
}

// DOM Loaded Initialization
document.addEventListener('DOMContentLoaded', () => {
  // Theme Toggle Listener
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const currentTheme = document.documentElement.getAttribute('data-theme');
      const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', newTheme);
      themeToggleBtn.textContent = newTheme === 'dark' ? '☀️' : '🌙';
    });
  }

  // Language Select Listener
  const langSelect = document.getElementById('langSelect');
  if (langSelect) {
    langSelect.value = currentLang;
    langSelect.addEventListener('change', (e) => {
      setLanguage(e.target.value);
      if (Auth.isLoggedIn()) {
        API.auth.updateLanguage(e.target.value).catch(err => console.error(err));
      }
    });
  }

  // Apply Initial Language
  applyTranslations();

  // Check Auth State & Render View
  if (Auth.isLoggedIn()) {
    renderAppForUser();
  } else {
    renderLoginView();
  }
});

// Render Logged In View based on Role
async function renderAppForUser() {
  const user = Auth.getUser();
  const navUserSection = document.getElementById('navUserSection');
  const navAuthSection = document.getElementById('navAuthSection');

  if (navUserSection && navAuthSection) {
    navUserSection.style.display = 'flex';
    navAuthSection.style.display = 'none';
    const isWarden = user.role === 'admin' || user.role === 'warden';
    const displayName = isWarden ? 'Darshan Kuppasagoudar' : user.name;
    const displayRole = isWarden ? 'Warden' : user.role;
    document.getElementById('navUserName').textContent = displayName;
    document.getElementById('navUserRole').textContent = displayRole;
    document.getElementById('userAvatar').textContent = displayName.charAt(0).toUpperCase();
  }

  if (user.role === 'student') {
    await renderStudentDashboard();
  } else if (user.role === 'admin' || user.role === 'warden') {
    await renderAdminDashboard();
  } else if (user.role === 'staff') {
    await renderStaffDashboard();
  }

  startAutoSync();
}

// Render Login View
async function renderLoginView() {
  if (autoSyncTimer) clearInterval(autoSyncTimer);

  const navUserSection = document.getElementById('navUserSection');
  const navAuthSection = document.getElementById('navAuthSection');

  if (navUserSection && navAuthSection) {
    navUserSection.style.display = 'none';
    navAuthSection.style.display = 'flex';
  }

  const container = document.getElementById('viewContainer');
  container.innerHTML = `
    <div class="auth-wrapper glass-card">
      <div class="auth-header">
        <h2 data-i18n="login">${t('login')}</h2>
        <p data-i18n="appSubtitle" class="text-muted">${t('appSubtitle')}</p>
      </div>

      <!-- Registered Student Selector -->
      <div class="form-group" style="margin-bottom: 1rem;">
        <label style="font-weight: 600; font-size: 0.875rem;">👨‍🎓 Select Student to Login:</label>
        <select id="loginStudentSelect" class="form-control" onchange="onLoginStudentSelect(this.value)">
          <option value="">-- Choose Registered Student --</option>
        </select>
      </div>

      <form id="loginForm" onsubmit="handleLoginSubmit(event)">
        <div class="form-group">
          <label data-i18n="email">${t('email')}</label>
          <input type="email" id="loginEmail" class="form-control" required placeholder="arjun@sahaya.com">
        </div>
        
        <div class="form-group">
          <label data-i18n="password">${t('password')}</label>
          <input type="password" id="loginPassword" class="form-control" required placeholder="••••••••">
        </div>

        <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 1rem;" data-i18n="login">
          ${t('login')}
        </button>
      </form>

      <div style="margin-top: 1.5rem;">
        <p style="font-size: 0.85rem; color: var(--text-muted);">Quick Sign-In Credentials:</p>
        <div class="demo-account-pills">
          <span class="demo-pill" onclick="Auth.fillDemoCredentials('student', 'arjun@sahaya.com')">👨‍🎓 Arjun Nair (STU002)</span>
          <span class="demo-pill" onclick="Auth.fillDemoCredentials('student', 'student@sahaya.com')">👨‍🎓 Rahul Sharma (STU001)</span>
          <span class="demo-pill" onclick="Auth.fillDemoCredentials('warden')">🏛️ Warden (Darshan Kuppasagoudar)</span>
          <span class="demo-pill" onclick="Auth.fillDemoCredentials('staff')">🛠️ Staff (Ramesh Kumar)</span>
        </div>
      </div>
    </div>
  `;

  // Fetch & Populate Students from Backend API
  try {
    const res = await API.students.getAll();
    if (res && res.students && Array.isArray(res.students)) {
      const select = document.getElementById('loginStudentSelect');
      if (select) {
        select.innerHTML = '<option value="">-- Choose Registered Student --</option>' + 
          res.students.map(s => `
            <option value="${s.email}">
              ${s.student_id || 'STU'} - ${s.name} (${s.room_number || 'Room'}, ${s.hostel_name || 'Hostel'})
            </option>
          `).join('');
      }
    }
  } catch (e) {
    console.warn('Unable to load student directory for login select:', e.message);
  }
}

function onLoginStudentSelect(email) {
  if (email) {
    Auth.fillDemoCredentials('student', email);
  }
}

// Handle Login Submission
async function handleLoginSubmit(event) {
  event.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  try {
    const res = await API.auth.login({ email, password });
    if (res.success) {
      Auth.setSession(res.token, res.user);
      showToast(`Welcome back, ${res.user.name}!`, 'success');
      renderAppForUser();
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// Render Student Dashboard (Natively or as Admin viewing a student's portal)
async function renderStudentDashboard(overrideStudentId = null) {
  activeSelectedStudentId = overrideStudentId;
  const container = document.getElementById('viewContainer');
  const loggedInUser = Auth.getUser();

  let studentObj = loggedInUser;

  if (overrideStudentId) {
    try {
      const res = await API.admin.getStudentById(overrideStudentId);
      if (res.success && res.student) {
        studentObj = res.student;
      }
    } catch (e) {
      console.error('Failed to load selected student profile:', e);
    }
  }

  container.innerHTML = `
    ${overrideStudentId ? `
      <div class="glass-card" style="padding: 0.75rem 1.25rem; margin-bottom: 1.5rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; border: 1px solid var(--primary);">
        <div>
          <strong>👁️ Warden Portal Mode:</strong> Viewing Student Portal for <strong>${studentObj.name}</strong> (Student ID: <strong>${studentObj.student_id || 'STU001'}</strong>)
        </div>
        <button class="btn btn-secondary btn-sm" onclick="renderAdminDashboard()">
          🔙 Return to Warden Control Center
        </button>
      </div>
    ` : ''}

    <div style="margin-bottom: 2rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
      <div>
        <h2>${t('welcome')}, ${studentObj.name} 👋</h2>
        <p style="color: var(--text-muted);">Hostel: <strong>${studentObj.hostel_name || 'Kaveri Hostel Block A'}</strong> | Room: <strong>${studentObj.room_number || '304-B'}</strong></p>
      </div>
      <button class="btn btn-primary" onclick="openNewComplaintModal(${overrideStudentId})">
        ➕ <span data-i18n="newComplaint">${t('newComplaint')}</span>
      </button>
    </div>

    <!-- Student Stats -->
    <div id="studentStats" class="stats-grid">
      <div class="stat-card glass-card">
        <div class="stat-info">
          <h4 data-i18n="totalComplaints">${t('totalComplaints')}</h4>
          <div class="stat-value" id="statTotal">0</div>
        </div>
        <div class="stat-icon-wrapper icon-blue">📋</div>
      </div>
      <div class="stat-card glass-card">
        <div class="stat-info">
          <h4 data-i18n="pending">${t('pending')}</h4>
          <div class="stat-value" id="statPending" style="color: var(--warning);">0</div>
        </div>
        <div class="stat-icon-wrapper icon-yellow">⏳</div>
      </div>
      <div class="stat-card glass-card">
        <div class="stat-info">
          <h4 data-i18n="inProgress">${t('inProgress')}</h4>
          <div class="stat-value" id="statInProgress" style="color: var(--secondary);">0</div>
        </div>
        <div class="stat-icon-wrapper icon-purple">⚡</div>
      </div>
      <div class="stat-card glass-card">
        <div class="stat-info">
          <h4 data-i18n="resolved">${t('resolved')}</h4>
          <div class="stat-value" id="statResolved" style="color: var(--success);">0</div>
        </div>
        <div class="stat-icon-wrapper icon-green">✅</div>
      </div>
    </div>

    <!-- My Complaints Table -->
    <div class="glass-card" style="padding: 1.5rem;">
      <div class="section-header">
        <h3 data-i18n="myComplaints">${t('myComplaints')}</h3>
      </div>
      <div class="table-responsive">
        <table class="table">
          <thead>
            <tr>
              <th>Complaint ID</th>
              <th>Issue Title</th>
              <th>Category</th>
              <th>Priority</th>
              <th>Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="studentComplaintsBody">
            <tr><td colspan="7" style="text-align: center; padding: 2rem;">Loading complaints...</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  await loadStudentComplaints(false, overrideStudentId);
}

async function loadStudentComplaints(isSilent = false, overrideStudentId = null) {
  try {
    const res = overrideStudentId 
      ? await API.admin.getStudentComplaints(overrideStudentId)
      : await API.complaints.getMy();

    if (res.success) {
      allComplaintsCache = res.complaints;
      
      const totalEl = document.getElementById('statTotal');
      if (totalEl) totalEl.textContent = res.complaints.length;
      const pendingEl = document.getElementById('statPending');
      if (pendingEl) pendingEl.textContent = res.complaints.filter(c => c.status === 'Pending').length;
      const inProgEl = document.getElementById('statInProgress');
      if (inProgEl) inProgEl.textContent = res.complaints.filter(c => c.status === 'In Progress' || c.status === 'Assigned').length;
      const resEl = document.getElementById('statResolved');
      if (resEl) resEl.textContent = res.complaints.filter(c => c.status === 'Resolved' || c.status === 'Closed').length;

      const tbody = document.getElementById('studentComplaintsBody');
      if (!tbody) return;

      if (res.complaints.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-muted);">${t('noComplaints')}</td></tr>`;
        return;
      }

      tbody.innerHTML = res.complaints.map(c => `
        <tr>
          <td><strong>${c.complaint_id}</strong></td>
          <td>
            <div style="font-weight: 600;">${c.title}</div>
            <small style="color: var(--text-muted);">${c.room_number}</small>
          </td>
          <td>${c.category}</td>
          <td><span class="${getPriorityClass(c.priority)}">${c.priority}</span></td>
          <td>${formatDate(c.created_at)}</td>
          <td>${getStatusBadge(c.status)}</td>
          <td>
            <button class="btn btn-secondary btn-sm" onclick="viewComplaintTimeline(${c.id})">
              👁️ <span data-i18n="viewTimeline">${t('viewTimeline')}</span>
            </button>
            ${(c.status === 'Resolved' && !c.feedback_id) ? `
              <button class="btn btn-primary btn-sm" style="margin-left: 4px;" onclick="openFeedbackModal(${c.id})">
                ⭐ Feedback
              </button>
            ` : ''}
          </td>
        </tr>
      `).join('');
    }
  } catch (err) {
    if (!isSilent) showToast(err.message, 'error');
  }
}

// Render Admin Dashboard
async function renderAdminDashboard() {
  activeSelectedStudentId = null;
  const container = document.getElementById('viewContainer');
  const user = Auth.getUser();

  container.innerHTML = `
    <div style="margin-bottom: 2rem;">
      <h2>Hostel Warden Control Center 🏛️</h2>
      <p style="color: var(--text-muted);">Welcome, <strong>Darshan Kuppasagoudar (Hostel Warden)</strong></p>
    </div>

    <!-- Student Search & Selection Card -->
    <div class="glass-card" style="padding: 1.5rem; margin-bottom: 2rem;">
      <div class="section-header" style="margin-bottom: 0.5rem;">
        <h3>🔍 Student Search & Direct Portal Access</h3>
        <span class="badge badge-info" style="font-size: 0.8rem;">Warden Feature</span>
      </div>
      <p style="color: var(--text-muted); font-size: 0.875rem; margin-bottom: 1rem;">
        Search for any student by name (e.g. Rahul, Arjun, Sameer, Kiran, Anu), student ID, or room number to open their portal, view complaints, or register complaints on their behalf.
      </p>

      <div style="position: relative;">
        <input type="text" id="adminStudentSearchInput" class="form-control" 
               placeholder="🔍 Search student by name, student ID, or room number..." 
               oninput="handleAdminStudentSearch(this.value)">
        <div id="adminStudentSearchResults" class="glass-card" style="display: none; position: absolute; top: 100%; left: 0; right: 0; z-index: 1000; max-height: 260px; overflow-y: auto; margin-top: 4px; box-shadow: 0 10px 30px rgba(0,0,0,0.4); padding: 0.5rem;">
        </div>
      </div>

      <div style="margin-top: 1rem; display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
        <span style="font-size: 0.85rem; color: var(--text-muted);">Quick Student Select:</span>
        <span class="demo-pill" onclick="selectStudentForPortal(1)">👨‍🎓 Rahul Sharma (304-B)</span>
        <span class="demo-pill" onclick="selectStudentForPortal(6)">👨‍🎓 Arjun Nair (205-A)</span>
        <span class="demo-pill" onclick="selectStudentForPortal(7)">👨‍🎓 Mohammed Sameer (401-C)</span>
        <span class="demo-pill" onclick="selectStudentForPortal(8)">👨‍🎓 Kiran Kumar (102-A)</span>
        <span class="demo-pill" onclick="selectStudentForPortal(5)">👩‍🎓 Anu Kurian (112-A)</span>
      </div>
    </div>

    <!-- Admin Stats Grid -->
    <div class="stats-grid">
      <div class="stat-card glass-card">
        <div class="stat-info">
          <h4>Total Complaints</h4>
          <div class="stat-value" id="adminTotal">0</div>
        </div>
        <div class="stat-icon-wrapper icon-blue">📊</div>
      </div>
      <div class="stat-card glass-card">
        <div class="stat-info">
          <h4>Unassigned / Pending</h4>
          <div class="stat-value" id="adminPending" style="color: var(--warning);">0</div>
        </div>
        <div class="stat-icon-wrapper icon-yellow">⚠️</div>
      </div>
      <div class="stat-card glass-card">
        <div class="stat-info">
          <h4>In Repair / Progress</h4>
          <div class="stat-value" id="adminInProgress" style="color: var(--secondary);">0</div>
        </div>
        <div class="stat-icon-wrapper icon-purple">🛠️</div>
      </div>
      <div class="stat-card glass-card">
        <div class="stat-info">
          <h4>Resolved Complaints</h4>
          <div class="stat-value" id="adminResolved" style="color: var(--success);">0</div>
        </div>
        <div class="stat-icon-wrapper icon-green">✅</div>
      </div>
    </div>

    <!-- Admin Complaints Table -->
    <div class="glass-card" style="padding: 1.5rem;">
      <div class="section-header">
        <h3>Hostel Complaint Directory</h3>
        <div class="search-filter-bar">
          <select id="adminStatusFilter" class="form-control" style="width: 150px;" onchange="filterAdminComplaints()">
            <option value="ALL">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>
      </div>

      <div class="table-responsive">
        <table class="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Student & Room</th>
              <th>Issue Title</th>
              <th>Category</th>
              <th>Priority</th>
              <th>Assigned Staff</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="adminComplaintsBody">
            <tr><td colspan="8" style="text-align: center; padding: 2rem;">Loading complaints...</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  await loadAdminData();
}

async function loadAdminData(isSilent = false) {
  try {
    const [compRes, staffRes] = await Promise.all([
      API.admin.getAdminComplaints(),
      API.admin.getStaffList()
    ]);

    if (compRes.success) {
      allComplaintsCache = compRes.complaints;
      staffListCache = staffRes.staff || [];

      const totalEl = document.getElementById('adminTotal');
      if (totalEl) totalEl.textContent = compRes.complaints.length;
      const pendingEl = document.getElementById('adminPending');
      if (pendingEl) pendingEl.textContent = compRes.complaints.filter(c => c.status === 'Pending').length;
      const inProgEl = document.getElementById('adminInProgress');
      if (inProgEl) inProgEl.textContent = compRes.complaints.filter(c => c.status === 'In Progress' || c.status === 'Assigned').length;
      const resEl = document.getElementById('adminResolved');
      if (resEl) resEl.textContent = compRes.complaints.filter(c => c.status === 'Resolved' || c.status === 'Closed').length;

      renderAdminComplaintsTable(allComplaintsCache);
    }
  } catch (err) {
    if (!isSilent) showToast(err.message, 'error');
  }
}

function renderAdminComplaintsTable(complaints) {
  const tbody = document.getElementById('adminComplaintsBody');
  if (!tbody) return;

  if (complaints.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--text-muted);">No complaints match the filter criteria.</td></tr>`;
    return;
  }

  tbody.innerHTML = complaints.map(c => `
    <tr>
      <td><strong>${c.complaint_id}</strong></td>
      <td>
        <div><strong>${c.student_name || 'Student'}</strong></div>
        <small style="color: var(--text-muted);">${c.room_number}</small>
      </td>
      <td>${c.title}</td>
      <td>${c.category}</td>
      <td>
        <select class="form-control" style="padding: 2px 6px; font-size: 0.8rem; width: 100px;" onchange="handlePriorityChange(${c.id}, this.value)">
          <option value="Low" ${c.priority === 'Low' ? 'selected' : ''}>Low</option>
          <option value="Medium" ${c.priority === 'Medium' ? 'selected' : ''}>Medium</option>
          <option value="High" ${c.priority === 'High' ? 'selected' : ''}>High</option>
          <option value="Urgent" ${c.priority === 'Urgent' ? 'selected' : ''}>Urgent</option>
        </select>
      </td>
      <td>
        <select class="form-control" style="padding: 2px 6px; font-size: 0.8rem; width: 160px;" onchange="handleStaffAssign(${c.id}, this.value)">
          <option value="">-- Unassigned --</option>
          ${staffListCache.map(s => {
            const sId = s.id || s.user_id;
            const isSelected = c.assigned_staff_id == sId || c.assigned_staff_id == s.user_id || c.assigned_staff_id == s.ms_id;
            return `<option value="${sId}" ${isSelected ? 'selected' : ''}>${s.name} (${s.department || 'Staff'})</option>`;
          }).join('')}
        </select>
      </td>
      <td>${getStatusBadge(c.status)}</td>
      <td>
        <button class="btn btn-secondary btn-sm" onclick="viewComplaintTimeline(${c.id})">
          👁️ Track
        </button>
      </td>
    </tr>
  `).join('');
}

function filterAdminComplaints() {
  const filterEl = document.getElementById('adminStatusFilter');
  if (!filterEl) return;
  const val = filterEl.value;
  if (val === 'ALL') {
    renderAdminComplaintsTable(allComplaintsCache);
  } else {
    renderAdminComplaintsTable(allComplaintsCache.filter(c => c.status === val));
  }
}

async function handleStaffAssign(complaintId, staffId) {
  if (!staffId) return;
  try {
    const res = await API.admin.assignStaff(complaintId, staffId);
    if (res.success) {
      showToast(res.message, 'success');
      await loadAdminData();
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handlePriorityChange(complaintId, newPriority) {
  try {
    const res = await API.admin.updatePriority(complaintId, newPriority);
    if (res.success) {
      showToast(res.message, 'success');
      await loadAdminData();
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// Render Staff Dashboard
async function renderStaffDashboard() {
  const container = document.getElementById('viewContainer');
  const user = Auth.getUser();

  container.innerHTML = `
    <div style="margin-bottom: 2rem;">
      <h2>Maintenance Staff Work Order Portal 🛠️</h2>
      <p style="color: var(--text-muted);">Staff Member: <strong>${user.name}</strong> | Department: <strong>${user.department || 'Maintenance'}</strong></p>
    </div>

    <!-- Staff Complaints Grid/Table -->
    <div class="glass-card" style="padding: 1.5rem;">
      <div class="section-header">
        <h3 data-i18n="assignedComplaints">${t('assignedComplaints')}</h3>
      </div>

      <div class="table-responsive">
        <table class="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Room</th>
              <th>Title / Issue</th>
              <th>Category</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Update Status</th>
              <th>Timeline</th>
            </tr>
          </thead>
          <tbody id="staffComplaintsBody">
            <tr><td colspan="8" style="text-align: center; padding: 2rem;">Loading assigned tasks...</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  await loadStaffTasks();
}

async function loadStaffTasks(isSilent = false) {
  try {
    const res = await API.staff.getAssigned();
    if (res.success) {
      allComplaintsCache = res.complaints;
      const tbody = document.getElementById('staffComplaintsBody');
      if (!tbody) return;

      if (res.complaints.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--text-muted);">No maintenance tasks currently assigned.</td></tr>`;
        return;
      }

      tbody.innerHTML = res.complaints.map(c => `
        <tr>
          <td><strong>${c.complaint_id}</strong></td>
          <td><strong>${c.room_number}</strong></td>
          <td>
            <div style="font-weight: 600;">${c.title}</div>
            <small style="color: var(--text-muted);">${c.description ? c.description.substring(0, 60) : ''}...</small>
          </td>
          <td>${c.category}</td>
          <td><span class="${getPriorityClass(c.priority)}">${c.priority}</span></td>
          <td>${getStatusBadge(c.status)}</td>
          <td>
            <div style="display: flex; gap: 4px;">
              ${c.status !== 'In Progress' && c.status !== 'Resolved' ? `
                <button class="btn btn-secondary btn-sm" onclick="updateStaffTaskStatus(${c.id}, 'In Progress')">
                  ⚡ Start Repair
                </button>
              ` : ''}
              ${c.status !== 'Resolved' ? `
                <button class="btn btn-primary btn-sm" onclick="updateStaffTaskStatus(${c.id}, 'Resolved')">
                  ✅ Mark Resolved
                </button>
              ` : '<span style="color: var(--success); font-weight: bold;">Work Completed</span>'}
            </div>
          </td>
          <td>
            <button class="btn btn-secondary btn-sm" onclick="viewComplaintTimeline(${c.id})">
              👁️ Track
            </button>
          </td>
        </tr>
      `).join('');
    }
  } catch (err) {
    if (!isSilent) showToast(err.message, 'error');
  }
}

async function updateStaffTaskStatus(complaintId, status) {
  const comment = prompt(`Enter resolution note or status update comment for status "${status}":`, `Staff updated status to ${status}`);
  if (comment === null) return; // User cancelled prompt

  try {
    const res = await API.staff.updateStatus(complaintId, status, comment);
    if (res.success) {
      showToast(res.message, 'success');
      await loadStaffTasks();
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleAdminStudentSearch(query) {
  const resultsDiv = document.getElementById('adminStudentSearchResults');
  if (!resultsDiv) return;

  if (!query || query.trim().length === 0) {
    resultsDiv.style.display = 'none';
    return;
  }

  try {
    const res = await API.admin.getStudentsList(query.trim());
    if (res.success && res.students.length > 0) {
      resultsDiv.innerHTML = res.students.map(s => `
        <div style="padding: 0.75rem 1rem; border-bottom: 1px solid var(--border-color, rgba(255,255,255,0.1)); display: flex; justify-content: space-between; align-items: center; cursor: pointer; transition: background 0.2s;"
             onmouseover="this.style.background='rgba(99, 102, 241, 0.15)'" onmouseout="this.style.background='transparent'"
             onclick="selectStudentForPortal(${s.id})">
          <div>
            <strong>${s.name}</strong> (${s.student_id || 'STU001'})
            <div style="font-size: 0.8rem; color: var(--text-muted);">${s.hostel_name || 'Hostel'} | Room: <strong>${s.room_number || 'Room'}</strong></div>
          </div>
          <button class="btn btn-primary btn-sm">
            👤 Open Student Portal
          </button>
        </div>
      `).join('');
      resultsDiv.style.display = 'block';
    } else {
      resultsDiv.innerHTML = `<div style="padding: 1rem; text-align: center; color: var(--text-muted);">No matching students found in database.</div>`;
      resultsDiv.style.display = 'block';
    }
  } catch (err) {
    console.error('Student search error:', err);
  }
}

function selectStudentForPortal(studentId) {
  const resultsDiv = document.getElementById('adminStudentSearchResults');
  if (resultsDiv) resultsDiv.style.display = 'none';
  renderStudentDashboard(studentId);
}

// Modal: File New Complaint
async function openNewComplaintModal(targetStudentId = null) {
  const modal = document.getElementById('globalModal');
  const loggedInUser = Auth.getUser();

  let studentObj = loggedInUser;
  if (targetStudentId) {
    try {
      const res = await API.admin.getStudentById(targetStudentId);
      if (res.success && res.student) {
        studentObj = res.student;
      }
    } catch (e) {
      console.error(e);
    }
  }

  modal.querySelector('.modal-card').innerHTML = `
    <div class="modal-header">
      <h3 data-i18n="newComplaint">➕ ${t('newComplaint')}</h3>
      <button class="close-modal" onclick="closeModal()">✕</button>
    </div>

    ${targetStudentId ? `
      <div class="glass-card" style="padding: 0.5rem 1rem; margin-bottom: 1rem; font-size: 0.875rem; border: 1px solid var(--primary);">
        📝 Registering Complaint on behalf of: <strong>${studentObj.name}</strong> (Room <strong>${studentObj.room_number || ''}</strong>)
      </div>
    ` : ''}
    
    <form id="newComplaintForm" onsubmit="handleNewComplaintSubmit(event, ${targetStudentId || 'null'})">
      <div class="form-group">
        <label data-i18n="roomNumber">${t('roomNumber')}</label>
        <input type="text" id="complaintRoom" class="form-control" value="${studentObj.room_number || ''}" required>
      </div>

      <div class="form-group">
        <label data-i18n="category">${t('category')}</label>
        <select id="complaintCategory" class="form-control" required>
          <option value="Electricity">${t('catElectricity')}</option>
          <option value="Room Maintenance">${t('catRoom')}</option>
          <option value="Water Supply">${t('catWater')}</option>
          <option value="Cleaning">${t('catCleaning')}</option>
          <option value="Wi-Fi / Internet">${t('catWifi')}</option>
          <option value="Furniture">${t('catFurniture')}</option>
          <option value="Other">${t('catOther')}</option>
        </select>
      </div>

      <div class="form-group">
        <label data-i18n="priority">${t('priority')}</label>
        <select id="complaintPriority" class="form-control">
          <option value="Low">${t('low')}</option>
          <option value="Medium" selected>${t('medium')}</option>
          <option value="High">${t('high')}</option>
          <option value="Urgent">${t('urgent')}</option>
        </select>
      </div>

      <div class="form-group">
        <label data-i18n="title">${t('title')}</label>
        <input type="text" id="complaintTitle" class="form-control" required placeholder="e.g. Water leakage in bathroom tap">
      </div>

      <div class="form-group">
        <label data-i18n="description">${t('description')}</label>
        <div class="mic-input-wrapper">
          <textarea id="complaintDescription" class="form-control" rows="4" required placeholder="Describe the issue in detail..."></textarea>
          <button type="button" id="micBtn" class="btn-mic" onclick="toggleVoiceInput()" title="Voice Input (Speech-to-Text)">
            🎙️
          </button>
        </div>
        <small style="color: var(--text-muted);">💡 Tip: Click the microphone icon to dictate your complaint in your preferred language!</small>
      </div>

      ${!targetStudentId ? `
        <div class="form-group">
          <label data-i18n="uploadImage">${t('uploadImage')}</label>
          <input type="file" id="complaintImage" class="form-control" accept="image/*" onchange="previewUploadImage(event)">
          <img id="imagePreview" class="image-preview" alt="Preview">
        </div>
      ` : ''}

      <div style="display: flex; gap: 1rem; justify-content: flex-end; margin-top: 1.5rem;">
        <button type="button" class="btn btn-secondary" onclick="closeModal()" data-i18n="cancel">${t('cancel')}</button>
        <button type="submit" class="btn btn-primary" data-i18n="submit">${t('submit')}</button>
      </div>
    </form>
  `;

  modal.classList.add('active');
}

function previewUploadImage(event) {
  const file = event.target.files[0];
  const preview = document.getElementById('imagePreview');
  if (file && preview) {
    preview.src = URL.createObjectURL(file);
    preview.style.display = 'block';
  }
}

async function handleNewComplaintSubmit(event, targetStudentId = null) {
  event.preventDefault();
  
  const title = document.getElementById('complaintTitle').value;
  const category = document.getElementById('complaintCategory').value;
  const priorityEl = document.getElementById('complaintPriority');
  const priority = priorityEl ? priorityEl.value : 'Medium';
  const description = document.getElementById('complaintDescription').value;
  const room_number = document.getElementById('complaintRoom').value;

  try {
    let res;
    if (targetStudentId) {
      res = await API.admin.createComplaintForStudent({
        student_id: targetStudentId,
        title,
        category,
        priority,
        description,
        room_number
      });
    } else {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('category', category);
      formData.append('priority', priority);
      formData.append('description', description);
      formData.append('room_number', room_number);

      const fileInput = document.getElementById('complaintImage');
      if (fileInput && fileInput.files[0]) {
        formData.append('image', fileInput.files[0]);
      }
      res = await API.complaints.create(formData);
    }

    if (res.success) {
      showToast(res.message || 'Complaint submitted successfully', 'success');
      closeModal();
      await loadStudentComplaints(false, targetStudentId);
    } else {
      showToast(res.message || 'Unable to submit complaint', 'error');
    }
  } catch (err) {
    showToast(err.message || 'Unable to submit complaint', 'error');
  }
}

// Modal: Track Progress Timeline
async function viewComplaintTimeline(complaintId) {
  const modal = document.getElementById('globalModal');
  
  try {
    const res = await API.complaints.getById(complaintId);
    if (!res.success) return;

    const c = res.complaint;
    const history = res.history || [];

    modal.querySelector('.modal-card').innerHTML = `
      <div class="modal-header">
        <div>
          <h3>Complaint ID: ${c.complaint_id}</h3>
          <p style="color: var(--text-muted); font-size: 0.875rem;">Created on ${formatDate(c.created_at)}</p>
        </div>
        <button class="close-modal" onclick="closeModal()">✕</button>
      </div>

      <div style="margin-bottom: 1.5rem;" class="glass-card" style="padding: 1rem;">
        <h4>${c.title}</h4>
        <p style="margin-top: 0.4rem;">${c.description}</p>
        <div style="display: flex; gap: 1rem; margin-top: 0.8rem; font-size: 0.85rem; flex-wrap: wrap;">
          <div>Room: <strong>${c.room_number}</strong></div>
          <div>Category: <strong>${c.category}</strong></div>
          <div>Priority: <span class="${getPriorityClass(c.priority)}">${c.priority}</span></div>
          <div>Status: ${getStatusBadge(c.status)}</div>
        </div>
        ${c.assigned_staff_name ? `
          <div style="margin-top: 0.8rem; padding: 0.5rem 0.75rem; background: rgba(99, 102, 241, 0.12); border-radius: 6px; font-size: 0.85rem;">
            🛠️ <strong>Assigned Staff:</strong> ${c.assigned_staff_name} ${c.assigned_staff_phone ? `(${c.assigned_staff_phone})` : ''}
          </div>
        ` : ''}
        ${c.image_path ? `
          <div style="margin-top: 1rem;">
            <a href="${c.image_path}" target="_blank" style="color: var(--primary); font-weight: 600;">📷 View Attached Photo</a>
          </div>
        ` : ''}
      </div>

      <h4>Status Progress & Activity Log</h4>
      <div class="timeline">
        ${history.length === 0 ? '<p style="color: var(--text-muted);">No history recorded yet.</p>' : ''}
        ${history.map(item => `
          <div class="timeline-item">
            <div class="timeline-dot"></div>
            <div class="timeline-content">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <strong>${item.status}</strong>
                <span class="timeline-time">${formatDate(item.created_at)}</span>
              </div>
              <p style="font-size: 0.875rem; margin-top: 0.2rem;">${item.comment || 'Status updated.'}</p>
              <small style="color: var(--text-muted);">Updated by: ${item.changed_by_name || 'System'}</small>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    modal.classList.add('active');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// Modal: Feedback Submission
function openFeedbackModal(complaintId) {
  const modal = document.getElementById('globalModal');

  modal.querySelector('.modal-card').innerHTML = `
    <div class="modal-header">
      <h3 data-i18n="submitFeedback">⭐ ${t('submitFeedback')}</h3>
      <button class="close-modal" onclick="closeModal()">✕</button>
    </div>

    <form onsubmit="handleFeedbackSubmit(event, ${complaintId})">
      <div class="form-group">
        <label data-i18n="rating">${t('rating')} (1 to 5 Stars)</label>
        <select id="feedbackRating" class="form-control" required>
          <option value="5">⭐⭐⭐⭐⭐ 5 - Excellent & Prompt Service</option>
          <option value="4">⭐⭐⭐⭐ 4 - Very Good</option>
          <option value="3">⭐⭐⭐ 3 - Satisfactory</option>
          <option value="2">⭐⭐ 2 - Needs Improvement</option>
          <option value="1">⭐ 1 - Poor / Delayed</option>
        </select>
      </div>

      <div class="form-group">
        <label data-i18n="comment">${t('comment')}</label>
        <textarea id="feedbackComment" class="form-control" rows="3" placeholder="Share your experience with the repair work..."></textarea>
      </div>

      <div style="display: flex; gap: 1rem; justify-content: flex-end; margin-top: 1.5rem;">
        <button type="button" class="btn btn-secondary" onclick="closeModal()" data-i18n="cancel">${t('cancel')}</button>
        <button type="submit" class="btn btn-primary" data-i18n="submit">${t('submit')}</button>
      </div>
    </form>
  `;

  modal.classList.add('active');
}

async function handleFeedbackSubmit(event, complaintId) {
  event.preventDefault();
  const rating = document.getElementById('feedbackRating').value;
  const comment = document.getElementById('feedbackComment').value;

  try {
    const res = await API.feedback.submit({ complaint_id: complaintId, rating, comment });
    if (res.success) {
      showToast(t('feedbackSuccess'), 'success');
      closeModal();
      await renderStudentDashboard();
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function closeModal() {
  const modal = document.getElementById('globalModal');
  if (modal) modal.classList.remove('active');
}
