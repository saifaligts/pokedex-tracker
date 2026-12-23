const test = require('node:test');
const assert = require('node:assert/strict');
const Dex = require('../app/src/main/assets/model');
const Backup = require('../app/src/main/assets/backup');
const row = {dex_id:1,name:'Éxample, "A"',region:'Test',caught:false};
const saved = Dex.merge([], {entries:[
  {...row, shiny:null, requirement:'two\r\nlines',standard_candy:0,custom:{a:[true,null]}},
  {...row,dex_id:2,name:"'Sample",caught:true,lucky:true,standard_candy:'25'},
  {...row,dex_id:3,name:'=SUM(1,2)',seen:true,xxl:false,requirement:''},
  {...row,dex_id:4,name:'@Sample',seen:false}
]});

for (const format of ['json','csv']) test(format+' restores every field and reimport is idempotent',()=>{
  const text=Backup.encode(saved,format);
  if (format==='csv') assert.ok(text.includes("'=SUM"));
  const result=Backup.preview([],text,Dex);
  assert.equal(result.added,4);
  assert.deepEqual(result.next,saved);
  assert.equal(Backup.preview(saved,text,Dex).unchanged,4);
});

test('regional CSV accepts BOM, zero padded IDs, blank sightings and mixed booleans',()=>{
  const data='\uFEFFregion,name,dex_id,caught,seen\r\nTest,Sample,001,False,\r\nTest,B,2,0,1\r\nTest,C,3,True,';
  assert.deepEqual(Backup.preview([],data,Dex).next.map(r=>r.status),['unknown','seen_only','caught']);
});

test('partial restores fill gaps without resetting variants, sightings or unrelated entries',()=>{
  const rows=[{...saved[1],caught:false,lucky:false},{...saved[2],seen:false,status:'unseen',shiny:true,xxl:true}];
  const plan=Backup.preview(saved,JSON.stringify({entries:rows}),Dex);
  assert.deepEqual([plan.added,plan.updated,plan.unchanged],[0,1,1]);
  assert.deepEqual(plan.next[1],saved[1]);
  assert.deepEqual(plan.next[2],{...saved[2],shiny:true,xxl:true});
  assert.equal(plan.next.length,4);
  assert.equal(saved[2].xxl,false);
});

test('invalid restores reject the entire file',()=>{
  const before=JSON.stringify(saved);
  const head='dex_id,name,region,caught\n5,E,T,true\n';
  for(const text of ['{','',head+'5,E,T,true',head+'6,A,T',head+'6,"A,T,true',
    head+'6,A,T,maybe',head+'1,Conflict,T,true',head+'6,A"X,T,true',
    'dex_id,name,region,caught,name\n5,A,T,true,B',head+'1e2,A,T,true']) {
    assert.throws(()=>Backup.preview(saved,text,Dex));
  }
  assert.equal(JSON.stringify(saved),before);
});

test('storage quota failure and concurrent updates leave prior storage intact',()=>{
  const store={getItem:()=> '[]',setItem(){throw Error('quota')}};
  assert.throws(()=>Backup.commit(store,saved,'[]'),/Storage/);
  assert.throws(()=>Backup.commit(store,saved,null),/changed/);
  assert.equal(store.getItem(),'[]');
});

test('files above the old Android cap round trip and oversized exports are blocked',()=>{
  const rows=[{...saved[0],notes:'é'.repeat(2100000)}];
  for (const format of ['json','csv']) {
    const text=Backup.encode(rows,format);
    assert.ok(Buffer.byteLength(text)>4000000);
    assert.deepEqual(Backup.preview([],text,Dex).next,rows);
  }
  assert.throws(()=>Backup.encode([{...rows[0],notes:'x'.repeat(16*1024*1024)}],'json'),/16 MiB/);
});

test('an imported unreleased catch is unseen in the tracker but survives both backups',()=>{
  const original = Dex.merge([],{entries:[{...row,dex_id:489,caught:true,shiny:true}]});
  for (const format of ['json','csv']) {
    const restored = Backup.preview([],Backup.encode(original,format),Dex).next;
    assert.deepEqual(restored,original);
    assert.equal(Dex.select(restored,'','unseen','')[0].status,'unseen');
    assert.equal(Dex.select(restored,'','caught','').length,0);
  }
});

test('clear checks for newer collection data and removes only tracker records',()=>{
  const history=require('../app/src/main/assets/history');
  const values=new Map([['dex1','saved'],[history.key,'history'],[Backup.undoKey,'undo'],['other','keep']]);
  const storage={getItem:k=>values.get(k)??null,removeItem:k=>values.delete(k)};
  assert.throws(()=>Backup.clearData(storage,'stale',history.key),/changed/);
  assert.equal(values.size,4);
  Backup.clearData(storage,'saved',history.key);
  assert.deepEqual([...values],[['other','keep']]);
  Backup.clearData(storage,null,history.key);
});
