import test from 'node:test';
import assert from 'node:assert/strict';
import {labels} from '../portal/assets/today-fleet.mjs';

test('compact display without assignments', () => {
  assert.deepEqual(labels({vehicles:['lift','lift','crane','dump','mini','mt','at']}),
    ['高所作業車×2','2tユニック','2tダンプ','軽ダンプ','ボンゴMT・AT']);
  assert.deepEqual(labels({vehicles:['lift','lift22','mini','mt','at','silver']}),
    ['高所作業車','22m高所作業車','軽ダンプ','ボンゴMT・AT','ハイゼット銀']);
  assert.deepEqual(labels({vehicles:['at','white']}),['ボンゴAT','ハイゼット白']);
});
test('allow only vehicle codes and fixed status messages', () => {
  assert.deepEqual(labels({state:'missing'}),['配車未登録']);
  assert.deepEqual(labels({state:'pending'}),['配車確認中']);
  assert.deepEqual(labels({state:'off'}),['休み']);
  for(const vehicles of [[],['lift','lift','lift'],['mt','mt'],['unknown'],['__proto__'],[['mt','person']]]) {
    assert.deepEqual(labels({vehicles}),['配車を取得できませんでした']);
  }
});
