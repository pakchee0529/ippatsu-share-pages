const isPersonDays = value => Number.isInteger(value) && value >= 0 && value <= 999;
const displayDays = value => value === null ? '未確認' : value + ' 人日';

export function mountGuardActual(section, {request, workDay, managementNo, getDesign}) {
  const form = section.querySelector('form');
  const value = section.querySelector('#guard-actual-value');
  const save = form.querySelector('[type=submit]');
  const reload = form.querySelector('[type=button]');
  const status = section.querySelector('#guard-actual-status');
  const savedLabel = section.querySelector('#guard-actual-saved');
  let saved = null;
  let busy = false;
  const normalize = number => String(number ?? '').replace(/[ \u3000]/g,'');
  const elsewhere = actual => Boolean(actual?.managementNo &&
      normalize(actual.managementNo) !== normalize(managementNo));
  const row = value.closest('.row') || value.parentElement;
  const actions = save.closest('.guard-actions');
  const help = section.querySelector('#guard-actual-help');
  if (help) {
    const dayLabel=section.querySelector('#guard-actual-day');
    help.replaceChildren('施工日 ',dayLabel,' の合計を1径間だけに計上します。空欄は未確認、0は実績なしです。');
  }

  section.querySelector('#guard-actual-day').textContent = workDay.replace(
    /^(\d{2})(\d{2})(\d{2})$/, '20$1/$2/$3',
  );

  function say(message, failed = false) {
    status.textContent = message;
    status.classList.toggle('notice', failed);
  }

  function setBusy(next) {
    busy = next;
    value.disabled = busy || !saved || elsewhere(saved);
    save.disabled = busy || !saved || elsewhere(saved);
    reload.disabled = busy;
  }

  async function read() {
    const actual = await request({guard_day: workDay});
    if (actual.workDay !== workDay ||
        !Number.isSafeInteger(actual.revision) || actual.revision < 0 ||
        (actual.personDays !== null && !isPersonDays(actual.personDays))) {
      throw Error('施工日または保存内容を確認できません。');
    }
    return actual;
  }

  function showSaved(actual, keepInput = false) {
    saved = actual;
    const other=elsewhere(actual);
    for (const el of [row,actions,help,save,reload]) {
      if (el) el.style.display=other?'none':'';
    }
    if (other) {
      value.value='';
      delete value.dataset.edited;
      savedLabel.textContent='別径間に計上済み';
      return;
    }
    if (!keepInput) value.value = actual.personDays ?? '';
    const allocation = actual.managementNo
      ? ' ／ 計上先 ' + [actual.design, actual.managementNo].filter(Boolean).join('・')
      : '';
    savedLabel.textContent = '保存済み ' + displayDays(actual.personDays) + allocation;
  }

  async function load(keepInput = false) {
    setBusy(true);
    say('保存済みの実績を読込中');
    try {
      showSaved(await read(), keepInput);
      say(elsewhere(saved) ? '' : keepInput ? '保存済みの値を確認しました。入力欄を見比べてから保存してください。' : '');
    } catch (error) {
      saved = null;
      say('実績を読めません。通信を確認して「実績の保存内容を確認」を押してください。', true);
    } finally {
      setBusy(false);
    }
  }

  reload.addEventListener('click', () => load(value.dataset.edited === 'true'));
  value.addEventListener('input', () => {
    value.dataset.edited = 'true';
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!saved || busy || elsewhere(saved) || !form.reportValidity()) return;
    const personDays = value.value === '' ? null : value.valueAsNumber;
    if (personDays !== null && !isPersonDays(personDays)) {
      say('延べ人数は0〜999の整数で入力してください。', true);
      return;
    }
    if (personDays === saved.personDays) {
      delete value.dataset.edited;
      say('保存済みの実績と同じ値です。');
      return;
    }
    const guardActual = {
      workDay,
      expectedRevision: saved.revision,
      design: saved.managementNo ? saved.design : getDesign() || null,
      managementNo: saved.managementNo || managementNo,
      personDays,
    };
    setBusy(true);
    say('施工日のガードマン実績を保存中');
    try {
      await request({}, {guardActual});
      const actual = await read();
      if (actual.revision !== guardActual.expectedRevision + 1 ||
          actual.personDays !== personDays ||
          normalize(actual.managementNo) !== normalize(guardActual.managementNo) ||
          actual.design !== guardActual.design) {
        throw Error('保存内容が送信した実績と一致しません。');
      }
      showSaved(actual);
      delete value.dataset.edited;
      say('保存を確認しました。');
    } catch (error) {
      if (error.status === 409) {
        try {
          const current=await read();
          if (elsewhere(current)) {
            showSaved(current);
            say('');
            return;
          }
        } catch { /* Keep the conflict locked until a successful reload. */ }
      }
      say(error.status === 409
        ? '同じ施工日の実績が更新されました。「実績の保存内容を確認」を押し、保存済みの値を確認してください。'
        : '実績の保存結果を確認できません。「実績の保存内容を確認」を押してください。' +
          (error.status && error.message ? ' ' + error.message : ''), true);
      saved = null;
    } finally {
      setBusy(false);
    }
  });

  return load();
}
