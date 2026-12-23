const Dex = {
  merge(current, input) {
    if (!Array.isArray(input?.entries) || !input.entries.length) throw Error('Choose a nonempty Pokédex JSON file.');
    const map = new Map(current.map(r => [r.dex_id, r]));
    const seen = new Set();
    for (const row of input.entries) {
      const id = row?.dex_id;
      if (!Number.isInteger(id) || id < 1 || seen.has(id) ||
          typeof row.caught !== 'boolean' || ![row.name,row.region].every(v => typeof v === 'string' && v.trim()))
        throw Error('Invalid or duplicate entry. No changes saved.');
      seen.add(id);
      const old = map.get(id);
      if (old && (old.name !== row.name || old.region !== row.region)) throw Error('Conflicting ID ' + id);
      const caught = row.caught || !!old?.caught;
      const visible = caught || old?.seen || row.seen === true || row.status === 'seen_only';
      const status = caught ? 'caught' : visible ? 'seen_only' :
        row.seen === false || row.status === 'unseen' || old?.status === 'unseen' ? 'unseen' : 'unknown';
      map.set(id,{...old,...row, caught, seen:status==='unknown'?null:!!visible,status});
    }
    return [...map.values()].sort((a,b)=>a.dex_id-b.dex_id);
  },
  select(rows, region, filter, query) {
    return rows.filter(r => (!region || r.region===region) &&
      (!filter || (filter==='missing' ? !r.caught : r.status===filter)) &&
      (r.name.toLowerCase().includes(query.toLowerCase()) || String(r.dex_id).padStart(4,'0').includes(query)));
  }
};
if(typeof module !== 'undefined') module.exports = Dex;
