/**
 * Hub directory controller.
 * Reads apps.json, builds category filter controls, and renders searchable tool cards.
 */

const FALLBACK_APPS = [
  {
    slug: 'profit-calculator',
    name: "Trader's Profit Calculator",
    category: 'Trading',
    summary:
      'Calculate leveraged and unleveraged P&L, net ROI after fees, position size, breakeven, risk-to-reward ratio, and estimated liquidation for long or short positions.',
    path: './apps/profit-calculator/',
    tags: ['P&L', 'Leverage', 'Risk / Reward', 'Fees'],
    status: 'live',
  },
  {
    slug: 'finnish-overtime-calculator',
    name: 'Finnish Income & Overtime Calculator',
    category: 'Finance',
    summary:
      'Log shifts with clock-in/out, unpaid breaks, and Finnish 100%, 150%, and 200% overtime tiers, with tax deductions, local storage, and JSON/CSV export.',
    path: './apps/finnish-overtime-calculator/',
    tags: ['Overtime', 'Finland', 'Tax', 'CSV / JSON'],
    status: 'live',
  },
  {
    slug: 'verokortti-tracker',
    name: 'Verokortti Income Limit Tracker',
    category: 'Finance',
    summary:
      'Track YTD gross earnings against your Finnish tax card annual limit before lisäprosentti applies, including TyEL and unemployment insurance.',
    path: './apps/verokortti-tracker/',
    tags: ['Verokortti', 'Finland', 'Tax', 'TyEL'],
    status: 'live',
  },
  {
    slug: 'holiday-pay-calculator',
    name: 'Holiday Pay & Lomaraha Calculator',
    category: 'Finance',
    summary:
      'Estimate accrued Finnish annual leave days (2 or 2.5 days/month), vuosilomapalkka, and optional 50% lomaraha bonus.',
    path: './apps/holiday-pay-calculator/',
    tags: ['Lomaraha', 'Leave', 'Finland', 'Salary'],
    status: 'live',
  },
  {
    slug: 'per-diem-calculator',
    name: 'Per Diem & Mileage Calculator',
    category: 'Finance',
    summary:
      'Calculate tax-free Finnish domestic daily allowances (päiväraha) and kilometer reimbursements for site travel, with editable annual rates.',
    path: './apps/per-diem-calculator/',
    tags: ['Päiväraha', 'Mileage', 'Finland', 'Travel'],
    status: 'live',
  },
  {
    slug: 'position-size-calculator',
    name: 'Position Size & Risk Calculator',
    category: 'Trading',
    summary:
      'Size any long or short trade to a fixed account risk percentage with entry, stop-loss, fee adjustment, and minimum required leverage.',
    path: './apps/position-size-calculator/',
    tags: ['Risk', 'Position Size', 'Stop-Loss', 'Leverage'],
    status: 'live',
  },
  {
    slug: 'dca-calculator',
    name: 'DCA / Average Entry Calculator',
    category: 'Trading',
    summary:
      'Combine multiple buy fills to find your weighted average entry price, total units, unrealized P&L, and distance to breakeven.',
    path: './apps/dca-calculator/',
    tags: ['DCA', 'Average Entry', 'P&L', 'Portfolio'],
    status: 'live',
  },
  {
    slug: 'subnet-calculator',
    name: 'Subnet / CIDR Calculator',
    category: 'Utilities',
    summary:
      'Inspect any IPv4 address and CIDR prefix to get network, broadcast, usable host range, subnet and wildcard masks, and binary octets.',
    path: './apps/subnet-calculator/',
    tags: ['IPv4', 'CIDR', 'Networking', 'IT'],
    status: 'live',
  },
  {
    slug: 'unit-converter',
    name: 'Engineering & Site Unit Converter',
    category: 'Utilities',
    summary:
      'Live bidirectional unit conversions for power, pressure, length, mass, volume, and temperature using exact SI/NIST factors.',
    path: './apps/unit-converter/',
    tags: ['kW / HP', 'bar / PSI', 'Metric', 'Site'],
    status: 'live',
  },
];

const state = {
  apps: [],
  category: 'All',
  query: '',
};

const gridEl = document.getElementById('toolsGrid');
const categoryBarEl = document.getElementById('categoryBar');
const searchEl = document.getElementById('toolSearch');
const emptyStateEl = document.getElementById('emptyState');
const emptyTitleEl = document.getElementById('emptyTitle');
const clearFiltersBtn = document.getElementById('clearFiltersBtn');
const countEl = document.getElementById('toolCount');
const countLabelEl = document.getElementById('toolCountLabel');

async function loadRegistry() {
  try {
    const res = await fetch('./apps.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return Array.isArray(data.apps) ? data.apps : FALLBACK_APPS;
  } catch {
    return FALLBACK_APPS;
  }
}

function getCategories(apps) {
  const unique = new Set(apps.map((app) => app.category).filter(Boolean));
  return ['All', ...Array.from(unique)];
}

function renderCategories() {
  const categories = getCategories(state.apps);
  categoryBarEl.replaceChildren();

  categories.forEach((cat) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cat-btn';
    btn.textContent = cat;
    btn.setAttribute('aria-pressed', String(state.category === cat));
    btn.addEventListener('click', () => {
      state.category = cat;
      renderCategories();
      renderCards();
    });
    categoryBarEl.append(btn);
  });
}

function filterApps() {
  const q = state.query.trim().toLowerCase();
  return state.apps.filter((app) => {
    const matchesCat = state.category === 'All' || app.category === state.category;
    if (!matchesCat) return false;
    if (!q) return true;
    const haystack = [app.name, app.summary, app.category, ...(app.tags || [])]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

function createCard(app) {
  const article = document.createElement('article');
  article.className = 'tool-card';

  const header = document.createElement('header');
  header.className = 'tool-card-head';

  const badge = document.createElement('span');
  badge.className = 'category-badge';
  badge.textContent = app.category || 'Tool';

  const status = document.createElement('span');
  status.className = 'status-dot';
  status.textContent = app.status === 'live' ? 'Live' : app.status || 'Live';

  header.append(badge, status);

  const heading = document.createElement('h3');
  const link = document.createElement('a');
  link.className = 'card-link';
  link.href = app.path;
  link.textContent = app.name;
  heading.append(link);

  const desc = document.createElement('p');
  desc.textContent = app.summary;

  const footer = document.createElement('footer');
  const tagsUl = document.createElement('ul');
  tagsUl.className = 'tag-list';
  (app.tags || []).slice(0, 4).forEach((tag) => {
    const li = document.createElement('li');
    li.textContent = tag;
    tagsUl.append(li);
  });

  const openSpan = document.createElement('span');
  openSpan.className = 'open-arrow';
  openSpan.setAttribute('aria-hidden', 'true');
  openSpan.textContent = 'Open →';

  footer.append(tagsUl, openSpan);
  article.append(header, heading, desc, footer);
  return article;
}

function renderCards() {
  const visible = filterApps();
  gridEl.replaceChildren(...visible.map(createCard));

  countEl.textContent = String(visible.length);
  countLabelEl.textContent = visible.length === 1 ? 'tool shown' : 'tools shown';

  const isEmpty = visible.length === 0;
  emptyStateEl.hidden = !isEmpty;
  if (isEmpty && emptyTitleEl) {
    const q = state.query.trim();
    if (q && state.category !== 'All') {
      emptyTitleEl.textContent = `No tools match "${q}" in ${state.category}.`;
    } else if (q) {
      emptyTitleEl.textContent = `No tools match "${q}".`;
    } else {
      emptyTitleEl.textContent = `No tools in ${state.category} yet.`;
    }
  }
}

searchEl.addEventListener('input', (e) => {
  state.query = e.target.value;
  renderCards();
});

clearFiltersBtn.addEventListener('click', () => {
  state.category = 'All';
  state.query = '';
  searchEl.value = '';
  renderCategories();
  renderCards();
  searchEl.focus();
});

async function init() {
  state.apps = await loadRegistry();
  renderCategories();
  renderCards();
}

init();
