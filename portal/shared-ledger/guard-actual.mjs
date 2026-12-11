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

  section.querySelector('#guard-actual-day').textContent = workDay.replace(
    /^(\d{2})(\d{2})(\d{2})$/, '20$1/$2/$3',
  );

  function say(message, failed = false) {
    status.textContent = message;
    status.classList.toggle('notice', failed);
  }

  function setBusy(next) {
    busy = next;
    value.disabled = busy || !saved;
    save.disabled = busy || !saved;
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
      say(keepInput ? '保存済みの値を確認しました。入力欄を見比べてから保存してください。' : '');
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
    if (!saved || busy || !form.reportValidity()) return;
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
          actual.managementNo !== guardActual.managementNo) {
        throw Error('保存内容が送信した実績と一致しません。');
      }
      showSaved(actual);
      delete value.dataset.edited;
      say('保存を確認しました。');
    } catch (error) {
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
