(() => {
  // Add styling hooks to the generated date, retaining the original text and link.
  for (const title of document.querySelectorAll('.card-list .card-title')) {
    if (title.childElementCount) continue;
    const parts = /^(\d{4}年\d{1,2}月\d{1,2}日)(\s+.*?)(\s+\d+件)?$/u.exec(title.textContent);
    if (!parts) continue;
    const date = document.createElement('span');
    date.className = 'schedule-date';
    date.textContent = parts[1];
    const area = document.createElement('span');
    area.className = 'schedule-area';
    area.textContent = parts[2];
    title.replaceChildren(date, area);
    if (parts[3]) {
      const count = document.createElement('span');
      count.className = 'schedule-count';
      count.textContent = parts[3];
      title.append(count);
    }
  }
  const heading = document.getElementById('today-schedule-heading');
  const menu = document.getElementById('portal-menu-panel');
  if (menu && !menu.querySelector('[href="./assistant/?mode=search"]')) {
    const link = document.createElement('a');
    link.className = 'portal-menu-item';
    link.href = './assistant/?mode=search';
    link.setAttribute('role','menuitem');
    link.textContent = '電柱検索';
    menu.insertBefore(link,menu.querySelector('[href="./cases/"]'));
  }
  if (!heading || document.getElementById('field-today')) return;
  const target = document.createElement('a');
  target.id = 'field-today';
  target.hidden = true;
  target.textContent = '今日の共有へ';
  heading.before(target);
  const day = new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',year:'2-digit',month:'2-digit',day:'2-digit'});
  function refresh() {
    const date = day.format(new Date()).replace(/\D/g,'');
    const href = '../share/' + date + '/';
    const match = Array.from(document.querySelectorAll('.card-list .card a.btn'))
      .filter(a => a.getAttribute('href') === href);
    document.querySelectorAll('.card-list .is-field-today').forEach(el => el.classList.remove('is-field-today'));
    target.hidden = true;
    target.removeAttribute('href');
    if (match.length !== 1) return;
    match[0].closest('.card').classList.add('is-field-today');
    target.href = href;
    target.hidden = false;
  }
  target.addEventListener('click', event => {
    const was = target.getAttribute('href');
    refresh();
    if (target.hidden || target.getAttribute('href') !== was) event.preventDefault();
  });
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', refresh);
  refresh();
})();
// Keep the generated links, the original heading text and the no-script/print layout.
(() => {
  const list = document.querySelector('body > .card-list');
  const agenda = document.querySelector('body > .today-schedule');
  if (!list || !agenda || !document.querySelector('.portal-header') || list.closest('.forest-days')) return;
  const main = document.createElement('main');
  main.className = 'forest-home';
  const days = document.createElement('section');
  days.className = 'forest-days';
  const heading = document.createElement('h2');
  heading.textContent = '日別の共有';
  const years = new Set(Array.from(list.querySelectorAll('.schedule-date'), el=>el.textContent.split('年')[0]));
  agenda.before(main);
  main.append(agenda, days);
  days.append(heading, list);
  for (const card of list.querySelectorAll('.card')) {
    const link = card.querySelector('a.btn');
    const title = card.querySelector('.card-title');
    const area = title?.querySelector('.schedule-area');
    const match = title?.querySelector('.schedule-date')?.textContent.match(/^(\d{4})年(\d{1,2})月(\d{1,2})日$/);
    if (!link || !match || !area || card.querySelectorAll('a,button').length !== 1) continue;
    const [,year,month,day] = match;
    const weekday = '日月火水木金土'[new Date(Date.UTC(+year,+month-1,+day)).getUTCDay()];
    const span = (cls, text='') => {
      const node = document.createElement('span');
      node.className = cls;
      node.textContent = text;
      return node;
    };
    const row = span('forest-row');
    row.hidden = true;
    row.setAttribute('aria-hidden','true');
    const date = span('forest-date');
    if (years.size > 1 || +year !== new Date().getFullYear()) date.append(span('forest-year', year+'年'));
    date.append(span('forest-month', +month+'/'),span('forest-num', +day),span('forest-week',weekday));
    const places = span('forest-area');
    const parts = area.textContent.trim().split('・');
    parts.forEach((part,i)=>places.append(span('forest-place', part+(i+1<parts.length?'・':''))));
    row.append(date, places, span('forest-count',title.querySelector('.schedule-count')?.textContent||''),span('forest-arrow','➜'));
    const original = span('forest-action');
    const action = link.textContent.trim();
    while (link.firstChild) original.append(link.firstChild);
    link.setAttribute('aria-label',title.textContent.trim()+' '+weekday+'曜日 '+action);
    link.append(original,row);
    card.classList.add('forest-day');
    link.dataset.workDay = [year, month.padStart(2,'0'), day.padStart(2,'0')].join('-');
  }
  import('./today-fleet.mjs?v=261222a').then(({mountFleet}) => mountFleet(list))
    .catch(() => { /* Keep daily links usable even when the optional module is offline. */ });
})();
if (document.querySelector('.portal-header')) import('./appearance/portal.mjs?v=261216a').catch(() => {});
