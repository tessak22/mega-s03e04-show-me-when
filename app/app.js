import { ack, fetchIncidents } from './api.js';

const REFRESH_MS = 2000; // R4
const list = document.querySelector('[data-testid="incident-list"]');
const loader = document.querySelector('[data-testid="loader"]');
const empty = document.querySelector('[data-testid="empty"]');
const errorBox = document.querySelector('.error');
const updated = document.querySelector('.updated');
const newBar = document.querySelector('[data-testid="new-bar"]');

const rows = new Map(); // id -> <li>
const acked = new Set(); // ids acked from this board

// R5: viewer's local zone and the viewer's locale order (dd/mm in EU locales).
const timeFmt = new Intl.DateTimeFormat(undefined, {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
});
const localTime = (iso) => timeFmt.format(new Date(iso));

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function rowFor(i) {
  const li = document.createElement('li');
  li.dataset.testid = 'incident-row';
  li.setAttribute('data-testid', 'incident-row');
  li.dataset.id = i.id;
  li.className = `row ${esc(i.severity)}`;
  li.innerHTML = `
    <span class="id">${esc(i.id)}</span>
    <span class="sev">${esc(i.severity)}</span>
    <span class="what">${esc(i.service)} · ${esc(i.region)} · ${esc(i.summary)}</span>
    <time datetime="${esc(i.openedAt)}" title="${esc(i.openedAt)}">${esc(localTime(i.openedAt))}</time>
    <span class="act"><button type="button" data-testid="ack">Ack incident</button></span>`;
  li.querySelector('[data-testid="ack"]').addEventListener('click', () => onAck(i.id, li));
  return li;
}

function markAcked(li) {
  li.classList.add('is-acked');
  li.querySelector('.act').innerHTML = '<span data-testid="acked" class="acked">Acked ✓</span>';
}

async function onAck(id, li) {
  const btn = li.querySelector('[data-testid="ack"]');
  if (btn) { btn.disabled = true; btn.textContent = 'Acking…'; }
  try {
    await ack(id); // R2: api.ack(id) with the latest cursor
    acked.add(id);
    markAcked(li);
  } catch (err) {
    if (btn) { btn.disabled = false; btn.textContent = 'Ack incident'; }
    showError(`Ack failed for ${id}: ${err.message}`);
  }
}

function showError(msg) { errorBox.textContent = msg; errorBox.hidden = !msg; }

// R1: newest first; new incidents go on top; existing rows (and their ack state) are kept, not re-rendered.
function render(incidents) {
  const sorted = [...incidents].sort((a, b) => b.openedAt.localeCompare(a.openedAt));
  const ids = new Set(sorted.map((i) => i.id));
  for (const [id, li] of rows) if (!ids.has(id)) { li.remove(); rows.delete(id); }
  let prev = null;
  for (const i of sorted) {
    let li = rows.get(i.id);
    if (!li) {
      li = rowFor(i);
      rows.set(i.id, li);
      if (acked.has(i.id)) markAcked(li);
      if (loader.hidden) { li.classList.add('is-new'); setTimeout(() => li.classList.remove('is-new'), 3000); }
    }
    const want = prev ? prev.nextSibling : list.firstChild;
    if (want !== li) list.insertBefore(li, want);
    prev = li;
  }
  empty.hidden = sorted.length > 0;
  list.hidden = sorted.length === 0;
}

// Product's decision (after SCHED-4511): the list holds still while it is on screen. New incidents wait
// behind a "N new" bar; a click on the bar brings them in. Nothing moves under the pointer on its own.
let latest = null; // the newest answer from the API, not yet on screen
function holdOrShow(incidents) {
  latest = incidents;
  if (rows.size === 0) { render(incidents); hideBar(); return; } // nothing on screen to move
  const fresh = incidents.filter((i) => !rows.has(i.id)).length;
  if (fresh === 0) { hideBar(); return; }
  newBar.textContent = `${fresh} new incident${fresh === 1 ? '' : 's'} · show`;
  newBar.hidden = false;
}
function hideBar() { newBar.hidden = true; newBar.textContent = ''; }
newBar.addEventListener('click', () => { if (latest) render(latest); hideBar(); });

let busy = false;
async function refresh() {
  if (busy) return;
  busy = true;
  try {
    const page = await fetchIncidents();
    holdOrShow(page.incidents);
    loader.hidden = true; // R3: gone once incidents are on screen
    showError('');
    updated.textContent = `updated ${new Date(page.updatedAt ?? Date.now()).toLocaleTimeString()}`;
  } catch (err) {
    showError(`Could not load incidents: ${err.message}`);
  } finally {
    busy = false;
  }
}

await refresh();
setInterval(refresh, REFRESH_MS); // R4
