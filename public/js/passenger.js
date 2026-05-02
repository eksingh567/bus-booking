const user = JSON.parse(localStorage.getItem('user') || 'null');
const msgBox = document.getElementById('msg');

if (!user || user.role !== 'PASSENGER') {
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

// ── Load Available Buses ─────────────────────────────────────
async function loadBuses() {
  const tbody = document.getElementById('busesTable');

  try {
    const res = await fetch('/buses');
    const buses = await res.json();

    document.getElementById('statBuses').textContent = buses.length;

    if (!buses.length) {
      tbody.innerHTML = `<tr><td colspan="5" class="empty-state"><div class="empty-icon"></div><p>No buses available right now</p></td></tr>`;
      return;
    }

    tbody.innerHTML = buses.map(b => {
      const pct = b.seats ? Math.round((b.available_seats / b.seats) * 100) : 0;
      let level = 'high';
      if (pct <= 20) level = 'low';
      else if (pct <= 50) level = 'mid';

      return `
        <tr>
          <td>
            <strong>${b.bus_name}</strong>
            <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">ID: ${b.bus_id}</div>
          </td>
          <td>${b.operator_name}</td>
          <td>
            <div class="seats-indicator">
              <span style="font-size:12px;">${b.available_seats}/${b.seats || '?'}</span>
              <div class="seats-bar">
                <div class="seats-bar-fill ${level}" style="width:${pct}%"></div>
              </div>
            </div>
          </td>
          <td><span class="price-tag">${formatPrice(b.price)}</span></td>
          <td>
            <button class="btn-sm" onclick="quickBook(${b.bus_id})" style="width:auto;padding:6px 14px;font-size:11px;">
              Book
            </button>
          </td>
        </tr>
      `;
    }).join('');
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-state"><div class="empty-icon">️</div><p>Failed to load buses</p></td></tr>`;
  }
}

// ── Quick Book from Table ────────────────────────────────────
function quickBook(busId) {
  document.getElementById('busId').value = busId;
  document.getElementById('seatsBooked').focus();
  document.getElementById('seatsBooked').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// ── Book Seats ───────────────────────────────────────────────
async function bookSeats() {
  const busId = Number(document.getElementById('busId').value);
  const seats_booked = Number(document.getElementById('seatsBooked').value);

  if (!busId || !seats_booked || seats_booked <= 0) {
    showMsg(msgBox, 'Please enter a valid Bus ID and number of seats', 'error');
    showToast('Invalid booking details', 'warning');
    return;
  }

  const btn = document.getElementById('bookBtn');
  btn.disabled = true;
  btn.textContent = 'Booking...';

  try {
    const res = await fetch('/book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ busId, seats_booked })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message);

    showMsg(msgBox, `${data.message} — Booking #${data.bookingId}`, 'success');
    showToast(`Booked ${seats_booked} seat(s)! `, 'success');

    // Clear inputs
    document.getElementById('busId').value = '';
    document.getElementById('seatsBooked').value = '1';

    loadBuses();
    loadHistory();
  } catch (error) {
    showMsg(msgBox, error.message, 'error');
    showToast(error.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = ' Book Seats';
  }
}

// ── Cancel Booking ───────────────────────────────────────────
async function cancelBooking(bookingId) {
  if (!confirm('Cancel this booking? Seats will be released.')) return;

  try {
    const res = await fetch('/cancel-booking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message);

    showToast('Booking cancelled successfully', 'success');
    loadBuses();
    loadHistory();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// ── Load Booking History ─────────────────────────────────────
async function loadHistory() {
  const tbody = document.getElementById('historyTable');

  try {
    const res = await fetch(`/passenger/bookings`);
    const bookings = await res.json();

    document.getElementById('statBookings').textContent = bookings.length;

    const totalSpent = bookings.reduce((sum, b) => sum + Number(b.total_cost), 0);
    document.getElementById('statSpent').textContent = formatPrice(totalSpent);

    if (!bookings.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="empty-state"><div class="empty-icon"></div><p>No bookings yet — go book a ride!</p></td></tr>`;
      return;
    }

    tbody.innerHTML = bookings.map(b => `
      <tr>
        <td><span class="mono">#${b.booking_id}</span></td>
        <td><strong>${b.bus_name}</strong></td>
        <td>${b.seats_booked}</td>
        <td><span class="price-tag">${formatPrice(b.total_cost)}</span></td>
        <td><span style="font-size:12px;color:var(--text-secondary);">${formatDate(b.booking_date)}</span></td>
        <td>
          <button class="btn-danger btn-sm" onclick="cancelBooking(${b.booking_id})" style="width:auto;padding:6px 14px;font-size:11px;">
             Cancel
          </button>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-state"><div class="empty-icon">️</div><p>Failed to load bookings</p></td></tr>`;
  }
}

// ── Init ─────────────────────────────────────────────────────
initUserNav();
loadBuses();
loadHistory();
