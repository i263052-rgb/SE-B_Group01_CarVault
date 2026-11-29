/* CARVAULT — Member 6: Administration (Dashboard, Manage Inventory, Manage Bookings)
   Loaded after app.js on the three admin pages. Uses the shared helpers from app.js
   (cars, bookings, get, set, money, hero, escapeHtml, views, render, href).
   There is no server: admin accounts are saved in this browser (localStorage), passwords as SHA-256 hashes. */
(() => {
'use strict';
if (!['admin', 'inventory', 'bookings'].includes(page)) return;

/* ---------- constants & helpers ---------- */
const esc = escapeHtml;
const $ = (s, r = document) => r.querySelector(s);
const VSTATUS = ['Available', 'Reserved', 'Sold'];
const BSTATUS = ['Pending', 'Approved', 'Rejected', 'Completed'];
const ICON = { Pending: '◔', Approved: '✓', Rejected: '✕', Completed: '★', Available: '●', Reserved: '◐', Sold: '■' };
const TYPES = ['Coupe', 'Sedan', 'SUV', 'Electric', 'Supercar', 'Roadster', 'Convertible'];
const SALES = [ // illustrative monthly sales, revenue in PKR millions
  { m: 'Jun', units: 3, rev: 182 }, { m: 'Jul', units: 4, rev: 241 }, { m: 'Aug', units: 2, rev: 134 },
  { m: 'Sep', units: 4, rev: 296 }, { m: 'Oct', units: 4, rev: 238 }, { m: 'Nov', units: 5, rev: 361 }];
const SALES_BRANDS = [['Mercedes-Benz', 6], ['BMW', 5], ['Porsche', 4], ['Audi', 3], ['Range Rover', 3], ['Lamborghini', 1]];

let memAuth = false;
const admins = () => get('admins', []);
const authed = () => { let u = memAuth; try { u = u || sessionStorage.getItem('carvault_admin_session') } catch {} return u && admins().some(a => a.user === u) ? u : '' };
const setAuth = v => { memAuth = v || ''; try { v ? sessionStorage.setItem('carvault_admin_session', v) : sessionStorage.removeItem('carvault_admin_session') } catch {} };
async function hashPw(u, p) {
  const raw = 'apex:' + u.toLowerCase() + ':' + p;
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') }
  catch { return 'b64:' + btoa(unescape(encodeURIComponent(raw))) }
}

const q = new URLSearchParams(location.search);
const st = {
  tab: get('admin_tab', 'overview'),
  inv: { q: '', status: VSTATUS.includes(q.get('status')) ? q.get('status') : '', sort: 'recent' },
  auth: { mode: 'in', notice: '', user: '' },
  bk: { q: '', filter: BSTATUS.includes(q.get('status')) ? q.get('status') : 'All', sort: 'soon' }
};
const vstat = c => c.status || 'Available';
const fmtPKR = n => n >= 1e9 ? 'PKR ' + (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? 'PKR ' + (n / 1e6).toFixed(1) + 'M' : money(n);
const badge = s => `<span class="ad-badge s-${s.toLowerCase()}"><span aria-hidden="true">${ICON[s] || ''}</span>${esc(s)}</span>`;
const ymd = d => d.toLocaleDateString('en-CA');
const niceDate = s => { const [y, m, d] = String(s).split('-').map(Number); return y ? new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : esc(s) };
const stamp = b => { const [y, m, d] = String(b.date).split('-').map(Number); const t = /(\d+):(\d+)\s*(AM|PM)/i.exec(b.time || ''); let h = t ? +t[1] % 12 + (/pm/i.test(t[3]) ? 12 : 0) : 0; return new Date(y, m - 1, d, h, t ? +t[2] : 0).getTime() || 0 };
const ref = b => 'CARVAULT-' + b.id;
const bcar = b => b.car || (cars().find(c => String(c.id) === String(b.vehicle)) ? car(b.vehicle).brand + ' ' + car(b.vehicle).model : 'Vehicle');
const conflictOf = b => bookings().find(o => o.id !== b.id && o.status === 'Approved' && String(o.vehicle || o.car) === String(b.vehicle || b.car) && o.date === b.date && o.time === b.time);

/* ---------- feedback: toast with optional undo, confirm dialog ---------- */
function note(msg, { undo, error } = {}) {
  const box = $('#adToasts'); if (!box) return;
  const t = document.createElement('div'); t.className = 'ad-toast' + (error ? ' err' : '');
  t.append(Object.assign(document.createElement('span'), { textContent: msg }));
  if (undo) { const u = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Undo' }); u.onclick = () => { undo(); t.remove() }; t.append(u) }
  box.append(t); setTimeout(() => t.remove(), undo ? 7000 : error ? 6000 : 3500);
}
function ask(title, text, ok) {
  const d = $('#confirmDlg'); $('#cdTitle').textContent = title; $('#cdText').textContent = text; $('#cdOk').textContent = ok;
  return new Promise(res => { d.returnValue = ''; d.addEventListener('close', () => res(d.returnValue === 'ok'), { once: true }); d.showModal(); $('#cdCancel').focus() });
}

/* ---------- small chart helpers (inline SVG / HTML, no libraries) ---------- */
function niceMax(v) { const p = 10 ** Math.floor(Math.log10(v || 1)); return ([1, 2, 2.5, 5, 10].find(m => m * p >= v) || 10) * p }
function barChart(items, { fmt = v => v, title }) {
  const W = 640, H = 270, pl = 46, pr = 10, pt = 28, pb = 32, iw = W - pl - pr, ih = H - pt - pb, step = iw / items.length, bw = Math.min(56, step * .6);
  const top = niceMax(Math.max(...items.map(i => i.v)));
  const grid = [0, 1, 2, 3, 4].map(i => { const y = pt + ih - ih * i / 4; return `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" class="g"/><text x="${pl - 8}" y="${y + 4}" text-anchor="end" class="t">${fmt(top * i / 4)}</text>` }).join('');
  const bars = items.map((it, i) => {
    const h = Math.max(ih * it.v / top, 2), x = pl + step * i + (step - bw) / 2, y = pt + ih - h, r = Math.min(4, h);
    return `<g><title>${esc(it.l)}: ${fmt(it.v)}</title><path class="bar" d="M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + bw - r}Q${x + bw},${y} ${x + bw},${y + r}V${y + h}Z"/><text x="${x + bw / 2}" y="${y - 7}" text-anchor="middle" class="v">${fmt(it.v)}</text><text x="${x + bw / 2}" y="${H - 10}" text-anchor="middle" class="t">${esc(it.l)}</text></g>`;
  }).join('');
  return `<figure class="ad-chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">${grid}${bars}</svg>
  <details><summary>View as table</summary><table class="ad-mini"><thead><tr><th>Month</th><th>${esc(title)}</th></tr></thead><tbody>${items.map(i => `<tr><td>${esc(i.l)}</td><td>${fmt(i.v)}</td></tr>`).join('')}</tbody></table></details></figure>`;
}
function hbars(rows, { fmt = v => v, cls = () => '' } = {}) {
  if (!rows.length) return '<p class="muted">Nothing to show yet.</p>';
  const max = Math.max(...rows.map(r => r.v), 1);
  return `<ul class="ad-hbars">${rows.map(r => `<li><span class="ad-hl">${r.icon ? `<span aria-hidden="true" class="${cls(r)}">${r.icon}</span> ` : ''}${esc(r.l)}</span><span class="ad-track"><span class="${cls(r)}" style="width:${r.v / max * 100}%"></span></span><strong>${fmt(r.v)}</strong></li>`).join('')}</ul>`;
}

/* ---------- shell: login gate + section nav ---------- */
const bar = () => `<div class="ad-bar"><nav aria-label="Admin sections">${[['admin', 'Dashboard'], ['inventory', 'Inventory'], ['bookings', 'Bookings']].map(([s, n]) => `<a href="${href(s)}" ${page === s ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav><div class="ad-user"><span>Signed in as <strong>${esc(authed())}</strong></span><button type="button" class="btn small ghost" data-act="logout">Sign out</button></div></div>`;
const login = () => st.auth.mode === 'up' ? signupHTML() : signinHTML();
const signinHTML = () => `<div class="ad-login panel"><h2>Admin sign in</h2><p>Sign in with your administrator account to manage vehicles and bookings.</p>${st.auth.notice ? `<div class="notice" role="status">${esc(st.auth.notice)}</div>` : ''}
<form id="loginForm" novalidate><div class="ad-field"><label for="lu">Username</label><input id="lu" name="u" autocomplete="username" required value="${esc(st.auth.user)}"></div><div class="ad-field"><label for="lp">Password</label><input id="lp" name="p" type="password" autocomplete="current-password" required></div><p id="loginErr" class="ad-err" role="alert"></p><button class="btn" type="submit">Sign in</button></form>
<p class="ad-switch">No account yet? <button type="button" class="ad-linkbtn" data-act="auth-mode" data-mode="up">Create an account</button></p></div>`;
const signupHTML = () => `<div class="ad-login panel"><h2>Create admin account</h2><p>Set up an administrator account. You will then sign in with it.</p>
<form id="signupForm" novalidate><div class="ad-field"><label for="sn">Full name</label><input id="sn" name="name" autocomplete="name" required></div><div class="ad-field"><label for="su">Username</label><input id="su" name="u" autocomplete="username" required><small class="muted">3 to 20 letters, numbers or underscores</small></div><div class="ad-field"><label for="sp">Password</label><input id="sp" name="p" type="password" autocomplete="new-password" required><small class="muted">At least 8 characters, with a letter and a number</small></div><div class="ad-field"><label for="sc">Confirm password</label><input id="sc" name="c" type="password" autocomplete="new-password" required></div><p id="signupErr" class="ad-err" role="alert"></p><button class="btn" type="submit">Create account</button></form>
<p class="ad-switch">Already have an account? <button type="button" class="ad-linkbtn" data-act="auth-mode" data-mode="in">Sign in</button></p></div>`;

const shell = (title, desc) => hero(title, desc, 'CARVAULT / ADMIN') + '<section class="section ad"><div class="wrap"><div id="adminRoot"></div></div></section>';
views.admin = () => shell('The Command Center.', 'Your showroom at a glance: stock, bookings and sales. Sales figures are sample data.');
views.inventory = () => shell('Manage Inventory.', 'Add, edit and remove vehicles, and mark each one as available, reserved or sold.');
views.bookings = () => shell('Manage Bookings.', 'Review test-drive requests, approve or reject them and keep the schedule clash-free.');

function paint() {
  const root = $('#adminRoot'); if (!root) return;
  if (!authed()) { root.innerHTML = login(); return }
  root.innerHTML = bar() + (page === 'admin' ? dashboardHTML() : page === 'inventory' ? inventoryHTML() : bookingsHTML());
  if (page === 'inventory') paintInv();
  if (page === 'bookings') paintBk();
}

/* ======================= DASHBOARD ======================= */
function dashboardHTML() {
  const c = cars(), b = bookings(), cnt = s => b.filter(x => x.status === s).length, n = s => c.filter(x => vstat(x) === s).length;
  const value = c.filter(x => vstat(x) !== 'Sold').reduce((s, x) => s + x.price, 0);
  const rev = SALES.reduce((s, x) => s + x.rev, 0), units = SALES.reduce((s, x) => s + x.units, 0);
  const kpi = (l, v, s) => `<div class="ad-kpi"><span>${l}</span><strong>${v}</strong><small>${s}</small></div>`;
  const tabs = [['overview', 'Overview'], ['sales', 'Sales'], ['bookings', 'Bookings']];
  const clashes = b.filter(x => x.status === 'Pending' && conflictOf(x)).length;
  const attention = [
    cnt('Pending') && `<li><a href="${href('bookings')}?status=Pending"><strong>${cnt('Pending')}</strong> test-drive request${cnt('Pending') > 1 ? 's' : ''} waiting for review</a></li>`,
    clashes && `<li><a href="${href('bookings')}?status=Pending"><strong>${clashes}</strong> pending request${clashes > 1 ? 's' : ''} clash with an approved slot</a></li>`,
    n('Reserved') && `<li><a href="${href('inventory')}?status=Reserved"><strong>${n('Reserved')}</strong> reserved vehicle${n('Reserved') > 1 ? 's' : ''} to follow up</a></li>`
  ].filter(Boolean);
  const brands = [...new Set(c.map(x => x.brand))].map(l => ({ l, v: c.filter(x => x.brand === l).length })).sort((a, z) => z.v - a.v);
  const upcoming = b.filter(x => ['Pending', 'Approved'].includes(x.status) && stamp(x) >= Date.now() - 864e5).sort((a, z) => stamp(a) - stamp(z)).slice(0, 5);
  const slots = ['10:00 AM', '11:30 AM', '01:00 PM', '02:30 PM', '04:00 PM'].map(l => ({ l, v: b.filter(x => x.time === l && x.status !== 'Rejected').length }));
  const panels = {
    overview: `<div class="ad-two"><div class="panel"><h3>Needs attention</h3>${attention.length ? `<ul class="ad-list">${attention.join('')}</ul>` : '<p class="muted">All caught up. No pending requests or clashes.</p>'}</div>
      <div class="panel"><h3>Bookings by status</h3>${b.length ? hbars(BSTATUS.map(s => ({ l: s, v: cnt(s), icon: ICON[s] })), { cls: r => 's-' + r.l.toLowerCase() }) : `<p class="muted">No bookings yet. <a class="ad-link" href="${href('bookings')}">Add sample bookings</a> or submit one from the test-drive page.</p>`}</div></div>
      <div class="ad-two"><div class="panel"><h3>Vehicles by brand</h3>${hbars(brands, { fmt: v => v + (v === 1 ? ' vehicle' : ' vehicles') })}</div>
      <div class="panel"><h3>Quick links</h3><div class="ad-quick"><a class="btn outline" href="${href('inventory')}">Manage inventory</a><a class="btn outline" href="${href('bookings')}">Manage bookings</a><a class="btn ghost" href="${href('explore-cars')}">View public catalogue</a></div></div></div>`,
    sales: `<p class="ad-note">Sample data for the last six months. These figures are illustrative, not real sales.</p>
      <div class="ad-two"><div class="panel"><h3>Revenue (PKR million)</h3>${barChart(SALES.map(x => ({ l: x.m, v: x.rev })), { fmt: v => Math.round(v), title: 'Revenue in PKR million' })}</div>
      <div class="panel"><h3>Vehicles sold</h3>${barChart(SALES.map(x => ({ l: x.m, v: x.units })), { fmt: v => Math.round(v), title: 'Vehicles sold' })}</div></div>
      <div class="panel"><h3>Units sold by brand</h3>${hbars(SALES_BRANDS.map(([l, v]) => ({ l, v })), { fmt: v => v + ' sold' })}</div>`,
    bookings: `<div class="ad-two"><div class="panel"><h3>Next test drives</h3>${upcoming.length ? `<ul class="ad-list">${upcoming.map(x => `<li><span><strong>${esc(x.first)} ${esc(x.last)}</strong> · ${esc(bcar(x))}<br><small class="muted">${niceDate(x.date)}, ${esc(x.time)}</small></span>${badge(x.status)}</li>`).join('')}</ul>` : '<p class="muted">No upcoming test drives.</p>'}</div>
      <div class="panel"><h3>Busiest time slots</h3>${b.length ? hbars(slots, { fmt: v => v + (v === 1 ? ' booking' : ' bookings') }) : '<p class="muted">Slot demand appears here once bookings arrive.</p>'}</div></div>`
  };
  return `<div class="ad-kpis">${kpi('Vehicles available', n('Available'), `${c.length} listed · ${n('Reserved')} reserved · ${n('Sold')} sold`)}${kpi('Stock value', fmtPKR(value), 'Excludes sold vehicles')}${kpi('Test-drive bookings', b.length, `${cnt('Approved')} approved · ${cnt('Completed')} completed`)}${kpi('Pending requests', cnt('Pending'), cnt('Pending') ? 'Waiting for a decision' : 'Nothing waiting')}${kpi('Sales, last 6 months', 'PKR ' + rev.toLocaleString('en-PK') + 'M', units + ' vehicles (sample data)')}</div>
  <div class="ad-tabs" role="tablist" aria-label="Dashboard sections">${tabs.map(([k, l]) => `<button type="button" role="tab" id="tab-${k}" aria-controls="panel-${k}" aria-selected="${st.tab === k}" tabindex="${st.tab === k ? 0 : -1}" data-act="tab" data-tab="${k}">${l}</button>`).join('')}</div>
  ${tabs.map(([k]) => `<div role="tabpanel" id="panel-${k}" aria-labelledby="tab-${k}" tabindex="0" ${st.tab === k ? '' : 'hidden'}>${panels[k]}</div>`).join('')}`;
}
function setTab(k, focus) {
  st.tab = k; set('admin_tab', k);
  document.querySelectorAll('[role=tab]').forEach(t => { const on = t.dataset.tab === k; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus() });
  document.querySelectorAll('[role=tabpanel]').forEach(p => p.hidden = p.id !== 'panel-' + k);
}

/* ======================= INVENTORY ======================= */
function inventoryHTML() {
  return `<div class="ad-tools"><div class="ad-field grow"><label for="invQ">Search vehicles</label><input id="invQ" type="search" data-input="inv-q" placeholder="Brand, model or body type" value="${esc(st.inv.q)}"></div>
  <div class="ad-field"><label for="invS">Status</label><select id="invS" data-change="inv-status"><option value="">All statuses</option>${VSTATUS.map(s => `<option ${st.inv.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
  <div class="ad-field"><label for="invO">Sort by</label><select id="invO" data-change="inv-sort">${[['recent', 'Recently added'], ['name', 'Name A–Z'], ['high', 'Price: high to low'], ['low', 'Price: low to high'], ['year', 'Newest year']].map(([v, l]) => `<option value="${v}" ${st.inv.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  <div class="ad-tools-btns"><button class="btn" type="button" data-act="add-veh">Add vehicle</button><button class="btn ghost" type="button" data-act="csv-inv">Export CSV</button></div></div>
  <p id="invCount" class="ad-count" aria-live="polite"></p><div id="invResults" tabindex="-1"></div>
  <dialog id="vehDlg" class="ad-dlg" aria-labelledby="vehTitle"></dialog>`;
}
function invList() {
  const f = st.inv, t = f.q.toLowerCase();
  let a = cars().map((c, i) => ({ c, i })).filter(({ c }) => (!t || (c.brand + ' ' + c.model + ' ' + c.type).toLowerCase().includes(t)) && (!f.status || vstat(c) === f.status));
  const by = { recent: (x, y) => y.i - x.i, name: (x, y) => (x.c.brand + x.c.model).localeCompare(y.c.brand + y.c.model), high: (x, y) => y.c.price - x.c.price, low: (x, y) => x.c.price - y.c.price, year: (x, y) => y.c.year - x.c.year };
  return a.sort(by[f.sort]).map(x => x.c);
}
function paintInv() {
  const a = invList(), all = cars().length;
  $('#invCount').textContent = a.length === all ? `${all} vehicles` : `${a.length} of ${all} vehicles match`;
  $('#invResults').innerHTML = a.length ? `<div class="table-scroll"><table class="ad-table"><thead><tr><th scope="col">Vehicle</th><th scope="col">Year</th><th scope="col">Type</th><th scope="col">Price</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead><tbody>${a.map(c => {
    const nm = esc(c.brand + ' ' + c.model);
    return `<tr><td data-label="Vehicle"><div class="ad-veh"><img src="${esc(c.img)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><div><strong>${nm}</strong><div class="meta">${esc(c.engine)} · ${esc(c.power)}</div></div></div></td><td data-label="Year">${c.year}</td><td data-label="Type">${esc(c.type)}</td><td data-label="Price">${money(c.price)}</td>
    <td data-label="Status"><span class="ad-st">${badge(vstat(c))}<select data-change="veh-status" data-id="${c.id}" aria-label="Change status for ${nm}">${VSTATUS.map(s => `<option ${vstat(c) === s ? 'selected' : ''}>${s}</option>`).join('')}</select></span></td>
    <td data-label="Actions"><div class="ad-actions"><button type="button" class="btn small outline" data-act="edit-veh" data-id="${c.id}" aria-label="Edit ${nm}">Edit</button><button type="button" class="btn small ghost" data-act="del-veh" data-id="${c.id}" aria-label="Delete ${nm}">Delete</button></div></td></tr>`;
  }).join('')}</tbody></table></div>` : `<div class="ad-empty"><h3>No vehicles match</h3><p>Try a different search or clear the status filter, or add a new vehicle.</p><button class="btn outline" type="button" data-act="clear-inv">Clear filters</button></div>`;
}

const field = (name, label, attrs = '', hint = '', tag = 'input') => `<div class="ad-field"><label for="f-${name}">${label}</label>${tag === 'select' ? `<select id="f-${name}" name="${name}" ${attrs}>` : `<input id="f-${name}" name="${name}" ${attrs}>`}${hint ? `<small id="h-${name}" class="muted">${hint}</small>` : ''}<p class="ad-err" id="e-${name}"></p></div>`;
function openVehicle(id) {
  const c = id ? cars().find(x => x.id === id) : null, d = $('#vehDlg'), v = k => c ? esc(c[k] ?? '') : '';
  const types = [...new Set([...TYPES, ...(c ? [c.type] : [])])];
  const brands = [...new Set([...seed.map(s => s.brand), ...cars().map(x => x.brand)])];
  d.innerHTML = `<form id="vehForm" novalidate><div class="ad-dlg-head"><h2 id="vehTitle">${c ? 'Edit vehicle' : 'Add vehicle'}</h2><button type="button" class="btn small ghost" data-act="close-dlg" aria-label="Close">✕</button></div>
  <input type="hidden" name="vid" value="${c ? c.id : ''}"><div class="ad-grid">
  ${field('brand', 'Brand', `list="brandList" required value="${v('brand')}" autocomplete="off"`)}<datalist id="brandList">${brands.map(b => `<option value="${esc(b)}">`).join('')}</datalist>
  ${field('model', 'Model', `required value="${v('model')}"`)}
  ${field('year', 'Year', `type="number" inputmode="numeric" required value="${v('year')}"`, '1990 to next year')}
  ${field('price', 'Price (PKR)', `type="number" inputmode="numeric" required value="${v('price')}"`, 'Whole rupees, no commas')}
  <div class="ad-field"><label for="f-type">Body type</label><select id="f-type" name="type">${types.map(t => `<option ${c && c.type === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select><p class="ad-err" id="e-type"></p></div>
  <div class="ad-field"><label for="f-status">Status</label><select id="f-status" name="status">${VSTATUS.map(s => `<option ${c && vstat(c) === s ? 'selected' : ''}>${s}</option>`).join('')}</select><p class="ad-err" id="e-status"></p></div>
  ${field('engine', 'Engine', `required value="${v('engine')}"`, 'For example 3.0L Twin Turbo')}
  ${field('power', 'Power (HP)', `type="number" inputmode="numeric" required value="${c ? parseInt(c.power) || '' : ''}"`)}
  ${field('speed', '0–100 km/h (seconds)', `type="number" step="0.1" inputmode="decimal" required value="${c ? parseFloat(c.speed) || '' : ''}"`)}
  <div class="ad-field wide"><label for="f-img">Image URL</label><input id="f-img" name="img" type="url" required value="${v('img')}" placeholder="https://"><small id="h-img" class="muted">Must start with https://</small><p class="ad-err" id="e-img"></p></div></div>
  <div class="ad-dlg-foot"><button type="button" class="btn ghost" data-act="close-dlg">Cancel</button><button type="submit" class="btn">${c ? 'Save changes' : 'Add vehicle'}</button></div></form>`;
  d.showModal(); $('#f-brand', d).focus();
}
function validateVehicle(d) {
  const e = {}, yr = new Date().getFullYear() + 1, id = Number(d.vid) || 0;
  if (d.brand.length < 2 || d.brand.length > 30) e.brand = 'Enter a brand name of 2 to 30 characters.';
  if (!d.model || d.model.length > 40) e.model = 'Enter the model name (up to 40 characters).';
  if (!/^\d{4}$/.test(d.year) || +d.year < 1990 || +d.year > yr) e.year = `Enter a year between 1990 and ${yr}.`;
  if (!/^\d+$/.test(d.price) || +d.price < 1e6 || +d.price > 1e9) e.price = 'Enter a price between 1,000,000 and 1,000,000,000 PKR.';
  if (d.engine.length < 2 || d.engine.length > 40) e.engine = 'Describe the engine, for example 4.0L V8.';
  if (!/^\d{2,4}$/.test(d.power) || +d.power < 50 || +d.power > 2000) e.power = 'Enter power as a number from 50 to 2000 HP.';
  if (!(+d.speed >= 1.5 && +d.speed <= 20)) e.speed = 'Enter a time from 1.5 to 20 seconds.';
  try { const u = new URL(d.img); if (u.protocol !== 'https:') throw 0 } catch { e.img = 'Enter a full image link that starts with https://' }
  if (!e.brand && !e.model && !e.year && cars().some(c => c.id !== id && c.brand.toLowerCase() === d.brand.toLowerCase() && c.model.toLowerCase() === d.model.toLowerCase() && c.year === +d.year)) e.model = 'This brand, model and year is already in the inventory.';
  return e;
}
const readForm = f => Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, String(v).trim()]));
function showErrors(f, errs, only) {
  ['brand', 'model', 'year', 'price', 'engine', 'power', 'speed', 'img', 'type', 'status'].forEach(k => {
    if (only && only !== k) return;
    const el = f.elements[k], p = $('#e-' + k, f); if (!el || !p) return;
    p.textContent = errs[k] || ''; el.toggleAttribute('aria-invalid', !!errs[k]);
    el.setAttribute('aria-describedby', (errs[k] ? 'e-' + k : '') + ($('#h-' + k, f) ? ' h-' + k : ''));
  });
}
function saveVehicle(f) {
  const d = readForm(f), errs = validateVehicle(d);
  f.dataset.tried = '1'; showErrors(f, errs);
  const first = Object.keys(errs)[0]; if (first) { f.elements[first].focus(); return }
  let a = cars(); const id = Number(d.vid) || 0, old = a.find(c => c.id === id);
  const rec = { ...(old || { tag: 'Available' }), id: id || Date.now(), brand: d.brand, model: d.model, year: +d.year, price: +d.price, type: d.type, status: d.status, engine: d.engine, power: d.power + ' HP', speed: (+d.speed).toFixed(1) + ' sec', img: d.img };
  a = old ? a.map(c => c.id === id ? rec : c) : [...a, rec]; set('cars', a);
  $('#vehDlg').close(); paintInv(); note(old ? `Saved changes to ${rec.brand} ${rec.model}` : `Added ${rec.brand} ${rec.model} to inventory`);
}
async function deleteVehicle(id) {
  const a = cars(), i = a.findIndex(c => c.id === id), c = a[i]; if (!c) return;
  if (a.length === 1) { note('Keep at least one vehicle in the inventory so the public catalogue is not empty.', { error: true }); return }
  if (!await ask('Delete vehicle?', `${c.brand} ${c.model} will be removed from the inventory and the public catalogue.`, 'Delete vehicle')) return;
  set('cars', a.filter(x => x.id !== id)); paintInv();
  note(`Deleted ${c.brand} ${c.model}`, { undo: () => { const b = cars(); b.splice(Math.min(i, b.length), 0, c); set('cars', b); paintInv() } });
}

/* ======================= BOOKINGS ======================= */
function bookingsHTML() {
  return `<div class="ad-tools"><div class="ad-field grow"><label for="bkQ">Search bookings</label><input id="bkQ" type="search" data-input="bk-q" placeholder="Customer, email, vehicle or reference" value="${esc(st.bk.q)}"></div>
  <div class="ad-field"><label for="bkO">Sort by</label><select id="bkO" data-change="bk-sort">${[['soon', 'Date: soonest first'], ['late', 'Date: latest first'], ['name', 'Customer A–Z']].map(([v, l]) => `<option value="${v}" ${st.bk.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  <div class="ad-tools-btns"><button class="btn ghost" type="button" data-act="sample-bk">Add sample bookings</button><button class="btn ghost" type="button" data-act="csv-bk">Export CSV</button></div></div>
  <div id="bkChips" class="ad-chips" role="group" aria-label="Filter by status"></div><p id="bkCount" class="ad-count" aria-live="polite"></p><div id="bkResults" tabindex="-1"></div>`;
}
function bkList() {
  const f = st.bk, t = f.q.toLowerCase();
  const a = bookings().filter(b => (f.filter === 'All' || b.status === f.filter) && (!t || [b.first, b.last, b.email, bcar(b), ref(b)].join(' ').toLowerCase().includes(t)));
  return a.sort(f.sort === 'name' ? (x, y) => (x.first + x.last).localeCompare(y.first + y.last) : f.sort === 'late' ? (x, y) => stamp(y) - stamp(x) : (x, y) => stamp(x) - stamp(y));
}
function paintBk() {
  const all = bookings(), a = bkList();
  $('#bkChips').innerHTML = ['All', ...BSTATUS].map(s => { const n = s === 'All' ? all.length : all.filter(b => b.status === s).length; return `<button type="button" class="ad-chip ${s === 'All' ? '' : 's-' + s.toLowerCase()}" aria-pressed="${st.bk.filter === s}" data-act="chip" data-f="${s}">${ICON[s] ? `<span aria-hidden="true">${ICON[s]}</span>` : ''}${s} <b>${n}</b></button>` }).join('');
  $('#bkCount').textContent = `${a.length} of ${all.length} bookings shown`;
  const actions = b => {
    const nm = esc(b.first + ' ' + b.last), btn = (to, label, cls) => `<button type="button" class="btn small ${cls}" data-act="bk-status" data-id="${b.id}" data-to="${to}" aria-label="${label} booking for ${nm}">${label}</button>`;
    return { Pending: btn('Approved', 'Approve', '') + btn('Rejected', 'Reject', 'outline'), Approved: btn('Completed', 'Complete', '') + btn('Rejected', 'Reject', 'outline'), Rejected: btn('Pending', 'Reopen', 'outline'), Completed: btn('Pending', 'Reopen', 'outline') }[b.status] || '';
  };
  $('#bkResults').innerHTML = a.length ? `<div class="table-scroll"><table class="ad-table"><thead><tr><th scope="col">Customer</th><th scope="col">Vehicle</th><th scope="col">Date and time</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead><tbody>${a.map(b => {
    const clash = b.status === 'Pending' && conflictOf(b);
    return `<tr data-id="${b.id}"><td data-label="Customer"><strong>${esc(b.first)} ${esc(b.last)}</strong><div class="meta">${esc(b.email)}${b.phone ? ' · ' + esc(b.phone) : ''}</div><div class="meta">Ref ${ref(b)}</div>${b.notes ? `<div class="meta">Note: ${esc(b.notes)}</div>` : ''}</td><td data-label="Vehicle">${esc(bcar(b))}</td><td data-label="Date and time">${niceDate(b.date)}<div class="meta">${esc(b.time)}</div></td><td data-label="Status">${badge(b.status)}${clash ? '<div class="ad-warn">Slot already approved for another customer</div>' : ''}</td>
    <td data-label="Actions"><div class="ad-actions">${actions(b)}<button type="button" class="btn small ghost" data-act="bk-del" data-id="${b.id}" aria-label="Delete booking for ${esc(b.first + ' ' + b.last)}">Delete</button></div></td></tr>`;
  }).join('')}</tbody></table></div>` : all.length ? `<div class="ad-empty"><h3>No bookings match</h3><p>Change the status filter or search to see more bookings.</p><button class="btn outline" type="button" data-act="clear-bk">Show all bookings</button></div>`
    : `<div class="ad-empty"><h3>No test-drive bookings yet</h3><p>Bookings made on the <a class="ad-link" href="${href('test-drive')}">test-drive page</a> appear here. To try the approval flow now, add a few sample bookings.</p><button class="btn" type="button" data-act="sample-bk">Add sample bookings</button></div>`;
}
function setBooking(id, to) {
  const all = bookings(), b = all.find(x => x.id === id); if (!b) return;
  if (to === 'Approved' && conflictOf(b)) { note('Cannot approve: another approved booking already holds this car, date and time.', { error: true }); return }
  b.status = to; set('bookings', all); paintBk();
  note(`Booking ${ref(b)} ${{ Approved: 'approved', Rejected: 'rejected', Completed: 'marked as completed', Pending: 'reopened' }[to]}`);
  ($(`tr[data-id="${id}"] button`) || $('#bkResults')).focus();
}
function sampleBookings() {
  const P = [['Ahmed', 'Raza', 'Pending', 1, '10:00 AM', 3], ['Sana', 'Malik', 'Approved', 1, '10:00 AM', 3], ['Bilal', 'Hussain', 'Approved', 2, '02:30 PM', 1], ['Hira', 'Qureshi', 'Pending', 3, '11:30 AM', 2], ['Usman', 'Tariq', 'Pending', 5, '04:00 PM', 5], ['Ayesha', 'Khan', 'Completed', -3, '01:00 PM', 4], ['Hamza', 'Siddiqui', 'Rejected', -1, '11:30 AM', 7], ['Mahnoor', 'Ali', 'Approved', 7, '02:30 PM', 6]];
  const ids = cars().map(c => c.id), base = Date.now();
  return P.map(([first, last, status, off, time, v], i) => { const d = new Date(); d.setDate(d.getDate() + off); const vid = ids.includes(v) ? v : ids[0];
    return { id: base + i, first, last, email: `${first}.${last}@example.com`.toLowerCase(), phone: `0300 ${1234500 + i * 7}`, vehicle: String(vid), car: car(vid).brand + ' ' + car(vid).model, date: ymd(d), time, status, notes: '', sample: true } });
}

/* ---------- CSV export (guards against spreadsheet formula injection) ---------- */
function csv(name, head, rows) {
  const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"' };
  const blob = new Blob(['﻿' + [head, ...rows].map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---------- events (delegated; the page re-renders its markup) ---------- */
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act]'); if (!el) { if (e.target.matches('dialog')) e.target.close(); return }
  const id = Number(el.dataset.id), A = el.dataset.act;
  if (A === 'logout') { setAuth(false); paint(); note('Signed out') }
  else if (A === 'auth-mode') { st.auth.mode = el.dataset.mode; st.auth.notice = ''; paint(); $(st.auth.mode === 'up' ? '#sn' : '#lu').focus() }
  else if (A === 'tab') setTab(el.dataset.tab, false);
  else if (A === 'add-veh') openVehicle();
  else if (A === 'edit-veh') openVehicle(id);
  else if (A === 'del-veh') deleteVehicle(id);
  else if (A === 'close-dlg') el.closest('dialog').close();
  else if (A === 'clear-inv') { st.inv.q = ''; st.inv.status = ''; paint() }
  else if (A === 'csv-inv') csv('carvault-inventory.csv', ['ID', 'Brand', 'Model', 'Year', 'Type', 'Price (PKR)', 'Engine', 'Power', '0-100', 'Status'], cars().map(c => [c.id, c.brand, c.model, c.year, c.type, c.price, c.engine, c.power, c.speed, vstat(c)]));
  else if (A === 'chip') { st.bk.filter = el.dataset.f; paintBk(); $(`[data-f="${el.dataset.f}"]`).focus() }
  else if (A === 'clear-bk') { st.bk.filter = 'All'; st.bk.q = ''; paint() }
  else if (A === 'bk-status') setBooking(id, el.dataset.to);
  else if (A === 'bk-del') {
    const all = bookings(), i = all.findIndex(b => b.id === id), b = all[i]; if (!b) return;
    if (!await ask('Delete booking?', `The booking for ${b.first} ${b.last} (${ref(b)}) will be removed.`, 'Delete booking')) return;
    set('bookings', all.filter(x => x.id !== id)); paintBk(); $('#bkResults').focus();
    note(`Deleted booking ${ref(b)}`, { undo: () => { const n = bookings(); n.splice(Math.min(i, n.length), 0, b); set('bookings', n); paintBk() } });
  }
  else if (A === 'sample-bk') { if (bookings().some(b => b.sample)) { note('Sample bookings are already added.', { error: true }); return } const s = sampleBookings(); set('bookings', [...bookings(), ...s]); paintBk(); note(`Added ${s.length} sample bookings`) }
  else if (A === 'csv-bk') csv('carvault-bookings.csv', ['Reference', 'First name', 'Last name', 'Email', 'Phone', 'Vehicle', 'Date', 'Time', 'Status', 'Notes'], bookings().map(b => [ref(b), b.first, b.last, b.email, b.phone, bcar(b), b.date, b.time, b.status, b.notes]));
});
document.addEventListener('change', e => {
  const k = e.target.dataset.change; if (!k) return;
  if (k === 'inv-status') { st.inv.status = e.target.value; paintInv() }
  else if (k === 'inv-sort') { st.inv.sort = e.target.value; paintInv() }
  else if (k === 'bk-sort') { st.bk.sort = e.target.value; paintBk() }
  else if (k === 'veh-status') { set('cars', cars().map(c => c.id === +e.target.dataset.id ? { ...c, status: e.target.value } : c)); const n = e.target.getAttribute('aria-label').replace('Change status for ', ''); paintInv(); note(`${n} marked ${e.target.value.toLowerCase()}`) }
});
document.addEventListener('input', e => {
  const k = e.target.dataset.input;
  if (k === 'inv-q') { st.inv.q = e.target.value; paintInv() }
  else if (k === 'bk-q') { st.bk.q = e.target.value; paintBk() }
  else if (e.target.form && e.target.form.id === 'vehForm' && e.target.form.dataset.tried) showErrors(e.target.form, validateVehicle(readForm(e.target.form)), e.target.name);
});
document.addEventListener('focusout', e => { const f = e.target.form; if (f && f.id === 'vehForm' && e.target.name && e.target.value !== '') showErrors(f, validateVehicle(readForm(f)), e.target.name) });
document.addEventListener('submit', async e => {
  const id = e.target.id;
  if (id === 'loginForm') {
    e.preventDefault(); const d = readForm(e.target), acc = admins().find(a => a.user.toLowerCase() === d.u.toLowerCase());
    if (acc && acc.hash === await hashPw(acc.user, d.p)) { st.auth.user = ''; st.auth.notice = ''; setAuth(acc.user); paint(); note(`Signed in as ${acc.user}`) }
    else { $('#loginErr').textContent = admins().length ? 'Username or password is incorrect. Please try again.' : 'No account found. Create an account first.'; $('#lu').focus() }
  } else if (id === 'signupForm') {
    e.preventDefault(); const d = readForm(e.target), err = m => { $('#signupErr').textContent = m; return false };
    const bad = d.name.length < 2 ? ['sn', 'Enter your full name.'] : !/^\w{3,20}$/.test(d.u) ? ['su', 'Username must be 3 to 20 letters, numbers or underscores.']
      : admins().some(a => a.user.toLowerCase() === d.u.toLowerCase()) ? ['su', 'That username is already taken.']
      : d.p.length < 8 || !/[A-Za-z]/.test(d.p) || !/\d/.test(d.p) ? ['sp', 'Password needs at least 8 characters, with a letter and a number.']
      : d.p !== d.c ? ['sc', 'The two passwords do not match.'] : null;
    if (bad) { err(bad[1]); $('#' + bad[0]).focus(); return }
    set('admins', [...admins(), { name: d.name, user: d.u, hash: await hashPw(d.u, d.p), created: Date.now() }]);
    st.auth = { mode: 'in', notice: 'Account created. Please sign in to continue.', user: d.u }; paint(); $('#lp').focus();
  } else if (id === 'vehForm') { e.preventDefault(); saveVehicle(e.target) }
});
document.addEventListener('keydown', e => {
  const t = e.target.closest && e.target.closest('[role=tab]'); if (!t) return;
  const tabs = [...document.querySelectorAll('[role=tab]')], i = tabs.indexOf(t), n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
  if (n !== undefined) { e.preventDefault(); setTab(tabs[(n + tabs.length) % tabs.length].dataset.tab, true) }
});

/* ---------- boot ---------- */
const baseRender = window.render;
window.render = function () {
  baseRender();
  if (!$('#adToasts')) { const t = document.createElement('div'); t.id = 'adToasts'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.append(t) }
  if (!$('#confirmDlg')) document.body.insertAdjacentHTML('beforeend', `<dialog id="confirmDlg" class="ad-dlg small" aria-labelledby="cdTitle" aria-describedby="cdText"><form method="dialog"><h2 id="cdTitle"></h2><p id="cdText"></p><div class="ad-dlg-foot"><button class="btn ghost" id="cdCancel" value="cancel">Cancel</button><button class="btn" id="cdOk" value="ok"></button></div></form></dialog>`);
  paint();
};
render();
})();
