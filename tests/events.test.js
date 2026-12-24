const test=require('node:test');
const assert=require('node:assert/strict');
const Events=require('../app/src/main/assets/events');
const start='2027-01-01T10:00', end='2027-01-02T18:00';
const example=Events.custom('Example',start,end,'Raids','1, 2, 3, 3, 490');

test('uses local start inclusive and end exclusive across a year boundary',()=>{
  const phase=time=>Events.calendar([], [example],Date.parse(time)).find(event=>event.index===0).phase;
  assert.equal(phase('2026-12-31T23:59'),'Upcoming');
  assert.equal(phase(start),'Active');
  assert.equal(phase(end),'Ended');
});

test('matches saved registrations, keeps unrecorded separate and deduplicates methods',()=>{
  const rows=[{dex_id:1,caught:true},{dex_id:2,caught:false}];
  const event={...example,routes:{...example.routes,Wild:[2]}};
  const plan=Events.calendar(rows,[event]).find(item=>item.index===0);
  assert.deepEqual(plan.targets.map(item=>item.status),['Caught','Missing','Unrecorded']);
  assert.deepEqual(plan.targets[1].methods,['Raids','Wild']);
  rows[1].caught=true;
  assert.equal(Events.calendar(rows,[event]).find(item=>item.index===0).targets[1].status,'Caught');
});

test('invalid local event inputs are rejected',()=>{
  for (const numbers of ['0','1026','1.5','invalid','']) {
    assert.throws(()=>Events.custom('Test',start,end,'Eggs',numbers));
  }
  assert.throws(()=>Events.custom('Test',end,start,'Wild','1'));
  assert.throws(()=>Events.custom('Test',start,start,'Wild','1'));
});

test('events persist independently and clear with tracker data',()=>{
  const data=new Map([['dex1','[]']]);
  const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  Events.update(storage,[],[example]);
  assert.deepEqual(Events.read(storage),[example]);
  assert.throws(()=>Events.update(storage,[],[]),/changed/);
  assert.equal(data.get('dex1'),'[]');
  require('../app/src/main/assets/backup').clearData(storage,'[]','history',Events.key);
  assert.deepEqual(Events.read(storage),[]);
});

test('local raid windows use device time, preserve legacy tiers and exclude other encounters',()=>{
  const raids=Events.custom('Example',start,end,'Raids','1,2,3,490');
  const eggs=Events.custom('Egg sample',start,end,'Eggs','4');
  const rows=[{dex_id:1,caught:true},{dex_id:2,caught:false}];
  const local=time=>Events.raids(rows,[raids,eggs],Date.parse(time)).filter(b=>b.source.startsWith('Local'));
  assert.equal(local('2026-12-31T23:59')[0].phase,'Upcoming');
  assert.deepEqual(local(start).map(b=>[b.phase,b.status]),[
    ['Active','Caught'],['Active','Missing'],['Active','Unrecorded']
  ]);
  assert.deepEqual(local(end),[]);
});

test('saved tiered rotations survive reloading and work after the bundled schedule ends',()=>{
  const added=Events.custom('Example','2030-01-02T10:00','2030-01-04T10:00','Mega raids','3');
  const read=Events.read({getItem:()=>JSON.stringify([added])});
  const now=Date.parse('2030-01-02T10:00');
  assert.deepEqual(Events.raids([],[],now),[]);
  const [boss]=Events.raids([],read,now);
  assert.equal(boss.tier,'Mega raids');
  assert.equal(boss.phase,'Active');
  assert.equal(boss.status,'Unrecorded');
  assert.match(boss.name,/^Mega /);
});

test('bundled raid windows expire and keep weekend encounters separate',()=>{
  const day=time=>Events.raids([],[],Date.parse(time)).filter(b=>b.phase==='Active');
  assert.ok(day('2026-12-24T12:00').some(b=>b.tier==='5-star raids'));
  assert.ok(!day('2026-12-24T12:00').some(b=>b.tier==='Shadow 5-star raids'));
  assert.ok(day('2026-12-26T12:00').some(b=>b.tier==='Shadow 5-star raids'));
  assert.deepEqual(Events.raids([],[],Date.parse(Events.raidEnd)),[]);
});
