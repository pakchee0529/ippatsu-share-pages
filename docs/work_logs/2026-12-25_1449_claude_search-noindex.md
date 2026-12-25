# 作業ログ: 検索エンジンに載せない設定（noindex）

| 項目 | 値 |
|------|----|
| 日時 | 2026-12-25 |
| 担当 | Claude Code（本人の依頼） |
| repo | ippatsu-share-pages |
| branch | claude/noindex-261225 |

## 変更ファイル
- `scripts/search_noindex.py`、`scripts/test_search_noindex.py`（新規）
- `scripts/generate_portal.py`、`scripts/apply_saved_ledger_views.py`
- `portal/` と `share/` の HTML 439ページ

## 実施内容
- `<meta name="robots" content="noindex">` を、文字コードの指定の直後に1つだけ足した。ほかのバイトは同じ。
- ページを書き出す所で同じ部品を通すので、次の公開でも残る。

## 守った制約
- SHA-256やバイトの一致で照合しているファイルは変えていない。保存済みの帳票68、`map.html` 3、`view.html` 31、`portal/archive/index.html`、`portal/photo-ledger/index.html`。
- このため、この104ページには noindex が入っていない。
