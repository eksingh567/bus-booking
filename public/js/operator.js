const user = JSON.parse(localStorage.getItem('user') || 'null');
const msgBox = document.getElementById('msg');

if (!user || user.role !== 'OPERATOR') {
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

// ── Add Bus ──────────────────────────────────────────────────
async function addBus() {
  const bus_name = document.getElementById('busName').value.trim();
  const seats = Number(document.getElementById('seats').value);
  const price = Number(document.getElementById('price').value);

  if (!bus_name || !seats || !price) {
    showMsg(msgBox, 'All fields are required', 'error');
    showToast('Please fill in all bus details', 'warning');
    return;
  }

  if (seats <= 0 || price <= 0) {
    showMsg(msgBox, 'Seats and price must be positive', 'error');
    showToast('Invalid values', 'warning');
    return;
  }

  const btn = document.getElementById('addBusBtn');
  btn.disabled = true;
  btn.textContent = 'Registering...';

  try {
    const res = await fetch('/operator/add-bus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bus_name, seats, price })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message);

    showMsg(msgBox, data.message, 'success');
    showToast(`Bus "${bus_name}" registered! `, 'success');

    // Clear inputs
    document.getElementById('busName').value = '';
    document.getElementById('seats').value = '';
    document.getElementById('price').value = '';

    loadMyBuses();
    loadBookings();
  } catch (error) {
    showMsg(msgBox, error.message, 'error');
    showToast(error.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = ' Register Bus';
  }
}

// ── Load My Buses ────────────────────────────────────────────
async function loadMyBuses() {
  const tbody = document.getElementById('myBuses');

  try {
    const res = await fetch(`/operator/buses`);
    const buses = await res.json();

    // Update stats
    document.getElementById('statBuses').textContent = buses.length;
    const totalCapacity = buses.reduce((sum, b) => sum + b.seats, 0);
    const totalAvailable = buses.reduce((sum, b) => sum + b.available_seats, 0);
    const totalBooked = totalCapacity - totalAvailable;

    document.getElementById('statCapacity').textContent = totalCapacity.toLocaleString();
    document.getElementById('statBooked').textContent = totalBooked.toLocaleString();

    // Estimated revenue
    const revenue = buses.reduce((sum, b) => sum + ((b.seats - b.available_seats) * Number(b.price)), 0);
    document.getElementById('statRevenue').textContent = formatPrice(revenue);

    if (!buses.length) {
      tbody.innerHTML = `<tr><td colspan="5" class="empty-state"><div class="empty-icon"></div><p>No buses yet — add your first!</p></td></tr>`;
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
    tbody.innerHTML = `<tr><td colspan="5" class="empty-state"><div class="empty-icon">️</div><p>Failed to load fleet</p></td></tr>`;
  }
}

// ── Load Bookings ────────────────────────────────────────────
async function loadBookings() {
  const tbody = document.getElementById('bookingsTable');

  try {
    const res = await fetch(`/operator/bookings`);
    const data = await res.json();

    if (!data.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-state"><div class="empty-icon"></div><p>No bookings on your buses yet</p></td></tr>`;
      return;
    }

    tbody.innerHTML = data.map(r => {
      const pct = r.total_seats ? Math.round((r.available_seats / r.total_seats) * 100) : 0;
      let level = 'high';
      if (pct <= 20) level = 'low';
      else if (pct <= 50) level = 'mid';

      return `
        <tr>
          <td><strong>${r.bus_name}</strong></td>
          <td>${r.total_seats}</td>
          <td><span class="badge badge-info">${r.seats_booked}</span></td>
          <td>
            <div class="seats-indicator">
              <span style="font-size:12px;">${r.available_seats}</span>
              <div class="seats-bar">
                <div class="seats-bar-fill ${level}" style="width:${pct}%"></div>
              </div>
            </div>
          </td>
          <td>${r.passenger_name || '<span style="color:var(--text-muted);">—</span>'}</td>
          <td><span style="font-size:12px;color:var(--text-secondary);">${r.passenger_email || '—'}</span></td>
          <td><span style="font-size:12px;color:var(--text-secondary);">${formatDate(r.booking_date)}</span></td>
        </tr>
      `;
    }).join('');
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-state"><div class="empty-icon">️</div><p>Failed to load bookings</p></td></tr>`;
  }
}

// ── Init ─────────────────────────────────────────────────────
initUserNav();
loadMyBuses();
loadBookings();
