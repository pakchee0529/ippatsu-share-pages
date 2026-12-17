// Only the signed-in chat receives the roster. No names in cached page assets.
export function fleetCard(box, days, choose, ask) {
  const make = (tag, txt = '', cls = '') => {
    const el = document.createElement(tag);
    el.textContent = txt;
    if (cls) el.className = cls;
    return el;
  };
  const btn = (txt, fn) => {
    const el = make('button', txt);
    el.type = 'button';
    el.onclick = fn;
    return el;
  };
  const stamp = (s) =>
    Number(s.slice(5, 7)) + '/' + Number(s.slice(8)) + '（' +
    '日月火水木金土'[new Date(s).getUTCDay()] + '）';
  box.classList.add('fleet');
  box.replaceChildren();
  const nav = make('div', '', 'fleet-days'), panel = make('section');
  panel.setAttribute('aria-live', 'polite');
  const tabs = days.map((day, i) => btn(stamp(day.date), () => select(i)));
  function table(rows) {
    const t = make('table');
    for (
      const [i, fields] of [
        ['車両', '運転', '同乗'],
        ...rows.map(([v, n, ...p]) => [v, n, p.join('・') || '—']),
      ].entries()
    ) {
      const row = t.insertRow();
      for (const value of fields) row.append(make(i ? 'td' : 'th', value));
    }
    return t;
  }
  function select(i) {
    const day = days[i];
    choose(day.date);
    tabs.forEach((el, j) => el.setAttribute('aria-pressed', String(j === i)));
    panel.replaceChildren(make('strong', stamp(day.date) + '　' + day.status));
    if (day.gear === '休み') return;
    panel.append(
      make('p', day.count + '名　／　GM ' + day.gm + '　／　' + day.gear),
    );
    if (day.unclear) {
      panel.append(make('p', '不在者の照合に未確認があります。'));
    }
    if (!day.rows.length) {
      panel.append(make('p', '車両・担当の確認が必要です。'));
      return;
    }
    panel.append(table(day.rows));
    if (day.alt.length) {
      const detail = make('details');
      detail.append(
        make(
          'summary',
          '節約案を見る　−' + (day.rows.length - day.alt.length) + '台',
        ),
        table(day.alt),
        btn(
          '節約案で変更内容を確認',
          () => ask(day.date + ' の配車を節約案にして'),
        ),
      );
      panel.append(detail);
    }
    panel.append(
      btn('この日の配車を変更', () => ask(day.date + ' の配車を変更　', true)),
    );
  }
  box.append(make('b', '配車案'));
  if (tabs.length > 1) {
    nav.append(...tabs);
    box.append(nav);
  }
  box.append(panel);
  const weeks = make('div', '', 'fleet-days');
  weeks.append(
    btn('今週の配車', () => ask('今週の配車案')),
    btn('来週の配車', () => ask('来週の配車案')),
  );
  box.append(weeks);
  const today = new Date(Date.now() + 32400000).toISOString().slice(0, 10);
  select(Math.max(0, days.findIndex((d) => d.date >= today)));
}
