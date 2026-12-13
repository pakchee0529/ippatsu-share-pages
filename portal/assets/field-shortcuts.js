(() => {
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