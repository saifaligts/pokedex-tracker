const test=require('node:test');
const assert=require('node:assert/strict');
const Travel=require('../app/src/main/assets/travel');
const Releases=require('../app/src/main/assets/releases');
const species=require('../app/src/main/assets/species');
const ids=country=>Travel.plan([],'',country).map(item=>item.id);

test('country and continent selections agree and count each released species once',()=>{
  const countries=Travel.countries('');
  assert.equal(new Set(countries).size,countries.length);
  for (const continent of Travel.continents) {
    const all=new Set(Travel.plan([],continent).map(item=>item.id));
    const union=new Set();
    for (const country of Travel.countries(continent)) {
      const matches=ids(country);
      assert.ok(matches.length,country);
      assert.equal(matches.length,new Set(matches).size);
      for (const id of matches) union.add(id);
    }
    assert.deepEqual(union,all);
  }
  for (const item of Travel.plan([])) {
    assert.equal(Releases.status(item.id),'released');
    assert.ok(item.region && (item.methods.length || item.evolution),item.name);
    assert.equal(item.status,'Unrecorded');
  }
});

test('local exclusives and hemisphere forms follow the destination',()=>{
  assert.ok(ids('Australia').includes(115));
  assert.ok(!ids('New Zealand').includes(115));
  assert.ok(ids('New Zealand').includes(369));
  assert.ok(ids('Japan').includes(83));
  assert.ok(!ids('Japan').includes(874));
  assert.ok(ids('United Kingdom').includes(874));
  assert.ok(!ids('Canada').includes(556));
  assert.deepEqual(Travel.plan([],'','Spain').find(r=>r.id===128).forms,
    ['Paldean Blaze','Paldean Aqua','Paldean Combat']);
  assert.deepEqual(Travel.plan([],'Asia','France'),[]);
});

test('regional evolution advice reads saved progress and preserves unknown registrations',()=>{
  const rows=[{...species(511),caught:true},{...species(512),caught:false,seen:true}];
  const before=JSON.stringify(rows);
  const plan=Travel.plan(rows,'Asia','Japan');
  assert.equal(plan.find(r=>r.id===511).status,'Caught');
  const target=plan.find(r=>r.id===512);
  assert.equal(target.status,'Missing');
  assert.match(target.evolution,/Pansage \(registered\).*50 candy.*Unova Stone/);
  assert.equal(plan.find(r=>r.id===671).status,'Unrecorded');
  assert.match(plan.find(r=>r.id===671).evolution,/20 buddy hearts/);
  assert.equal(JSON.stringify(rows),before);
});
