const test = require('node:test');
const assert = require('node:assert/strict');
const Dex = require('../app/src/main/assets/model');
const a = {dex_id:1,name:'Example',region:'A',caught:true};
const b = {dex_id:2,name:'Sample',region:'B',caught:false,seen:true};
const rows = Dex.merge([], {entries:[b,a]});
test('regional files merge without losing registrations',()=>{
  assert.deepEqual(Dex.merge(rows,{entries:[{...a,caught:false}]}),rows);
  assert.deepEqual(Dex.merge([],JSON.parse(JSON.stringify({entries:rows}))),rows);
});
test('filters distinguish seen and uncaught',()=>{
  assert.deepEqual(Dex.select(rows,'B','missing','sam'),[rows[1]]);
  assert.equal(Dex.select(rows,'','seen_only','0002').length,1);
  assert.equal(Dex.select(rows,'','unseen','').length,0);
});
test('invalid input rejected',()=>{
  for(const entries of [[a,a],[null],[],[{...a,caught:'false'}]]) assert.throws(()=>Dex.merge(rows,{entries}));
});
test('two regional imports with 258 synthetic records',()=>{
  const region=(start,end,name)=>({entries:Array.from({length:end-start+1},(_,i)=>({
    dex_id:start+i, name:'Test '+(start+i), region:name, caught:start+i<=481, seen:start+i<=489
  }))});
  const data=Dex.merge(Dex.merge([],region(1,151,'A')),region(387,493,'B'));
  assert.equal(Dex.select(data,'','caught','').length,246);
  assert.equal(Dex.select(data,'B','missing','').length,12);
  assert.equal(Dex.select(data,'B','seen_only','').length,8);
  assert.equal(Dex.select(data,'B','unseen','').length,4);
});
