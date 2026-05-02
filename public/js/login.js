const msgBox = document.getElementById('msg');

document.getElementById('loginBtn').addEventListener('click', async () => {
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value.trim();

  if (!email || !password) {
    showMsg(msgBox, 'Please fill in all fields', 'error');
    showToast('Email and password are required', 'warning');
    return;
  }

  const btn = document.getElementById('loginBtn');
  btn.disabled = true;
  btn.textContent = 'Signing in...';

  try {
    const res = await fetch('/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message);

    localStorage.setItem('user', JSON.stringify(data.user));
    if (data.token) localStorage.setItem('token', data.token);
    showToast(`Welcome back, ${data.user.name}!`, 'success');

    // Small delay so the toast is visible
    setTimeout(() => {
      window.location.href = data.redirectTo;
    }, 600);
  } catch (error) {
    showMsg(msgBox, error.message, 'error');
    showToast(error.message, 'error');
    btn.disabled = false;
    btn.textContent = 'Sign In →';
  }
});

// Allow Enter key to submit
document.getElementById('password').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.getElementById('loginBtn').click();
});
document.getElementById('email').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.getElementById('password').focus();
});
