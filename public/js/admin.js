const user = JSON.parse(localStorage.getItem('user') || 'null');
const msgBox = document.getElementById('msg');

if (!user || user.role !== 'ADMIN') {
  window.location.href = '/login.html';
}

// ── Populate Nav User Info ───────────────────────────────────
function initUserNav() {
  const avatar = document.getElementById('userAvatar');
  const nameEl = document.getElementById('userName');
  if (avatar && user) avatar.textContent = user.name.charAt(0).toUpperCase();
  if (nameEl && user) nameEl.textContent = user.name;
}

function logout() {
  localStorage.removeItem('user');
  showToast('Logged out successfully', 'info');
  setTimeout(() => { window.location.href = '/login.html'; }, 400);
}

// ── Add Operator ─────────────────────────────────────────────
async function addOperator() {
  const name = document.getElementById('opName').value.trim();
  const email = document.getElementById('opEmail').value.trim();
  const password = document.getElementById('opPassword').value.trim();

  if (!name || !email || !password) {
    showMsg(msgBox, 'All fields are required', 'error');
    showToast('Please fill in all operator details', 'warning');
    return;
  }

  const btn = document.getElementById('addOpBtn');
  btn.disabled = true;
  btn.textContent = 'Creating...';

  try {
    const res = await fetch('/admin/add-operator', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminId: user.user_id, name, email, password })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message);

    showMsg(msgBox, data.message, 'success');
    showToast(`Operator "${name}" created! `, 'success');

    // Clear inputs
    document.getElementById('opName').value = '';
    document.getElementById('opEmail').value = '';
    document.getElementById('opPassword').value = '';

    loadUsers();
  } catch (error) {
    showMsg(msgBox, error.message, 'error');
    showToast(error.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = ' Create Operator Account';
  }
}

// ── Load Users ───────────────────────────────────────────────
async function loadUsers() {
  const tbody = document.getElementById('usersTable');

  try {
    const res = await fetch('/admin/users');
    const users = await res.json();

    // Update stats
    document.getElementById('statUsers').textContent = users.length;
    document.getElementById('statOperators').textContent = users.filter(u => u.role === 'OPERATOR').length;

    if (!users.length) {
      tbody.innerHTML = `<tr><td colspan="4" class="empty-state"><div class="empty-icon"></div><p>No users found</p></td></tr>`;
      return;
    }

    tbody.innerHTML = users.map(u => `
      <tr>
        <td><span class="mono">${u.user_id}</span></td>
        <td><strong>${u.name}</strong></td>
        <td><span style="font-size:12px;color:var(--text-secondary);">${u.email}</span></td>
        <td>${roleBadgeHTML(u.role)}</td>
      </tr>
    `).join('');
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="4" class="empty-state"><div class="empty-icon">️</div><p>Failed to load users</p></td></tr>`;
  }
}

// ── Load Buses ───────────────────────────────────────────────
async function loadBuses() {
  const tbody = document.getElementById('busesTable');

  try {
    const res = await fetch('/admin/buses');
    const buses = await res.json();

    // Update stats
    document.getElementById('statBuses').textContent = buses.length;
    const totalSeats = buses.reduce((sum, b) => sum + b.seats, 0);
    document.getElementById('statSeats').textContent = totalSeats.toLocaleString();

    if (!buses.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="empty-state"><div class="empty-icon"></div><p>No buses registered yet</p></td></tr>`;
      return;
    }

    tbody.innerHTML = buses.map(b => {
      const pct = b.seats ? Math.round((b.available_seats / b.seats) * 100) : 0;
      let level = 'high';
      if (pct <= 20) level = 'low';
      else if (pct <= 50) level = 'mid';

      return `
        <tr>
          <td><span class="mono">${b.bus_id}</span></td>
          <td><strong>${b.bus_name}</strong></td>
          <td>${b.operator_name}</td>
          <td>${b.seats}</td>
          <td>
            <div class="seats-indicator">
              <span style="font-size:12px;">${b.available_seats}</span>
              <div class="seats-bar">
                <div class="seats-bar-fill ${level}" style="width:${pct}%"></div>
              </div>
            </div>
          </td>
          <td><span class="price-tag">${formatPrice(b.price)}</span></td>
        </tr>
      `;
    }).join('');
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-state"><div class="empty-icon">️</div><p>Failed to load fleet data</p></td></tr>`;
  }
}

// ── Init ─────────────────────────────────────────────────────
initUserNav();
loadUsers();
loadBuses();
