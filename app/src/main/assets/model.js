const releaseTable = typeof module !== 'undefined' ? require('./releases') : Releases;
const Dex = {
  // Project status without erasing saved evidence when the catalogue changes.
  effective(row) {
    if (releaseTable.status(row.dex_id) !== 'unreleased') return row;
    return {...row, caught:false, seen:false, status:'unseen'};
  },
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
  scanGaps(entries) {
    const last = new Map();
    const gaps = [];
    for (const entry of [...entries].sort((a,b)=>a.dex_id-b.dex_id)) {
      const region = entry.identity?.region;
      if (!region) continue;
      const previous = last.get(region);
      if (previous && entry.dex_id > previous+1) {
        const start=previous+1, end=entry.dex_id-1;
        gaps.push(start===end ? '#'+start : '#'+start+'–'+end);
      }
      last.set(region,entry.dex_id);
    }
    return gaps;
  },
  scanRows(current, observations, lookup) {
    const saved = new Map(current.map(r => [r.dex_id,r]));
    const rank = ['unknown','unseen','seen_only','caught'];
    return observations.map(observation => {
      const o = this.effective(observation);
      const old = saved.get(o.dex_id);
      const identity = old ? this.effective(old) : lookup(o.dex_id);
      const reliable = !o.review && rank.indexOf(o.status) > 0;
      const weaker = old && rank.indexOf(identity.status) > rank.indexOf(o.status);
      return {...o, identity, choice:identity && reliable && !weaker ? o.status : 'skip'};
    });
  },
  applyScan(current, review) {
    const entries = review.filter(r => r.choice !== 'skip').map(({identity, choice}) => {
      if (!identity || !['caught','seen_only','unseen'].includes(choice))
        throw Error('Check the selected entries.');
      const {dex_id,name,region} = identity;
      return this.effective({dex_id,name,region,status:choice,caught:choice==='caught',seen:choice!=='unseen'});
    });
    if (!entries.length) throw Error('Select at least one entry.');
    return this.merge(current, {entries});
  },
  compareScan(current, review, region) {
    const saved = current.filter(r => !region || r.region === region);
    const selected = review.filter(r => !region || r.identity?.region === region);
    const observed = new Set(selected.map(r=>r.dex_id));
    const missed = saved.filter(r=>!observed.has(r.dex_id)).map(r=>this.effective(r));
    const different = selected.filter(r=>r.identity && r.identity.status !== r.status);
    return {selected, missed, different};
  },
  repairPlan(current, review, region) {
    if (!region) throw Error('Choose one region.');
    const byId = new Map(current.map(r=>[r.dex_id,r]));
    const changes = [];
    const observed = new Set();
    for (const {identity,choice,dex_id} of review) {
      if (identity?.region !== region) continue;
      if (observed.has(dex_id) || identity.dex_id !== dex_id) throw Error('Check the scan IDs.');
      observed.add(dex_id);
      const before = byId.get(dex_id) || null;
      if (before && (before.region !== region || before.name !== identity.name))
        throw Error('Collection changed. Scan again.');
      if (choice === 'skip' || choice === before?.status) continue;
      // A repair must never destroy a saved registration hidden by the release rule.
      if (before && releaseTable.status(dex_id)==='unreleased') continue;
      if (!['caught','seen_only','unseen'].includes(choice)) throw Error('Check the selected statuses.');
      const after = this.effective({...(before || identity),status:choice,caught:choice==='caught',seen:choice!=='unseen'});
      changes.push({before,after});
      byId.set(dex_id,after);
    }
    const missed = current.filter(r=>r.region===region && !observed.has(r.dex_id));
    const lost = changes.filter(c=>c.before?.caught && !c.after.caught).length;
    const added = changes.filter(c=>!c.before).length;
    return {region,changes,missed,lost,added,next:[...byId.values()].sort((a,b)=>a.dex_id-b.dex_id)};
  },
  undoRepair(current, snapshot) {
    if (!snapshot?.region || !Array.isArray(snapshot.changes) || !snapshot.changes.length)
      throw Error('Invalid recovery copy.');
    const byId = new Map(current.map(r=>[r.dex_id,r]));
    for (const {before,after} of snapshot.changes) {
      if (after.region !== snapshot.region ||
          (before && (before.dex_id !== after.dex_id || before.region !== snapshot.region)) ||
          JSON.stringify(byId.get(after.dex_id)) !== JSON.stringify(after))
        throw Error('A repaired entry changed later. Undo stopped to protect your edits.');
      if (before) {
        const [checked] = this.merge([],{entries:[before]});
        if (checked.status !== before.status || checked.seen !== before.seen)
          throw Error('Invalid recovery entry.');
        byId.set(before.dex_id,checked);
      }
      else byId.delete(after.dex_id);
    }
    return [...byId.values()].sort((a,b)=>a.dex_id-b.dex_id);
  },
  overlay(rows, catalogue) {
    // Overlay saved identities without adding unobserved IDs to storage or backups.
    const byId = new Map(catalogue.map(r => [r.dex_id,r]));
    for (const row of rows) byId.set(row.dex_id,row);
    return [...byId.values()].map(r=>this.effective(r));
  },
  widgetProgress(rows, catalogue) {
    const known = new Set(catalogue.map(entry=>entry.dex_id));
    const released = entry=>known.has(entry.dex_id) && releaseTable.status(entry.dex_id)==='released';
    const stats = this.progress(rows,catalogue,released).get('');
    return {caught:stats.caught,seen:stats.seen_only,total:stats.total};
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
    return rows.map(r=>this.effective(r)).filter(r => (!region || r.region===region) &&
      (!filter || (filter==='missing' ? !r.caught : r.status===filter)) &&
      (r.name.toLowerCase().includes(query.toLowerCase()) || String(r.dex_id).padStart(4,'0').includes(query)));
  }
};
if(typeof module !== 'undefined') module.exports = Dex;
