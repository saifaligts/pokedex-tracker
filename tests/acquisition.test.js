const test = require('node:test');
const assert = require('node:assert/strict');
const Dex = require('../app/src/main/assets/model');
const species = require('../app/src/main/assets/species');
const Releases = require('../app/src/main/assets/releases');
const {guide,missing} = require('../app/src/main/assets/acquisition');

const names = id => guide(species(id)).map(m=>m.name);
const detail = (id,name) => guide(species(id)).find(m=>m.name===name)?.detail;

test('every released ID has a route, unreleased and unknown IDs stay unavailable',()=>{
  for(let id=1;id<=1025;id++) {
    const methods=names(id);
    assert.equal(methods.some(m=>m!=='Regional'),Releases.status(id)==='released',String(id));
    assert.equal(new Set(methods).size,methods.length);
  }
  assert.deepEqual(guide({dex_id:1026}),[]);
  assert.deepEqual(guide({...species(490),evolve_from:'Example'}),[]);
});

test('multiple historical methods, special encounters and regional guidance',()=>{
  assert.deepEqual(names(387),['Wild','Raids','Research']);
  assert.ok(names(447).includes('Eggs'));
  assert.match(detail(115,'Regional'),/Australia/);
  assert.match(detail(512,'Regional'),/Asia-Pacific/);
  assert.match(detail(865,'Evolution'),/Galarian Farfetch/);
  assert.ok(!names(865).includes('Regional'));
  assert.match(detail(235,'Special'),/Snapshot/);
});

test('method selection composes with status, region and search without touching saved data',()=>{
  const saved=Dex.merge([],{entries:[1,2,3,387,490].map(id=>({...species(id),caught:id===3||id===490,seen:id===2}))});
  const before=JSON.stringify(saved);
  const all=Dex.overlay(saved,[1,2,3,4,387,490].map(species));
  const select=(method,include=false,region='',query='')=>missing(
    Dex.select(all,region,'missing',query),method,include).map(item=>item.row.dex_id);
  assert.deepEqual(select(''),[1,2,387,490]);
  assert.deepEqual(select('Wild'),[1,387]);
  assert.deepEqual(select('Wild',true,'Kanto'),[1,4]);
  assert.deepEqual(select('Wild',true,'Kanto','char'),[4]);
  assert.deepEqual(select('Evolution'),[2]);
  assert.deepEqual(select('Raids'),[387]);
  assert.equal(JSON.stringify(saved),before);
});

const {recommendations}=require('../app/src/main/assets/acquisition');
test('evolution priorities use the immediate parent across regions and preserve branching',()=>{
  const saved=Dex.merge([],{entries:[1,2,3,133,134,135,136,196,197].map(id=>({
    ...species(id),caught:[1,133,135].includes(id),seen:true
  }))});
  const before=JSON.stringify(saved);
  const targets=missing(saved,'Evolution',false);
  const plans=recommendations(targets,saved,false);
  assert.deepEqual(plans.map(p=>p.row.dex_id),[2,134,136,196,197,3]);
  assert.match(plans[0].summary,/Bulbasaur registered · 25 candy/);
  const johto=targets.filter(p=>p.row.region==='Johto');
  assert.deepEqual(recommendations(johto,saved,true).map(p=>p.row.dex_id),[196,197]);
  assert.match(plans[3].summary,/Daytime/);
  assert.match(plans[4].summary,/Nighttime/);
  assert.equal(JSON.stringify(saved),before);
});
test('evolution advice respects imported values and unrecorded opt-in',()=>{
  const rows=[species(212),species(490),{...species(2),status:'unknown',standard_candy:0,requirement:'Example'}];
  const saved=[{...species(123),caught:true}];
  assert.equal(missing(rows,'Evolution',false).length,1);
  const targets=missing(rows,'Evolution',true);
  const plans=recommendations(targets,saved,false);
  assert.equal(plans.length,2);
  assert.match(plans[0].summary,/50 candy · Metal Coat/);
  assert.match(plans[1].summary,/0 candy · Example/);
  assert.equal(recommendations(targets,[],true).length,0);
});
