// A missing or ambiguous report must never reserve space or replace the field links.
const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
export function timeFor(feed, date, entry) {
  if (feed?.version !== 1 || !Array.isArray(feed.entries) ||
      !/^\d{6}$/.test(date) || !/^\d{8}$/.test(entry.cs) ||
      !/^[0-9a-f]{64}$/.test(entry.binding)) return '';
  const matches = feed.entries.filter(row => row?.date === date && row.cs === entry.cs);
  if (matches.length !== 1 || matches[0].binding !== entry.binding) return '';
  const {status, start, end} = matches[0];
  if (typeof start !== 'string' || typeof end !== 'string' ||
      !clock.test(start) || !clock.test(end) || start >= end) return '';
  const label = status === 'confirmed' ? '確定' : status === 'planned' ? '予定' : '';
  return label ? label + ' ' + start + '〜' + end : '';
}

export function watchReportTimes({date, cases}) {
  const cards = [...document.querySelectorAll('main article.card[data-management-no-key]')];
  const slots = [];
  for (const card of cards) {
    const rows = cases.filter(row => row.cs === card.dataset.managementNoKey);
    const title = card.querySelector('.card-title-row');
    if (card.dataset.date !== date || !title || rows.length !== 1 || !rows[0].binding) continue;
    slots.push({title, entry:rows[0]});
  }
  if (!slots.length) return;
  const url = new URL('../assets/field-times.json', import.meta.url);
  let active = false;
  async function update() {
    if (active || document.hidden) return;
    active = true;
    let feed;
    try {
      const res = await fetch(url, {cache:'no-store', credentials:'omit', signal:AbortSignal.timeout(12000)});
      if (res.ok) feed = await res.json();
    } catch { /* Offline: leave only the original card. */ }
    finally { active = false; }
    for (const {title, entry} of slots) {
      const value = timeFor(feed, date, entry);
      const previous = title.querySelector('.report-time');
      if (!value) { previous?.remove(); continue; }
      if (previous?.textContent === value) continue;
      const tag = previous || document.createElement('span');
      tag.className = 'report-time';
      tag.textContent = value;
      if (!previous) title.append(tag);
    }
  }
  update();
  window.addEventListener('pageshow', e => { if (e.persisted) update(); });
  document.addEventListener('visibilitychange', update);
  window.setInterval(update, 300000);
}
