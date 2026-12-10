import assert from 'node:assert/strict';
import {test} from 'node:test';
import {addition,pairedRows} from '../portal/sandbox/child-add.mjs';

test('a written pair stays together across input forms',()=>{
  for(const input of [
    '架空甲14～15 51400001',
    '架空甲14〜15（管理番号：５１４００００１）',
    '管理番号は51400001、径間名は架空甲14～15を追加して',
    '架空甲14～15と管理番号51400001を入れて',
  ]){
    const pair=addition(input,true).pairs[0];
    assert.equal(pair.number,'51400001');
    assert.equal(pair.name,'架空甲14～15');
  }
  assert.equal(addition('架空甲14～15 51400001\n51400002 架空乙6～7',true).pairs.length,2);
  assert.deepEqual(addition('架空甲14～15 51400001\n51400002',true),{incompletePairs:true});
  assert.deepEqual(addition('架空甲14～15',true),{identifiers:['架空甲14～15']});
  assert.deepEqual(addition('51400001',true),{managementNumbers:['51400001']});
});

test('assign numbers by identity and hold mismatched or ambiguous cases',()=>{
  const found={
    source:'db-management-number',
    rows:[{name:'架空別8～9',management_no:'51400004'},{name:'架空甲 14～15',management_no:'51400001'}],
    held:[{number:'51400002',message:'DBにこの管理番号の案件がありません。'},
      {number:'51400003',message:'同じ管理番号が2件あります。'}],
  };
  const pairs=[
    {name:'架空甲14~15',number:'51400001'},
    {name:'架空乙6~7',number:'51400002'},
    {name:'架空丙2~3',number:'51400003'},
    {name:'架空丁8~9',number:'51400004'},
  ];
  const result=pairedRows([...pairs,pairs[0]],found);
  assert.deepEqual(result.rows.map(r=>r.management_no),['51400001','51400002']);
  assert.match(result.rows[1].review,/DB未照合/);
  assert.deepEqual(result.held.map(r=>r.number),['51400003','51400004']);
  assert.match(result.held[1].message,/架空別8～9/);
  assert.equal(result.duplicates.length,1);
  const conflicting=pairedRows([pairs[0],{...pairs[0],name:'架空乙6~7'}],found);
  assert.equal(conflicting.rows.length,0);
  assert.equal(conflicting.held.length,2);
});
