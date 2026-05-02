const msgBox = document.getElementById('msg');

document.getElementById('registerBtn').addEventListener('click', async () => {
  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value.trim();

  if (!name || !email || !password) {
    showMsg(msgBox, 'Please fill in all fields', 'error');
    showToast('All fields are required', 'warning');
    return;
  }

  if (password.length < 4) {
    showMsg(msgBox, 'Password must be at least 4 characters', 'error');
    showToast('Password too short', 'warning');
    return;
  }

  const btn = document.getElementById('registerBtn');
  btn.disabled = true;
  btn.textContent = 'Creating account...';

  try {
    const res = await fetch('/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message);

    showMsg(msgBox, 'Account created! Redirecting to login...', 'success');
    showToast('Welcome to BusFlow! ', 'success');

    setTimeout(() => {
      window.location.href = '/login.html';
    }, 1500);
  } catch (error) {
    showMsg(msgBox, error.message, 'error');
    showToast(error.message, 'error');
    btn.disabled = false;
    btn.textContent = 'Create Account →';
  }
});

// Allow Enter key to submit
document.getElementById('password').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.getElementById('registerBtn').click();
});
