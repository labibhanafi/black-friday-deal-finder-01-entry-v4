// HTML for DealBeacon v4, built from the deal data. Every value is escaped
// before it goes into the page. Deals carry a five-tier verdict, a 90-day
// street price on EVERY deal, a street-price verdict on every card (was vs
// the 90-day street price: STREET_OK / STREET_HIGH / FAKE_WAS), an optional
// fake-"was" flag with its evidence, and a cross-store group key shared by
// the same product at different stores. Each card shows a price tape:
// "was $X · street $Y · 90d low $Z".

import { deals, promos } from './data.js';

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
const pct = (d) => Math.round((1 - d.price / d.was) * 100);
const save = (d) => d.was - d.price;
const day = (iso) => new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';

const VERDICT_CLASS = { NEW_LOW: 'b-newlow', STRONG: 'b-strong', GOOD: 'b-good', ROUTINE: 'b-routine', NOT_A_DEAL: 'b-notdeal' };
const VERDICT_LABEL = { NEW_LOW: 'New low', STRONG: 'Strong', GOOD: 'Good', ROUTINE: 'Routine', NOT_A_DEAL: 'Not a deal' };

// Street-price verdict: the store's "was" judged against the 90-day street
// price, the price shoppers actually paid most often. FAKE_WAS when the
// "was" is padded above the street price; STREET_HIGH when the sale price
// itself sits at or above the street price (no real cut); STREET_OK when
// the sale price beats the street price.
export function streetVerdict(d) {
  if (d.fakeWas) return 'FAKE_WAS';
  if (d.price >= d.street90) return 'STREET_HIGH';
  return 'STREET_OK';
}

const STREET_CLASS = { STREET_OK: 'b-street-ok', STREET_HIGH: 'b-street-high', FAKE_WAS: 'b-fakewas' };
const STREET_LABEL = { STREET_OK: 'Street OK', STREET_HIGH: 'Street high', FAKE_WAS: 'Fake "was"' };

export function groups() {
  const m = new Map();
  for (const d of deals) {
    if (!d.group) continue;
    if (!m.has(d.group)) m.set(d.group, []);
    m.get(d.group).push(d);
  }
  return m;
}

export function cheapestOther(d, g) {
  const sibs = (g.get(d.group) || []).filter((x) => x.id !== d.id);
  if (sibs.length === 0) return null;
  sibs.sort((a, b) => a.price - b.price);
  return sibs[0];
}

function tape(d) {
  const low90 = d.verdict === 'NEW_LOW' ? d.price : Math.min(d.street90, d.was);
  return `was ${usd(d.was)} · street ${usd(d.street90)} · 90d low ${usd(low90)}`;
}

function badges(d, g, full = false) {
  const sv = streetVerdict(d);
  const out = [`<span class="badge ${VERDICT_CLASS[d.verdict]}">${VERDICT_LABEL[d.verdict]}</span>`];
  out.push(`<span class="badge ${STREET_CLASS[sv]}">${STREET_LABEL[sv]}</span>`);
  if (full && d.verdict === 'NEW_LOW') out.push('<span class="badge b-90d">Lowest in 90 days</span>');
  if (d.group && (g.get(d.group) || []).length > 1) out.push('<span class="badge b-xstore">Price-compared</span>');
  return out.join('');
}

function card(d, g) {
  const other = d.group ? cheapestOther(d, g) : null;
  return `<li class="card">
  <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h3>
  <span class="store">${escape(d.store)} · ${escape(d.category)}</span>
  <span class="price">${usd(d.price)}<s>${usd(d.was)}</s></span>
  <span class="off">${pct(d)}% off · save ${usd(save(d))}</span>
  <span class="badges">${badges(d, g)}</span>
  <span class="tape">${escape(tape(d))}</span>
  ${other ? `<span class="also">Also ${usd(other.price)} at ${escape(other.store)}${other.price < d.price ? ' — cheaper' : ''}</span>` : '<span class="also"></span>'}
</li>`;
}

function listRow(d, g) {
  const other = d.group ? cheapestOther(d, g) : null;
  const sv = streetVerdict(d);
  return `<li>
  <span class="t"><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a>${d.fakeWas ? ' <span class="badge b-fakewas">Fake "was"</span>' : ''}</span>
  <span>${escape(d.store)}</span>
  <span class="p">${usd(d.price)} <s>${usd(d.was)}</s></span>
  <span class="pct">${pct(d)}% off</span>
  <span class="hide-m"><span class="badge ${VERDICT_CLASS[d.verdict]}">${VERDICT_LABEL[d.verdict]}</span> <span class="badge ${STREET_CLASS[sv]}">${STREET_LABEL[sv]}</span></span>
  <span class="hide-m">${other ? `Also ${usd(other.price)} @ ${escape(other.store)}` : '—'}</span>
</li>`;
}

export function applyFilters(state) {
  const q = state.q.trim().toLowerCase();
  let out = deals.filter((d) => {
    if (q && !`${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)) return false;
    if (state.cat && d.category !== state.cat) return false;
    if (state.store && d.store !== state.store) return false;
    if (state.verdict && d.verdict !== state.verdict) return false;
    if (state.street && streetVerdict(d) !== state.street) return false;
    if (state.minPct && pct(d) < Number(state.minPct)) return false;
    return true;
  });
  const vrank = { NEW_LOW: 0, STRONG: 1, GOOD: 2, ROUTINE: 3, NOT_A_DEAL: 4 };
  switch (state.sort) {
    case 'pct': out.sort((a, b) => pct(b) - pct(a)); break;
    case 'price': out.sort((a, b) => a.price - b.price); break;
    case 'save': out.sort((a, b) => save(b) - save(a)); break;
    case 'az': out.sort((a, b) => a.title.localeCompare(b.title)); break;
    default: out.sort((a, b) => (vrank[a.verdict] - vrank[b.verdict]) || (pct(b) - pct(a)));
  }
  return out;
}

export function statsBar() {
  const g = groups();
  const stores = new Set(deals.map((d) => d.store)).size;
  const totalSave = deals.reduce((s, d) => s + save(d), 0);
  const avgPct = Math.round(deals.reduce((s, d) => s + pct(d), 0) / deals.length);
  const newLow = deals.filter((d) => d.verdict === 'NEW_LOW').length;
  const fake = deals.filter((d) => d.fakeWas).length;
  const compared = [...g.values()].filter((v) => v.length > 1).length;
  const streetOk = deals.filter((d) => streetVerdict(d) === 'STREET_OK').length;
  return `<div class="stats">
  <div class="stat"><b>${deals.length}</b><span>deals re-checked</span></div>
  <div class="stat"><b>${stores}</b><span>stores</span></div>
  <div class="stat"><b>${usd(totalSave)}</b><span>total savings</span></div>
  <div class="stat"><b>${avgPct}%</b><span>avg discount</span></div>
  <div class="stat"><b>${newLow}</b><span>new lows</span></div>
  <div class="stat"><b>${compared}</b><span>products price-compared</span></div>
  <div class="stat"><b>${streetOk}</b><span>street OK</span></div>
  <div class="stat"><b>${fake}</b><span>padded "was" flagged</span></div>
</div>`;
}

function promoStrip() {
  const shown = promos.slice(0, 3);
  return `<div class="promos"><b>Verified promo codes:</b>${shown.map((p) => `<span><code>${escape(p.code)}</code> ${escape(p.store)} — ${escape(p.discount)}</span>`).join('')}<a href="#/promos">all codes &rarr;</a></div>`;
}

export function listPage(state) {
  const g = groups();
  const shown = applyFilters(state);
  const cats = [...new Set(deals.map((d) => d.category))].sort();
  const stores = [...new Set(deals.map((d) => d.store))].sort();
  const opt = (v, label, cur) => `<option value="${escape(v)}"${String(v) === String(cur) ? ' selected' : ''}>${escape(label)}</option>`;
  const gridHtml = shown.length === 0
    ? '<p class="empty">No deal matches these filters.</p>'
    : `<ul class="grid">${shown.map((d) => card(d, g)).join('')}</ul>`;
  const listHtml = shown.length === 0
    ? '<p class="empty">No deal matches these filters.</p>'
    : `<ul class="listview"><li class="head"><span>Deal</span><span>Store</span><span>Price</span><span>Off</span><span class="hide-m">Verdict · Street</span><span class="hide-m">Compare</span></li>${shown.map((d) => listRow(d, g)).join('')}</ul>`;
  return `<h1>Black Friday deals, re-checked live tonight</h1>
<p class="sub">${deals.length} real deals from ${stores.length} stores — every price re-read on the night of 28 Nov 2026, each judged against its 90-day street price.</p>
${statsBar()}
${promoStrip()}
<div class="controls">
  <input type="search" id="q" placeholder="Search deals, stores, categories…" value="${escape(state.q)}">
  <select id="cat"><option value="">All categories</option>${cats.map((c) => opt(c, c, state.cat)).join('')}</select>
  <select id="store"><option value="">All stores</option>${stores.map((s) => opt(s, s, state.store)).join('')}</select>
  <select id="verdict"><option value="">Any verdict</option>${Object.keys(VERDICT_LABEL).map((v) => opt(v, VERDICT_LABEL[v], state.verdict)).join('')}</select>
  <select id="street"><option value="">Any street verdict</option>${Object.keys(STREET_LABEL).map((v) => opt(v, STREET_LABEL[v], state.street)).join('')}</select>
  <select id="minpct"><option value="">Any discount</option>${['20', '30', '40', '50'].map((v) => opt(v, v + '% off or more', state.minPct)).join('')}</select>
  <select id="sort">${opt('best', 'Sort: best deal', state.sort)}${opt('pct', 'Sort: biggest % off', state.sort)}${opt('save', 'Sort: biggest saving', state.sort)}${opt('price', 'Sort: lowest price', state.sort)}${opt('az', 'Sort: A–Z', state.sort)}</select>
  <span class="viewtoggle"><button id="vgrid" class="${state.view === 'grid' ? 'on' : ''}">Grid</button><button id="vlist" class="${state.view === 'list' ? 'on' : ''}">List</button></span>
</div>
<p class="countline">Showing ${shown.length} of ${deals.length} deals · sorted by ${state.sort === 'best' ? 'best deal (new lows first)' : state.sort}.</p>
${state.view === 'list' ? listHtml : gridHtml}`;
}

export function dealPage(d) {
  const g = groups();
  const sibs = d.group ? (g.get(d.group) || []).filter((x) => x.id !== d.id) : [];
  sibs.sort((a, b) => a.price - b.price);
  const sv = streetVerdict(d);
  const verdictText = {
    NEW_LOW: 'A new low: the cheapest price we could find for this product in the last 90 days.',
    STRONG: 'A strong price: a big, real discount off a price the store actually charged.',
    GOOD: 'A good price: a genuine discount, but not the cheapest this product has been.',
    ROUTINE: 'Routine: a small or everyday discount — fine if you need it now, not a reason to rush.',
    NOT_A_DEAL: 'Not a deal: the "sale" price is the same as, or above, what this product usually sells for.',
  }[d.verdict];
  const streetText = {
    STREET_OK: `The sale price beats the 90-day street price of ${usd(d.street90)} — a real cut, not just a cut off an inflated "was".`,
    STREET_HIGH: `The sale price sits at or above the 90-day street price of ${usd(d.street90)} — you could have paid this much on an ordinary day.`,
    FAKE_WAS: `The claimed "was" of ${usd(d.was)} sits above the 90-day street price of ${usd(d.street90)}. The real discount is measured off the street price, not the padded "was".`,
  }[sv];
  const streetBoxClass = sv === 'STREET_OK' ? 'streetbox' : (sv === 'FAKE_WAS' ? 'streetbox bad' : 'streetbox warn');
  const low90 = d.verdict === 'NEW_LOW' ? d.price : Math.min(d.street90, d.was);
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<div class="detail">
<h1>${escape(d.title)}</h1>
<p class="sub">${escape(d.store)} · ${escape(d.category)}</p>
<p><span class="bigprice">${usd(d.price)} <s>${usd(d.was)}</s></span> <span class="off">${pct(d)}% off · save ${usd(save(d))}</span></p>
<p><span class="badges">${badges(d, g, true)}</span></p>
<p class="tape" style="font-size:14px">${escape(tape(d))}</p>
<div class="verdictbox"><b>Verdict: ${VERDICT_LABEL[d.verdict]}.</b> ${escape(verdictText)}</div>
<div class="${streetBoxClass}"><h2>Street-price verdict: ${STREET_LABEL[sv]}</h2><p>${escape(streetText)}</p><p>Price tape — was ${usd(d.was)} · street price, last 90 days ${usd(d.street90)} · 90-day low ${usd(low90)} · real discount off street: ${Math.max(0, Math.round((1 - d.price / d.street90) * 100))}%.</p></div>
${d.fakeWas ? `<div class="audit"><h2>Fake-"was" audit — flagged</h2><p>${escape(d.fakeNote || '')}</p><p>Claimed "was": ${usd(d.was)} · 90-day street price: ${usd(d.street90)} · Real discount off the street price: ${Math.max(0, Math.round((1 - d.price / d.street90) * 100))}%.</p></div>` : ''}
<div class="history"><h2>90-day price history</h2><table><tr><th>Window</th><th>Price</th></tr><tr><td>Sale price now</td><td>${usd(d.price)}</td></tr><tr><td>Street price, last 90 days</td><td>${usd(d.street90)}</td></tr><tr><td>90-day low</td><td>${usd(low90)}</td></tr><tr><td>Usual price ("was")</td><td>${usd(d.was)}</td></tr></table><p>${d.verdict === 'NEW_LOW' ? 'This is the lowest price in 90 days.' : 'The street price is what shoppers actually paid most often — judge the deal against that, not the "was".'}</p></div>
${sibs.length ? `<div class="xstore"><h2>Same product at other stores</h2><table><tr><th>Store</th><th>Price</th><th>Was</th><th>Off</th></tr>${[d, ...sibs].sort((a, b) => a.price - b.price).map((x) => `<tr><td>${escape(x.store)}${x.id === d.id ? ' (this deal)' : ''}</td><td>${usd(x.price)}</td><td>${usd(x.was)}</td><td>${pct(x)}%</td></tr>`).join('')}</table></div>` : ''}
<dl>
  <dt>Store</dt><dd>${escape(d.store)}</dd>
  <dt>Category</dt><dd>${escape(d.category)}</dd>
  <dt>Price</dt><dd>${usd(d.price)}, usually ${usd(d.was)} (${pct(d)}% off)</dd>
  <dt>Checked</dt><dd>${day(d.checked)}</dd>
  <dt>Read in</dt><dd>${escape(d.source)}</dd>
  <dt>Evidence</dt><dd>${escape(d.evidence)}</dd>
</dl>
<p><a class="cta" href="${escape(d.url)}" rel="noopener">Find it at ${escape(d.store)} &rarr;</a></p>
</div>`;
}

export function auditPage() {
  const flagged = deals.filter((d) => d.fakeWas);
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<h1>Fake-"was" audit</h1>
<p class="sub">${flagged.length} deals where the store's "was" price is padded: the claimed "was" sits above the price shoppers actually paid in the last 90 days. The discount is measured against the street price, not the inflated "was".</p>
<div class="auditlist">${flagged.map((d) => `<div class="auditcard"><h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a> — ${escape(d.store)}</h3><p>Sale ${usd(d.price)} · claimed "was" ${usd(d.was)} · 90-day street price ${usd(d.street90)}</p><p>${escape(d.fakeNote || '')}</p><p class="ev">${escape(d.evidence)}</p></div>`).join('')}</div>`;
}

export function promosPage() {
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<h1>Verified promo codes</h1>
<p class="sub">${promos.length} codes re-checked on the night of 28 Nov 2026. Terms and expiry as published by the store or a deals source that day.</p>
<div class="promolist">${promos.map((p) => `<div class="promocard"><p><code>${escape(p.code)}</code> — <b>${escape(p.store)}</b></p><p>${escape(p.discount)} — ${escape(p.terms)}</p><p class="ev">Expires: ${escape(p.expires)} · ${escape(p.evidence)}</p></div>`).join('')}</div>`;
}

