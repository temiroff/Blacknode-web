const root = document.documentElement;
const themeButton = document.querySelector('.theme-toggle');
const themeMeta = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme) {
  root.dataset.theme = theme;
  localStorage.setItem('blacknode-web-theme', theme);
  themeMeta?.setAttribute('content', theme === 'light' ? '#f3fafc' : '#071018');
  const logoSource = theme === 'light' ? 'images/logo-light.png' : 'images/logo-dark.png';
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

document.querySelector('#year').textContent = new Date().getFullYear();
