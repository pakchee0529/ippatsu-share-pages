const endpoint = 'https://evmgsqdrojxppxknrzfk.supabase.co/functions/v1/portal-fleet';
const jst = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
const names = new Map([
  ['lift','高所作業車'], ['lift22','22m高所作業車'], ['crane','2tユニック'],
  ['dump','2tダンプ'], ['mini','軽ダンプ'], ['mt','ボンゴMT'], ['at','ボンゴAT'],
  ['silver','ハイゼット銀'], ['white','ハイゼット白'],
]);
const unavailable = '配車を取得できませんでした';
const states = new Map([['missing','配車未登録'], ['off','休み'], ['pending','配車確認中'],
                         ['unavailable',unavailable]]);

export function labels(day) {
  if (states.has(day?.state)) return [states.get(day.state)];
  const codes = day?.vehicles;
  if (!Array.isArray(codes) || !codes.length || codes.length > 10) return [unavailable];
  const counts = new Map();
  for (const code of codes) {
    const n = (counts.get(code) || 0) + 1;
    if (!names.has(code) || n > (code === 'lift' ? 2 : 1)) return [unavailable];
    counts.set(code,n);
  }
  const items = [];
  for (const [code, name] of names) {
    if (!counts.has(code)) continue;
    if (code === 'mt' && counts.has('at')) {
      counts.delete('at');
      items.push('ボンゴMT・AT');
    } else items.push(name + (counts.get(code) === 2 ? '×2' : ''));
  }
  return items;
}

function nextLinks(list, today) {
  const byDate = new Map();
  for (const link of list.querySelectorAll('.forest-day a.btn[data-work-day]')) {
    const {workDay} = link.dataset;
    if (workDay < today) continue;
    const expected = '../share/' + workDay.replaceAll('-','').slice(2) + '/';
    if (link.getAttribute('href') !== expected || byDate.has(workDay)) return [];
    byDate.set(workDay, link);
  }
  return [...byDate].sort(([a], [b]) => a.localeCompare(b)).slice(0, 2);
}

export function mountFleet(list) {
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('./today-fleet.css?v=261217b', import.meta.url).href;
  document.head.append(css);

  let active, timer, lastDay, lastRead = 0;
  function clear() {
    active?.abort();
    active = null;
    clearTimeout(timer);
    for (const line of list.querySelectorAll('.fleet-summary')) {
      line.closest('a')?.removeAttribute('aria-description');
      line.remove();
    }
  }
  function show(link, items) {
    const line = document.createElement('span');
    line.className = 'fleet-summary';
    for (const text of items) {
      const part = document.createElement('span');
      part.textContent = text;
      line.append(part);
    }
    link.querySelector('.forest-row').append(line);
    link.setAttribute('aria-description', '配車　' + items.join('、'));
  }
  async function refresh() {
    const today = jst();
    if (today === lastDay && Date.now() - lastRead < 30000) return;
    clear();
    if (document.hidden) { lastDay = null; return; }
    lastDay = today;
    lastRead = Date.now();
    const midnight = Date.parse(today + 'T00:00:00+09:00') + 86400000;
    timer = setTimeout(refresh, midnight - Date.now() + 100);
    const links = nextLinks(list, today);
    if (!links.length) return;
    const request = new AbortController();
    active = request;
    const timeout = setTimeout(() => request.abort(), 12000);
    try {
      const response = await fetch(endpoint, {
        cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer', signal:request.signal,
      });
      if (!response.ok) throw Error();
      const {days} = await response.json();
      if (active !== request) return;
      if (today !== jst()) return refresh();
      if (!Array.isArray(days) || days.length > 2) throw Error();
      for (const [date,link] of links) {
        const matches = days.filter(day => day?.date === date);
        // Never attach a different day's fleet when the published TOP changed.
        if (matches.length === 1) show(link, labels(matches[0]));
      }
    } catch {
      if (active === request) {
        lastDay = null;
        for (const [,link] of links) show(link, [unavailable]);
      }
    } finally {
      clearTimeout(timeout);
    }
  }
  window.addEventListener('pagehide', () => { clear(); lastDay = null; });
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  refresh();
}
