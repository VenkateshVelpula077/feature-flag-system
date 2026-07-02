const API_BASE = window.location.origin;

function getToken() {
  return localStorage.getItem('super_admin_token');
}

function setToken(token) {
  localStorage.setItem('super_admin_token', token);
}

function clearToken() {
  localStorage.removeItem('super_admin_token');
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function showMessage(el, text, type = 'error') {
  el.textContent = text;
  el.className = `message ${type}`;
  el.hidden = !text;
}
