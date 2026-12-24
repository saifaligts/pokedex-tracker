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
    {name:'New Year’s 2027',start:'2026-12-29T10:00',end:'2027-01-04T20:00',routes:{
      '1-star raids':[25,39,163], '2 km eggs':[172,173,174,175,236,238,239,240,298,360,406,433,438,440,446,447,458,848],
      'Field research':[63,190,728]
    }}
  ];
  function custom(name,start,end,method,numbers) {
    if (!name.trim() || name.length>80) throw Error('Enter an event name of up to 80 characters.');
    if (![start,end].every(value=>/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value) && Number.isFinite(Date.parse(value))) ||
        Date.parse(start)>=Date.parse(end)) throw Error('Choose a start and a later end time.');
    if (!['Wild','Raids','Eggs','Research','Other'].includes(method)) throw Error('Choose an encounter method.');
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
  function calendar(rows,added,now=Date.now()) {
    const saved=new Map(rows.map(row=>[row.dex_id,row]));
    const events=schedule.concat(added.map((event,index)=>({...event,index})));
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
  return {key,custom,read,update,calendar};
})();
if (typeof module!=='undefined') module.exports=Events;
