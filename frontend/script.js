const API = "http://localhost:5000/api";
let token = localStorage.getItem("token");

// --- AUTH & NAVIGATION ---
async function login(role) {
    const email = prompt("Enter Email:");
    const password = prompt("Enter Password:");

    const res = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (!data.token) {
        alert("Login failed!");
        return;
    }

    token = data.token;
    localStorage.setItem("token", token);

    document.getElementById('auth-view').classList.add('hidden');

    if (data.user.role === "user") {
        document.getElementById('user-view').classList.remove('hidden');
        renderUserUI();
    } else {
        document.getElementById('admin-view').classList.remove('hidden');
        renderAdminUI();
    }
}

function logout() {
    localStorage.removeItem("token");
    location.reload();
}

// --- USER FUNCTIONS ---
async function renderUserUI() {
    const res = await fetch(`${API}/complaints/my`, {
        headers: { Authorization: token }
    });

    const complaints = await res.json();

    const tbody = document.getElementById('user-table-body');
    tbody.innerHTML = '';

    let pending = 0, resolved = 0;

    complaints.forEach(c => {
        if (c.status === 'Pending') pending++;
        else resolved++;

        const row = `<tr>
            <td>#${c._id.slice(-4)}</td>
            <td><strong>${c.category}</strong></td>
            <td>${c.description}</td>
            <td>${new Date(c.createdAt).toLocaleDateString()}</td>
            <td><span class="status ${c.status.toLowerCase()}">${c.status}</span></td>
        </tr>`;
        tbody.innerHTML += row;
    });

    document.getElementById('user-pending-count').innerText = pending;
    document.getElementById('user-resolved-count').innerText = resolved;
}

function openReportModal() {
    document.getElementById('report-modal').classList.remove('hidden');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}

// 🔥 SUBMIT COMPLAINT (CONNECTED)
async function submitComplaint(e) {
    e.preventDefault();

    const data = {
        category: document.getElementById("c-category").value,
        location: document.getElementById("c-location").value,
        description: document.getElementById("c-desc").value
    };

    const res = await fetch(`${API}/complaints`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: token
        },
        body: JSON.stringify(data)
    });

    const result = await res.json();

    if (result._id) {
        alert("Complaint submitted successfully!");
        closeModal('report-modal');
        renderUserUI();
    } else {
        alert("Error submitting complaint");
    }
}

// --- ADMIN FUNCTIONS ---

function getDepartment(category) {
    const deptMapping = {
        'Water Supply': '🚿 Jal Nigam',
        'Roads': '🏗️ PWD',
        'Electricity': '⚡ Power Corp',
        'Sanitation': '🧹 Municipal Corp',
        'Agriculture': '🌾 Krishi Dept',
        'Health': '🏥 Health Dept',
        'Education': '🎓 Education Dept',
        'Ration/Pension': '🍚 Civil Supplies'
    };
    return deptMapping[category] || '🏛️ General Admin';
}

// 🔥 ADMIN DATA FROM BACKEND
async function renderAdminUI() {
    const res = await fetch(`${API}/complaints`, {
        headers: { Authorization: token }
    });

    const complaints = await res.json();

    const tbody = document.getElementById('admin-table-body');
    tbody.innerHTML = '';

    complaints.forEach(c => {
        const isResolved = c.status === 'Resolved';
        const dept = getDepartment(c.category);

        const actionBtn = isResolved
            ? `<button class="btn btn-sm btn-outline" disabled style="opacity:0.5;">✔ Done</button>`
            : `<button class="btn btn-sm btn-success" onclick="resolveComplaint('${c._id}')">✔ Resolve</button>`;

        const row = `<tr>
            <td><strong>#${c._id.slice(-4)}</strong></td>
            <td>${c.user?.name || "User"}</td>
            <td>
                <div style="font-weight:bold; color:var(--primary)">${c.category}</div>
                <small>${c.description}</small>
            </td>
            <td><span class="dept-badge">${dept}</span></td>
            <td>${c.location}</td>
            <td><span class="status ${c.status.toLowerCase()}">${c.status}</span></td>
            <td>
                ${actionBtn}
                <button class="btn btn-sm btn-outline" onclick="viewDetails('${c._id}')">👁 View</button>
            </td>
        </tr>`;
        tbody.innerHTML += row;
    });
}

// 🔥 UPDATE STATUS (BACKEND)
async function resolveComplaint(id) {
    await fetch(`${API}/complaints/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: token
        },
        body: JSON.stringify({ status: "Resolved" })
    });

    alert("Complaint resolved!");
    renderAdminUI();
}

// 🔥 VIEW DETAILS (BACKEND DATA)
async function viewDetails(id) {
    const res = await fetch(`${API}/complaints`, {
        headers: { Authorization: token }
    });

    const complaints = await res.json();
    const item = complaints.find(c => c._id === id);

    if (!item) return;

    document.getElementById('view-title').innerText = `Complaint #${item._id.slice(-4)} - ${item.category}`;
    document.getElementById('view-desc').innerText = item.description;
    document.getElementById('view-user').innerText = item.user?.name || "User";
    document.getElementById('view-loc').innerText = item.location;

    document.getElementById('view-modal').classList.remove('hidden');
}

// Refresh button
function renderAdminTable() {
    renderAdminUI();
    alert("Data Refreshed");
}