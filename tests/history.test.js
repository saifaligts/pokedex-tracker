const test = require('node:test');
const assert = require('node:assert/strict');
const History = require('../app/src/main/assets/history');
const Dex = require('../app/src/main/assets/model');
const storage = () => {
  const values=new Map();
  return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
};
const entry=(dex_id,region,status)=>({dex_id,name:'Example '+dex_id,region,status,caught:status==='caught'});
const before=[entry(1,'A','seen_only'),entry(2,'B','caught')];
const after=[entry(1,'A','caught'),entry(2,'B','unseen'),entry(3,'A','unknown')];

test('first change preserves prior progress and shows regional gains and removals',()=>{
  const db=storage();
  History.record(db,before,after,'Region repair',Dex,100);
  const [a,b]=History.read(db);
  const all=History.compare(a,b);
  assert.equal(all.previous,1);
  assert.equal(all.current,1);
  assert.deepEqual(all.changes.map(r=>r.status),['caught','unseen','unknown']);
  const region=History.compare(a,b,'A');
  assert.equal(region.previous,0);
  assert.equal(region.current,1);
  assert.equal(region.changes[1].oldStatus,'unrecorded');
  assert.equal(b.time,100);
  assert.equal(b.source,'Region repair');
});

test('repeat imports and metadata edits are ignored, nonadjacent comparisons include undo',()=>{
  const db=storage();
  History.record(db,[],before,'CSV import',Dex);
  History.record(db,before,before.map(r=>({...r,lucky:true})),'JSON import',Dex);
  History.record(db,before,after,'Region repair',Dex);
  History.record(db,after,before,'Undo repair',Dex);
  const points=History.read(db);
  assert.equal(points.length,4);
  assert.deepEqual(History.compare(points[1],points[3]).changes,[]);
  assert.equal(History.compare(points[2],points[3]).changes[2].status,'unrecorded');
});

test('history uses effective statuses, bounds retention and cannot overwrite collection keys',()=>{
  const db=storage();
  db.setItem('dex1','protected');
  db.setItem('dexRepair1','protected');
  let old=[];
  for(let i=0;i<40;i++){
    const next=[entry(1,'A',i%2?'caught':'unseen'),entry(489,'B','caught')];
    History.record(db,old,next,'Manual edit',Dex,i);
    old=next;
  }
  const points=History.read(db);
  assert.equal(points.length,30);
  assert.equal(points[0].time,10);
  assert.equal(points[29].data[1][1],'unseen');
  assert.equal(db.getItem('dex1'),'protected');
  assert.equal(db.getItem('dexRepair1'),'protected');
});
test('quota failure and malformed history do not alter existing history or collection',()=>{
  const db=storage();
  db.setItem('dex1','protected');
  db.setItem('dexHistory1','invalid');
  assert.throws(()=>History.record(db,before,after,'Scan',Dex));
  assert.equal(db.getItem('dexHistory1'),'invalid');
  db.setItem('dexHistory1','[]');
  db.setItem=()=>{throw Error('quota')};
  assert.throws(()=>History.record(db,before,after,'Scan',Dex),/quota/);
  assert.equal(db.getItem('dex1'),'protected');
  assert.equal(db.getItem('dexHistory1'),'[]');
});
