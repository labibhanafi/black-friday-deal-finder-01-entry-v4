// DealBeacon v4: hash routes for the list, one deal, the fake-"was" audit
// and the promo codes. The list keeps its filters in memory and re-renders
// on every control change; window.__shotReady is false while a page renders
// and true once it is on screen, so a screenshot script knows when to
// capture. The site makes no network requests: all deals live in data.js.
//
//   #/                 the deal list (grid or dense list view)
//   #/?view=list       the list in dense list view
//   #/deal/<id>        one deal, with verdict, street-price verdict,
//                      90-day history and compares
//   #/audit            the fake-"was" audit page
//   #/promos           the verified promo codes

import { deals } from './data.js';
import { listPage, dealPage, auditPage, promosPage, applyFilters, groups, streetVerdict } from './views.js';

const app = document.getElementById('app');

const state = { q: '', cat: '', store: '', verdict: '', street: '', minPct: '', sort: 'best', view: 'grid' };

function renderList() {
  app.innerHTML = listPage(state);
  const bind = (id, key) => {
    const el = app.querySelector(id);
    if (!el) return;
    el.addEventListener('input', () => { state[key] = el.value; renderList(); });
    el.addEventListener('change', () => { state[key] = el.value; renderList(); });
  };
  bind('#q', 'q');
  bind('#cat', 'cat');
  bind('#store', 'store');
  bind('#verdict', 'verdict');
  bind('#street', 'street');
  bind('#minpct', 'minPct');
  bind('#sort', 'sort');
  const vg = app.querySelector('#vgrid');
  const vl = app.querySelector('#vlist');
  if (vg) vg.addEventListener('click', () => { state.view = 'grid'; renderList(); });
  if (vl) vl.addEventListener('click', () => { state.view = 'list'; renderList(); });
  const q = app.querySelector('#q');
  if (q && state.q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}

function render() {
  window.__shotReady = false;
  const hash = location.hash || '#/';
  const dealMatch = hash.match(/^#\/deal\/([^/?]+)/);
  if (dealMatch) {
    const found = deals.find((d) => d.id === decodeURIComponent(dealMatch[1]));
    document.title = `${found ? found.title : 'Not found'} | DealBeacon`;
    app.innerHTML = found ? dealPage(found) : '<h1>Not found</h1><p>There is no deal at this address. <a href="#/">See all deals</a>.</p>';
  } else if (hash.startsWith('#/audit')) {
    document.title = 'Fake-"was" audit | DealBeacon';
    app.innerHTML = auditPage();
  } else if (hash.startsWith('#/promos')) {
    document.title = 'Verified promo codes | DealBeacon';
    app.innerHTML = promosPage();
  } else {
    if (hash.includes('view=list')) state.view = 'list';
    if (hash.includes('view=grid')) state.view = 'grid';
    document.title = 'DealBeacon — Black Friday Deal Finder';
    renderList();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();

// Exposed for the screenshot helper: how many complete cards fit in the
// first viewport, and the live counts, so the build can assert them.
window.__dealCounts = () => {
  const g = groups();
  return {
    deals: deals.length,
    stores: new Set(deals.map((d) => d.store)).size,
    categories: new Set(deals.map((d) => d.category)).size,
    newLow: deals.filter((d) => d.verdict === 'NEW_LOW').length,
    crossStore: [...g.values()].filter((v) => v.length > 1).length,
    fakeWas: deals.filter((d) => d.fakeWas).length,
    streetOk: deals.filter((d) => streetVerdict(d) === 'STREET_OK').length,
    streetHigh: deals.filter((d) => streetVerdict(d) === 'STREET_HIGH').length,
    withStreet90: deals.filter((d) => typeof d.street90 === 'number').length,
  };
};

window.__coverCards = () => {
  const cards = [...document.querySelectorAll('.grid .card')];
  const vh = window.innerHeight;
  return cards.filter((c) => {
    const r = c.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= vh;
  }).length;
};
