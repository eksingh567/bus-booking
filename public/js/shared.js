/* ============================================================
   BusFlow — Shared Utilities
   ============================================================ */

// ── Particle System ──────────────────────────────────────────
function initParticles() {
  const canvas = document.getElementById('particles-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let particles = [];
  let mouse = { x: -1000, y: -1000 };
  let animId;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  resize();
  window.addEventListener('resize', resize);

  document.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  class Particle {
    constructor() {
      this.reset();
    }

    reset() {
      this.x = Math.random() * canvas.width;
      this.y = Math.random() * canvas.height;
      this.size = Math.random() * 2 + 0.5;
      this.speedX = (Math.random() - 0.5) * 0.4;
      this.speedY = (Math.random() - 0.5) * 0.4;
      this.opacity = Math.random() * 0.4 + 0.1;
      this.hue = Math.random() * 60 + 230; // violet to cyan range
    }

    update() {
      this.x += this.speedX;
      this.y += this.speedY;

      // Mouse repulsion
      const dx = mouse.x - this.x;
      const dy = mouse.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 120) {
        const force = (120 - dist) / 120;
        this.x -= (dx / dist) * force * 1.5;
        this.y -= (dy / dist) * force * 1.5;
      }

      if (this.x < -10 || this.x > canvas.width + 10 ||
          this.y < -10 || this.y > canvas.height + 10) {
        this.reset();
      }
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${this.hue}, 70%, 65%, ${this.opacity})`;
      ctx.fill();
    }
  }

  // Create particles
  const count = Math.min(80, Math.floor((canvas.width * canvas.height) / 15000));
  for (let i = 0; i < count; i++) {
    particles.push(new Particle());
  }

  function connectParticles() {
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 150) {
          const opacity = ((150 - dist) / 150) * 0.08;
          ctx.strokeStyle = `rgba(139, 132, 255, ${opacity})`;
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }
    }
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      p.update();
      p.draw();
    });
    connectParticles();
    animId = requestAnimationFrame(animate);
  }

  animate();
}

// ── Toast Notifications ──────────────────────────────────────
function ensureToastContainer() {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  return container;
}

function showToast(message, type = 'info', duration = 4000) {
  const container = ensureToastContainer();

  const icons = {
    success: '',
    error: '',
    info: 'ℹ',
    warning: ''
  };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || icons.info}</span>
    <span>${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('toast-exit');
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ── Message Box Helper ───────────────────────────────────────
function showMsg(element, message, type = 'info') {
  if (!element) return;
  element.style.display = 'block';
  element.className = `msg msg-${type}`;
  element.textContent = message;

  // Auto-hide after 6s
  clearTimeout(element._hideTimer);
  element._hideTimer = setTimeout(() => {
    element.style.display = 'none';
  }, 6000);
}

// ── Seat Availability Helper ─────────────────────────────────
function seatIndicatorHTML(available, total) {
  const pct = total > 0 ? (available / total) * 100 : 0;
  let level = 'high';
  if (pct <= 20) level = 'low';
  else if (pct <= 50) level = 'mid';

  return `
    <div class="seats-indicator">
      <span>${available}/${total}</span>
      <div class="seats-bar">
        <div class="seats-bar-fill ${level}" style="width:${pct}%"></div>
      </div>
    </div>
  `;
}

// ── Role Badge Helper ────────────────────────────────────────
function roleBadgeHTML(role) {
  const map = {
    ADMIN: { cls: 'badge-admin', icon: '' },
    OPERATOR: { cls: 'badge-operator', icon: '' },
    PASSENGER: { cls: 'badge-passenger', icon: '' }
  };
  const cfg = map[role] || { cls: 'badge-info', icon: '' };
  return `<span class="badge ${cfg.cls}">${cfg.icon} ${role}</span>`;
}

// ── Date Formatter ───────────────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// ── Currency Formatter ───────────────────────────────────────
function formatPrice(amount) {
  return `₹${Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
}

// ── Init on DOM Ready ────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initParticles();
});

// ── Intercept Fetch for JWT ──────────────────────────────────
const originalFetch = window.fetch;
window.fetch = async function () {
  let [resource, config] = arguments;
  
  if (!config) config = {};
  if (!config.headers) config.headers = {};
  
  const token = localStorage.getItem('token');
  if (token) {
    if (config.headers instanceof Headers) {
      config.headers.append('Authorization', `Bearer ${token}`);
    } else {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const response = await originalFetch(resource, config);
  
  // Handle unauthorized responses globally
  if (response.status === 401 || response.status === 403) {
    // Only redirect if we aren't already on the login or register page
    if (!window.location.pathname.includes('login') && !window.location.pathname.includes('register')) {
       localStorage.removeItem('user');
       localStorage.removeItem('token');
       window.location.href = '/login.html';
    }
  }
  
  return response;
};
