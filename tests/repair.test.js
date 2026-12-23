const test = require('node:test');
const assert = require('node:assert/strict');
const Dex = require('../app/src/main/assets/model');
const Backup = require('../app/src/main/assets/backup');
const lookup = id=>({dex_id:id,name:'Test '+id,region:id<10?'A':'B'});
const saved = Dex.merge([],{entries:[1,2,3,10].map(id=>({...lookup(id),caught:true,shiny:true}))});
const baseline = JSON.stringify(saved);
const scan = Dex.scanRows(saved,[1,2,4,10].map((dex_id,i)=>({
  dex_id,status:['unseen','conflict','caught','seen_only'][i]
})),lookup);
const review = scan.map(r=>({...r,choice:r.status==='conflict'?'skip':r.status}));
const plan = Dex.repairPlan(saved,review,'A');

test('merge protects catches while comparison includes suppressed differences and missed IDs',()=>{
  assert.deepEqual(scan.map(r=>r.choice),['skip','skip','caught','skip']);
  const next = Dex.applyScan(saved,scan);
  assert.equal(next.filter(r=>r.caught).length,5);
  const view = Dex.compareScan(saved,scan,'A');
  assert.deepEqual(view.different.map(r=>r.dex_id),[1,2,4]);
  assert.deepEqual(view.missed.map(r=>r.dex_id),[3]);
  assert.equal(JSON.stringify(saved),baseline);
});
test('repair downgrades only verified choices within a single region',()=>{
  assert.equal(plan.lost,1);
  assert.equal(plan.added,1);
  assert.deepEqual(plan.next.map(r=>r.status),['unseen','caught','caught','caught','caught']);
  assert.equal(plan.next[0].shiny,true);
  assert.equal(plan.next[0].seen,false);
  assert.deepEqual(plan.next.at(-1),saved.at(-1));
  assert.throws(()=>Dex.repairPlan(saved,review,''));
  assert.throws(()=>Dex.repairPlan(saved,[...review,review[0]],'A'));
  assert.equal(JSON.stringify(saved),baseline);
});
function storage(failKey) {
  const store = new Map([['dex1',baseline],[Backup.undoKey,'older']]);
  return {
    getItem:k=>store.get(k) ?? null,
    setItem(k,v){ if(k===failKey) throw Error('quota'); store.set(k,v); },
    removeItem:k=>store.delete(k)
  };
}
test('undo after reload removes additions, restores metadata and keeps unrelated later edits',()=>{
  const db=storage();
  Backup.replaceRegion(db,plan,baseline);
  const entries=JSON.parse(db.getItem('dex1'));
  const snapshot=JSON.parse(db.getItem(Backup.undoKey));
  const current=Dex.merge([],{entries});
  current.at(-1).notes='later';
  const reverted=Dex.undoRepair(current,snapshot);
  assert.deepEqual(reverted.slice(0,-1),saved.slice(0,-1));
  assert.equal(reverted.at(-1).notes,'later');
  current[0].shiny=false;
  assert.throws(()=>Dex.undoRepair(current,snapshot),/changed later/);
});
test('quota or stale storage blocks repairs without losing the previous undo copy',()=>{
  for(const key of ['dex1',Backup.undoKey,undefined]){
    const db=storage(key);
    assert.throws(()=>Backup.replaceRegion(db,plan,key?baseline:'[]'));
    assert.equal(db.getItem('dex1'),baseline);
    assert.equal(db.getItem(Backup.undoKey),'older');
  }
});

test('unreleased species stay unseen through scans, compare and region repair',()=>{
  const species = require('../app/src/main/assets/species');
  const current = Dex.merge([],{entries:[{...species(489),caught:true,shiny:true}]});
  const observations = [489,490,493].map((dex_id,i)=>({dex_id,status:['caught','seen_only','conflict'][i]}));
  const estimates = Dex.scanRows(current,observations,species);
  assert.ok(estimates.every(r=>r.status==='unseen' && r.choice==='unseen'));
  assert.equal(Dex.compareScan(current,estimates,'Sinnoh').different.length,2);
  assert.equal(Dex.compareScan(current,[],'Sinnoh').missed[0].status,'unseen');
  const forced = estimates.map(r=>({...r,choice:'caught'}));
  for (const next of [Dex.applyScan(current,forced),Dex.repairPlan(current,forced,'Sinnoh').next]) {
    assert.equal(Dex.select(next,'','caught','').length,0);
    assert.equal(Dex.select(next,'','unseen','').length,3);
    assert.ok(Dex.select(next,'','','').every(r=>!r.seen && !r.caught));
    assert.equal(next[0].caught,true);
    assert.equal(next[0].shiny,true);
    assert.equal(next[1].caught,false);
  }
});
