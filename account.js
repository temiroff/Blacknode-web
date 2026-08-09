const root = document.documentElement;
const cloudEditorOrigin = document.body.dataset.cloudEditorOrigin || 'https://app.blacknoderobotics.com';
const loading = document.querySelector('#settings-loading');
const guest = document.querySelector('#settings-guest');
const content = document.querySelector('#settings-content');
const profileForm = document.querySelector('#settings-profile-form');
const displayNameInput = document.querySelector('#settings-display-name');
const saveButton = document.querySelector('#settings-save');
const saveStatus = document.querySelector('#settings-save-status');

function applyTheme(theme) {
  root.dataset.theme = theme;
  const logoSource = theme === 'light' ? 'images/blacknode-logo-light.png' : 'images/blacknode-logo-dark.png';
  const favicon = document.querySelector('#brand-favicon');
  if (favicon) favicon.href = logoSource;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f3fafc' : '#071018');
}

applyTheme(root.dataset.theme || 'dark');

function accountMessage(payload, fallback) {
  const detail = payload?.detail;
  if (typeof detail === 'string') return detail;
  if (typeof detail?.message === 'string') return detail.message;
  if (Array.isArray(detail)) {
    const messages = detail.map((item) => item?.msg).filter(Boolean);
    if (messages.length) return messages.join('; ');
  }
  return fallback;
}

async function cloudRequest(path, options = {}) {
  const response = await fetch(`${cloudEditorOrigin}/api${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(accountMessage(payload, 'Blacknode Cloud could not complete that request.'));
  return payload;
}

function initial(name) {
  return String(name || 'B').trim().charAt(0).toUpperCase() || 'B';
}

function renderAccount(status) {
  loading.hidden = true;
  const authenticated = Boolean(status?.configured && status.authenticated && status.account);
  guest.hidden = authenticated;
  content.hidden = !authenticated;
  if (!authenticated) return;

  const account = status.account;
  const name = String(account.display_name || account.email || 'Blacknode account');
  const available = Number(status.credits?.available ?? status.credits?.balance ?? 0);
  const verified = Boolean(account.email_verified_at);
  document.querySelector('#settings-avatar').textContent = initial(name);
  document.querySelector('#settings-profile-name').textContent = name;
  document.querySelector('#settings-profile-email').textContent = account.email || '';
  displayNameInput.value = name;
  document.querySelector('#settings-email').value = account.email || '';
  document.querySelector('#settings-credits').textContent = Number.isFinite(available) ? available.toLocaleString() : '0';
  const verification = document.querySelector('#settings-verification');
  verification.textContent = verified ? 'Email verified · Cloud compute ready' : 'Email verification required for Cloud runs';
  verification.classList.toggle('is-verified', verified);
}

function setSaveStatus(message = '', state = '') {
  saveStatus.textContent = message;
  saveStatus.className = `settings-save-status${state ? ` is-${state}` : ''}`;
}

profileForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const displayName = displayNameInput.value.trim();
  if (!displayName) {
    setSaveStatus('Enter a display name.', 'error');
    displayNameInput.focus();
    return;
  }
  saveButton.disabled = true;
  saveButton.textContent = 'Saving…';
  setSaveStatus();
  try {
    const status = await cloudRequest('/cloud/account', {
      method: 'PATCH',
      body: JSON.stringify({ display_name: displayName }),
    });
    renderAccount(status);
    setSaveStatus('Profile updated.', 'success');
  } catch (error) {
    setSaveStatus(error instanceof Error ? error.message : 'Could not update your profile.', 'error');
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = 'Save changes';
  }
});

document.querySelector('#settings-logout')?.addEventListener('click', async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  button.textContent = 'Logging out…';
  try {
    await cloudRequest('/cloud/auth/logout', { method: 'POST' });
    window.location.href = 'index.html';
  } catch (error) {
    setSaveStatus(error instanceof Error ? error.message : 'Could not log out.', 'error');
    button.disabled = false;
    button.textContent = 'Log out';
  }
});

void cloudRequest('/cloud/status')
  .then(renderAccount)
  .catch(() => {
    loading.hidden = true;
    guest.hidden = false;
  });
