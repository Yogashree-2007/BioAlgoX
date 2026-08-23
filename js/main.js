// Shared behaviour across every page: mobile nav, active link, footer year,
// and the scrolling nucleotide ticker used on the homepage.

document.addEventListener('DOMContentLoaded', () => {
  // Mobile nav toggle
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => links.classList.toggle('open'));
  }

  // Highlight the active nav link based on current filename
  const path = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href');
    if (href === path || (path === '' && href === 'index.html')) {
      a.classList.add('active');
    }
  });

  // Footer year
  document.querySelectorAll('.js-year').forEach(el => {
    el.textContent = new Date().getFullYear();
  });

  // Sequence ticker (homepage signature motif)
  const track = document.querySelector('.ticker-track');
  if (track) {
    const bases = 'ATGC';
    const classMap = { A: 'a', T: 't', G: 'g', C: 'c' };
    let seq = '';
    for (let i = 0; i < 120; i++) {
      seq += bases[Math.floor(Math.random() * 4)];
    }
    // duplicate the sequence so the CSS scroll loop is seamless
    const build = (s) => s.split('').map(b => `<span class="${classMap[b]}">${b}</span>`).join('');
    track.innerHTML = build(seq) + build(seq);
  }
});

// Simple tab controller reused by library / simulation / tools pages
function initTabs(rootSelector) {
  const root = document.querySelector(rootSelector);
  if (!root) return;
  const buttons = root.querySelectorAll('.tab-btn');
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      root.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      root.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(target).classList.add('active');
      window.dispatchEvent(new CustomEvent('tabchange', { detail: target }));
    });
  });
}

// Allow linking directly into a tab via ?algo= or #hash
function activateTabFromQuery(rootSelector, paramName, map) {
  const params = new URLSearchParams(window.location.search);
  const val = params.get(paramName);
  if (!val || !map[val]) return;
  const root = document.querySelector(rootSelector);
  if (!root) return;
  const btn = root.querySelector(`.tab-btn[data-tab="${map[val]}"]`);
  if (btn) btn.click();
}
