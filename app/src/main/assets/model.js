const Dex = {
  merge(current, input) {
    if (!Array.isArray(input?.entries) || !input.entries.length) throw Error('Choose a nonempty Pokédex JSON or CSV file.');
    const map = new Map(current.map(r => [r.dex_id, r]));
    const seen = new Set();
    for (const row of input.entries) {
      const id = row?.dex_id;
      if (!Number.isSafeInteger(id) || id < 1 || seen.has(id) ||
          typeof row.caught !== 'boolean' || ![row.name,row.region].every(v => typeof v === 'string' && v.trim()))
        throw Error('Invalid or duplicate entry. No changes saved.');
      if (row.seen != null && typeof row.seen !== 'boolean')
        throw Error('Invalid sighting for ID '+id);
      seen.add(id);
      const old = map.get(id);
      if (old && (old.name !== row.name || old.region !== row.region)) throw Error('Conflicting ID ' + id);
      const caught = row.caught || !!old?.caught;
      const visible = caught || old?.seen || row.seen === true || row.status === 'seen_only';
      const status = caught ? 'caught' : visible ? 'seen_only' :
        row.seen === false || row.status === 'unseen' || old?.status === 'unseen' ? 'unseen' : 'unknown';
      // Backups fill gaps. Existing metadata wins, and positive variant evidence accumulates.
      const merged = {...old,...row};
      for (const [key,value] of Object.entries(old || {})) {
        if (value != null && value !== '' && !(value === false && row[key] === true))
          Object.defineProperty(merged,key,{value,enumerable:true,writable:true,configurable:true});
      }
      map.set(id,{...merged, caught, seen:status==='unknown'?null:!!visible,status});
    }
    return [...map.values()].sort((a,b)=>a.dex_id-b.dex_id);
  },
  scanRows(current, observations, lookup) {
    const saved = new Map(current.map(r => [r.dex_id,r]));
    const rank = ['unknown','unseen','seen_only','caught'];
    return observations.map(o => {
      const old = saved.get(o.dex_id);
      const identity = old || lookup(o.dex_id);
      const reliable = rank.indexOf(o.status) > 0;
      const weaker = old && rank.indexOf(old.status) > rank.indexOf(o.status);
      return {...o, identity, choice:identity && reliable && !weaker ? o.status : 'skip'};
    });
  },
  applyScan(current, review) {
    const entries = review.filter(r => r.choice !== 'skip').map(({identity, choice}) => {
      if (!identity || !['caught','seen_only','unseen'].includes(choice))
        throw Error('Check the selected entries.');
      const {dex_id,name,region} = identity;
      return {dex_id,name,region,status:choice,caught:choice==='caught',seen:choice!=='unseen'};
    });
    if (!entries.length) throw Error('Select at least one entry.');
    return this.merge(current, {entries});
  },
  overlay(rows, catalogue) {
    // Overlay saved identities without adding unobserved IDs to storage or backups.
    const byId = new Map(catalogue.map(r => [r.dex_id,r]));
    for (const row of rows) byId.set(row.dex_id,row);
    return [...byId.values()];
  },
  progress(rows, catalogue, include = () => true) {
    const groups = new Map();
    for (const entry of this.overlay(rows,catalogue)) {
      const {region,status} = entry;
      const included = include(entry);
      for (const key of ['',region]) {
        if (!groups.has(key)) groups.set(key,{total:0,caught:0,seen_only:0,unseen:0,unknown:0,unrecorded:0});
        if (!included) continue;
        const group = groups.get(key);
        group.total++;
        group[status || 'unrecorded']++;
      }
    }
    return groups;
  },
  select(rows, region, filter, query) {
    return rows.filter(r => (!region || r.region===region) &&
      (!filter || (filter==='missing' ? !r.caught : r.status===filter)) &&
      (r.name.toLowerCase().includes(query.toLowerCase()) || String(r.dex_id).padStart(4,'0').includes(query)));
  }
};
if(typeof module !== 'undefined') module.exports = Dex;
