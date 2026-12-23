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
