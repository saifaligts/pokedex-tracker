// History is optional. It never replaces the collection or the repair undo copy.
const ProgressHistory = (() => {
  const key = 'dexHistory1';
  const statuses = ['unknown','caught','seen_only','unseen'];
  function capture(rows, dex) {
    return rows.map(row=>{
      const {dex_id,status,region,name} = dex.effective(row);
      return [dex_id,status,region,name];
    });
  }
  function read(storage) {
    const result = JSON.parse(storage.getItem(key) ?? '[]');
    if (!Array.isArray(result) || result.some(s=>!s || !Number.isFinite(s.time) ||
        typeof s.source !== 'string' || !Array.isArray(s.data) || s.data.some(r=>
          !Array.isArray(r) || !Number.isSafeInteger(r[0]) || !statuses.includes(r[1]) ||
          typeof r[2] !== 'string' || typeof r[3] !== 'string')))
      throw Error('Invalid progress history.');
    return result;
  }
  function record(storage, before, after, source, dex, time=Date.now()) {
    const initial = capture(before,dex), data = capture(after,dex);
    if (JSON.stringify(initial) === JSON.stringify(data)) return;
    const points = read(storage);
    if (!points.length || JSON.stringify(points[points.length-1].data) !== JSON.stringify(initial))
      points.push({time,source:'Starting point',data:initial});
    points.push({time,source,data});
    const recent = points.slice(-30);
    let text = JSON.stringify(recent);
    while (recent.length > 2 && text.length > 512*1024) {
      recent.shift();
      text = JSON.stringify(recent);
    }
    if (text.length > 512*1024) throw Error('History is too large.');
    storage.setItem(key,text);
  }
  function compare(from,to,region='') {
    function index(point) {
      return new Map(point.data.filter(r=>!region || r[2]===region).map(r=>[r[0],r]));
    }
    const a=index(from), b=index(to);
    const changes=[];
    let previous=0, current=0;
    for (const id of new Set([...a.keys(),...b.keys()])) {
      const before=a.get(id), after=b.get(id);
      const oldStatus=before?.[1] || 'unrecorded', status=after?.[1] || 'unrecorded';
      if (oldStatus==='caught') previous++;
      if (status==='caught') current++;
      if (oldStatus!==status) changes.push({id,name:(after||before)[3],region:(after||before)[2],oldStatus,status});
    }
    return {previous,current,changes:changes.sort((x,y)=>x.id-y.id)};
  }
  return {key,read,record,compare};
})();
if (typeof module !== 'undefined') module.exports = ProgressHistory;
