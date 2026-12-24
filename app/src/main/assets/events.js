// Selected local-time encounters from the official announcements linked in README.
const Events = (() => {
  const lookup = typeof module !== 'undefined' ? require('./species') : species;
  const releases = typeof module !== 'undefined' ? require('./releases') : Releases;
  const key='dexEvents1';
  const schedule=[
    {name:'Winter Holiday',start:'2026-12-22T10:00',end:'2026-12-28T20:00',routes:{
      Wild:[225,582,615,114,194], '1-star raids':[702,831,837],
      '3-star raids':[185,465,737,980], 'Field research':[220,225,974]
    }},
    {name:'Chingling Hatch Day',start:'2026-12-26T11:00',end:'2026-12-26T17:00',routes:{'2 km eggs':[433]}},
    {name:'New Year’s 2027',replacesStandardEggs:true,start:'2026-12-29T10:00',end:'2027-01-04T20:00',routes:{
      '1-star raids':[25,39,163], '2 km eggs':[172,173,174,175,236,238,239,240,298,360,406,433,438,440,446,447,458,848],
      'Field research':[63,190,728]
    }}
  ];
  // Seasonal windows in device local time. Event raids come from schedule above.
  const rotations=[
    {name:'Shadow rotation',start:'2026-12-02T06:00',end:'2027-01-05T20:00',routes:{
      'Shadow 1-star raids':[147,331,686], 'Shadow 3-star raids':[95,131,234],
    }},
    // Weekend availability within the seasonal Shadow rotation.
    {name:'Shadow weekend',start:'2026-12-26T06:00',end:'2026-12-27T22:00',routes:{'Shadow 5-star raids':[483]}},
    {name:'Shadow weekend',start:'2027-01-02T06:00',end:'2027-01-03T22:00',routes:{'Shadow 5-star raids':[483]}},
    {name:'Weekly rotation',start:'2026-12-23T06:00',end:'2026-12-29T22:00',routes:{
      '5-star raids':[249], 'Mega raids':[362]
    }},
    {name:'Weekly rotation',start:'2026-12-30T06:00',end:'2027-01-05T22:00',routes:{
      '5-star raids':[641,642,645], 'Mega raids':[870]
    },forms:{641:'Therian',642:'Therian',645:'Therian'}}
  ];
  const raidMethods=['Raids','1-star raids','3-star raids','5-star raids','Mega raids',
    'Shadow 1-star raids','Shadow 3-star raids','Shadow 5-star raids'];
  const eggMethods=['Eggs',...[1,2,5,7,10,12].map(km=>km+' km eggs')];
  const eggEnd='2027-03-01T10:00';
  const seasonalEggs=[
    {name:'Daily Adventure',routes:{'1 km eggs':[1,4,7,152,155,158,252,255,258,387,390,393,
      495,498,501,650,653,656,722,725,728,810,813,816,906,909,912]}},
    {name:'PokéStops and Gyms',standard:true,routes:{
      '2 km eggs':[239,240,298,835,333,37,636],
      '5 km eggs':[876,872,446,955,108,636],
      '10 km eggs':[935,957,679,147,704,636]
    }},
    {name:'Adventure Sync · 25 km weekly',routes:{'5 km eggs':[433,440,302,236,942]}},
    {name:'Adventure Sync · 50 km weekly',routes:{'10 km eggs':[443,848,621,780,996]}},
    {name:'Friend gifts',routes:{'7 km eggs':[52,263,554,618,222,74,50]},
      forms:{52:'Galarian',263:'Galarian',554:'Galarian',618:'Galarian',222:'Galarian',74:'Alolan',50:'Alolan'}},
    {name:'Mateo · Route gifts',routes:{'7 km eggs':[222,79,215,58,550]},
      forms:{222:'Galarian',79:'Galarian',215:'Hisuian',58:'Hisuian',550:'White-striped'}},
    {name:'Team GO Rocket Leaders',routes:{'12 km eggs':[551,629,944,674,757,965]}}
  ].map(pool=>({...pool,seasonal:true,start:'2026-12-01T10:00',end:eggEnd}));

  function eggs(rows,added,now=Date.now()) {
    const events=calendar(rows,added,now,schedule.concat(seasonalEggs));
    const replaced=new Set(events.filter(event=>event.replacesStandardEggs && event.phase==='Active')
      .flatMap(event=>Object.keys(event.routes)));
    const pools=[];
    for (const event of events) {
      if (event.phase==='Ended') continue;
      for (const method of Object.keys(event.routes)) {
        if (!eggMethods.includes(method) || (event.standard && replaced.has(method))) continue;
        const targets=event.targets.filter(target=>target.methods.includes(method)).map(target=>({
          ...target,form:event.forms?.[target.id]
        }));
        const source=event.index!==undefined ? 'Local' : event.seasonal ? event.name : 'Event';
        pools.push({method,source,name:event.name,phase:event.phase,start:event.start,end:event.end,targets});
      }
    }
    return pools.sort((a,b)=>Number(a.source!=='Event')-Number(b.source!=='Event') ||
      (parseInt(a.method,10) || 0)-(parseInt(b.method,10) || 0));
  }

  function custom(name,start,end,method,numbers) {
    if (!name.trim() || name.length>80) throw Error('Enter an event name of up to 80 characters.');
    if (![start,end].every(value=>/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value) && Number.isFinite(Date.parse(value))) ||
        Date.parse(start)>=Date.parse(end)) throw Error('Choose a start and a later end time.');
    if (!['Wild',...raidMethods,...eggMethods,'Research','Other'].includes(method)) throw Error('Choose an encounter method.');
    if (!/^\d+(?:(?:\s*,\s*|\s+)\d+)*$/.test(numbers.trim()))
      throw Error('Separate Pokédex numbers with commas or spaces.');
    const ids=[...new Set(numbers.trim().split(/[,\s]+/).map(Number))];
    if (!ids.length || ids.some(id=>!lookup(id))) throw Error('Enter Pokédex numbers from 1 to 1025.');
    return {name:name.trim(),start,end,routes:{[method]:ids}};
  }
  function read(storage) {
    const data=JSON.parse(storage.getItem(key) ?? '[]');
    return data.map(event=>{
      const [method,ids]=Object.entries(event.routes)[0];
      return custom(event.name,event.start,event.end,method,ids.join(','));
    });
  }
  function update(storage,previous,next) {
    if (JSON.stringify(read(storage))!==JSON.stringify(previous)) throw Error('Events changed. Reopen Events and try again.');
    storage.setItem(key,JSON.stringify(next));
  }
  function calendar(rows,added,now=Date.now(),bundled=schedule) {
    const saved=new Map(rows.map(row=>[row.dex_id,row]));
    const events=bundled.concat(added.map((event,index)=>({...event,index})));
    return events.map(event=>{
      const start=Date.parse(event.start), end=Date.parse(event.end);
      const phase=now<start ? 'Upcoming' : now<end ? 'Active' : 'Ended';
      const byId=new Map();
      for (const [method,ids] of Object.entries(event.routes)) {
        for (const id of ids) {
          if (releases.status(id)!=='released') continue;
          const row=saved.get(id);
          const status=!row ? 'Unrecorded' : row.caught ? 'Caught' : 'Missing';
          if (!byId.has(id)) byId.set(id,{id,name:lookup(id).name,status,methods:[]});
          byId.get(id).methods.push(method);
        }
      }
      return {...event,phase,targets:[...byId.values()]};
    }).sort((a,b)=>a.start.localeCompare(b.start));
  }
  function raids(rows,added,now=Date.now()) {
    const bosses=[];
    for (const event of calendar(rows,added,now,schedule.concat(rotations))) {
      if (event.phase==='Ended') continue;
      for (const target of event.targets) {
        for (const tier of target.methods) {
          if (!raidMethods.includes(tier)) continue;
          const prefix=tier.startsWith('Shadow') ? 'Shadow ' : tier==='Mega raids' ? 'Mega ' : '';
          const form=event.forms?.[target.id];
          bosses.push({
            id:target.id, name:prefix+target.name+(form ? ' ('+form+')' : ''),
            status:target.status, tier, phase:event.phase, start:event.start, end:event.end,
            source:event.index===undefined ? event.name : 'Local · '+event.name
          });
        }
      }
    }
    return bosses.sort((a,b)=>a.phase.localeCompare(b.phase) ||
      (a.phase==='Active' ? a.end.localeCompare(b.end) : a.start.localeCompare(b.start)) ||
      a.tier.localeCompare(b.tier));
  }
  const raidEnd=rotations.reduce((last,event)=>event.end>last ? event.end : last,'');
  return {key,custom,read,update,calendar,raids,raidMethods,raidEnd,eggs,eggMethods,eggEnd};
})();
if (typeof module!=='undefined') module.exports=Events;
