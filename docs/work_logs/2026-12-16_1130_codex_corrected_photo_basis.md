# Use corrected instruction quantities for live ledger photo labels

2026-12-16 11:30 JST / Codex / pakchee0529/ippatsu-share-pages / cursor/quantity-baseline-261216

## 変更ファイルと実施内容

portal/shared-ledger/ledger-operations.mjs の写真振分けで指示書の修正後元数を採用。施工変更の移入と純追加は別々に分類する。台帳と日次画面の依存モジュール、オフラインキャッシュ、scripts/apply_saved_ledger_views.py の版を更新。scripts/regenerate_published_ledger_assets.py で現行3日分の参照を生成した。scripts/test_corrected_photo_basis.mjs を追加し、再予定の既存試験も新しい版に合わせた。

## 守った制約と検査

写真登録後の修正と修正後の写真登録を模擬保存・読戻しの両方で確認。初期値、写真、実際の追加、減数、0、径級変更と複数本の写真を検査した。Node 12件、画面版の Python 3件、compileall に合格。再生成した9ファイルは版の参照だけが異なることをバイト比較した。

数量・写真・履歴の書換えは行わず、完了処理の再実行や過去の固定帳票の再生成も行わない。

## 次に必要な作業

本人承認済みの対象について PR 差分を確認して反映し、採用版を照合する。
