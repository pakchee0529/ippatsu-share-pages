import test from "node:test";
import assert from "node:assert/strict";
import {screenURL} from "../portal/assistant/workspace.mjs";
import {creditText} from "../portal/assistant/credit-meter.mjs";
import {readFileSync} from "node:fs";
const site=new URL("https://example.org/app/");
test("only supported portal screens open inside chat",()=>{
  for(const p of ["portal/calendar/","portal/archive/?design=0077","share/261214/instructions/?management_no=50111111","portal/cases/detail/?id=demo","portal/sandbox/bank-code-lookup/"]){
    assert.equal(screenURL(site+p,site),site+p);
  }
  for(const p of ["https://example.org/other/portal/calendar/","https://bad.test/app/portal/calendar/","javascript:alert(1)",site+"portal/sandbox/tool.html",site+"portal/assistant/"])assert.equal(screenURL(p,site),null);
});
test("a dated grant verification overrides lower cost estimates within its own window only",()=>{
  const now=Date.parse("2027-01-03T12:00Z");
  const period={start:"2026-12-13T00:00:00Z",next:"2027-01-13T00:00:00Z",budget:100};
  const grant={...period,remaining:33.95,asOf:now-3000};
  const r={...period,grant,checked:now,used:0.08018,available:true};
  const current=creditText(r,now);
  assert.match(current.label,/API 66.1%/);
  assert.match(current.asOf,/明細/);
  assert.match(current.total,/33.95/);
  assert.match(current.detail,/0.08/);
  for(const g of [{...grant,start:""},{...grant,asOf:now+120000},{...grant,remaining:-1}])assert.match(creditText({...r,grant:g},now).label,/未満/);
  assert.match(creditText({...r,used:75},now).label,/75%/);
  assert.match(creditText(r,Date.parse(period.next)).label,/未集計/);
});
test("chat header, icon, welcome and replies use the forest guide",()=>{
  for(const f of ["chat.mjs","index.html"]){
    const content=readFileSync(new URL("../portal/assistant/"+f,import.meta.url),"utf8");
    assert.ok(!content.includes('ippatsu.webp'));
    assert.ok(content.includes('../assets/forest/guide.webp'));
  }
});
