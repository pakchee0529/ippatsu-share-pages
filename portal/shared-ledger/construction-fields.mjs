// Transient display state only. A stored, incomplete source must remain visible.
const expanded = new Set();
const fresh = new Set();
const cuts = {枝:'枝切り', 芯:'芯止め', 根:'根切り'};

export function beginChange(row) {
  expanded.delete(row.id);
  fresh.delete(row.id);
  if (!row.changeFrom) return;
  fresh.add(row.id);
  row.changeFrom.species = row.species || '';
  row.changeFrom.size = Number.isInteger(row.diameter) ? String(row.diameter) : '';
}

export function setExpanded(row, open) {
  if (open) expanded.add(row.id);
  else expanded.delete(row.id);
}

export function sameTree(row) {
  const before = row.changeFrom;
  if (!before || row.diameter === '70+' || row.targetNone) return false;
  if (!fresh.has(row.id) && (!before.species || !before.size || !row.diameter)) return false;
  return (before.species || '') === (row.species || '') &&
    String(before.size ?? '') === String(row.diameter ?? '');
}

// Called before assigning the destination. Never infer a precise source from a range.
export function editSharedField(row, key, value) {
  if (expanded.has(row.id) || !sameTree(row)) return;
  if (key === 'species') row.changeFrom.species = value;
  if (key === 'diameter' && value !== '70+') row.changeFrom.size = value;
}

export function setCut(row, code, cut) {
  if (!row.changeFrom || row.targetNone || !code.startsWith('E') || !['枝','芯'].includes(cut)) {
    throw Error('変更先の切り方と区分を確認してください');
  }
  row.targetCut = cut;
}

export function renderDetail(code, index, row, {options, counts, esc, btn, SPECIES, allDiameters, diameterOptions}) {
  const attrs = `data-code="${code}" data-index="${index}"`;
  const before = row.changeFrom;
  const canLink = sameTree(row);
  const separate = before && (!canLink || expanded.has(row.id));
  const field = (key, label, choices) =>
    `<label>${label}<select data-detail="${code}" data-index="${index}" data-field="${key}">${choices}</select></label>`;
  const species = field('species', separate ? '変更後の樹種' : '樹種', options(SPECIES,row.species));
  const size = field('diameter', separate ? '変更後 (cm)' : before ? '太さ (cm)' : '太さ',
    options(before ? allDiameters() : diameterOptions(code),row.diameter));
  const number = field('count','本数',counts(row.count));
  const actions = btn('detail-remove','この内訳を削除',attrs) +
    btn('op-change',before ? '変更扱いを取消' : '変更扱い',attrs);
  if (!before) return `<div class="detail-row"><div class="construction-line">${species}${size}${number}</div>${actions}</div>`;

  const root = code.startsWith('N');
  const selected = row.targetCut || (root ? '根' : '枝');
  const target = root ? '<span class="fixed">根切り</span>' :
    '<div class="seg" role="group" aria-label="変更先">' +
      ['枝','芯'].map(cut => btn('change-cut',cuts[cut],
        `${attrs} data-pick="${cut}" aria-pressed="${selected === cut}"`)).join('') + '</div>';
  const more = canLink ? `<button type="button" class="editmore" data-change-expand ${attrs}
    aria-expanded="${!!separate}">${separate ? '元の樹種・太さを閉じる' : '樹種・太さも変更'}</button>` : '';
  const originalCut = `<label>元の切り方<select data-op-from-cut="${code}" data-index="${index}">
    <option value="">未選択</option>${Object.entries(cuts).map(([key,name]) =>
      `<option value="${key}" ${key === before.cut ? 'selected' : ''}>${name}</option>`).join('')}</select></label>`;
  const source = separate ? `<div class="alternate">
    <label>元の樹種<select data-op-from-species="${code}" data-index="${index}">${options(SPECIES,before.species,'（未確認）')}</select></label>
    <label>元の太さ (cm)<input class="source-size" data-op-from-size="${code}" data-index="${index}"
      value="${esc(before.size ?? '')}" inputmode="numeric"></label></div>` : '';
  return `<div class="detail-row revise">
    <div class="controls"><b>変更先</b>${target}${more}</div>
    <div class="fields">${species}${originalCut}${size}${number}</div>
    ${source}<div class="actions-line">${actions}</div></div>`;
}
