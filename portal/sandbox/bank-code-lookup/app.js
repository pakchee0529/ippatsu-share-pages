"use strict";

const byId = id => document.getElementById(id);
const bankInput = byId("bank");
const branchInput = byId("branch");
const bankStatus = byId("bank-status");
const branchStatus = byId("branch-status");
const bankOptions = byId("bank-options");
const branchOptions = byId("branch-options");
const result = byId("result");
const postal = byId("postal");
const branchSection = byId("branch-section");
let bank = null;
let branch = null;

function normalize(text) {
  return text.normalize("NFKC").toLowerCase()
    .replace(/[ァ-ヶ]/g, letter => String.fromCharCode(letter.charCodeAt(0) - 0x60))
    .replace(/[ぁぃぅぇぉゃゅょっゎ]/g, letter => "あいうえおやゆよつわ"["ぁぃぅぇぉゃゅょっゎ".indexOf(letter)])
    .replace(/條/g, "条").replace(/\s/g, "");
}

function search(records, text, suffix) {
  const query = normalize(text);
  if (!query) return [];
  const shortQuery = query.replace(suffix, "");
  const matches = records.filter(([code, name, kana]) =>
    /^\d+$/.test(query) ? code.startsWith(query) :
    normalize(name).includes(query) || normalize(kana).includes(query) ||
    (shortQuery && shortQuery !== query &&
      (normalize(name).includes(shortQuery) || normalize(kana).includes(shortQuery))));
  return matches.sort(([a], [b]) => Number(b === query) - Number(a === query) || a.localeCompare(b));
}

function showOptions({records, input, list, status, suffix, choice, choose, label}) {
  list.replaceChildren();
  const matches = choice ? [choice] : search(records, input.value, suffix);
  const nameCounts = new Map();
  for (const [, name] of records) {
    const key = normalize(name);
    nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
  }
  if (choice) status.textContent = choice[1] + "を選択中";
  else if (!normalize(input.value)) status.textContent = label + "の名称・よみ・コードを入力してください。";
  else if (!matches.length) status.textContent = "該当する" + label + "がありません。";
  else if (matches.length > 12) status.textContent = matches.length + "件のうち先頭12件を表示。入力を追加して絞り込んでください。";
  else status.textContent = matches.length + "件の候補があります。";
  for (const row of matches.slice(0, 12)) {
    const [code, name] = row;
    const button = document.createElement("button");
    const title = document.createElement("span");
    const number = document.createElement("strong");
    const item = document.createElement("li");
    title.textContent = name + (nameCounts.get(normalize(name)) > 1 ? "（同名あり）" : "");
    number.textContent = code;
    button.type = "button";
    button.append(title, number);
    button.setAttribute("aria-pressed", String(row === choice));
    button.addEventListener("click", () => choose(row));
    item.append(button);
    list.append(item);
  }
}

function clearResult() {
  result.hidden = true;
  for (const id of ["bank-code", "bank-name", "branch-code", "branch-name"]) {
    byId(id).textContent = "";
  }
}

function renderBanks() {
  showOptions({records: window.BANK_MASTER, input: bankInput, list: bankOptions,
    status: bankStatus, choice: bank, suffix: /(?:銀行|ぎんこう)$/, label: "金融機関", choose: selectBank});
}

function renderBranches() {
  showOptions({records: bank[3], input: branchInput, list: branchOptions,
    status: branchStatus, choice: branch, suffix: /(?:支店|してん)$/, label: "支店", choose: selectBranch});
}

function resetBranch() {
  branch = null;
  branchInput.value = "";
  branchInput.disabled = true;
  branchOptions.replaceChildren();
  branchStatus.textContent = "金融機関を選ぶと検索できます。";
  clearResult();
}

function selectBank(row) {
  bank = row;
  bankInput.value = bank[1];
  renderBanks();
  resetBranch();
  const isPostal = bank[0] === "9900";
  postal.hidden = !isPostal;
  branchSection.hidden = isPostal;
  if (isPostal) {
    postal.focus();
    return;
  }
  branchInput.disabled = false;
  renderBranches();
  branchInput.focus();
}

function selectBranch(row) {
  branch = row;
  branchInput.value = branch[1];
  renderBranches();
  byId("bank-name").textContent = bank[1];
  byId("bank-code").textContent = bank[0];
  byId("branch-name").textContent = branch[1];
  byId("branch-code").textContent = branch[0];
  result.hidden = false;
  result.focus();
}

bankInput.value = "";
resetBranch();
if (!Array.isArray(window.BANK_MASTER)) {
  bankStatus.textContent = "金融機関データを読み込めませんでした。ページを再読み込みしてください。";
} else {
  bankInput.disabled = false;
  renderBanks();
  bankInput.addEventListener("input", () => {
    bank = null;
    postal.hidden = true;
    branchSection.hidden = false;
    resetBranch();
    renderBanks();
  });
  branchInput.addEventListener("input", () => {
    branch = null;
    clearResult();
    renderBranches();
  });
}
