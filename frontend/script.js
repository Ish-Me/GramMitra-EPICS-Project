const API = "http://localhost:5000/api";
let token = localStorage.getItem("token");
let currentUser = null;
let currentRole = "citizen";
let adminFilter = "all";
let userFilter = "all";

/* ---------------- TOAST ---------------- */
let toastTimer;
function showToast(msg) {
  const t = document.getElementById("toast");
  if (!t) {
    alert(msg);
    return;
  }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 3000);
}

/* ---------------- BASIC HELPERS ---------------- */
function fmtDate(d) {
  return new Date(d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function dept(cat) {
  return ({
    "Water Supply": "🚿 Jal Nigam",
    "Roads": "🏗️ PWD",
    "Electricity": "⚡ Power Corp",
    "Sanitation": "🧹 Municipal Corp",
    "Agriculture": "🌾 Krishi Dept",
    "Health": "🏥 Health Dept",
    "Education": "🎓 Education Dept",
    "Ration/Pension": "🍚 Civil Supplies"
  })[cat] || "🏛️ General Admin";
}

function badge(s) {
  return `<span class="status ${String(s).toLowerCase()}">${s}</span>`;
}

/* ---------------- MODALS ---------------- */
document.querySelectorAll(".modal-overlay").forEach(el => {
  el.addEventListener("click", e => {
    if (e.target === el) closeModal(el.id);
  });
});

function openReportModal() {
  const modal = document.getElementById("report-modal");
  if (modal) modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add("hidden");
  document.body.style.overflow = "";
}

/* ---------------- SIDEBAR ---------------- */
function openSidebar(panel) {
  const id = panel === "user" ? "user-sidebar" : "admin-sidebar";
  document.getElementById(id)?.classList.add("open");
  document.getElementById("sidebarOverlay")?.classList.add("visible");
  document.body.style.overflow = "hidden";
}

function closeSidebar() {
  document.getElementById("user-sidebar")?.classList.remove("open");
  document.getElementById("admin-sidebar")?.classList.remove("open");
  document.getElementById("sidebarOverlay")?.classList.remove("visible");
  document.body.style.overflow = "";
}

/* ---------------- AUTH TAB SWITCH ---------------- */
function switchTab(role) {
  currentRole = role;

  document.getElementById("tab-citizen")?.classList.toggle("active", role === "citizen");
  document.getElementById("tab-admin")?.classList.toggle("active", role === "admin");

  document.getElementById("demo-hint-citizen")?.classList.toggle("hidden", role !== "citizen");
  document.getElementById("demo-hint-admin")?.classList.toggle("hidden", role !== "admin");

  document.getElementById("login-error")?.classList.remove("show");
}

/* ---------------- LOGIN ---------------- */
async function handleLogin(e) {
  e.preventDefault();

  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;
  const btn = document.getElementById("login-btn");
  const err = document.getElementById("login-error");

  err?.classList.remove("show");
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Signing in...';
  }

  try {
    const res = await fetch(`${API}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (!data.token || !data.user) {
      if (err) {
        err.textContent = "❌ Invalid email or password.";
        err.classList.add("show");
      } else {
        alert("Login failed!");
      }
      return;
    }

    const expectedRole = currentRole === "admin" ? "admin" : "user";
    if (data.user.role !== expectedRole) {
      if (err) {
        err.textContent = `⚠️ This is a ${data.user.role === "admin" ? "Admin" : "Citizen"} account — select the correct tab.`;
        err.classList.add("show");
      } else {
        alert("Wrong role selected");
      }
      return;
    }

    token = data.token;
    currentUser = data.user;
    localStorage.setItem("token", token);

    document.getElementById("auth-view")?.classList.add("hidden");

    if (data.user.role === "user") {
      document.getElementById("user-view")?.classList.remove("hidden");

      const initials = (data.user.name || "U")
        .split(" ")
        .map(n => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

      if (document.getElementById("u-av")) document.getElementById("u-av").textContent = initials;
      if (document.getElementById("u-name")) document.getElementById("u-name").textContent = data.user.name || "Citizen";
      if (document.getElementById("prof-av")) document.getElementById("prof-av").textContent = initials;
      if (document.getElementById("prof-name")) document.getElementById("prof-name").textContent = data.user.name || "Citizen";
      if (document.getElementById("prof-email")) document.getElementById("prof-email").textContent = data.user.email || "";

      await renderUser();
    } else {
      document.getElementById("admin-view")?.classList.remove("hidden");
      await renderAdmin();
    }

    showToast(`✅ Welcome back, ${(data.user.name || "User").split(" ")[0]}!`);
  } catch (error) {
    if (err) {
      err.textContent = "Server error. Please try again.";
      err.classList.add("show");
    } else {
      alert("Server error");
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = "Sign In";
    }
  }
}

/* ---------------- LOGOUT ---------------- */
function logout() {
  localStorage.removeItem("token");
  token = null;
  currentUser = null;

  ["user-view", "admin-view"].forEach(id => {
    document.getElementById(id)?.classList.add("hidden");
  });

  document.getElementById("auth-view")?.classList.remove("hidden");

  if (document.getElementById("login-email")) document.getElementById("login-email").value = "";
  if (document.getElementById("login-password")) document.getElementById("login-password").value = "";
  document.getElementById("login-error")?.classList.remove("show");

  closeSidebar();
  document.body.style.overflow = "";
  showToast("👋 Logged out successfully.");
}

/* ---------------- USER SECTION NAV ---------------- */
function uSection(section, nav, title) {
  ["ud", "uc", "uprof"].forEach(id => document.getElementById(id)?.classList.add("hidden"));
  document.querySelectorAll("#user-view .sidebar .nav-item").forEach(el => el.classList.remove("active"));

  if (nav) nav.classList.add("active");
  if (document.getElementById("u-title")) document.getElementById("u-title").textContent = title || section;

  if (section === "dashboard") {
    document.getElementById("ud")?.classList.remove("hidden");
    renderUser();
  }
  if (section === "complaints") {
    document.getElementById("uc")?.classList.remove("hidden");
    renderUserFull();
  }
  if (section === "profile") {
    document.getElementById("uprof")?.classList.remove("hidden");
  }

  closeSidebar();
  window.scrollTo(0, 0);
}

function ubnActive(id) {
  document.querySelectorAll("#user-view .bni").forEach(el => el.classList.remove("active"));
  document.getElementById(id)?.classList.add("active");
}

/* ---------------- FETCH USER COMPLAINTS ---------------- */
async function fetchMyComplaints() {
  const res = await fetch(`${API}/complaints/my`, {
    headers: { Authorization: token }
  });
  return await res.json();
}

async function renderUser() {
  const complaints = await fetchMyComplaints();

  const pending = complaints.filter(c => c.status === "Pending").length;
  const resolved = complaints.filter(c => c.status === "Resolved").length;

  if (document.getElementById("u-pend")) document.getElementById("u-pend").textContent = pending;
  if (document.getElementById("u-resv")) document.getElementById("u-resv").textContent = resolved;
  if (document.getElementById("u-tot")) document.getElementById("u-tot").textContent = complaints.length;

  const recent = [...complaints]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  if (document.getElementById("u-tbody")) {
    document.getElementById("u-tbody").innerHTML = buildUserRows(recent);
  }
  if (document.getElementById("u-mcards")) {
    document.getElementById("u-mcards").innerHTML = buildUserCards(recent);
  }

  const simpleTable = document.getElementById("user-table-body");
  if (simpleTable) {
    simpleTable.innerHTML = buildUserRows(recent);
  }

  const simplePending = document.getElementById("user-pending-count");
  const simpleResolved = document.getElementById("user-resolved-count");
  if (simplePending) simplePending.textContent = pending;
  if (simpleResolved) simpleResolved.textContent = resolved;
}

async function renderUserFull() {
  const complaints = await fetchMyComplaints();
  const filtered = userFilter === "all"
    ? complaints
    : complaints.filter(c => c.status.toLowerCase() === userFilter);

  if (document.getElementById("uc-tbody")) {
    document.getElementById("uc-tbody").innerHTML = buildUserRows(filtered);
  }
  if (document.getElementById("uc-mcards")) {
    document.getElementById("uc-mcards").innerHTML = buildUserCards(filtered);
  }
}

function filterUser(f, el) {
  userFilter = f;
  document.querySelectorAll("#uc .fchip").forEach(x => x.classList.remove("active"));
  el?.classList.add("active");
  renderUserFull();
}

function buildUserRows(list) {
  if (!list.length) {
    return `<tr><td colspan="5"><div class="empty-state"><div class="empty-icon">📭</div><div>No complaints found.</div></div></td></tr>`;
  }

  return list.map(c => `
    <tr>
      <td><strong>#${c._id.slice(-4)}</strong></td>
      <td>${c.category}</td>
      <td style="max-width:190px;color:var(--text-muted)">${c.description}</td>
      <td style="white-space:nowrap">${fmtDate(c.createdAt)}</td>
      <td>${badge(c.status)}</td>
    </tr>
  `).join("");
}

function buildUserCards(list) {
  if (!list.length) {
    return `<div class="empty-state"><div class="empty-icon">📭</div><div>No complaints found.</div></div>`;
  }

  return list.map(c => `
    <div class="mcard">
      <div class="mcard-hdr">
        <div>
          <div class="mcard-id">#${c._id.slice(-4)} · ${fmtDate(c.createdAt)}</div>
          <div class="mcard-cat">${c.category}</div>
        </div>
        ${badge(c.status)}
      </div>
      <div class="mcard-desc">${c.description}</div>
      <div class="mcard-foot">
        <span>📍 ${c.location}</span>
      </div>
    </div>
  `).join("");
}

/* ---------------- SUBMIT COMPLAINT ---------------- */
async function submitComplaint(e) {
  e.preventDefault();

  const payload = {
    category: document.getElementById("c-category")?.value || document.getElementById("c-cat")?.value,
    location: document.getElementById("c-location")?.value || document.getElementById("c-loc")?.value,
    description: document.getElementById("c-desc")?.value
  };

  try {
    const res = await fetch(`${API}/complaints`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: token
      },
      body: JSON.stringify(payload)
    });

    const result = await res.json();

    if (result._id) {
      showToast("✅ Complaint submitted successfully!");
      closeModal("report-modal");
      e.target.reset();
      await renderUser();
      await renderUserFull();
    } else {
      alert("Error submitting complaint");
    }
  } catch (error) {
    alert("Error submitting complaint");
  }
}

/* ---------------- ADMIN SECTION NAV ---------------- */
function aSection(section, nav, title) {
  ["ac", "aa", "acs"].forEach(id => document.getElementById(id)?.classList.add("hidden"));
  document.querySelectorAll("#admin-view .sidebar .nav-item").forEach(el => el.classList.remove("active"));

  if (nav) nav.classList.add("active");
  if (document.getElementById("a-title")) document.getElementById("a-title").textContent = title || section;

  if (section === "complaints") {
    document.getElementById("ac")?.classList.remove("hidden");
    renderAdmin();
  }
  if (section === "analytics") {
    document.getElementById("aa")?.classList.remove("hidden");
    renderAnalytics();
  }
  if (section === "citizens") {
    document.getElementById("acs")?.classList.remove("hidden");
    renderCitizens();
  }

  closeSidebar();
  window.scrollTo(0, 0);
}

function abnActive(id) {
  document.querySelectorAll("#admin-view .bni").forEach(el => el.classList.remove("active"));
  document.getElementById(id)?.classList.add("active");
}

/* ---------------- FETCH ALL COMPLAINTS ---------------- */
async function fetchAllComplaints() {
  const res = await fetch(`${API}/complaints`, {
    headers: { Authorization: token }
  });
  return await res.json();
}

async function renderAdmin() {
  const complaints = await fetchAllComplaints();
  const filtered = adminFilter === "all"
    ? complaints
    : complaints.filter(c => c.status.toLowerCase() === adminFilter);

  const pending = complaints.filter(c => c.status === "Pending").length;
  const resolved = complaints.filter(c => c.status === "Resolved").length;
  const citizens = new Set(
    complaints.map(c => c.user?._id || c.user?.id || c.user?.email || c.user?.name)
  ).size;

  if (document.getElementById("a-pend")) document.getElementById("a-pend").textContent = pending;
  if (document.getElementById("a-resv")) document.getElementById("a-resv").textContent = resolved;
  if (document.getElementById("a-tot")) document.getElementById("a-tot").textContent = complaints.length;
  if (document.getElementById("a-cit")) document.getElementById("a-cit").textContent = citizens;

  if (document.getElementById("a-tbody")) {
    document.getElementById("a-tbody").innerHTML = buildAdminRows(filtered);
  }
  if (document.getElementById("a-mcards")) {
    document.getElementById("a-mcards").innerHTML = buildAdminCards(filtered);
  }

  const simpleAdminTable = document.getElementById("admin-table-body");
  if (simpleAdminTable) {
    simpleAdminTable.innerHTML = buildAdminRows(filtered);
  }
}

function filterAdmin(f, el) {
  adminFilter = f;
  document.querySelectorAll("#ac .fchip").forEach(x => x.classList.remove("active"));
  el?.classList.add("active");
  renderAdmin();
}

function buildAdminRows(list) {
  if (!list.length) {
    return `<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">📭</div><div>No complaints found.</div></div></td></tr>`;
  }

  return list.map(c => {
    const isResolved = c.status === "Resolved";
    const actionBtn = isResolved
      ? `<button class="btn btn-sm btn-outline" disabled style="opacity:0.5;">✔ Done</button>`
      : `<button class="btn btn-sm btn-success" onclick="resolveComplaint('${c._id}')">✔ Resolve</button>`;

    return `
      <tr>
        <td><strong>#${c._id.slice(-4)}</strong></td>
        <td>${c.user?.name || "User"}</td>
        <td>
          <div style="font-weight:600;color:var(--primary)">${c.category}</div>
          <small style="color:var(--text-muted)">${c.description}</small>
        </td>
        <td><span class="dept-badge">${dept(c.category)}</span></td>
        <td style="color:var(--text-muted)">${c.location}</td>
        <td>${badge(c.status)}</td>
        <td>
          <div class="ag">
            ${actionBtn}
            <button class="btn btn-sm btn-outline" onclick="viewDetails('${c._id}')">👁 View</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

function buildAdminCards(list) {
  if (!list.length) {
    return `<div class="empty-state"><div class="empty-icon">📭</div><div>No complaints found.</div></div>`;
  }

  return list.map(c => `
    <div class="mcard">
      <div class="mcard-hdr">
        <div>
          <div class="mcard-id">#${c._id.slice(-4)}</div>
          <div class="mcard-cat">${c.category}</div>
          <div class="mcard-by">by ${c.user?.name || "User"}</div>
        </div>
        ${badge(c.status)}
      </div>
      <div class="mcard-desc">${c.description}</div>
      <div class="mcard-foot">
        <span>📍 ${c.location}</span>
        <span class="dept-badge">${dept(c.category)}</span>
      </div>
      <div class="mcard-acts">
        ${c.status === "Resolved"
          ? `<button class="btn btn-sm btn-outline" disabled>✔ Done</button>`
          : `<button class="btn btn-sm btn-success" onclick="resolveComplaint('${c._id}')">✔ Resolve</button>`}
        <button class="btn btn-sm btn-outline" onclick="viewDetails('${c._id}')">👁 View</button>
      </div>
    </div>
  `).join("");
}

/* ---------------- RESOLVE COMPLAINT ---------------- */
async function resolveComplaint(id) {
  await fetch(`${API}/complaints/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: token
    },
    body: JSON.stringify({ status: "Resolved" })
  });

  showToast("✅ Complaint marked as resolved!");
  renderAdmin();
}

/* ---------------- VIEW DETAILS ---------------- */
async function viewDetails(id) {
  const complaints = await fetchAllComplaints();
  const item = complaints.find(c => c._id === id);
  if (!item) return;

  if (document.getElementById("view-title")) {
    document.getElementById("view-title").innerText = `Complaint #${item._id.slice(-4)} - ${item.category}`;
  }
  if (document.getElementById("view-desc")) {
    document.getElementById("view-desc").innerText = item.description;
  }
  if (document.getElementById("view-user")) {
    document.getElementById("view-user").innerText = item.user?.name || "User";
  }
  if (document.getElementById("view-loc")) {
    document.getElementById("view-loc").innerText = item.location;
  }

  if (document.getElementById("v-title")) {
    document.getElementById("v-title").textContent = `Complaint #${item._id.slice(-4)} — ${item.category}`;
    document.getElementById("v-desc").textContent = item.description;
    document.getElementById("v-user").textContent = item.user?.name || "User";
    document.getElementById("v-loc").textContent = item.location;
    document.getElementById("v-cat").textContent = item.category;
    document.getElementById("v-status").innerHTML = badge(item.status);
    document.getElementById("v-date").textContent = fmtDate(item.createdAt);
  }

  document.getElementById("view-modal")?.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function renderAdminTable() {
  renderAdmin();
  showToast("🔄 Data refreshed");
}

/* ---------------- ANALYTICS ---------------- */
async function renderAnalytics() {
  const complaints = await fetchAllComplaints();
  const counts = {};

  complaints.forEach(c => {
    counts[c.category] = (counts[c.category] || 0) + 1;
  });

  const values = Object.values(counts);
  const max = values.length ? Math.max(...values) : 1;

  const el = document.getElementById("a-analytics");
  if (!el) return;

  el.innerHTML =
    `<div style="font-size:.75rem;font-weight:600;color:var(--text-muted);text-transform:uppercase;letter-spacing:.5px;margin-bottom:16px">Complaints by Category</div>` +
    Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([cat, count]) => `
        <div class="abar">
          <div class="abar-lbl">
            <span style="font-weight:500">${cat}</span>
            <span style="color:var(--text-muted)">${count} complaint${count > 1 ? "s" : ""}</span>
          </div>
          <div class="abar-track">
            <div class="abar-fill" style="width:${(count / max) * 100}%"></div>
          </div>
        </div>
      `)
      .join("");
}

/* ---------------- CITIZENS ---------------- */
async function renderCitizens() {
  const complaints = await fetchAllComplaints();
  const map = {};

  complaints.forEach(c => {
    const key = c.user?._id || c.user?.email || c.user?.name || "unknown";
    if (!map[key]) {
      map[key] = {
        name: c.user?.name || "User",
        email: c.user?.email || "-",
        ward: c.user?.ward || "-",
        count: 0
      };
    }
    map[key].count++;
  });

  const users = Object.values(map);

  const tb = document.getElementById("a-cit-tbody");
  const mc = document.getElementById("a-cit-mcards");

  if (tb) {
    tb.innerHTML = users.map(u => `
      <tr>
        <td><strong>${u.name}</strong></td>
        <td style="color:var(--text-muted)">${u.email}</td>
        <td>${u.ward}</td>
        <td>${u.count}</td>
        <td>${badge("Active")}</td>
      </tr>
    `).join("");
  }

  if (mc) {
    mc.innerHTML = users.map(u => `
      <div class="mcard">
        <div class="mcard-hdr">
          <div>
            <div class="mcard-cat">${u.name}</div>
            <div class="mcard-id">${u.email}</div>
          </div>
          ${badge("Active")}
        </div>
        <div class="mcard-foot">
          <span>${u.ward}</span>
          <span>${u.count} complaint${u.count !== 1 ? "s" : ""}</span>
        </div>
      </div>
    `).join("");
  }
}

/* ---------------- AUTO LOGIN CHECK ---------------- */
async function bootApp() {
  if (!token) return;

  try {
    const myRes = await fetch(`${API}/complaints/my`, {
      headers: { Authorization: token }
    });

    if (myRes.ok) {
      document.getElementById("auth-view")?.classList.add("hidden");
      document.getElementById("user-view")?.classList.remove("hidden");
      await renderUser();
      return;
    }

    const adminRes = await fetch(`${API}/complaints`, {
      headers: { Authorization: token }
    });

    if (adminRes.ok) {
      document.getElementById("auth-view")?.classList.add("hidden");
      document.getElementById("admin-view")?.classList.remove("hidden");
      await renderAdmin();
      return;
    }

    localStorage.removeItem("token");
    token = null;
  } catch (err) {
    console.error(err);
  }
}

bootApp();