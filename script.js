const root = document.documentElement;
const themeButton = document.querySelector('.theme-toggle');
const themeMeta = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme) {
  root.dataset.theme = theme;
  localStorage.setItem('blacknode-web-theme', theme);
  themeMeta?.setAttribute('content', theme === 'light' ? '#f3fafc' : '#071018');
  const logoSource = theme === 'light' ? 'images/blacknode-logo-light.png' : 'images/blacknode-logo-dark.png';
  document.querySelectorAll('.theme-logo').forEach((logo) => { logo.src = logoSource; });
  const favicon = document.querySelector('#brand-favicon');
  if (favicon) favicon.href = logoSource;
}

applyTheme(root.dataset.theme || 'dark');
themeButton?.addEventListener('click', () => applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach((element) => revealObserver.observe(element));

const commands = {
  windows: 'git clone https://github.com/temiroff/Blacknode.git\ncd Blacknode\n.\\start.bat',
  unix: 'git clone https://github.com/temiroff/Blacknode.git\ncd Blacknode\nchmod +x start.sh\n./start.sh',
};

let activePlatform = 'windows';
const installCode = document.querySelector('#install-code');
const installTabs = document.querySelectorAll('.install-tab');

function renderCommand(platform) {
  activePlatform = platform;
  if (installCode) installCode.innerHTML = commands[platform].replaceAll('\n', '<br>');
  installTabs.forEach((tab) => {
    const selected = tab.dataset.platform === platform;
    tab.classList.toggle('active', selected);
    tab.setAttribute('aria-selected', String(selected));
  });
}

installTabs.forEach((tab) => tab.addEventListener('click', () => renderCommand(tab.dataset.platform)));

document.querySelector('.copy-button')?.addEventListener('click', async (event) => {
  const button = event.currentTarget;
  try {
    await navigator.clipboard.writeText(commands[activePlatform]);
    button.textContent = 'Copied';
    setTimeout(() => { button.textContent = 'Copy'; }, 1600);
  } catch {
    button.textContent = 'Select text';
  }
});

const accountDialog = document.querySelector('#account-dialog');
const accountOpenButton = document.querySelector('[data-account-open]');
const accountLoading = document.querySelector('#account-loading');
const accountError = document.querySelector('#account-error');
const accountAuth = document.querySelector('#account-auth');
const accountSummary = document.querySelector('#account-summary');
const accountForm = document.querySelector('#account-form');
const accountSubmit = document.querySelector('.account-submit');
const accountEmail = document.querySelector('#account-email');
const accountPassword = document.querySelector('#account-password');
const accountConfirmPassword = document.querySelector('#account-confirm-password');
const accountDisplayName = document.querySelector('#account-display-name');
const accountLogout = document.querySelector('#account-logout');
const accountMenu = document.querySelector('#account-menu');
const accountMenuLogout = document.querySelector('[data-account-menu-logout]');
const accountMenuError = document.querySelector('#account-menu-error');
const accountTriggerAnonymous = document.querySelector('.account-trigger-anonymous');
const accountTriggerProfile = document.querySelector('.account-trigger-profile');
const cloudEditorOrigin = document.body.dataset.cloudEditorOrigin || 'https://app.blacknoderobotics.com';
let authMode = 'login';
let currentAccountStatus = null;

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

function trackEvent(name, parameters = {}) {
  if (typeof window.gtag === 'function') window.gtag('event', name, parameters);
}

function showAccountError(message = '') {
  if (!accountError) return;
  accountError.textContent = message;
  accountError.hidden = !message;
}

function accountRequestError(error, fallback = 'Blacknode Cloud could not complete that request.') {
  const message = error instanceof Error ? error.message : '';
  if (/failed to fetch|networkerror|load failed/i.test(message)) {
    return 'Could not reach the hosted Editor. The login fields remain available below; the service must be reachable to sign in.';
  }
  return message || fallback;
}

function accountInitial(name) {
  return String(name || 'B').trim().charAt(0).toUpperCase() || 'B';
}

function closeAccountMenu() {
  if (accountMenu) accountMenu.hidden = true;
  accountOpenButton?.setAttribute('aria-expanded', 'false');
}

function renderAccountTrigger(status) {
  currentAccountStatus = status;
  const authenticated = Boolean(status?.authenticated && status.account);
  accountOpenButton?.classList.toggle('is-authenticated', authenticated);
  if (accountTriggerAnonymous) accountTriggerAnonymous.hidden = authenticated;
  if (accountTriggerProfile) accountTriggerProfile.hidden = !authenticated;
  accountOpenButton?.setAttribute('aria-haspopup', authenticated ? 'menu' : 'dialog');
  if (!authenticated) {
    closeAccountMenu();
    return;
  }

  const account = status.account;
  const displayName = String(account.display_name || account.email || 'Blacknode account');
  const availableCredits = Number(status.credits?.available ?? status.credits?.balance ?? 0);
  const credits = Number.isFinite(availableCredits) ? availableCredits.toLocaleString() : '0';
  const initial = accountInitial(displayName);
  document.querySelector('#header-account-avatar').textContent = initial;
  document.querySelector('#header-account-name').textContent = displayName;
  document.querySelector('#header-account-credits').textContent = `${credits} GPU-s`;
  document.querySelector('#menu-account-avatar').textContent = initial;
  document.querySelector('#menu-account-name').textContent = displayName;
  document.querySelector('#menu-account-email').textContent = account.email || '';
  document.querySelector('#menu-account-credits').textContent = credits;
}

function setAuthMode(mode) {
  authMode = mode === 'register' ? 'register' : 'login';
  const registering = authMode === 'register';
  document.querySelectorAll('[data-auth-mode]').forEach((tab) => {
    const selected = tab.dataset.authMode === authMode;
    tab.classList.toggle('active', selected);
    tab.setAttribute('aria-selected', String(selected));
  });
  document.querySelectorAll('.register-field').forEach((field) => { field.hidden = !registering; });
  if (accountDisplayName) accountDisplayName.required = registering;
  if (accountConfirmPassword) accountConfirmPassword.required = registering;
  if (accountPassword) {
    accountPassword.minLength = registering ? 10 : 1;
    accountPassword.autocomplete = registering ? 'new-password' : 'current-password';
  }
  if (accountSubmit) accountSubmit.textContent = registering ? 'Create account' : 'Log in';
  showAccountError();
}

function renderAccount(status) {
  renderAccountTrigger(status);
  if (accountLoading) accountLoading.hidden = true;
  if (!status?.configured) {
    if (accountAuth) accountAuth.hidden = false;
    if (accountSummary) accountSummary.hidden = true;
    setAuthMode('login');
    showAccountError('Blacknode Cloud login is not available right now.');
    return;
  }

  if (!status.authenticated || !status.account) {
    if (accountSummary) accountSummary.hidden = true;
    if (accountAuth) accountAuth.hidden = false;
    setAuthMode('login');
    return;
  }

  const account = status.account;
  const displayName = String(account.display_name || account.email || 'Blacknode account');
  const availableCredits = Number(status.credits?.available ?? status.credits?.balance ?? 0);
  const verified = Boolean(account.email_verified_at);
  if (accountAuth) accountAuth.hidden = true;
  if (accountSummary) accountSummary.hidden = false;
  document.querySelector('#account-name').textContent = displayName;
  document.querySelector('#account-email-label').textContent = account.email || '';
  document.querySelector('#account-avatar').textContent = displayName.trim().charAt(0).toUpperCase() || 'B';
  document.querySelector('#account-credits').textContent = Number.isFinite(availableCredits) ? availableCredits.toLocaleString() : '0';
  const verification = document.querySelector('#account-verification');
  verification.textContent = verified ? 'Email verified · Cloud compute is ready.' : 'Verify your email to unlock signup credits.';
  verification.classList.toggle('verified', verified);
  showAccountError();
}

async function loadAccount() {
  if (accountLoading) accountLoading.hidden = false;
  if (accountAuth) accountAuth.hidden = true;
  if (accountSummary) accountSummary.hidden = true;
  showAccountError();
  try {
    renderAccount(await cloudRequest('/cloud/status'));
  } catch (error) {
    if (accountLoading) accountLoading.hidden = true;
    if (accountAuth) accountAuth.hidden = false;
    setAuthMode('login');
    showAccountError(accountRequestError(error, 'Could not connect to Blacknode Cloud.'));
  }
}

accountOpenButton?.addEventListener('click', () => {
  if (currentAccountStatus?.authenticated && currentAccountStatus.account) {
    const opening = Boolean(accountMenu?.hidden);
    closeAccountMenu();
    if (opening && accountMenu) {
      accountMenu.hidden = false;
      accountOpenButton.setAttribute('aria-expanded', 'true');
      accountMenu.querySelector('[role="menuitem"]')?.focus();
    }
    return;
  }
  if (!accountDialog?.open) accountDialog?.showModal();
  void loadAccount();
});
document.querySelector('.account-close')?.addEventListener('click', () => accountDialog?.close());
accountDialog?.addEventListener('click', (event) => {
  if (event.target === accountDialog) accountDialog.close();
});
document.querySelectorAll('[data-auth-mode]').forEach((tab) => tab.addEventListener('click', () => setAuthMode(tab.dataset.authMode)));

accountForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  showAccountError();
  if (authMode === 'register' && accountPassword.value !== accountConfirmPassword.value) {
    showAccountError('Passwords do not match.');
    accountConfirmPassword.focus();
    return;
  }

  const payload = { email: accountEmail.value.trim(), password: accountPassword.value };
  if (authMode === 'register') payload.display_name = accountDisplayName.value.trim();
  accountSubmit.disabled = true;
  accountSubmit.textContent = authMode === 'register' ? 'Creating account…' : 'Logging in…';
  const submittedMode = authMode;
  try {
    const status = await cloudRequest(`/cloud/auth/${authMode === 'register' ? 'register' : 'login'}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    accountForm.reset();
    renderAccount(status);
    trackEvent(submittedMode === 'register' ? 'sign_up' : 'login', { method: 'email' });
  } catch (error) {
    showAccountError(accountRequestError(error));
  } finally {
    accountSubmit.disabled = false;
    accountSubmit.textContent = authMode === 'register' ? 'Create account' : 'Log in';
  }
});

const newsletterForm = document.querySelector('#newsletter-form');
const newsletterEmail = document.querySelector('#newsletter-email');
const newsletterConsent = document.querySelector('#newsletter-consent');
const newsletterCompany = document.querySelector('#newsletter-company');
const newsletterStatus = document.querySelector('#newsletter-status');

function showNewsletterStatus(message, state = '') {
  if (!newsletterStatus) return;
  newsletterStatus.textContent = message;
  newsletterStatus.dataset.state = state;
  newsletterStatus.hidden = !message;
}

newsletterForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submit = newsletterForm.querySelector('button[type="submit"]');
  showNewsletterStatus('');
  if (newsletterCompany?.value) {
    newsletterForm.reset();
    showNewsletterStatus('You’re subscribed. Thank you for following Blacknode.', 'success');
    return;
  }
  submit.disabled = true;
  submit.textContent = 'Subscribing…';
  try {
    await cloudRequest('/cloud/newsletter/subscribe', {
      method: 'POST',
      body: JSON.stringify({
        email: newsletterEmail.value.trim(),
        consent: newsletterConsent.checked,
        source: 'website',
      }),
    });
    newsletterForm.reset();
    showNewsletterStatus('You’re subscribed. Thank you for following Blacknode.', 'success');
    trackEvent('newsletter_signup', { source: 'website' });
  } catch (error) {
    showNewsletterStatus(
      accountRequestError(error, 'Could not subscribe right now. Please try again.'),
      'error',
    );
  } finally {
    submit.disabled = false;
    submit.textContent = 'Subscribe';
  }
});

async function logoutAccount(trigger) {
  if (trigger) trigger.disabled = true;
  if (accountMenuError) accountMenuError.hidden = true;
  showAccountError();
  try {
    await cloudRequest('/cloud/auth/logout', { method: 'POST' });
    renderAccount({ configured: true, authenticated: false });
    closeAccountMenu();
  } catch (error) {
    const message = accountRequestError(error, 'Could not log out.');
    showAccountError(message);
    if (trigger === accountMenuLogout && accountMenuError) {
      accountMenuError.textContent = message;
      accountMenuError.hidden = false;
    }
  } finally {
    if (trigger) trigger.disabled = false;
  }
}

accountLogout?.addEventListener('click', () => void logoutAccount(accountLogout));
accountMenuLogout?.addEventListener('click', () => void logoutAccount(accountMenuLogout));
document.querySelector('[data-account-overview]')?.addEventListener('click', () => {
  closeAccountMenu();
  if (!accountDialog?.open) accountDialog?.showModal();
  void loadAccount();
});
document.addEventListener('click', (event) => {
  if (!accountMenu || accountMenu.hidden) return;
  if (event.target instanceof Node && !accountMenu.contains(event.target) && !accountOpenButton?.contains(event.target)) {
    closeAccountMenu();
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeAccountMenu();
});

void cloudRequest('/cloud/status')
  .then(renderAccountTrigger)
  .catch(() => renderAccountTrigger({ configured: true, authenticated: false }));

if (new URLSearchParams(window.location.search).get('account') === 'login') {
  accountDialog?.showModal();
  void loadAccount();
  const url = new URL(window.location.href);
  url.searchParams.delete('account');
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
}

document.querySelector('#year').textContent = new Date().getFullYear();
