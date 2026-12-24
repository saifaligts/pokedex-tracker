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
  // The fixture reports a sighting for unreleased #489. Preserve it only in storage.
  assert.equal(data.filter(r=>r.status==='seen_only').length,8);
  assert.equal(data.filter(r=>r.status==='unseen').length,4);
  assert.equal(Dex.select(data,'B','seen_only','').length,7);
  assert.equal(Dex.select(data,'B','unseen','').length,5);
});

test('absent sighting evidence stays unknown across backup and restore',()=>{
  const input = {...a,caught:false};
  const saved = Dex.merge([], {entries:[input]});
  assert.equal(saved[0].status,'unknown');
  assert.equal(saved[0].seen,null);
  assert.equal(Dex.select(saved,'','unseen','').length,0);
  assert.deepEqual(Dex.merge([],JSON.parse(JSON.stringify({entries:saved}))),saved);
});

test('partial imports preserve sightings, explicit unseen and optional fields',()=>{
  const saved = Dex.merge([], {entries:[
    {...a,caught:false,seen:false}, {...b,standard_candy:25}
  ]});
  const next = Dex.merge(saved, {entries:[{...a,caught:false},{...b,seen:false}]});
  assert.deepEqual(next.map(row=>row.status),['unseen','seen_only']);
  assert.deepEqual(next,saved);
});

const species = require('../app/src/main/assets/species');
test('first scan uses local IDs, skips uncertain and unsupported labels',()=>{
  const observations = ['caught','seen_only','unseen','unknown','conflict'].map((status,i)=>({dex_id:i+1,status}));
  observations.push({dex_id:9999,status:'caught'});
  const review = Dex.scanRows([],observations,species);
  assert.deepEqual(review.map(r=>r.choice),['caught','seen_only','unseen','skip','skip','skip']);
  const saved = Dex.applyScan([],review);
  assert.equal(saved[0].name,'Bulbasaur');
  assert.equal(Dex.select(saved,'Kanto','missing','').length,2);
  assert.equal(species(152).region,'Johto');
  assert.equal(species(1025).region,'Paldea');
  assert.deepEqual(Dex.applyScan(saved,review),saved);
});
test('scan edits retain imported names, catches, sightings and metadata',()=>{
  const current = Dex.merge([], {entries:[{...a,shiny:true},b]});
  const review = Dex.scanRows(current,[{dex_id:1,status:'unseen'},{dex_id:2,status:'unseen'}],species);
  assert.ok(review.every(r=>r.choice==='skip'));
  assert.throws(()=>Dex.applyScan(current,review));
  review[0].choice='unseen';
  review[1].choice='caught';
  const saved = Dex.applyScan(current,review);
  assert.deepEqual(saved[0],current[0]);
  assert.equal(saved[1].status,'caught');
  assert.equal(saved[1].name,b.name);
  assert.deepEqual(current,rows.map((r,i)=>i?r:{...r,shiny:true}));
});

test('catalogue progress distinguishes unsaved IDs from every saved state',()=>{
  const catalogue = Array.from({length:1025},(_,i)=>species(i+1));
  const saved = Dex.merge([], {entries:[{...species(1),caught:true},
    {...species(2),caught:false,seen:true},{...species(3),caught:false,seen:false},
    {...species(4),caught:false}]});
  const groups = Dex.progress(saved,catalogue);
  assert.deepEqual(groups.get('Kanto'),{total:151,caught:1,seen_only:1,unseen:1,unknown:1,unrecorded:147});
  assert.equal(groups.get('').unrecorded,956);
  assert.equal(groups.get('').unseen,66);
  assert.equal(groups.get('Johto').unrecorded,100);
  assert.equal(groups.get('Paldea').total,120);
  assert.equal(saved.length,4);
  assert.equal(catalogue[0].status,undefined);
});
test('custom imported regions retain their IDs without counting twice',()=>{
  const groups = Dex.progress(rows,[species(1),species(2),species(3)]);
  assert.equal(groups.get('').total,3);
  assert.equal(groups.get('Kanto').total,1);
  assert.equal(groups.get('A').caught,1);
  assert.equal(groups.get('B').seen_only,1);
});

const releases = require('../app/src/main/assets/releases');
test('dated release snapshot distinguishes planned debuts and unknown IDs',()=>{
  const catalogue = Array.from({length:1025},(_,i)=>species(i+1));
  const groups = Dex.progress([],catalogue,r=>releases.status(r.dex_id)==='unreleased');
  assert.equal(groups.get('').total,65);
  assert.equal(groups.get('Kanto').total,0);
  assert.equal(groups.get('Sinnoh').total,3);
  assert.equal(groups.get('Paldea').total,42);
  assert.equal(releases.status(746),'unreleased');
  assert.equal(releases.status(771),'released');
  for(const id of [null,0,1.5,1026]) assert.equal(releases.status(id),'unknown');
});
test('release filters preserve progress even if a saved catch contradicts the snapshot',()=>{
  const catalogue = [species(1),species(489),species(493)];
  const saved = Dex.merge([],{entries:[{...species(489),caught:true},{...a,dex_id:1200}]});
  const before = JSON.stringify(saved);
  const stats = status => Dex.progress(saved,catalogue,r=>releases.status(r.dex_id)===status).get('');
  assert.equal(stats('released').total,1);
  assert.equal(stats('released').caught,0);
  assert.equal(stats('unreleased').caught,0);
  assert.equal(stats('unreleased').unseen,2);
  assert.equal(stats('unreleased').unrecorded,0);
  assert.equal(stats('unknown').caught,1);
  assert.equal(JSON.stringify(saved),before);
});

test('single-frame estimates need review and gaps only cover observed regions',()=>{
  const observations=[1,3,7,12].map(dex_id=>({dex_id,status:'caught',review:dex_id===1}));
  const review=Dex.scanRows([],observations,id=>({dex_id:id,name:'Example',region:id===12?'B':'A'}));
  assert.equal(review[0].choice,'skip');
  assert.deepEqual(Dex.scanGaps(review),['#2','#4–6']);
  assert.deepEqual(Dex.applyScan([],review).map(row=>row.dex_id),[3,7,12]);
});

test('widget counts all released species and refreshes after edits and reset',()=>{
  const catalogue=[1,2,3,490].map(dex_id=>({dex_id,region:'Example'}));
  const saved=[...rows,{dex_id:490,caught:true,status:'caught'},{dex_id:1100,caught:true,status:'caught'}];
  assert.deepEqual(Dex.widgetProgress(saved,catalogue),{caught:1,seen:1,total:3});
  assert.deepEqual(Dex.widgetProgress([{...a,status:'caught'}],catalogue),{caught:1,seen:0,total:3});
  assert.deepEqual(Dex.widgetProgress([],catalogue),{caught:0,seen:0,total:3});
});
