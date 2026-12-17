import {account, accountEndpoint} from '../account/session.mjs';

const jst = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
function session() {
  const profile = account(); // Drop expired portal logins while preserving standalone PIN sessions.
  const token = sessionStorage.getItem('ippatsu.chat.session');
  return {token, expires: profile && token === profile.token ? Date.parse(profile.expires) : Infinity};
}

function nextLink(list, today) {
  const links = [...list.querySelectorAll('.forest-day a.btn[data-work-day]')]
    .filter(link => link.dataset.workDay >= today)
    .sort((a,b) => a.dataset.workDay.localeCompare(b.dataset.workDay));
  const day = links[0]?.dataset.workDay;
  if (!day || day === links[1]?.dataset.workDay) return;
  if (links[0].getAttribute('href') === '../share/' + day.replaceAll('-','').slice(2) + '/') return links[0];
}

function vehicleNames(rows) {
  const names = rows.map(([name]) => name === '高所作業車A' || name === '高所作業車B' ? '高所作業車' : name);
  // The planner emits the two standard lifts together. Keep rentals distinct.
  const lift = names.indexOf('高所作業車');
  if (lift >= 0 && names[lift + 1] === '高所作業車') names.splice(lift, 2, '高所作業車×2');
  const at = names.indexOf('ボンゴMT');
  if (at >= 0 && names[at + 1] === 'ボンゴAT') names.splice(at, 2, 'ボンゴMT・AT');
  return names;
}

export function mountFleet(list) {
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('./today-fleet.css?v=261217b', import.meta.url).href;
  document.head.append(css);

  const line = document.createElement('span');
  line.className = 'fleet-summary';
  let active, timer, lastDay, lastToken, lastRead = 0;
  function clear() {
    active?.abort();
    active = null;
    clearTimeout(timer);
    line.closest('a')?.removeAttribute('aria-description');
    line.remove();
  }
  function show(link, items) {
    line.replaceChildren();
    for (const text of items) {
      const part = document.createElement('span');
      part.textContent = text;
      line.append(part);
    }
    link.querySelector('.forest-row').append(line);
    link.setAttribute('aria-description', '配車　' + items.join('、'));
  }
  async function refresh(force = false) {
    const today = jst(), {token, expires} = session();
    if (!force && today === lastDay && token === lastToken && Date.now() - lastRead < 30000) return;
    clear();
    lastDay = today;
    lastToken = token;
    lastRead = Date.now();
    const midnight = Date.parse(today + 'T00:00:00+09:00') + 86400000;
    timer = setTimeout(() => refresh(true), Math.min(midnight, expires) - Date.now() + 100);
    const link = nextLink(list, today);
    if (!link || !token) return;
    if (document.hidden) { lastDay = null; return; }
    const date = link.dataset.workDay;
    const request = new AbortController();
    active = request;
    const timeout = setTimeout(() => request.abort(), 12000);
    try {
      const response = await fetch(accountEndpoint.replace('portal-account', 'ippatsu-assistant'), {
        method: 'POST', cache: 'no-store', signal: request.signal,
        headers: {'Content-Type':'application/json', 'x-ippatsu-session':token},
        body: JSON.stringify({action:'chat', messages:[{role:'user', content:date+'の配車案'}]}),
      });
      if (active !== request || response.status === 401) return;
      if (!response.ok) throw Error();
      const result = await response.json();
      if (active !== request) return;
      if (today !== jst() || token !== session().token) return refresh(true);
      if (!result.fleet && result.message?.startsWith(date) && result.message.endsWith('の配車用データはまだ登録されていません。')) {
        return show(link, ['配車未登録']);
      }
      if (result.fleet?.length !== 1 || result.fleet[0].date !== date) throw Error();
      const day = result.fleet[0];
      if (day.gear === '休み') return show(link, ['休み']);
      if (!day.rows?.length) return show(link, ['配車確認中']);
      // Only the first column is a vehicle. Never copy crew names or alternate plans into the page.
      if (!day.rows.every(row => Array.isArray(row) && typeof row[0] === 'string' && row[0])) throw Error();
      show(link, vehicleNames(day.rows));
    } catch {
      if (active === request) show(link, ['配車を取得できませんでした']);
    } finally {
      clearTimeout(timeout);
    }
  }
  window.addEventListener('pagehide', () => { clear(); lastDay = null; });
  window.addEventListener('pageshow', () => refresh());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  refresh();
}
