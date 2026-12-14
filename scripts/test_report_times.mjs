// Run with node scripts/test_report_times.mjs. No network or business data.
import assert from 'node:assert/strict';
import {timeFor} from '../portal/shared-ledger/report-times.mjs';

const date='301102';
const entry={cs:'00001234',binding:'a'.repeat(64)};
const row={...entry,date,status:'confirmed',start:'09:00',end:'10:30'};
const show=(...entries)=>timeFor({version:1,entries},date,entry);
assert.equal(show(),'');
assert.equal(show(row),'確定 09:00〜10:30');
assert.equal(show({...row,status:'planned'}),'予定 09:00〜10:30');
assert.equal(show({...row,date:'301101'},row),'確定 09:00〜10:30');
assert.equal(show(row,row),'');
assert.equal(show(row,{...row,binding:'b'.repeat(64)}),'');
assert.equal(timeFor({version:2,entries:[row]},date,entry),'');
assert.equal(timeFor({version:1,entries:[row]},date,{cs:entry.cs}),'');
for(const invalid of [
  {binding:null},{binding:'b'.repeat(64)},{date:'301101'},{cs:1234},{cs:'00001235'},
  {status:'actual'},{status:'pending'},{start:'9:00'},{start:'00:61'},{start:null},
  {start:'10:30'},{end:'08:30'},{end:'24:00'},{end:'10:30 am'}
]) assert.equal(show({...row,...invalid}),'');
console.log('Field times: confirmed, planned, missing, duplicate, changed identity and invalid values OK');
